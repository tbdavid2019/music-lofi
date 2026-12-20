<script lang="ts">
  import { onMount } from "svelte";
  import { safeGetItem, safeSetItem } from "../../../utils/storage";

  const STORAGE_KEY = "LofiEngine_MenuOpacity";
  let menuOpacity = 0.85;

  // Save current opacity to local storage and apply to root
  function saveOpacity() {
    if (typeof window !== "undefined") {
      const clamped = Math.max(0.45, Math.min(1, menuOpacity));
      menuOpacity = clamped;
      safeSetItem(STORAGE_KEY, clamped.toString());
      document.documentElement.style.setProperty("--menu-opacity", clamped.toString());
    }
  }

  // Updater function for the opacity slider
  function updateMenuOpacity(e: Event) {
    menuOpacity = parseFloat((e.currentTarget as HTMLInputElement).value);
    saveOpacity();
  }

  onMount(() => {
    const saved = safeGetItem(STORAGE_KEY);
    if (saved !== null) {
      const parsed = parseFloat(saved);
      if (!isNaN(parsed)) {
        menuOpacity = Math.max(0.45, Math.min(1, parsed));
        document.documentElement.style.setProperty("--menu-opacity", menuOpacity.toString());
      }
    }
  });
</script>

<div class="ui-config-box">
  <div class="opacity-header">
    <label for="opacity-slider" class="opacity-title">選單面板透明度</label>
    <span class="opacity-value">{Math.round(menuOpacity * 100)}%</span>
  </div>
  <input
    id="opacity-slider"
    class="opacity-slider"
    type="range"
    bind:value={menuOpacity}
    min="0.45"
    max="1"
    step="0.05"
    on:input={updateMenuOpacity}
    aria-label="選單面板透明度"
  />
</div>

<style>
  .ui-config-box {
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.16);
    border-radius: 14px;
    padding: 12px 14px;
  }

  .opacity-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
  }

  .opacity-title {
    font-size: 13.5px;
    font-weight: 600;
    color: #ffffff;
  }

  .opacity-value {
    font-size: 12.5px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: #38bdf8;
    background: rgba(56, 189, 248, 0.16);
    border: 1px solid rgba(56, 189, 248, 0.35);
    padding: 2px 9px;
    border-radius: 999px;
  }

  .opacity-slider {
    width: 100%;
    height: 6px;
    border-radius: 3px;
    background: rgba(255, 255, 255, 0.25);
    outline: none;
    cursor: pointer;
    accent-color: #38bdf8;
  }

  .opacity-slider:focus-visible {
    outline: 2px solid #38bdf8;
    outline-offset: 2px;
  }
</style>
