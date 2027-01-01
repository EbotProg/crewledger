// Opens Crewledger without internet. It keeps one page, /offline, with the
// files that page needs, and shows it when a page cannot be reached. Everything
// else always comes from the network, so nobody sees an old version of the app.
const CACHE = "crewledger-offline";
const PAGE = "/offline";

async function keepOfflinePage() {
  const response = await fetch(PAGE, { cache: "no-store" });
  if (!response.ok || response.redirected) throw new Error("No offline page");
  const html = await response.clone().text();

  const files = new Set(
    [...html.matchAll(/(?:\/_next\/)?static\/[^"'\\\s<>)&]+/g)].map(([path]) =>
      path.startsWith("/") ? path : `/_next/${path}`,
    ),
  );
  const cache = await caches.open(CACHE);
  const keep = async (path) => {
    const url = new URL(path, self.location.origin).href;
    const known = await cache.match(url);
    if (known) return known;
    const file = await fetch(url);
    if (!file.ok) throw new Error(`Missing ${path}`);
    await cache.put(url, file.clone());
    return file;
  };
  for (const path of [...files]) {
    const file = await keep(path);
    if (!path.split("?")[0].endsWith(".css")) continue;
    // The fonts.
    for (const [, url] of (await file.text()).matchAll(
      /url\(["']?([^"')]+)["']?\)/g,
    )) {
      if (url.startsWith("data:")) continue;
      const font = new URL(url, new URL(path, self.location.origin));
      files.add(font.pathname + font.search);
      await keep(font.pathname + font.search);
    }
  }

  // Last, so the page is never there without its files.
  await cache.put(PAGE, response);
  const wanted = new Set(
    [PAGE, ...files].map((path) => new URL(path, self.location.origin).href),
  );
  for (const request of await cache.keys()) {
    if (!wanted.has(request.url)) await cache.delete(request);
  }
}

let keeping;
function refresh() {
  keeping ??= keepOfflinePage().finally(() => {
    keeping = undefined;
  });
  return keeping;
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(refresh());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// The app asks for this when it opens, to pick up new versions.
self.addEventListener("message", (event) => {
  if (event.data === "refresh") event.waitUntil(refresh().catch(() => {}));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    if (url.pathname.startsWith("/api/")) return;
    if (url.pathname === PAGE) {
      event.respondWith(
        caches.match(PAGE).then((page) => page ?? fetch(request)),
      );
      return;
    }
    const isForm = url.pathname === "/app/expenses/new";
    event.respondWith(
      fetch(request).catch(() =>
        Response.redirect(isForm ? `${PAGE}#new` : PAGE),
      ),
    );
  } else if (url.pathname.startsWith("/_next/static/")) {
    // These names change with their content, so a kept file is never outdated.
    event.respondWith(
      caches.match(request).then((file) => file ?? fetch(request)),
    );
  }
});
