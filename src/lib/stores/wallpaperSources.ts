export interface Wallpaper {
  url: string;
  title: string;
}

// Detect mobile screen or user agent
export function isMobileDevice(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.innerWidth <= 600 ||
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
  );
}

// Helper for JSON fetching with abort timeout covering both headers and body
async function fetchJsonWithTimeout(url: string, timeoutMs = 3500): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function isSafeHttpsUrl(raw: unknown): raw is string {
  if (typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Keep slow connections distinct from broken images when restoring a fixed wallpaper.
export function probeImage(url: string, timeoutMs = 5000): Promise<"loaded" | "error" | "timeout"> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve("loaded");
      return;
    }
    const img = new Image();
    let settled = false;
    const cleanup = () => {
      img.onload = null;
      img.onerror = null;
    };
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanup();
        img.src = "";
        resolve("timeout");
      }
    }, timeoutMs);

    img.onload = () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        cleanup();
        resolve("loaded");
      }
    };
    img.onerror = () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        cleanup();
        resolve("error");
      }
    };
    img.src = url;
  });
}

async function preloadImage(url: string, timeoutMs = 5000): Promise<boolean> {
  return await probeImage(url, timeoutMs) === "loaded";
}

// Tier 3 Verified Official Microsoft Bing URLs
const BING_VERIFIED_POOL = [
  "https://www.bing.com/th?id=OHR.YellowstoneWolves_ZH-CN6767268961_1920x1080.jpg",
  "https://www.bing.com/th?id=OHR.WroclawPoland_ZH-CN6042428292_1920x1080.jpg",
  "https://www.bing.com/th?id=OHR.AmmoniteFossils_ZH-CN5825251327_1920x1080.jpg",
  "https://www.bing.com/th?id=OHR.PlitviceAutumn_ZH-CN5646237897_1920x1080.jpg",
  "https://www.bing.com/th?id=OHR.MumblesSwansea2026_ZH-CN5419531039_1920x1080.jpg",
  "https://www.bing.com/th?id=OHR.BabcockSP_ZH-CN5266848536_1920x1080.jpg",
  "https://www.bing.com/th?id=OHR.CormorantsFlight_ZH-CN0770863330_1920x1080.jpg",
  "https://www.bing.com/th?id=OHR.IlesSanguinaires_ZH-CN3149346035_1920x1080.jpg",
];

// Tier 2 Verified High-Res Beauty & Portrait Pool
const BEAUTY_VERIFIED_POOL = [
  "https://img.btstu.cn/api/images/5bc030557e11c.jpg",
  "https://img.btstu.cn/api/images/5b440db8bf666.jpg",
  "https://img.btstu.cn/api/images/5a2244b0c55dc.jpg",
  "https://img.btstu.cn/api/images/5a5881fb44d96.jpg",
  "https://img.btstu.cn/api/images/5a3386b9b9114.jpg",
  "https://img.btstu.cn/api/images/5ac2df781cd85.jpg",
  "https://img.btstu.cn/api/images/5a124521cfcc7.jpg",
  "https://img.btstu.cn/api/images/59f98735f31d3.jpg",
  "https://img.btstu.cn/api/images/5a127adb10350.jpg",
  "https://img.btstu.cn/api/images/5a0eaa582d054.jpg",
  "https://img.btstu.cn/api/images/5a0a954e7ebe9.jpg",
  "https://img.btstu.cn/api/images/5a0abc8dd712f.jpg",
  "https://img.btstu.cn/api/images/5a4ca29a88354.jpg",
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1920&q=85",
  "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1920&q=85",
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=1920&q=85",
  "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=1920&q=85",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=1920&q=85",
];

