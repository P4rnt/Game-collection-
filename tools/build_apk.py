#!/usr/bin/env python3
"""Build a minimal, installable StudyPilot APK without the Android SDK.

Pipeline (all offline):
  1. Ensure an RSA key + self-signed certificate (tools/signing/*.pem)
  2. Write a binary AndroidManifest.xml (AXML) with a correct resource map
  3. Write a classes.dex with one Activity that opens the bundled app in a
     WebView (JavaScript + DOM storage enabled, loads assets/index.html)
  4. Zip manifest + dex + app assets  ->  tools/build/studypilot-unsigned.apk
  5. Sign (v1+v2+v3) with apk_sign_ts  ->  StudyPilot.apk  (see sign_apk.mjs)

Self-checks re-parse the produced dex and axml before packaging.
"""
import datetime
import hashlib
import os
import struct
import sys
import zipfile
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP_DIR = os.path.join(ROOT, "app")
SIGN_DIR = os.path.join(ROOT, "tools", "signing")
BUILD_DIR = os.path.join(ROOT, "tools", "build")
UNSIGNED = os.path.join(BUILD_DIR, "studypilot-unsigned.apk")

PKG = "com.studypilot.app"
ACTIVITY = ".MainActivity"
APP_LABEL = "StudyPilot"
VERSION_NAME = "1.0"
VERSION_CODE = 1
MIN_SDK = 21
TARGET_SDK = 28  # <30 keeps legacy install rules happy on every Android version

ANDROID_URI = "http://schemas.android.com/apk/res/android"
NO_NS = 0xFFFFFFFF

# Attribute resource ids (verified against AOSP aapt DumpManifest.cpp / android.R.attr)
ATTR = {
    "name": 0x01010003,
    "label": 0x01010001,
    "exported": 0x01010010,
    "screenOrientation": 0x0101001e,
    "versionCode": 0x0101021b,
    "versionName": 0x0101021c,
    "minSdkVersion": 0x0101020c,
    "targetSdkVersion": 0x01010270,
}

TYPE_STRING = 0x03
TYPE_INT = 0x10
TYPE_BOOL = 0x12


# --------------------------------------------------------------------------- keys
def ensure_keys():
    os.makedirs(SIGN_DIR, exist_ok=True)
    key_pem = os.path.join(SIGN_DIR, "key.pem")
    cert_pem = os.path.join(SIGN_DIR, "cert.pem")
    if os.path.exists(key_pem) and os.path.exists(cert_pem):
        return key_pem, cert_pem
    from cryptography import x509
    from cryptography.x509.oid import NameOID
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import rsa

    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "StudyPilot")])
    now = datetime.datetime.now(datetime.timezone.utc)
    cert = (
        x509.CertificateBuilder()
        .subject_name(name)
        .issuer_name(name)
        .public_key(key.public_key())
        .serial_number(x509.random_serial_number())
        .not_valid_before(now - datetime.timedelta(days=1))
        .not_valid_after(now + datetime.timedelta(days=365 * 30))
        .add_extension(x509.BasicConstraints(ca=False, path_length=None), critical=True)
        .sign(key, hashes.SHA256())
    )
    with open(key_pem, "wb") as f:
        f.write(
            key.private_bytes(
                serialization.Encoding.PEM,
                serialization.PrivateFormat.PKCS8,
                serialization.NoEncryption(),
            )
        )
    with open(cert_pem, "wb") as f:
        f.write(cert.public_bytes(serialization.Encoding.PEM))
    return key_pem, cert_pem


# --------------------------------------------------------------------------- AXML
def _u8len(n):
    if n < 0x80:
        return bytes([n])
    return bytes([0x80 | ((n >> 8) & 0xFF), n & 0xFF])


def axml_string_pool(strings):
    count = len(strings)
    offsets, data = [], b""
    for s in strings:
        offsets.append(len(data))
        b = s.encode("utf-8")
        data += _u8len(len(s)) + _u8len(len(b)) + b + b"\x00"
    header_size = 0x1C
    strings_start = header_size + 4 * count
    pad = (4 - ((strings_start + len(data)) % 4)) % 4
    data += b"\x00" * pad
    size = strings_start + len(data)
    out = struct.pack(
        "<HHIIIIII", 0x0001, header_size, size, count, 0, 0x100, strings_start, 0
    )
    out += struct.pack("<%dI" % count, *offsets)
    return out + data


