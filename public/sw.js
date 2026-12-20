const CACHE_NAME = "888-music-v4";
const CACHE_PREFIX = "888-music-";
const STATIC_PATHS = [
  "assets/",
  "icons/",
  "favicon",
  "site.webmanifest",
  "LofiEngine.png",
  "rain.png",
];

function getBasePath() {
  try {
    const scopePath = new URL(self.registration.scope).pathname;
    return scopePath.endsWith("/") ? scopePath : `${scopePath}/`;
  } catch {
    return "/";
  }
}

function toBaseUrl(relativePath) {
  const base = getBasePath();
  return `${base}${relativePath.replace(/^\/+/, "")}`;
}

async function getPrecacheAssets() {
  const base = getBasePath();
  const fallbackAssets = [
    base,
    toBaseUrl("site.webmanifest"),
    toBaseUrl("favicon.svg"),
    toBaseUrl("favicon.ico"),
    toBaseUrl("icons/icon-192.png"),
    toBaseUrl("icons/icon-512.png"),
    toBaseUrl("rain.png"),
  ];

  try {
    const response = await fetch(toBaseUrl("build-manifest.json"));
    if (!response.ok) return fallbackAssets;

    const manifest = await response.json();
    const assets = new Set(fallbackAssets);

    for (const entry of Object.values(manifest)) {
      for (const file of [entry.file, ...(entry.css || [])]) {
        if (file && /\.(js|css)$/i.test(file)) assets.add(toBaseUrl(file));
      }
    }

    return [...assets];
  } catch (err) {
    console.warn("[SW] Manifest precache fallback:", err);
    return fallbackAssets;
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    getPrecacheAssets()
      .then((assets) => caches.open(CACHE_NAME).then((cache) => cache.addAll(assets)))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      caches.keys().then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((cacheName) => cacheName.startsWith(CACHE_PREFIX) && cacheName !== CACHE_NAME)
            .map((cacheName) => caches.delete(cacheName))
        )
      ),
      self.clients.claim(),
    ])
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  const base = getBasePath();

  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (response.ok) {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(base, response.clone());
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          return (await cache.match(request)) || (await cache.match(base));
        })
    );
    return;
  }

  const relativePathname = url.pathname.startsWith(base)
    ? url.pathname.slice(base.length)
    : url.pathname.replace(/^\/+/, "");
  const isAudioOrVideo = /\.(mp3|m4a|aac|ogg|wav|mp4|webm)$/i.test(relativePathname);
  const isStaticAsset =
    !isAudioOrVideo && STATIC_PATHS.some((path) => relativePathname.startsWith(path));
  if (!isStaticAsset) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cachedResponse = await cache.match(request);
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch {
        if (cachedResponse) return cachedResponse;
        throw new Error("Offline and no cached response is available.");
      }
    })
  );
});