// 3-Tier Bing Wallpaper Fetcher
export async function fetchBingWallpaper(random: boolean, currentUrl: string): Promise<Wallpaper | null> {
  const isMobile = isMobileDevice();

  // Tier 1: Same-Origin Official Microsoft Bing API /api/bing-official
  try {
    const idx = random && Math.random() < 0.5 ? 7 : 0;
    const tier1Url = `/api/bing-official?format=js&idx=${idx}&n=8&mkt=zh-CN`;
    const data = await fetchJsonWithTimeout(tier1Url, 3500);
    if (data && Array.isArray(data.images) && data.images.length > 0) {
      let candidates = data.images;
      if (random && candidates.length > 1) {
        const diff = candidates.filter((item: any) => {
          const u1 = item.urlbase
            ? `https://www.bing.com${item.urlbase}_${isMobile ? "1080x1920" : "1920x1080"}.jpg`
            : `https://www.bing.com${item.url}`;
          return u1 !== currentUrl;
        });
        if (diff.length > 0) candidates = diff;
      }

      const picked = !random ? candidates[0] : candidates[Math.floor(Math.random() * candidates.length)];
      const cdnUrl = picked.urlbase
        ? `https://www.bing.com${picked.urlbase}_${isMobile ? "1080x1920" : "1920x1080"}.jpg`
        : `https://www.bing.com${picked.url}`;

      if ((!random || cdnUrl !== currentUrl) && await preloadImage(cdnUrl)) {
        return { url: cdnUrl, title: picked.copyright || picked.title || "Bing 官方風光" };
      }
    }
  } catch (err) {
    console.warn("[Background] Bing Tier 1 fetch error:", err);
  }

  // Tier 2: Direct CORS JSON APIs bing.biturl.top & peapix.com
  try {
    const biturl = `https://bing.biturl.top/?resolution=1920&format=json&index=${random ? "random" : "0"}&mkt=zh-CN`;
    const bData = await fetchJsonWithTimeout(biturl, 3500);
    if (bData && isSafeHttpsUrl(bData.url) && (!random || bData.url !== currentUrl)) {
      if (await preloadImage(bData.url)) {
        return { url: bData.url, title: bData.copyright || "Bing 官方風光" };
      }
    }
  } catch (err) {
    console.warn("[Background] Bing Tier 2 (biturl) fetch error:", err);
  }

  try {
    const peapixUrl = `https://peapix.com/bing/feed?country=cn`;
    const pData = await fetchJsonWithTimeout(peapixUrl, 3500);
    if (pData && Array.isArray(pData) && pData.length > 0) {
      let candidates = pData;
      if (random && candidates.length > 1) {
        const diff = candidates.filter(
          (item: any) => item.imageUrl !== currentUrl && item.fullUrl !== currentUrl
        );
        if (diff.length > 0) candidates = diff;
      }
      const picked = !random ? candidates[0] : candidates[Math.floor(Math.random() * candidates.length)];
      const imgUrl = picked?.imageUrl || picked?.fullUrl;
      if (isSafeHttpsUrl(imgUrl) && (!random || imgUrl !== currentUrl) && (await preloadImage(imgUrl))) {
        return { url: imgUrl, title: picked.title || picked.copyright || "Bing 官方風光" };
      }
    }
  } catch (err) {
    console.warn("[Background] Bing Tier 2 (peapix) fetch error:", err);
  }

  // Tier 3: Verified Official Microsoft Fallback Pool
  let poolCandidates = [...BING_VERIFIED_POOL];
  if (random && poolCandidates.length > 1) {
    poolCandidates = poolCandidates.filter((u) => u !== currentUrl);
  }
  const chosen = !random
    ? poolCandidates[0]
    : poolCandidates[Math.floor(Math.random() * poolCandidates.length)];

  if (await preloadImage(chosen)) {
    return { url: chosen, title: "Bing 官方典藏風光" };
  }
  for (const cand of poolCandidates) {
    if (cand !== chosen && (await preloadImage(cand))) {
      return { url: cand, title: "Bing 官方典藏風光" };
    }
  }

  return null;
}

// 2-Tier Beauty Wallpaper Fetcher
export async function fetchBeautyWallpaper(currentUrl: string): Promise<Wallpaper | null> {

  // Tier 1: Live API
  const endpoints = [
    `/api/beauty-official?lx=meizi&format=json&_t=${Date.now()}`,
    `https://api.btstu.cn/sjbz/api.php?lx=meizi&format=json&_t=${Date.now()}`,
  ];

  for (const ep of endpoints) {
    try {
      const data = await fetchJsonWithTimeout(ep, 3500);
      if (data && data.imgurl) {
        let normalized = String(data.imgurl).trim();
        if (normalized.startsWith("http://")) {
          normalized = "https://" + normalized.slice(7);
        }
        if (isSafeHttpsUrl(normalized) && normalized !== currentUrl && (await preloadImage(normalized))) {
          return { url: normalized, title: "高解析真人藝術寫真" };
        }
      }
    } catch (err) {
      console.warn(`[Background] Beauty Tier 1 (${ep}) failed:`, err);
    }
  }

  // Tier 2: Verified High-Res Pool
  let candidates = BEAUTY_VERIFIED_POOL.filter((u) => u !== currentUrl);
  if (candidates.length === 0) candidates = BEAUTY_VERIFIED_POOL;

  const shuffled = shuffle(candidates);
  for (const cand of shuffled) {
    if (await preloadImage(cand)) {
      return { url: cand, title: "高解析真人藝術寫真" };
    }
  }

  return null;
}