def axml_resource_map(ids):
    size = 8 + 4 * len(ids)
    return struct.pack("<HHI", 0x0180, 8, size) + struct.pack("<%dI" % len(ids), *ids)


def _node_header(chunk_type, ext, line):
    # chunk: type, headerSize(0x10), size, lineNumber, comment
    size = 0x10 + len(ext)
    return struct.pack("<HHI II", chunk_type, 0x10, size, line, NO_NS) + ext


def axml_start_ns(prefix_idx, uri_idx, line=1):
    return _node_header(0x0100, struct.pack("<II", prefix_idx, uri_idx), line)


def axml_end_ns(prefix_idx, uri_idx, line=999):
    return _node_header(0x0101, struct.pack("<II", prefix_idx, uri_idx), line)


def axml_start_elem(name_idx, ns_idx, attrs, line):
    """attrs: list of (ns_idx, name_idx, raw_idx, dtype, data)"""
    ext = struct.pack("<IIHHHHHH", ns_idx, name_idx, 0x14, 0x14, len(attrs), 0, 0, 0)
    for a_ns, a_name, raw, dtype, data in attrs:
        ext += struct.pack("<II", a_ns, a_name)
        ext += struct.pack("<I", raw if raw is not None else NO_NS)
        ext += struct.pack("<HBBI", 8, 0, dtype, data & 0xFFFFFFFF)
    return _node_header(0x0102, ext, line)


def axml_end_elem(name_idx, ns_idx, line):
    return _node_header(0x0103, struct.pack("<II", ns_idx, name_idx), line)


def build_manifest():
    # Attribute-name strings FIRST so the resource map can be a simple prefix.
    ordered = [
        "name", "label", "exported", "screenOrientation",
        "versionCode", "versionName", "minSdkVersion", "targetSdkVersion",
        ANDROID_URI, "android",
        "manifest", "package", PKG, VERSION_NAME,
        "uses-sdk", "uses-permission", "android.permission.INTERNET",
        "application", APP_LABEL,
        "activity", ACTIVITY,
        "intent-filter", "action", "android.intent.action.MAIN",
        "category", "android.intent.category.LAUNCHER",
    ]
    # de-duplicate while preserving order
    strings, seen = [], set()
    for s in ordered:
        if s not in seen:
            strings.append(s)
            seen.add(s)
    idx = {s: i for i, s in enumerate(strings)}

    map_ids = [ATTR["name"], ATTR["label"], ATTR["exported"], ATTR["screenOrientation"],
               ATTR["versionCode"], ATTR["versionName"], ATTR["minSdkVersion"],
               ATTR["targetSdkVersion"]]  # strings 0..7

    uri, android = idx[ANDROID_URI], idx["android"]
    A = lambda s: idx[s]  # android attr name
    line = 1

    body = b""
    body += axml_start_ns(android, uri, line); line += 1

    manifest_attrs = [
        (NO_NS, idx["package"], idx[PKG], TYPE_STRING, idx[PKG]),
        (uri, A("versionCode"), None, TYPE_INT, VERSION_CODE),
        (uri, A("versionName"), idx[VERSION_NAME], TYPE_STRING, idx[VERSION_NAME]),
    ]
    body += axml_start_elem(idx["manifest"], NO_NS, manifest_attrs, line); line += 1

    body += axml_start_elem(idx["uses-sdk"], NO_NS, [
        (uri, A("minSdkVersion"), None, TYPE_INT, MIN_SDK),
        (uri, A("targetSdkVersion"), None, TYPE_INT, TARGET_SDK),
    ], line); line += 1
    body += axml_end_elem(idx["uses-sdk"], NO_NS, line); line += 1

    perm = idx["android.permission.INTERNET"]
    body += axml_start_elem(idx["uses-permission"], NO_NS, [
        (uri, A("name"), perm, TYPE_STRING, perm),
    ], line); line += 1
    body += axml_end_elem(idx["uses-permission"], NO_NS, line); line += 1

    body += axml_start_elem(idx["application"], NO_NS, [
        (uri, A("label"), idx[APP_LABEL], TYPE_STRING, idx[APP_LABEL]),
    ], line); line += 1

    body += axml_start_elem(idx["activity"], NO_NS, [
        (uri, A("name"), idx[ACTIVITY], TYPE_STRING, idx[ACTIVITY]),
        (uri, A("exported"), None, TYPE_BOOL, 0xFFFFFFFF),
        (uri, A("screenOrientation"), None, TYPE_INT, 1),  # portrait
    ], line); line += 1

    body += axml_start_elem(idx["intent-filter"], NO_NS, [], line); line += 1
    body += axml_start_elem(idx["action"], NO_NS, [
        (uri, A("name"), idx["android.intent.action.MAIN"], TYPE_STRING,
         idx["android.intent.action.MAIN"]),
    ], line); line += 1
    body += axml_end_elem(idx["action"], NO_NS, line); line += 1
    body += axml_start_elem(idx["category"], NO_NS, [
        (uri, A("name"), idx["android.intent.category.LAUNCHER"], TYPE_STRING,
         idx["android.intent.category.LAUNCHER"]),
    ], line); line += 1
    body += axml_end_elem(idx["category"], NO_NS, line); line += 1
    body += axml_end_elem(idx["intent-filter"], NO_NS, line); line += 1

    body += axml_end_elem(idx["activity"], NO_NS, line); line += 1
    body += axml_end_elem(idx["application"], NO_NS, line); line += 1
    body += axml_end_elem(idx["manifest"], NO_NS, line); line += 1
    body += axml_end_ns(android, uri, line)

    payload = axml_string_pool(strings) + axml_resource_map(map_ids) + body
    header = struct.pack("<HHI", 0x0003, 8, 8 + len(payload))
    return header + payload


