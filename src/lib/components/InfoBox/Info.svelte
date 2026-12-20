<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import { Eye, X, Sparkles, Keyboard, Download, Check } from "@lucide/svelte";
  import { pwaStore, openPWAPrompt } from "../../stores/pwaStore";
  import { assetUrl, hasOpenModal, safeGetItem, safeRemoveItem, safeSetItem } from "../../utils/storage";
  import ShortCuts from "./ShortCuts.svelte";
  import SocialLinks from "./SocialLinks.svelte";
  import NewFeatures from "./NewFeatures.svelte";

  let visible = false;
  let activeTab: "features" | "shortcuts" = "features";
  let showOnNextConfirmed = false;
  let confirmTimer: ReturnType<typeof setTimeout> | null = null;

  function toggleInfoBox() {
    visible = !visible;
  }

  function showNextTime() {
    safeRemoveItem("shownBefore-info");
    showOnNextConfirmed = true;
    if (confirmTimer) clearTimeout(confirmTimer);
    confirmTimer = setTimeout(() => {
      showOnNextConfirmed = false;
    }, 2000);
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    if (visible) {
      e.preventDefault();
      e.stopPropagation();
      visible = false;
      return;
    }
    // Only open Info Box on ESC when no other modal or drawer is currently open
    if (!hasOpenModal()) {
      e.preventDefault();
      visible = true;
    }
  }

  function handleBackdropClick(e: MouseEvent) {
    if (e.target === e.currentTarget) {
      visible = false;
    }
  }

  onMount(() => {
    if (!safeGetItem("shownBefore-info")) {
      toggleInfoBox();
      safeSetItem("shownBefore-info", "true");
      activeTab = "features";
    }
    window.addEventListener("keydown", handleKeyDown, false);
  });

  onDestroy(() => {
    if (confirmTimer) clearTimeout(confirmTimer);
    if (typeof window !== "undefined") {
      window.removeEventListener("keydown", handleKeyDown, false);
    }
  });
</script>

