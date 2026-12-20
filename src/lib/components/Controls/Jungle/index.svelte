<script lang="ts">
  import { Trees } from "@lucide/svelte";
  import { onDestroy, onMount } from "svelte";
  import { assetUrl, hasOpenModal, isEditableTarget } from "../../../utils/storage";

  export let volume: number;

  let jungle: HTMLAudioElement | null = null;
  let isActive = false;

  function clampVol(v: number): number {
    return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.5;
  }

  function getJungleAudio() {
    if (!jungle && typeof window !== "undefined") {
      jungle = new Audio(assetUrl("assets/engine/effects/jungle.mp3"));
      jungle.loop = true;
    }
    return jungle;
  }

  $: if (jungle) {
    jungle.volume = clampVol(volume);
  }

  function toggleSound() {
    const a = getJungleAudio();
    if (isActive) {
      a?.pause();
      isActive = false;
      return;
    }
    if (!a) return;
    a.volume = clampVol(volume);
    isActive = true;
    a.play().catch((e) => {
      console.warn("Jungle audio play error:", e);
      isActive = false;
      window.dispatchEvent(
        new CustomEvent("lofi:showToast", { detail: "叢林鳥鳴暫時無法播放，請再試一次。" })
      );
    });
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    if (isEditableTarget(e.target) || hasOpenModal()) return;
    if (
      e.key === "e" ||
      e.key === "E" ||
      e.key === "d" ||
      e.key === "D" ||
      e.key === "j" ||
      e.key === "J"
    ) {
      toggleSound();
    }
  }

  onMount(() => {
    window.addEventListener("keydown", handleKeydown);
  });

  onDestroy(() => {
    if (typeof window !== "undefined") {
      window.removeEventListener("keydown", handleKeydown);
    }
    if (jungle) {
      jungle.pause();
      jungle = null;
    }
  });
</script>

<button
  type="button"
  class="effect-btn"
  class:active={isActive}
  on:click={toggleSound}
  title="叢林鳥鳴 (J / E / D)"
  aria-label="叢林鳥鳴"
  aria-pressed={isActive}
>
  <Trees size={20} color={isActive ? "black" : "white"} />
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