# --------------------------------------------------------------------------- DEX
def uleb(v):
    out = bytearray()
    while True:
        b = v & 0x7F
        v >>= 7
        if v:
            out.append(b | 0x80)
        else:
            out.append(b)
            return bytes(out)


def _dex_string_data(s):
    b = s.encode("utf-8")
    return uleb(len(s)) + b + b"\x00"


def _i35c(op, meth, regs):
    a = len(regs)
    c = regs[0] if len(regs) > 0 else 0
    d = regs[1] if len(regs) > 1 else 0
    e = regs[2] if len(regs) > 2 else 0
    f = regs[3] if len(regs) > 3 else 0
    g = regs[4] if len(regs) > 4 else 0
    return [
        (op & 0xFF) | ((g & 0xF) << 8) | ((a & 0xF) << 12),
        meth & 0xFFFF,
        (c & 0xF) | ((d & 0xF) << 4) | ((e & 0xF) << 8) | ((f & 0xF) << 12),
    ]


def _i21c(op, reg, idx):
    return [(op & 0xFF) | ((reg & 0xFF) << 8), idx & 0xFFFF]


def _i11x(op, reg):
    return [(op & 0xFF) | ((reg & 0xFF) << 8)]


def _i11n(op, reg, val):
    return [(op & 0xFF) | ((reg & 0xF) << 8) | ((val & 0xF) << 12)]