{#if visible}
  <div
    class="info-overlay"
    on:click={handleBackdropClick}
    role="presentation"
  >
    <div
      id="info-box"
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-app-title"
    >
      <div id="top-section">
        <button
          id="close-btn"
          type="button"
          title="關閉說明視窗 (ESC)"
          aria-label="關閉說明視窗"
          on:click={toggleInfoBox}
        >
          <X color="white" size={18} />
        </button>
        <button
          id="show-btn"
          type="button"
          class:confirmed={showOnNextConfirmed}
          title={showOnNextConfirmed ? "已設定下次開啟時顯示" : "下次開啟時再次顯示"}
          aria-label="下次開啟時再次顯示"
          on:click={showNextTime}
        >
          {#if showOnNextConfirmed}
            <Check color="#34d399" size={17} />
          {:else}
            <Eye color="white" size={17} />
          {/if}
        </button>
        <div id="app-info">
          <img id="app-logo" src={assetUrl("LofiEngine.png")} alt="888 Music Logo" />
          <div class="app-meta">
            <h2 id="info-app-title" class="app-title">888 Music - DAVID888</h2>
            <p id="version">Version 1.5.4</p>
            <p id="tagline">
              精選 24/7 Lo-Fi 串流電台與環境白噪音混音器，打造專注與放鬆空間。
            </p>
            <SocialLinks />
            {#if !$pwaStore.isStandalone}
              <button
                type="button"
                class="pwa-install-app-btn"
                on:click={() => {
                  visible = false;
                  openPWAPrompt();
                }}
              >
                <Download size={14} />
                <span>安裝 888 Music App</span>
              </button>
            {/if}
          </div>
        </div>
      </div>

      <!-- Tabs -->
      <div class="tabs" role="tablist" aria-label="說明分類">
        <button
          type="button"
          role="tab"
          class="tab"
          class:active={activeTab === "features"}
          aria-selected={activeTab === "features"}
          on:click={() => (activeTab = "features")}
        >
          <Sparkles size={18} />
          功能中心
        </button>
        <button
          type="button"
          role="tab"
          class="tab"
          class:active={activeTab === "shortcuts"}
          aria-selected={activeTab === "shortcuts"}
          on:click={() => (activeTab = "shortcuts")}
        >
          <Keyboard size={18} />
          快捷鍵
        </button>
      </div>

      <div id="bottom-section" role="tabpanel">
        {#if activeTab === "features"}
          <NewFeatures />
        {:else}
          <ShortCuts />
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
  .info-overlay {
    position: fixed;
    inset: 0;
    z-index: 99;
    background-color: rgba(0, 0, 0, 0.45);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 16px;
    box-sizing: border-box;
  }
  #info-box {
    padding: 12px 18px 0;
    color: white;
    background-color: rgba(14, 18, 28, 0.92);
    border: 1px solid rgba(255, 255, 255, 0.16);
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
    border-radius: 20px;
    width: min(760px, 100%);
    max-height: min(82vh, 82dvh);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  #top-section {
    display: flex;
    justify-content: space-between;
    position: relative;
    padding-right: 76px;
  }
  #close-btn,
  #show-btn {
    position: absolute;
    top: 4px;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.14);
    transition: background-color 0.2s ease, transform 0.15s ease;
  }
  #close-btn {
    right: 0;
  }
  #show-btn {
    right: 40px;
  }
  #close-btn:hover,
  #show-btn:hover {
    background: rgba(255, 255, 255, 0.18);
  }
  button:active {
    transform: scale(0.95);
  }
  #app-info {
    display: flex;
    padding: 8px 6px;
    gap: 18px;
    align-items: center;
  }
  .app-meta {
    min-width: 0;
  }
  #app-info .app-title {
    margin: 0 0 2px 0;
    font-size: 22px;
    font-weight: 700;
  }
  #app-info #version {
    font-size: 13px;
    font-family: var(--font-mono);
    margin: 0 0 6px 0;
    color: #cbd5e1;
  }
  #app-info #tagline {
    font-size: 14px;
    margin: 0 0 8px 0;
    color: #e2e8f0;
    line-height: 1.5;
  }
  .pwa-install-app-btn {
    margin-top: 8px;
    background: linear-gradient(135deg, #c2410c, #9a3412);
    border: 1px solid rgba(251, 146, 60, 0.45);
    color: #ffffff;
    font-size: 12.5px;
    font-weight: 600;
    padding: 7px 14px;
    border-radius: 8px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
    box-shadow: 0 4px 12px rgba(154, 52, 18, 0.35);
    transition: filter 0.2s ease, transform 0.2s ease;
  }
  .pwa-install-app-btn:hover {
    filter: brightness(1.12);
    transform: translateY(-1px);
  }
  #bottom-section {
    margin-top: 10px;
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding-bottom: 32px;
  }
  img {
    aspect-ratio: 1/1;
    width: 112px;
    height: 112px;
    min-width: 112px;
    min-height: 112px;
    border-radius: 20px;
  }

  .tabs {
    display: flex;
    gap: 10px;
    padding: 0 6px;
    margin-top: 12px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.12);
  }

  .tab {
    flex: 1;
    padding: 10px 15px;
    background: transparent;
    color: rgba(255, 255, 255, 0.72);
    border: none;
    border-bottom: 3px solid transparent;
    cursor: pointer;
    font-size: 15px;
    font-weight: 500;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    transition: color 0.2s ease, background-color 0.2s ease, border-color 0.2s ease;
    margin-bottom: -1px;
  }

  .tab:hover {
    color: #ffffff;
    background: rgba(255, 255, 255, 0.05);
  }

  .tab.active {
    color: #ffffff;
    border-bottom-color: #a855f7;
  }

  @media only screen and (max-width: 600px) {
    .info-overlay {
      padding: 12px;
      align-items: flex-end;
    }

    #info-box {
      padding: 14px 14px 0;
      border-radius: 20px;
      max-height: 86dvh;
    }

    #app-info {
      gap: 12px;
    }

    img {
      width: 68px;
      height: 68px;
      min-width: 68px;
      min-height: 68px;
      border-radius: 14px;
    }

    #app-info .app-title {
      font-size: 18px;
    }

    #app-info #tagline {
      font-size: 12.5px;
    }
  }
</style>
