import assert from "node:assert/strict";
import { after, afterEach, beforeEach, test } from "node:test";
import { setImmediate } from "node:timers/promises";
import { createServer } from "vite";

// Load the app's TypeScript through its existing Vite toolchain.
const server = await createServer({ server: { middlewareMode: true, watch: null }, appType: "custom" });
const controller = await server.ssrLoadModule("/src/lib/stores/backgroundController.ts");
const { bgUrl, bgTitle } = await server.ssrLoadModule("/src/lib/stores/bgStore.ts");
const current = (store) => { let value; store.subscribe((v) => { value = v; })(); return value; };
const settle = () => setImmediate();
let cleanup;
let imageNumber;
let failImages;
let failedUrls;
let pendingImages;
let pendingFetch;
let requests;

beforeEach((t) => {
  const storage = new Map();
  globalThis.localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key),
  };
  globalThis.window = Object.assign(new EventTarget(), { innerWidth: 1440 });
  globalThis.document = Object.assign(new EventTarget(), { visibilityState: "visible" });
  imageNumber = 0;
  failImages = false;
  failedUrls = new Set();
  pendingImages = new Map();
  pendingFetch = null;
  requests = [];
  globalThis.Image = class {
    set src(value) {
      const complete = () => failImages || failedUrls.has(value) ? this.onerror?.() : this.onload?.();
      if (pendingImages.has(value)) pendingImages.set(value, complete);
      else queueMicrotask(complete);
    }
  };
  globalThis.fetch = async (url) => {
    requests.push(url);
    if (pendingFetch) return pendingFetch;
    const number = ++imageNumber;
    return { ok: true, json: async () => url.includes("bing-official")
      ? { images: [{ urlbase: `/image-${number}`, title: `Landscape ${number}` }] }
      : { imgurl: `https://portraits.test/${number}.jpg` } };
  };
  localStorage.setItem("bg-mode", "random");
  localStorage.setItem("bg-id", "2");
  bgUrl.set("/assets/background/bg2.jpg");
  bgTitle.set("");
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 1_800_000_000_000 });
});

afterEach(() => { cleanup?.(); cleanup = undefined; });
after(async () => { await server.close(); });

for (const source of ["local", "bing", "beauty"]) {
  test(`${source}: rotates every five minutes without a settings component`, async (t) => {
    if (source !== "local") localStorage.setItem(`use-${source}-api`, "true");
    cleanup = controller.initBackgroundController();
    await settle();
    assert.equal(current(controller.backgroundState).intervalMinutes, 5);
    const initial = current(bgUrl);
    t.mock.timers.tick(299_999);
    await settle();
    assert.equal(current(bgUrl), initial);
    t.mock.timers.tick(1);
    await settle();
    const second = current(bgUrl);
    assert.notEqual(second, initial);
    assert.equal(current(controller.backgroundState).source, source);
    t.mock.timers.tick(300_000);
    await settle();
    assert.notEqual(current(bgUrl), second);
  });
}

test("changing stations preserves the random image and the pending deadline", async (t) => {
  cleanup = controller.initBackgroundController();
  const initial = current(bgUrl);
  t.mock.timers.tick(240_000);
  window.dispatchEvent(new CustomEvent("stationChange", { detail: { id: "cafe" } }));
  assert.equal(current(bgUrl), initial);
  t.mock.timers.tick(60_000);
  assert.notEqual(current(bgUrl), initial);
});

for (const source of ["local", "bing", "beauty"]) {
  test(`${source}: fixed mode stops rotation and manual changes reset the deadline`, async (t) => {
    if (source !== "local") localStorage.setItem(`use-${source}-api`, "true");
    cleanup = controller.initBackgroundController();
    await settle();
    t.mock.timers.tick(240_000);
    await controller.refreshBackground();
    const manual = current(bgUrl);
    t.mock.timers.tick(60_000);
    await settle();
    assert.equal(current(bgUrl), manual);
    t.mock.timers.tick(240_000);
    await settle();
    assert.notEqual(current(bgUrl), manual);
    controller.selectBackgroundMode("fixed");
    const fixed = current(bgUrl);
    t.mock.timers.tick(900_000);
    await settle();
    assert.equal(current(bgUrl), fixed);
  });
}

