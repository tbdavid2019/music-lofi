<script lang="ts">
  import { CloudLightning } from "@lucide/svelte";
  import { onDestroy, onMount } from "svelte";
  import { isLightningFlashingStore } from "../../../stores/ambientVisualStore";
  import { assetUrl, hasOpenModal, isEditableTarget } from "../../../utils/storage";

  export let volume: number;

  let storm: HTMLAudioElement | null = null;
  let isStorming = false;
  let flashTimer: ReturnType<typeof setTimeout> | null = null;
  let flashEndTimer: ReturnType<typeof setTimeout> | null = null;

  function clampVol(v: number): number {
    return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.5;
  }

  function getStormAudio() {
    if (!storm && typeof window !== "undefined") {
      storm = new Audio(assetUrl("assets/engine/effects/thunder.mp3"));
      storm.loop = true;
    }
    return storm;
  }

  $: if (storm) {
    storm.volume = clampVol(volume);
  }

  function scheduleNextFlash() {
    if (!isStorming) return;
    const delay = Math.random() * 8000 + 6000;
    flashTimer = setTimeout(() => {
      if (!isStorming) return;
      isLightningFlashingStore.set(true);
      flashEndTimer = setTimeout(() => {
        isLightningFlashingStore.set(false);
        scheduleNextFlash();
      }, 650);
    }, delay);
  }

  function clearFlashTimers() {
    if (flashTimer) clearTimeout(flashTimer);
    if (flashEndTimer) clearTimeout(flashEndTimer);
    flashTimer = null;
    flashEndTimer = null;
    isLightningFlashingStore.set(false);
  }

  function toggleStorm() {
    const a = getStormAudio();
    if (isStorming) {
      isStorming = false;
      a?.pause();
      clearFlashTimers();
      return;
    }
    if (!a) return;
    a.volume = clampVol(volume);
    isStorming = true;
    a.play()
      .then(() => {
        if (isStorming) scheduleNextFlash();
      })
      .catch((e) => {
        console.warn("Thunder audio play error:", e);
        isStorming = false;
        clearFlashTimers();
        window.dispatchEvent(
          new CustomEvent("lofi:showToast", { detail: "雷雨音效暫時無法播放，請再試一次。" })
        );
      });
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    if (isEditableTarget(e.target) || hasOpenModal()) return;
    if (e.key === "t" || e.key === "T" || e.key === "s" || e.key === "S") {
      toggleStorm();
    }
  }

  onMount(() => {
    window.addEventListener("keydown", handleKeydown);
  });

  onDestroy(() => {
    if (typeof window !== "undefined") {
      window.removeEventListener("keydown", handleKeydown);
    }
    clearFlashTimers();
    if (storm) {
      storm.pause();
      storm = null;
    }
  });
</script>

<div class="thunder-wrap">
  <button
    type="button"
    class="effect-btn"
    class:active={isStorming}
    on:click={toggleStorm}
    title="雷雨聲 (T / S)"
    aria-label="雷雨聲"
    aria-pressed={isStorming}
  >
    <CloudLightning size={20} color={isStorming ? "black" : "white"} />
  </button>
</div>

<style>
  .thunder-wrap {
    position: relative;
    display: inline-flex;
    align-items: center;
  }

  .effect-btn {
    color: white;
    border-radius: 50%;
    aspect-ratio: 1/1;
    width: 36px;
    height: 36px;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: transparent;
    border: none;
    cursor: pointer;
    transition: background-color 0.2s ease, transform 0.15s ease;
  }

  .effect-btn:hover {
    background-color: rgba(255, 255, 255, 0.12);
  }

  .effect-btn.active {
    background-color: white;
  }

  .effect-btn:focus-visible {
    outline: 2px solid #38bdf8;
    outline-offset: 2px;
  }
</style>