def _build_dex():
    descriptors = {
        "Landroid/app/Activity;", "Landroid/content/Context;", "Landroid/os/Bundle;",
        "Landroid/view/View;", "Landroid/webkit/WebSettings;", "Landroid/webkit/WebView;",
        "Lcom/studypilot/app/MainActivity;", "Ljava/lang/String;", "V", "Z",
    }
    proto_strs = {
        "()Landroid/webkit/WebSettings;", "(Landroid/content/Context;)V",
        "(Landroid/os/Bundle;)V", "(Landroid/view/View;)V", "(Ljava/lang/String;)V", "(Z)V",
    }
    names = {"<init>", "getSettings", "loadUrl", "onCreate", "setContentView",
             "setDomStorageEnabled", "setJavaScriptEnabled"}
    shortys = {"L", "VL", "VZ"}
    strings = sorted(descriptors | proto_strs | names | shortys
                     | {"file:///android_asset/index.html"})
    sidx = {s: i for i, s in enumerate(strings)}

    # type_ids: ONLY descriptors, sorted by string index
    types = sorted(descriptors, key=lambda s: sidx[s])
    tidx = {t: i for i, t in enumerate(types)}
    T = lambda d: tidx[d]

    proto_defs = sorted({
        ("V", ("Landroid/os/Bundle;",)),
        ("Landroid/webkit/WebSettings;", ()),
        ("V", ("Landroid/content/Context;",)),
        ("V", ("Landroid/view/View;",)),
        ("V", ("Ljava/lang/String;",)),
        ("V", ("Z",)),
    }, key=lambda p: (T(p[0]), tuple(T(x) for x in p[1])))
    pidx = {p: i for i, p in enumerate(proto_defs)}

    method_defs = sorted({
        ("Landroid/app/Activity;", "onCreate", ("V", ("Landroid/os/Bundle;",))),
        ("Landroid/app/Activity;", "setContentView", ("V", ("Landroid/view/View;",))),
        ("Landroid/webkit/WebView;", "<init>", ("V", ("Landroid/content/Context;",))),
        ("Landroid/webkit/WebView;", "getSettings", ("Landroid/webkit/WebSettings;", ())),
        ("Landroid/webkit/WebView;", "loadUrl", ("V", ("Ljava/lang/String;",))),
        ("Landroid/webkit/WebSettings;", "setJavaScriptEnabled", ("V", ("Z",))),
        ("Landroid/webkit/WebSettings;", "setDomStorageEnabled", ("V", ("Z",))),
    }, key=lambda m: (T(m[0]), sidx[m[1]], pidx[m[2]]))
    midx = {m: i for i, m in enumerate(method_defs)}

    url = "file:///android_asset/index.html"
    insns = []
    insns += _i35c(0x6F, midx[("Landroid/app/Activity;", "onCreate", ("V", ("Landroid/os/Bundle;",)))], [3, 4])
    insns += _i21c(0x22, 0, T("Landroid/webkit/WebView;"))
    insns += _i35c(0x70, midx[("Landroid/webkit/WebView;", "<init>", ("V", ("Landroid/content/Context;",)))], [0, 3])
    insns += _i35c(0x6E, midx[("Landroid/webkit/WebView;", "getSettings", ("Landroid/webkit/WebSettings;", ()))], [0])
    insns += _i11x(0x0C, 1)
    insns += _i11n(0x12, 2, 1)
    insns += _i35c(0x6E, midx[("Landroid/webkit/WebSettings;", "setJavaScriptEnabled", ("V", ("Z",)))], [1, 2])
    insns += _i35c(0x6E, midx[("Landroid/webkit/WebSettings;", "setDomStorageEnabled", ("V", ("Z",)))], [1, 2])
    insns += _i21c(0x1A, 2, sidx[url])
    insns += _i35c(0x6E, midx[("Landroid/webkit/WebView;", "loadUrl", ("V", ("Ljava/lang/String;",)))], [0, 2])
    insns += _i35c(0x6E, midx[("Landroid/app/Activity;", "setContentView", ("V", ("Landroid/view/View;",)))], [3, 0])
    insns += [0x000E]
    insns = [u & 0xFFFF for u in insns]
    code_item = struct.pack("<HHHHII", 5, 2, 2, 0, 0, len(insns))
    code_item += struct.pack("<%dH" % len(insns), *insns)

    n_str, n_type, n_proto, n_method = len(strings), len(types), len(proto_defs), len(method_defs)
    off = 0x70
    string_ids_off = off; off += 4 * n_str
    type_ids_off = off; off += 4 * n_type
    proto_ids_off = off; off += 12 * n_proto
    method_ids_off = off; off += 8 * n_method
    class_defs_off = off; off += 32
    map_off = off
    n_map = 11
    map_size = 4 + 12 * n_map
    off += map_size

    # string data
    string_data_offs, blob = [], b""
    for s in strings:
        string_data_offs.append(off + len(blob))
        blob += _dex_string_data(s)
    string_data_start = string_data_offs[0]

    # type lists (4-byte aligned)
    type_list_offs, tl_blob = {}, b""
    for p in proto_defs:
        if not p[1]:
            type_list_offs[p] = 0
            continue
        while (off + len(blob) + len(tl_blob)) % 4:
            tl_blob += b"\x00"
        type_list_offs[p] = off + len(blob) + len(tl_blob)
        tl = struct.pack("<I", len(p[1])) + struct.pack("<%dH" % len(p[1]), *[T(x) for x in p[1]])
        if len(p[1]) % 2:
            tl += b"\x00\x00"
        tl_blob += tl
    n_tl = sum(1 for v in type_list_offs.values() if v)
    tl_first = min(v for v in type_list_offs.values() if v)

    # code item (4-byte aligned)
    data_start = off + len(blob) + len(tl_blob)
    while data_start % 4:
        tl_blob += b"\x00"
        data_start += 1
    code_off = data_start
    code_end = code_off + len(code_item)

    onCreate_idx = midx[("Landroid/app/Activity;", "onCreate", ("V", ("Landroid/os/Bundle;",)))]
    class_data = uleb(0) + uleb(0) + uleb(0) + uleb(1)
    class_data += uleb(onCreate_idx) + uleb(0x0001) + uleb(code_off)
    class_data_off = code_end
    file_size = code_end + len(class_data)

    h = bytearray(0x70)
    h[0:8] = b"dex\n035\x00"
    struct.pack_into("<I", h, 32, file_size)
    struct.pack_into("<I", h, 36, 0x70)
    struct.pack_into("<I", h, 40, 0x12345678)
    struct.pack_into("<I", h, 52, map_off)
    struct.pack_into("<II", h, 56, n_str, string_ids_off)
    struct.pack_into("<II", h, 64, n_type, type_ids_off)
    struct.pack_into("<II", h, 72, n_proto, proto_ids_off)
    struct.pack_into("<II", h, 80, 0, 0)
    struct.pack_into("<II", h, 88, n_method, method_ids_off)
    struct.pack_into("<II", h, 96, 1, class_defs_off)
    struct.pack_into("<II", h, 104, file_size - map_off, map_off)

    string_ids = struct.pack("<%dI" % n_str, *string_data_offs)
    type_ids = struct.pack("<%dI" % n_type, *[sidx[t] for t in types])
    proto_blob = b""
    for p in proto_defs:
        shorty = "V" if p[0] == "V" else ("L" if p[0][0] in "L[" else p[0][0])
        for prm in p[1]:
            shorty += "V" if prm == "V" else ("L" if prm[0] in "L[" else prm[0])
        if shorty not in sidx:
            raise RuntimeError("missing shorty: " + shorty)
        proto_blob += struct.pack("<III", sidx[shorty], T(p[0]), type_list_offs[p])
    method_blob = b""
    for m in method_defs:
        # method_id_item = { ushort class_idx; ushort proto_idx; uint name_idx }
        method_blob += struct.pack("<HHI", T(m[0]), pidx[m[2]], sidx[m[1]])
    class_def = struct.pack("<IIIIIIII", T("Lcom/studypilot/app/MainActivity;"),
                            0x0011, T("Landroid/app/Activity;"), 0,
                            NO_NS, 0, class_data_off, 0)

    def mi(t, size, off_):
        return struct.pack("<HHII", t, 0, size, off_)

    map_blob = struct.pack("<I", n_map)
    map_blob += mi(0x0000, 1, 0)
    map_blob += mi(0x0001, n_str, string_ids_off)
    map_blob += mi(0x0002, n_type, type_ids_off)
    map_blob += mi(0x0003, n_proto, proto_ids_off)
    map_blob += mi(0x0005, n_method, method_ids_off)
    map_blob += mi(0x0006, 1, class_defs_off)
    map_blob += mi(0x1000, 1, map_off)
    map_blob += mi(0x2002, n_str, string_data_start)
    map_blob += mi(0x1001, n_tl, tl_first)
    map_blob += mi(0x2001, 1, code_off)
    map_blob += mi(0x2000, 1, class_data_off)

    out = bytes(h) + string_ids + type_ids + proto_blob + method_blob + class_def + map_blob
    assert len(out) == off, (len(out), off)
    out += blob + tl_blob
    while len(out) % 4:
        out += b"\x00"
    assert len(out) == code_off, (len(out), code_off)
    out += code_item + class_data
    assert len(out) == file_size, (len(out), file_size)

    sha = hashlib.sha1(out[32:]).digest()
    out = out[:12] + sha + out[32:]
    csum = zlib.adler32(out[12:]) & 0xFFFFFFFF
    out = out[:8] + struct.pack("<I", csum) + out[12:]
    return out