test("switching sources rejects a stale response and rotates the new source", async (t) => {
  cleanup = controller.initBackgroundController();
  let resolveFetch;
  pendingFetch = new Promise((resolve) => { resolveFetch = resolve; });
  controller.selectBackgroundSource("bing");
  assert.equal(current(controller.backgroundState).loading, true);
  controller.selectBackgroundSource("local");
  const localImage = current(bgUrl);
  const localTitle = current(bgTitle);
  resolveFetch({ ok: true, json: async () => ({ images: [{ urlbase: "/stale", title: "Stale" }] }) });
  await settle();
  assert.equal(current(bgUrl), localImage);
  assert.equal(current(bgTitle), localTitle);
  assert.equal(current(controller.backgroundState).source, "local");
  assert.equal(current(controller.backgroundState).loading, false);
  t.mock.timers.tick(300_000);
  assert.notEqual(current(bgUrl), localImage);
});

test("fixing a wallpaper while it loads keeps the displayed image and title", async (t) => {
  cleanup = controller.initBackgroundController();
  let resolveFetch;
  pendingFetch = new Promise((resolve) => { resolveFetch = resolve; });
  const previousImage = current(bgUrl);
  const previousTitle = current(bgTitle);
  controller.selectBackgroundSource("bing");
  controller.selectBackgroundMode("fixed");
  resolveFetch({ ok: true, json: async () => ({ images: [{ urlbase: "/late", title: "Late" }] }) });
  await settle();
  t.mock.timers.tick(600_000);
  await settle();
  assert.equal(current(bgUrl), previousImage);
  assert.equal(current(bgTitle), previousTitle);
});

test("rotation interval is saved, restored and uses a fresh deadline", async (t) => {
  cleanup = controller.initBackgroundController();
  t.mock.timers.tick(240_000);
  const initial = current(bgUrl);
  controller.setRotationMinutes(10);
  assert.equal(localStorage.getItem("bg-rotation-minutes"), "10");
  t.mock.timers.tick(599_999);
  assert.equal(current(bgUrl), initial);
  t.mock.timers.tick(1);
  assert.notEqual(current(bgUrl), initial);
  cleanup();
  cleanup = controller.initBackgroundController();
  assert.equal(current(controller.backgroundState).intervalMinutes, 10);
  controller.setRotationMinutes(-1);
  assert.equal(current(controller.backgroundState).intervalMinutes, 10);
});

test("failed downloads keep the selected source and retry on the next interval", async (t) => {
  localStorage.setItem("use-beauty-api", "true");
  failImages = true;
  t.mock.method(console, "warn", () => {});
  cleanup = controller.initBackgroundController();
  await settle();
  assert.equal(current(controller.backgroundState).source, "beauty");
  assert.equal(current(bgUrl), "/assets/background/bg2.jpg");
  assert.match(current(controller.backgroundState).error, /下一輪/);
  failImages = false;
  t.mock.timers.tick(300_000);
  await settle();
  assert.match(current(bgUrl), /portraits.test/);
  assert.equal(current(controller.backgroundState).error, "");
});

test("resuming a suspended tab catches up once and cleanup removes the timer", async (t) => {
  cleanup = controller.initBackgroundController();
  const initial = current(bgUrl);
  t.mock.timers.setTime(Date.now() + 1_200_000);
  document.dispatchEvent(new Event("visibilitychange"));
  assert.notEqual(current(bgUrl), initial);
  const resumed = current(bgUrl);
  document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(current(bgUrl), resumed);
  cleanup();
  cleanup = undefined;
  t.mock.timers.tick(600_000);
  assert.equal(current(bgUrl), resumed);
});

test("fixed local station sync and shared wallpapers work with settings closed", () => {
  localStorage.setItem("bg-mode", "fixed");
  cleanup = controller.initBackgroundController();
  window.dispatchEvent(new CustomEvent("stationChange", { detail: { id: "cafe" } }));
  assert.equal(current(bgUrl), "/assets/background/bg1.jpg");
  window.dispatchEvent(new CustomEvent("changeBg", { detail: 8 }));
  assert.equal(current(bgUrl), "/assets/background/bg8.jpg");
  assert.equal(current(controller.backgroundState).mode, "fixed");
  assert.equal(current(controller.backgroundState).syncWithStation, true);
});

