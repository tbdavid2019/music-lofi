<script lang="ts">
  import PlayButton from "./lib/PlayButton.svelte";
  import TrackList from "./lib/components/TrackList/index.svelte";
  import Controls from "./lib/components/Controls/index.svelte";
  import ClockWidget from "./lib/components/Clock/ClockWidget.svelte";
  import TopBar from "./lib/components/TopBar/TopBar.svelte";
  import Info from "./lib/components/InfoBox/Info.svelte";
  import Config from "./lib/Config.svelte";
  import RainAnimation from "./lib/components/Controls/Rain/RainAnimation.svelte";
  import PWAInstallPrompt from "./lib/components/PWA/PWAInstallPrompt.svelte";
  import { initPWA } from "./lib/stores/pwaStore";
  import { bgUrl } from "./lib/stores/bgStore";
  import { initBackgroundController } from "./lib/stores/backgroundController";
  import { radioStore, STATIONS, setMainVolume } from "./lib/stores/radioStore";
  import { isRainingStore, isLightningFlashingStore } from "./lib/stores/ambientVisualStore";
  import { isIdleStore, initIdleDetector } from "./lib/stores/idleStore";
  import { parseShareUrl } from "./lib/utils/shareUtils";
  import { assetUrl, safeSetItem } from "./lib/utils/storage";
  import { Sparkles, X } from "@lucide/svelte";
  import { onMount, onDestroy, tick } from "svelte";

  const FALLBACK_BG = assetUrl("assets/background/bg2.jpg");

  let isLoaded = false;
  let imgElement: HTMLImageElement | null = null;
  let shareGreeting: string | null = null;
  let toastTimeout: ReturnType<typeof setTimeout> | null = null;
  let cleanupIdle: (() => void) | null = null;
  let cleanupPWA: (() => void) | null = null;

  $: if (typeof document !== "undefined") {
    if ($isIdleStore) {
      document.body.classList.add("is-ambient-idle");
    } else {
      document.body.classList.remove("is-ambient-idle");
    }
  }

  function triggerToast(msg: string, duration = 4000) {
    shareGreeting = msg;
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      shareGreeting = null;
    }, duration);
  }

  const onImageLoad = () => {
    isLoaded = true;
  };

  const onImageError = () => {
    console.warn(`[App] Background image failed to load, falling back to ${FALLBACK_BG}`);
    if ($bgUrl !== FALLBACK_BG) {
      bgUrl.set(FALLBACK_BG);
    } else {
      isLoaded = true;
    }
  };

  function checkImageComplete() {
    if (imgElement && imgElement.complete && imgElement.naturalWidth > 0) {
      isLoaded = true;
    }
  }

  $: if ($bgUrl) {
    isLoaded = false;
    tick().then(checkImageComplete);
  }

  onMount(() => {
    checkImageComplete();
    cleanupIdle = initIdleDetector();
    cleanupPWA = initPWA();

    // Apply deep-link share state before initializing backgroundController to avoid double fetches
    const shared = parseShareUrl();
    if (shared) {
      if (shared.stationId) {
        radioStore.update((s) => ({ ...s, currentStationId: shared.stationId }));
        safeSetItem("LofiEngine_Station", shared.stationId);
      }

      if (shared.bg !== undefined) {
        if (typeof shared.bg === "number") {
          safeSetItem("bg-id", shared.bg.toString());
          safeSetItem("activeBg", shared.bg.toString());
          safeSetItem("use-bing-api", "false");
          safeSetItem("use-beauty-api", "false");
        } else if (shared.bg === "bing") {
          safeSetItem("use-bing-api", "true");
          safeSetItem("use-beauty-api", "false");
          safeSetItem("bg-mode", "random");
        } else if (shared.bg === "beauty") {
          safeSetItem("use-beauty-api", "true");
          safeSetItem("use-bing-api", "false");
          safeSetItem("bg-mode", "random");
        }
      }

      if (shared.volumes) {
        try {
          safeSetItem("Volumes", JSON.stringify(shared.volumes));
          window.dispatchEvent(new CustomEvent("volumesUpdated", { detail: shared.volumes }));
          if (typeof shared.volumes.main_track === "number") {
            setMainVolume(shared.volumes.main_track);
          }
        } catch (err) {
          console.warn("[App] Failed to apply shared volumes:", err);
        }
      }

      triggerToast("已套用專屬分享空間，點擊下方播放鍵立即聆聽。", 9000);
    }

    const cleanupBackground = initBackgroundController();

    if (shared?.stationId) {
      const station = STATIONS.find((s) => s.id === shared.stationId);
      if (station && shared.bg === undefined) {
        window.dispatchEvent(new CustomEvent("stationChange", { detail: station }));
      }
    }
    if (typeof shared?.bg === "number") {
      window.dispatchEvent(new CustomEvent("changeBg", { detail: shared.bg }));
    }

    const onShowToast = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      if (detail) triggerToast(detail, 4000);
    };
    window.addEventListener("lofi:showToast", onShowToast);

    return () => {
      cleanupBackground();
      window.removeEventListener("lofi:showToast", onShowToast);
    };
  });

  onDestroy(() => {
    if (cleanupIdle) cleanupIdle();
    if (cleanupPWA) cleanupPWA();
    if (toastTimeout) clearTimeout(toastTimeout);
    if (typeof document !== "undefined") {
      document.body.classList.remove("is-ambient-idle");
    }
  });
</script>

