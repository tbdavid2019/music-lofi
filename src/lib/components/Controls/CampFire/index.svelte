<script lang="ts">
  import { Flame } from "@lucide/svelte";
  import { onDestroy, onMount } from "svelte";
  import { assetUrl, hasOpenModal, isEditableTarget } from "../../../utils/storage";

  export let volume: number;

  let fire: HTMLAudioElement | null = null;
  let isFire = false;

  function clampVol(v: number): number {
    return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.5;
  }

  function getFireAudio() {
    if (!fire && typeof window !== "undefined") {
      fire = new Audio(assetUrl("assets/engine/effects/fire.mp3"));
      fire.loop = true;
    }
    return fire;
  }

  $: if (fire) {
    fire.volume = clampVol(volume);
  }

  function toggleFire() {
    const a = getFireAudio();
    if (isFire) {
      a?.pause();
      isFire = false;
      return;
    }
    if (!a) return;
    a.volume = clampVol(volume);
    isFire = true;
    a.play().catch((e) => {
      console.warn("Fire audio play error:", e);
      isFire = false;
      window.dispatchEvent(
        new CustomEvent("lofi:showToast", { detail: "營火音效暫時無法播放，請再試一次。" })
      );
    });
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    if (isEditableTarget(e.target) || hasOpenModal()) return;
    if (e.key === "w" || e.key === "W" || e.key === "f" || e.key === "F") {
      toggleFire();
    }
  }

  onMount(() => {
    window.addEventListener("keydown", handleKeydown);
  });

  onDestroy(() => {
    if (typeof window !== "undefined") {
      window.removeEventListener("keydown", handleKeydown);
    }
    if (fire) {
      fire.pause();
      fire = null;
    }
  });
</script>

<button
  type="button"
  class="effect-btn"
  class:active={isFire}
  on:click={toggleFire}
  title="營火聲 (W / F)"
  aria-label="營火聲"
  aria-pressed={isFire}
>
  <Flame size={20} color={isFire ? "black" : "white"} />
</button>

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
</style>
