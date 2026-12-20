/* Private, offline-only IndexedDB adapter for StudyPilot. */
(function () {
  "use strict";
  const DB_NAME = "StudyPilotLocalDatabase", STORE = "records", PREFIX = "studypilot-";
  const memory = new Map();
  let database = null, writeQueue = Promise.resolve();
  function openDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) return reject(new Error("IndexedDB unavailable"));
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: "key" }); };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("Cannot open local database"));
      request.onblocked = () => reject(new Error("Database upgrade blocked"));
    });
  }
  function readAll(db) {
    return new Promise((resolve, reject) => {
      const request = db.transaction(STORE, "readonly").objectStore(STORE).getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error || new Error("Cannot read local database"));
    });
  }
  function transactionDone(tx) {
    return new Promise((resolve, reject) => {
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error || new Error("Local database transaction failed"));
      tx.onabort = () => reject(tx.error || new Error("Local database transaction aborted"));
    });
  }
  const ready = (async () => {
    try {
      database = await openDb();
      const records = await readAll(database);
      for (const record of records) memory.set(record.key, String(record.value));
      const legacy = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(PREFIX) && !memory.has(key)) legacy.push({ key, value: localStorage.getItem(key) });
      }
      if (legacy.length) {
        const tx = database.transaction(STORE, "readwrite"), store = tx.objectStore(STORE);
        for (const item of legacy) { store.put(item); memory.set(item.key, String(item.value)); }
        await transactionDone(tx);
      }
      const oldKeys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(PREFIX)) oldKeys.push(key);
      }
      for (const key of oldKeys) localStorage.removeItem(key);
      if ("BroadcastChannel" in window) {
        const channel = new BroadcastChannel("studypilot-local-db");
        channel.onmessage = event => {
          const item = event.data;
          if (!item || typeof item.key !== "string") return;
          if (item.type === "delete") memory.delete(item.key);
          if (item.type === "set") memory.set(item.key, String(item.value));
        };
        window.addEventListener("pagehide", () => channel.close(), { once: true });
        window.StudyPilotStorageChannel = channel;
      }
      return { mode: "indexeddb", database: DB_NAME };
    } catch (error) {
      database = null;
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(PREFIX)) memory.set(key, localStorage.getItem(key));
      }
      console.warn("StudyPilot is using device-local compatibility storage.", error);
      return { mode: "localStorage-fallback", database: null, error: String(error) };
    }
  })();
  function queueWrite(operation) {
    writeQueue = writeQueue.then(() => new Promise((resolve, reject) => {
      const tx = database.transaction(STORE, "readwrite");
      operation(tx.objectStore(STORE));
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    })).catch(error => {
      console.error("StudyPilot local database write failed", error);
      window.dispatchEvent(new CustomEvent("studypilot-storage-error", { detail: String(error) }));
    });
  }
  const api = {
    ready,
    getItem(key) { key = String(key); return memory.has(key) ? memory.get(key) : null; },
    setItem(key, value) {
      key = String(key); value = String(value); memory.set(key, value);
      if (database) queueWrite(store => store.put({ key, value }));
      else { try { localStorage.setItem(key, value); } catch (error) { console.error(error); } }
      if (window.StudyPilotStorageChannel) window.StudyPilotStorageChannel.postMessage({ type: "set", key, value });
    },
    removeItem(key) {
      key = String(key); memory.delete(key);
      if (database) queueWrite(store => store.delete(key)); else localStorage.removeItem(key);
      if (window.StudyPilotStorageChannel) window.StudyPilotStorageChannel.postMessage({ type: "delete", key });
    },
    async flush() { await ready; await writeQueue; },
    get mode() { return database ? "indexeddb" : "localStorage-fallback"; }
  };
  window.StudyPilotStorage = api;
  window.addEventListener("studypilot-storage-error", () => {
    const status = document.querySelector("#storageStatus");
    if (status) status.textContent = "Local database write failed. Download a backup now.";
  });
})();