<main id="bg" class="container">
  {#if $bgUrl}
    <div class="bg-container" class:is-loaded={isLoaded}>
      <img
        bind:this={imgElement}
        src={$bgUrl}
        alt=""
        aria-hidden="true"
        on:load={onImageLoad}
        on:error={onImageError}
        class="bg-image"
      />
    </div>
  {/if}

  <!-- Full-screen Ambient Visual Overlays -->
  <RainAnimation isRaining={$isRainingStore} />
  {#if $isLightningFlashingStore}
    <div class="lightning-flash-overlay" aria-hidden="true"></div>
  {/if}

  <Config />
  <TopBar />

  <!-- Shared Link Welcome Banner -->
  {#if shareGreeting}
    <div class="share-welcome-banner" role="status">
      <div class="welcome-text-wrap">
        <Sparkles size={16} class="welcome-sparkle" />
        <span>{shareGreeting}</span>
      </div>
      <button
        type="button"
        class="btn-dismiss-welcome"
        on:click={() => (shareGreeting = null)}
        aria-label="關閉提示"
      >
        <X size={15} />
      </button>
    </div>
  {/if}

  <section class="content" class:is-ambient-idle={$isIdleStore}>
    <div class="content-left">
      <TrackList />
    </div>

    <div class="top-dock-cluster">
      <ClockWidget />
      <Controls />
    </div>
  </section>

  <PlayButton />
  <PWAInstallPrompt />
  <Info />
</main>

<style>
  .container {
    max-width: 100vw;
    max-height: 100vh;
    max-height: 100dvh;
    height: 100vh;
    height: 100dvh;
    position: relative;
    overflow: hidden;
    background-color: black;
  }

  .bg-container {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: 0;
    opacity: 0;
    transition: opacity 1.5s ease-in-out;
    pointer-events: none;
  }

  .bg-image {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center;
    transform: scale(1.1);
    transition: transform 10s ease-out;
  }

  .bg-container.is-loaded {
    opacity: 1;
  }

  .bg-container.is-loaded .bg-image {
    transform: scale(1);
  }

  .content {
    padding: 24px;
    padding-top: max(30px, env(safe-area-inset-top));
    height: 100vh;
    height: 100dvh;
    display: flex;
    flex-direction: row;
    justify-content: space-between;
    align-items: flex-start;
    position: relative;
    pointer-events: none;
    box-sizing: border-box;
  }

  :global(.content > *) {
    pointer-events: auto;
  }

  .content-left {
    display: flex;
    flex-direction: column;
    position: relative;
    z-index: 30;
    pointer-events: auto;
    transition: opacity 0.5s cubic-bezier(0.16, 1, 0.3, 1), transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .top-dock-cluster {
    display: flex;
    align-items: flex-start;
    justify-content: flex-end;
    gap: 10px;
    position: relative;
    z-index: 60;
    pointer-events: auto;
  }

  /* Ambient TV Screen Saver / Inactivity Mode (7.5s) */
  .content.is-ambient-idle .content-left,
  .content.is-ambient-idle :global(.tracklist-container),
  .content.is-ambient-idle :global(.quick-ambience-bar),
  .content.is-ambient-idle :global(.track-list),
  .content.is-ambient-idle :global(.controls) {
    opacity: 0;
    pointer-events: none;
    transform: translateY(-8px);
    transition: opacity 0.8s cubic-bezier(0.16, 1, 0.3, 1), transform 0.8s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .content :global(.controls) {
    transition: opacity 0.4s ease, transform 0.4s ease;
  }

  /* Single soft ambient flash to reduce photosensitive risk */
  .lightning-flash-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background-color: rgba(255, 255, 255, 0.16);
    pointer-events: none;
    z-index: 15;
    animation: lightning-pulse 0.65s ease-out;
  }

  @keyframes lightning-pulse {
    0% {
      opacity: 0;
    }
    18% {
      opacity: 0.7;
    }
    100% {
      opacity: 0;
    }
  }

  /* Share Welcome Banner */
  .share-welcome-banner {
    position: fixed;
    top: max(64px, calc(env(safe-area-inset-top) + 56px));
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 8px 14px 8px 18px;
    background: rgba(14, 18, 28, 0.92);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border: 1px solid rgba(168, 85, 247, 0.45);
    border-radius: 9999px;
    box-shadow: 0 12px 36px rgba(0, 0, 0, 0.6);
    color: #f1f5f9;
    font-size: 0.86rem;
    font-weight: 500;
    z-index: 95;
    animation: bannerPop 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    max-width: min(580px, calc(100vw - 32px));
  }

  .welcome-text-wrap {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  :global(.welcome-sparkle) {
    color: #c084fc;
    flex-shrink: 0;
  }

  .btn-dismiss-welcome {
    background: rgba(255, 255, 255, 0.12);
    border: none;
    border-radius: 50%;
    width: 28px;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #e2e8f0;
    cursor: pointer;
    flex-shrink: 0;
    transition: background-color 0.2s ease, color 0.2s ease;
  }

  .btn-dismiss-welcome:hover {
    background: rgba(255, 255, 255, 0.22);
    color: #ffffff;
  }

  @keyframes bannerPop {
    from {
      opacity: 0;
      transform: translate(-50%, -10px) scale(0.95);
    }
    to {
      opacity: 1;
      transform: translate(-50%, 0) scale(1);
    }
  }

  @media (max-width: 640px) {
    .content {
      padding: 14px;
      padding-top: max(14px, env(safe-area-inset-top));
    }

    .top-dock-cluster {
      position: absolute;
      top: max(14px, env(safe-area-inset-top));
      right: 14px;
      gap: 6px;
    }

    .share-welcome-banner {
      top: max(62px, calc(env(safe-area-inset-top) + 52px));
      font-size: 0.78rem;
      padding: 8px 12px;
      border-radius: 14px;
    }

    .btn-dismiss-welcome {
      width: 34px;
      height: 34px;
    }
  }
</style>