# --------------------------------------------------------------------------- self check
def verify_dex(dex):
    assert dex[:8] == b"dex\n035\x00", "bad magic"
    csum = struct.unpack_from("<I", dex, 8)[0]
    assert zlib.adler32(dex[12:]) & 0xFFFFFFFF == csum, "checksum mismatch"
    sha = hashlib.sha1(dex[32:]).digest()
    assert dex[12:32] == sha, "signature mismatch"
    file_size = struct.unpack_from("<I", dex, 32)[0]
    assert file_size == len(dex), (file_size, len(dex))
    n_str, str_off = struct.unpack_from("<II", dex, 56)
    n_type, type_off = struct.unpack_from("<II", dex, 64)
    n_proto, proto_off = struct.unpack_from("<II", dex, 72)
    n_meth, meth_off = struct.unpack_from("<II", dex, 88)
    # decode strings
    strs = []
    for i in range(n_str):
        so = struct.unpack_from("<I", dex, str_off + 4 * i)[0]
        p = so  # string_data_off is file-absolute
        # uleb utf16 length
        ln = 0; shift = 0
        while True:
            b = dex[p]; p += 1
            ln |= (b & 0x7F) << shift
            if not (b & 0x80):
                break
            shift += 7
        end = dex.index(b"\x00", p)
        strs.append(dex[p:end].decode("utf-8"))
    assert "Lcom/studypilot/app/MainActivity;" in strs
    assert "file:///android_asset/index.html" in strs
    # sorted check
    assert strs == sorted(strs), "string_ids not sorted"
    # methods reference valid strings/types
    for i in range(n_meth):
        ci, pi, ni = struct.unpack_from("<HHI", dex, meth_off + 8 * i)  # class, proto, name
        assert ci < n_type and ni < n_str and pi < n_proto
    print("  dex OK: %d strings, %d types, %d protos, %d methods, %d bytes"
          % (n_str, n_type, n_proto, n_meth, len(dex)))


