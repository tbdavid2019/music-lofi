import { get, writable } from "svelte/store";
import { bgUrl, bgTitle, LOCAL_BACKGROUNDS, getLocalBgPath, getLocalBgByStation, isLegacyBrokenUrl } from "./bgStore";
import { fetchBingWallpaper, fetchBeautyWallpaper, probeImage } from "./wallpaperSources";

export type BgSource = "bing" | "beauty" | "local";
export type BgMode = "fixed" | "random";
export const ROTATION_INTERVALS = [1, 5, 10, 15, 30] as const;
export const DEFAULT_ROTATION_MINUTES = 5;

const initialState = {
  source: "local" as BgSource,
  mode: "fixed" as BgMode,
  id: 2,
  syncWithStation: true,
  intervalMinutes: DEFAULT_ROTATION_MINUTES,
  loading: false,
  error: "",
};
export const backgroundState = writable({ ...initialState });
let timer: ReturnType<typeof setTimeout> | undefined;
let nextRotationAt = 0;
let requestSeq = 0;
let running = false;

function read(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

function write(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* Settings still work for this session. */ }
}

function remove(key: string) {
  try { localStorage.removeItem(key); } catch { /* Cache invalidation is best effort. */ }
}

function persistSettings() {
  const state = get(backgroundState);
  write("use-bing-api", String(state.source === "bing"));
  write("use-beauty-api", String(state.source === "beauty"));
  write("bg-mode", state.mode);
  write("use-bing-random", String(state.mode === "random"));
  write("bg-sync-station", String(state.syncWithStation));
  write("bg-rotation-minutes", String(state.intervalMinutes));
}

function clearRotation() {
  clearTimeout(timer);
  timer = undefined;
  nextRotationAt = 0;
}

function scheduleRotation() {
  clearRotation();
  const state = get(backgroundState);
  if (!running || state.mode !== "random" || state.loading) return;
  const delay = state.intervalMinutes * 60_000;
  nextRotationAt = Date.now() + delay;
  timer = setTimeout(() => { void refreshBackground(); }, delay);
}

function cancelPending() {
  requestSeq++;
  clearRotation();
  backgroundState.update((s) => ({ ...s, loading: false, error: "" }));
}

function applyLocal(id: number) {
  const meta = LOCAL_BACKGROUNDS.find((b) => b.id === id)!;
  backgroundState.update((s) => ({ ...s, id }));
  bgUrl.set(getLocalBgPath(id));
  bgTitle.set(`${meta.label} - ${meta.subtitle}`);
  write("bg-id", String(id));
  write("activeBg", String(id));
}

/** Shared by the timer and the manual action for all three sources. */
export async function refreshBackground() {
  cancelPending();
  const seq = requestSeq;
  const { source, mode, id } = get(backgroundState);
  if (source === "local") {
    const candidates = LOCAL_BACKGROUNDS.filter((b) => b.id !== id);
    applyLocal(candidates[Math.floor(Math.random() * candidates.length)].id);
    scheduleRotation();
    return;
  }

  backgroundState.update((s) => ({ ...s, loading: true }));
  try {
    const wallpaper = source === "bing"
      ? await fetchBingWallpaper(mode === "random", get(bgUrl))
      : await fetchBeautyWallpaper(get(bgUrl));
    if (seq !== requestSeq) return;
    if (wallpaper) {
      bgUrl.set(wallpaper.url);
      bgTitle.set(wallpaper.title);
      write(`${source}-bg-url`, wallpaper.url);
      write(`${source}-bg-title`, wallpaper.title);
      write(`${source}-fetch-date`, new Date().toDateString());
    } else {
      throw new Error("Wallpaper sources exhausted");
    }
  } catch (error) {
    if (seq !== requestSeq) return;
    console.warn("[Background] Keeping current image after refresh failed:", error);
    backgroundState.update((s) => ({ ...s, error: mode === "random"
      ? "圖片暫時載入失敗，目前圖片持續顯示，下一輪會自動重試。"
      : "圖片暫時載入失敗，目前圖片持續顯示，可點擊按鈕重試。" }));
  } finally {
    if (seq === requestSeq) {
      backgroundState.update((s) => ({ ...s, loading: false }));
      scheduleRotation();
    }
  }
}

async function restoreCachedBackground(source: "bing" | "beauty", cached: string) {
  const seq = requestSeq;
  backgroundState.update((s) => ({ ...s, loading: true }));
  const result = await probeImage(cached);
  if (seq !== requestSeq) return;
  backgroundState.update((s) => ({ ...s, loading: false }));
  if (result === "loaded") {
    bgUrl.set(cached);
    bgTitle.set(read(`${source}-bg-title`) || (source === "beauty" ? "高解析真人藝術寫真" : "Bing 官方風光"));
  } else if (result === "error") {
    remove(`${source}-bg-url`);
    remove(`${source}-bg-title`);
    void refreshBackground();
  } else {
    backgroundState.update((s) => ({ ...s, error: "圖片載入較慢，已保留原桌布快取，可稍後重新選取來源重試。" }));
  }
}

