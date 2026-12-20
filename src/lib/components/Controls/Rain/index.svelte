<script lang="ts">
  import { CloudRain, Loader2 } from "@lucide/svelte";
  import { onDestroy, onMount } from "svelte";
  import { isRainingStore } from "../../../stores/ambientVisualStore";
  import { assetUrl, hasOpenModal, isEditableTarget } from "../../../utils/storage";

  export let volume: number;

  const CROSSFADE_MS = 3000;
  const FADE_OUT_MS = 700;
  const RAIN_URL = assetUrl("assets/engine/effects/rain.mp3");

  let audioA: HTMLAudioElement | null = null;
  let audioB: HTMLAudioElement | null = null;
  let activeSlot: "A" | "B" = "A";
  let isRaining = false;
  let isLoading = false;
  let crossfadeTimer: ReturnType<typeof setTimeout> | null = null;
  let fadeInterval: ReturnType<typeof setInterval> | null = null;
  let stopTimeout: ReturnType<typeof setTimeout> | null = null;
  let opSeq = 0;

  function clampVol(v: number): number {
    return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.5;
  }

  function clearTimers() {
    if (crossfadeTimer) {
      clearTimeout(crossfadeTimer);
      crossfadeTimer = null;
    }
    if (fadeInterval) {
      clearInterval(fadeInterval);
      fadeInterval = null;
    }
    if (stopTimeout) {
      clearTimeout(stopTimeout);
      stopTimeout = null;
    }
  }

  function createAudio(): HTMLAudioElement {
    const el = new Audio(RAIN_URL);
    el.preload = "auto";
    el.loop = false;
    el.volume = 0;
    return el;
  }

  function ensureElements() {
    if (typeof window === "undefined") return;
    if (!audioA) audioA = createAudio();
    if (!audioB) audioB = createAudio();
  }

  function scheduleCrossfade(current: HTMLAudioElement, seq: number) {
    const duration = current.duration;
    if (!Number.isFinite(duration) || duration <= CROSSFADE_MS / 1000 + 1) {
      // Fallback to native looping when duration isn't available yet
      current.loop = true;
      return;
    }
    current.loop = false;
    const waitMs = Math.max(500, (duration - current.currentTime) * 1000 - CROSSFADE_MS);
    if (crossfadeTimer) clearTimeout(crossfadeTimer);
    crossfadeTimer = setTimeout(() => {
      if (seq !== opSeq || !isRaining) return;
      performCrossfade(seq);
    }, waitMs);
  }

  function performCrossfade(seq: number) {
    if (!audioA || !audioB) return;
    const incoming = activeSlot === "A" ? audioB : audioA;
    const outgoing = activeSlot === "A" ? audioA : audioB;
    activeSlot = activeSlot === "A" ? "B" : "A";

    incoming.currentTime = 0;
    incoming.volume = 0;
    incoming.play().catch((err) => {
      console.warn("[Rain] Crossfade play failed:", err);
      if (seq === opSeq) {
        outgoing.loop = true;
      }
    });

    const steps = 20;
    const stepMs = CROSSFADE_MS / steps;
    let step = 0;
    if (fadeInterval) clearInterval(fadeInterval);
    fadeInterval = setInterval(() => {
      if (seq !== opSeq || !isRaining) {
        if (fadeInterval) clearInterval(fadeInterval);
        fadeInterval = null;
        return;
      }
      step++;
      const progress = Math.min(1, step / steps);
      const targetVol = clampVol(volume);
      incoming.volume = targetVol * progress;
      outgoing.volume = targetVol * (1 - progress);
      if (progress >= 1) {
        if (fadeInterval) clearInterval(fadeInterval);
        fadeInterval = null;
        outgoing.pause();
        outgoing.currentTime = 0;
        scheduleCrossfade(incoming, seq);
      }
    }, stepMs);
  }

  async function startRain() {
    ensureElements();
    if (!audioA || !audioB) return;

    const seq = ++opSeq;
    clearTimers();
    activeSlot = "A";
    isLoading = true;

    const targetVol = clampVol(volume);
    audioA.currentTime = 0;
    audioA.volume = targetVol;
    audioB.pause();
    audioB.currentTime = 0;
    audioB.volume = 0;

    try {
      await audioA.play();
      if (seq !== opSeq) {
        audioA.pause();
        return;
      }
      isRaining = true;
      isRainingStore.set(true);
      if (Number.isFinite(audioA.duration) && audioA.duration > 0) {
        scheduleCrossfade(audioA, seq);
      } else {
        audioA.loop = true;
        audioA.addEventListener(
          "loadedmetadata",
          () => {
            if (seq === opSeq && isRaining && audioA) {
              scheduleCrossfade(audioA, seq);
            }
          },
          { once: true }
        );
      }
    } catch (err) {
      console.warn("[Rain] Audio play error:", err);
      if (seq === opSeq) {
        isRaining = false;
        isRainingStore.set(false);
        window.dispatchEvent(
          new CustomEvent("lofi:showToast", {
            detail: "雨聲音效暫時無法播放，請再試一次。",
          })
        );
      }
    } finally {
      if (seq === opSeq) isLoading = false;
    }
  }

  function stopRain() {
    const seq = ++opSeq;
    clearTimers();
    isRaining = false;
    isLoading = false;
    isRainingStore.set(false);

    const a = audioA;
    const b = audioB;
    const startA = a ? a.volume : 0;
    const startB = b ? b.volume : 0;
    const steps = 14;
    const stepMs = FADE_OUT_MS / steps;
    let step = 0;

    fadeInterval = setInterval(() => {
      if (seq !== opSeq) {
        if (fadeInterval) clearInterval(fadeInterval);
        fadeInterval = null;
        return;
      }
      step++;
      const factor = Math.max(0, 1 - step / steps);
      if (a) a.volume = startA * factor;
      if (b) b.volume = startB * factor;
      if (step >= steps) {
        if (fadeInterval) clearInterval(fadeInterval);
        fadeInterval = null;
      }
    }, stepMs);

    stopTimeout = setTimeout(() => {
      if (seq !== opSeq) return;
      a?.pause();
      b?.pause();
      stopTimeout = null;
    }, FADE_OUT_MS + 60);
  }

  function toggleRain() {
    if (isLoading) return;
    if (isRaining) {
      stopRain();
    } else {
      startRain();
    }
  }

  const handleKeydown = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    if (isEditableTarget(e.target) || hasOpenModal()) return;
    if (
      e.key === "a" ||
      e.key === "A" ||
      e.key === "q" ||
      e.key === "Q" ||
      e.key === "r" ||
      e.key === "R"
    ) {
      toggleRain();
    }
  };

  onMount(() => {
    window.addEventListener("keydown", handleKeydown);
  });

  onDestroy(() => {
    opSeq++;
    clearTimers();
    if (typeof window !== "undefined") {
      window.removeEventListener("keydown", handleKeydown);
    }
    isRainingStore.set(false);
    audioA?.pause();
    audioB?.pause();
    audioA = null;
    audioB = null;
  });

  $: if (isRaining && !fadeInterval) {
    const active = activeSlot === "A" ? audioA : audioB;
    if (active) active.volume = clampVol(volume);
  }
</script>

<div>
  <button
    type="button"
    class="effect-btn"
    class:active={isRaining}
    on:click={toggleRain}
    title="雨聲 (R / Q / A)"
    aria-label="雨聲"
    aria-pressed={isRaining}
  >
    {#if isLoading}
      <span class="spin-icon"><Loader2 size={18} color="white" /></span>
    {:else}
      <CloudRain size={20} color={isRaining ? "black" : "white"} />
    {/if}
  </button>
</div>

<style>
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
  .spin-icon {
    display: inline-flex;
    animation: rain-spin 1s linear infinite;
  }
  @keyframes rain-spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
</style>
