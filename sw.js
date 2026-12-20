/* Cleanup service worker: the real app now lives at /app/ with its own SW.
   This worker exists at the root so browsers holding the OLD root-scope
   worker can fetch an update, then unregister themselves and drop old caches. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => event.waitUntil((async () => {
  try {
    const regs = await self.getRegistrations();
    await Promise.all(regs.map(r => r.unregister()));
    const keys = await caches.keys();
    await Promise.all(keys.map(k => caches.delete(k)));
  } catch (e) { /* ignore */ }
  await self.clients.claim();
})()));
self.addEventListener("fetch", () => { /* network only */ });