export function selectBackgroundSource(source: BgSource) {
  cancelPending();
  backgroundState.update((s) => ({ ...s, source }));
  persistSettings();
  const { mode, id } = get(backgroundState);
  if (mode === "random") {
    void refreshBackground();
  } else if (source === "local") {
    applyLocal(id);
  } else {
    const cached = read(`${source}-bg-url`);
    if (cached && !isLegacyBrokenUrl(cached)) {
      void restoreCachedBackground(source, cached);
    } else {
      void refreshBackground();
    }
  }
}

export function selectBackgroundMode(mode: BgMode) {
  if (mode === get(backgroundState).mode) return;
  cancelPending();
  backgroundState.update((s) => ({ ...s, mode }));
  persistSettings();
  if (mode === "random") void refreshBackground();
}

export function setRotationMinutes(minutes: number) {
  if (!ROTATION_INTERVALS.some((value) => value === minutes)) return;
  backgroundState.update((s) => ({ ...s, intervalMinutes: minutes }));
  persistSettings();
  scheduleRotation();
}

export function useLocalBackground(id: number) {
  cancelPending();
  backgroundState.update((s) => ({ ...s, source: "local" }));
  applyLocal(Math.min(10, Math.max(1, Math.floor(id || 1))));
  persistSettings();
  scheduleRotation();
}

export function toggleStationSync() {
  backgroundState.update((s) => ({ ...s, syncWithStation: !s.syncWithStation }));
  persistSettings();
  const state = get(backgroundState);
  if (state.syncWithStation && state.source === "local" && state.mode === "fixed") {
    useLocalBackground(getLocalBgByStation(read("LofiEngine_Station") || "lofi"));
  }
}

/** Owned by App, so closing settings never stops or resets rotation. */
export function initBackgroundController(): () => void {
  if (running || typeof window === "undefined") return () => {};
  running = true;
  const source: BgSource = read("use-bing-api") === "true" ? "bing"
    : read("use-beauty-api") === "true" ? "beauty" : "local";
  const savedMode = read("bg-mode");
  const mode: BgMode = savedMode === "fixed" || savedMode === "random" ? savedMode
    : source === "bing" ? (read("use-bing-random") === "false" ? "fixed" : "random")
    : source === "beauty" ? "random" : "fixed";
  const savedId = Number(read("bg-id"));
  const id = Number.isInteger(savedId) && savedId >= 1 && savedId <= 10
    ? savedId : getLocalBgByStation(read("LofiEngine_Station") || "lofi");
  const minutes = Number(read("bg-rotation-minutes"));
  backgroundState.set({ ...initialState, source, mode, id,
    syncWithStation: read("bg-sync-station") !== "false",
    intervalMinutes: ROTATION_INTERVALS.some((value) => value === minutes) ? minutes : DEFAULT_ROTATION_MINUTES,
  });
  persistSettings();

  const onStationChange = (event: Event) => {
    const state = get(backgroundState);
    const station = (event as CustomEvent<{ id?: string }>).detail;
    if (state.source === "local" && state.mode === "fixed" && state.syncWithStation && station?.id) {
      useLocalBackground(getLocalBgByStation(station.id));
    }
  };
  const onChangeBg = (event: Event) => {
    const bgId = Number((event as CustomEvent).detail);
    if (Number.isInteger(bgId) && bgId >= 1 && bgId <= 10) {
      useLocalBackground(bgId);
    }
  };
  const onBing = () => selectBackgroundSource("bing");
  const onBeauty = () => selectBackgroundSource("beauty");
  const onVisible = () => {
    // Catch up once after tab suspension; never replay missed intervals.
    if (document.visibilityState === "visible" && nextRotationAt && Date.now() >= nextRotationAt) {
      void refreshBackground();
    }
  };
  window.addEventListener("stationChange", onStationChange);
  window.addEventListener("changeBg", onChangeBg);
  window.addEventListener("refreshBingBg", onBing);
  window.addEventListener("refreshBeautyBg", onBeauty);
  document.addEventListener("visibilitychange", onVisible);

  if (source === "local") {
    const state = get(backgroundState);
    applyLocal(mode === "fixed" && state.syncWithStation
      ? getLocalBgByStation(read("LofiEngine_Station") || "lofi") : id);
    scheduleRotation();
  } else {
    selectBackgroundSource(source);
  }

  return () => {
    running = false;
    cancelPending();
    window.removeEventListener("stationChange", onStationChange);
    window.removeEventListener("changeBg", onChangeBg);
    window.removeEventListener("refreshBingBg", onBing);
    window.removeEventListener("refreshBeautyBg", onBeauty);
    document.removeEventListener("visibilitychange", onVisible);
  };
}