test("preset and numeric share events preserve rotation and station-sync preferences", (t) => {
  cleanup = controller.initBackgroundController();
  window.dispatchEvent(new CustomEvent("changeBg", { detail: 8 }));
  assert.equal(current(bgUrl), "/assets/background/bg8.jpg");
  assert.equal(current(controller.backgroundState).mode, "random");
  assert.equal(current(controller.backgroundState).syncWithStation, true);
  assert.equal(localStorage.getItem("bg-mode"), "random");
  assert.equal(localStorage.getItem("bg-sync-station"), "true");
  t.mock.timers.tick(300_000);
  assert.notEqual(current(bgUrl), "/assets/background/bg8.jpg");
});

for (const source of ["bing", "beauty"]) {
  test(`${source}: invalid fixed cache is replaced automatically without enabling rotation`, async (t) => {
    localStorage.setItem("bg-mode", "fixed");
    localStorage.setItem(`use-${source}-api`, "true");
    const cached = `https://expired.test/${source}.jpg`;
    localStorage.setItem(`${source}-bg-url`, cached);
    failedUrls.add(cached);
    cleanup = controller.initBackgroundController();
    await settle();
    assert.notEqual(current(bgUrl), cached);
    assert.notEqual(current(bgUrl), "/assets/background/bg2.jpg");
    assert.equal(current(controller.backgroundState).source, source);
    assert.equal(current(controller.backgroundState).mode, "fixed");
    assert.equal(localStorage.getItem(`${source}-bg-url`), current(bgUrl));
    assert.equal(current(controller.backgroundState).loading, false);
    const freshImage = current(bgUrl);
    const requestCount = requests.length;
    t.mock.timers.tick(900_000);
    await settle();
    assert.equal(current(bgUrl), freshImage);
    assert.equal(requests.length, requestCount);
  });
}

test("fixed valid cache is verified and retained without refetching", async () => {
  localStorage.setItem("bg-mode", "fixed");
  localStorage.setItem("use-beauty-api", "true");
  localStorage.setItem("beauty-bg-url", "https://cached.test/portrait.jpg");
  cleanup = controller.initBackgroundController();
  await settle();
  assert.equal(current(bgUrl), "https://cached.test/portrait.jpg");
  assert.equal(requests.length, 0);
});

test("late fixed-cache validation cannot overwrite a newly selected source", async () => {
  localStorage.setItem("bg-mode", "fixed");
  localStorage.setItem("use-beauty-api", "true");
  const cached = "https://cached.test/slow-portrait.jpg";
  localStorage.setItem("beauty-bg-url", cached);
  pendingImages.set(cached, null);
  cleanup = controller.initBackgroundController();
  assert.equal(current(controller.backgroundState).loading, true);
  controller.selectBackgroundSource("local");
  const local = current(bgUrl);
  pendingImages.get(cached)();
  await settle();
  assert.equal(current(bgUrl), local);
  assert.equal(current(controller.backgroundState).source, "local");
  assert.equal(current(controller.backgroundState).loading, false);
});

test("slow fixed-cache loading preserves the saved image instead of fetching a replacement", async (t) => {
  localStorage.setItem("bg-mode", "fixed");
  localStorage.setItem("use-beauty-api", "true");
  const cached = "https://cached.test/slow-portrait.jpg";
  localStorage.setItem("beauty-bg-url", cached);
  pendingImages.set(cached, null);
  cleanup = controller.initBackgroundController();
  t.mock.timers.tick(5000);
  await settle();
  assert.equal(localStorage.getItem("beauty-bg-url"), cached);
  assert.equal(current(controller.backgroundState).mode, "fixed");
  assert.equal(current(controller.backgroundState).loading, false);
  assert.match(current(controller.backgroundState).error, /載入較慢/);
  assert.equal(requests.length, 0);
  pendingImages.get(cached)();
  await settle();
  assert.equal(requests.length, 0);
});

test("legacy Bing random preference migrates to the unified mode", async () => {
  localStorage.removeItem("bg-mode");
  localStorage.setItem("use-bing-api", "true");
  localStorage.setItem("use-bing-random", "true");
  cleanup = controller.initBackgroundController();
  await settle();
  assert.equal(current(controller.backgroundState).mode, "random");
  assert.equal(localStorage.getItem("bg-mode"), "random");
});