def verify_axml(xml):
    t, hs, size = struct.unpack_from("<HHI", xml, 0)
    assert t == 0x0003 and size == len(xml), (t, size, len(xml))
    # string pool
    t2, hs2, sz2, count, stylec, flags, sstart = struct.unpack_from("<HHIIIII", xml, 8)
    assert t2 == 0x0001 and flags == 0x100
    print("  axml OK: %d strings, %d bytes" % (count, size))


# --------------------------------------------------------------------------- main
def main():
    os.makedirs(BUILD_DIR, exist_ok=True)
    ensure_keys()

    print("[1/4] manifest…")
    manifest = build_manifest()
    verify_axml(manifest)

    print("[2/4] dex…")
    dex = _build_dex()
    verify_dex(dex)

    print("[3/4] packaging…")
    assets = ["index.html", "app.js", "data.js", "storage.js", "styles.css", "sw.js",
              "manifest.webmanifest", "icon-192.png", "icon-512.png"]
    with zipfile.ZipFile(UNSIGNED, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr(zipfile.ZipInfo("AndroidManifest.xml"), manifest)
        z.writestr(zipfile.ZipInfo("classes.dex"), dex)
        for a in assets:
            src = os.path.join(APP_DIR, a)
            if not os.path.exists(src):
                raise SystemExit("missing asset: " + src)
            z.write(src, "assets/" + a)
    print("  wrote", UNSIGNED)

    print("[4/4] done. Now run: node tools/sign_apk.mjs")


if __name__ == "__main__":
    main()
