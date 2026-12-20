#!/usr/bin/env node
// Sign tools/build/studypilot-unsigned.apk -> StudyPilot.apk (v1 + v2 + v3)
// Requires: npm install (apk_sign_ts) and tools/signing/{key,cert}.pem (build_apk.py makes them)
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const unsigned = join(root, "tools", "build", "studypilot-unsigned.apk");
const out = join(root, "StudyPilot.apk");
const keyPem = join(root, "tools", "signing", "key.pem");
const certPem = join(root, "tools", "signing", "cert.pem");

if (!existsSync(unsigned) || !existsSync(keyPem) || !existsSync(certPem)) {
  console.error("missing inputs — run: python3 tools/build_apk.py first");
  process.exit(1);
}

const { ApkSigner, SigningKey } = await import("apk_sign_ts");
const apk = new Uint8Array(readFileSync(unsigned));
const signer = new ApkSigner({
  signingKey: SigningKey.fromPEM(readFileSync(keyPem, "utf8"), readFileSync(certPem, "utf8")),
});
const { signedApk } = await signer.sign(apk);
writeFileSync(out, Buffer.from(signedApk));
console.log(`signed ${signedApk.length} bytes -> ${out}`);
