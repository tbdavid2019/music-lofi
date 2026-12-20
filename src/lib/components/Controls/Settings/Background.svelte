<script lang="ts">
  import { onMount } from "svelte";
  import { Globe, Heart, Coffee, Pin, Dices, ChevronLeft, ChevronRight, RotateCcw, Loader2, Check } from "@lucide/svelte";
  import { bgTitle, LOCAL_BACKGROUNDS, getLocalBgPath } from "../../../stores/bgStore";
  import {
    backgroundState, ROTATION_INTERVALS, selectBackgroundSource as selectSource,
    selectBackgroundMode as selectMode, refreshBackground, setRotationMinutes,
    useLocalBackground, toggleStationSync as toggleSyncStation,
  } from "../../../stores/backgroundController";
  import { isMobileDevice } from "../../../stores/wallpaperSources";
  import { hasOpenModal, isEditableTarget } from "../../../utils/storage";

  $: currentSource = $backgroundState.source;
  $: currentMode = $backgroundState.mode;
  $: id = $backgroundState.id;
  $: syncWithStation = $backgroundState.syncWithStation;
  $: isLoadingBing = currentSource === "bing" && $backgroundState.loading;
  $: isLoadingBeauty = currentSource === "beauty" && $backgroundState.loading;
  $: currentLocalMeta = LOCAL_BACKGROUNDS.find((b) => b.id === id) || LOCAL_BACKGROUNDS[1];

  function nextBg() { useLocalBackground(id >= 10 ? 1 : id + 1); }
  function prevBg() { useLocalBackground(id <= 1 ? 10 : id - 1); }

  onMount(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      if (isEditableTarget(e.target) || hasOpenModal()) return;
      if (currentSource === "local" && currentMode === "fixed") {
        if (e.key === "ArrowRight") nextBg();
        else if (e.key === "ArrowLeft") prevBg();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });
</script>

<div class="background-matrix-card">
  <div class="section-title-row">
    <h4>桌布設定 (Wallpaper)</h4>
    <span class="matrix-badge">二維配置</span>
  </div>

  <!-- LAYER 1: 來源選擇器 (Source: Bing / 人像 / 插畫) -->
  <div class="matrix-layer">
    <div class="layer-header">
      <span class="layer-step">1</span>
      <span class="layer-label">桌布來源</span>
    </div>
    <div class="source-grid" role="radiogroup" aria-label="桌布來源選擇">
      <!-- Bing -->
      <button
        type="button"
        role="radio"
        class="source-card"
        class:selected={currentSource === "bing"}
        aria-checked={currentSource === "bing"}
        on:click={() => selectSource("bing")}
      >
        <div class="card-icon-wrap bing">
          <Globe size={18} />
        </div>
        <div class="card-text">
          <span class="card-title">Bing 官方</span>
          <span class="card-desc desktop-desc">每日世界風光</span>
          <span class="card-desc mobile-desc">每日風光</span>
        </div>
        {#if currentSource === "bing"}
          <span class="check-indicator"><Check size={14} /></span>
        {/if}
      </button>

      <!-- Beauty -->
      <button
        type="button"
        role="radio"
        class="source-card"
        class:selected={currentSource === "beauty"}
        aria-checked={currentSource === "beauty"}
        on:click={() => selectSource("beauty")}
      >
        <div class="card-icon-wrap beauty">
          <Heart size={18} />
        </div>
        <div class="card-text">
          <span class="card-title">人像寫真</span>
          <span class="card-desc desktop-desc">高解析藝術人像</span>
          <span class="card-desc mobile-desc">藝術人像</span>
        </div>
        {#if currentSource === "beauty"}
          <span class="check-indicator"><Check size={14} /></span>
        {/if}
      </button>

      <!-- Local -->
      <button
        type="button"
        role="radio"
        class="source-card"
        class:selected={currentSource === "local"}
        aria-checked={currentSource === "local"}
        on:click={() => selectSource("local")}
      >
        <div class="card-icon-wrap local">
          <Coffee size={18} />
        </div>
        <div class="card-text">
          <span class="card-title">插畫主題</span>
          <span class="card-desc desktop-desc">10 款 Lo-Fi 原創</span>
          <span class="card-desc mobile-desc">10 款原創</span>
        </div>
        {#if currentSource === "local"}
          <span class="check-indicator"><Check size={14} /></span>
        {/if}
      </button>
    </div>
  </div>

  <!-- LAYER 2: 模式切換 (Mode: 固定/手動 vs 隨機輪播) -->
  <div class="matrix-layer">
    <div class="layer-header">
      <span class="layer-step">2</span>
      <span class="layer-label">展示模式</span>
    </div>
    <div class="mode-capsule-group" role="radiogroup" aria-label="展示模式切換">
      <button
        type="button"
        role="radio"
        class="capsule-mode-btn"
        class:active={currentMode === "fixed"}
        aria-checked={currentMode === "fixed"}
        on:click={() => selectMode("fixed")}
      >
        <Pin size={14} />
        <span class="desktop-text">固定 / 手動精選</span>
        <span class="mobile-text">固定精選</span>
      </button>
      <button
        type="button"
        role="radio"
        class="capsule-mode-btn"
        class:active={currentMode === "random"}
        aria-checked={currentMode === "random"}
        on:click={() => selectMode("random")}
      >
        <Dices size={15} />
        <span>隨機輪播</span>
      </button>
    </div>
    {#if currentMode === "random"}
      <div class="rotation-settings">
        <label for="bg-rotation-minutes">自動換圖間隔</label>
        <select
          id="bg-rotation-minutes"
          value={$backgroundState.intervalMinutes}
          on:change={(event) => setRotationMinutes(Number(event.currentTarget.value))}
          aria-describedby="bg-rotation-hint"
        >
          {#each ROTATION_INTERVALS as minutes}
            <option value={minutes}>{minutes} 分鐘</option>
          {/each}
        </select>
      </div>
      <p id="bg-rotation-hint" class="rotation-hint">
        每 {$backgroundState.intervalMinutes} 分鐘隨機換一張；關閉設定、持續聽同一電台也會輪播。
      </p>
    {/if}
    {#if $backgroundState.error}
      <p class="rotation-hint" role="status">{$backgroundState.error}</p>
    {/if}
  </div>

  <!-- LAYER 3: 自適應微調操作區 (Adaptive Details Area) -->
  <div class="matrix-layer adaptive-container">
    <div class="layer-header">
      <span class="layer-step">3</span>
      <span class="layer-label">微調與控制</span>
    </div>

    {#if currentSource === "bing"}
      <div class="adaptive-panel bing-panel">
        <div class="panel-info-row">
          <div class="panel-badge">
            {currentMode === "fixed" ? "今日官方精選 1080P" : "Bing 風光隨機輪播"}
          </div>
          <span class="device-hint">
            {isMobileDevice() ? "📱 手機版直式" : "🖥️ 桌面高畫質"}
          </span>
        </div>

        {#if $bgTitle}
          <div class="bing-story-box">
            <span class="story-tag">地理故事</span>
            <p class="story-text">{$bgTitle}</p>
          </div>
        {/if}

        <div class="actions-row">
          <button
            type="button"
            class="action-button primary"
            disabled={isLoadingBing}
            on:click={refreshBackground}
          >
            {#if isLoadingBing}
              <Loader2 size={15} class="spin" />
              <span>桌布載入中...</span>
            {:else if currentMode === "fixed"}
              <RotateCcw size={15} />
              <span>重新載入今日精選</span>
            {:else}
              <Dices size={16} />
              <span>換一張 🎲</span>
            {/if}
          </button>
        </div>
      </div>
    {:else if currentSource === "beauty"}
      <div class="adaptive-panel beauty-panel">
        <div class="panel-info-row">
          <div class="panel-badge beauty-badge">
            {currentMode === "fixed" ? "已鎖定當前人像" : "隨機人像藝術寫真"}
          </div>
        </div>

        <p class="panel-desc">
          {currentMode === "fixed"
            ? "目前照片已固定，重新開啟頁面也會保留。"
            : "從人像圖庫自動隨機換圖，也可以隨時手動換一張。"}
        </p>

        <div class="actions-row">
          <button
            type="button"
            class="action-button beauty-action"
            disabled={isLoadingBeauty}
            on:click={refreshBackground}
          >
            {#if isLoadingBeauty}
              <Loader2 size={15} class="spin" />
              <span>正在載入寫真...</span>
            {:else if currentMode === "fixed"}
              <Heart size={15} />
              <span>換一張並鎖定 🌸</span>
            {:else}
              <Dices size={16} />
              <span>換一張 🎲</span>
            {/if}
          </button>
        </div>
      </div>
    {:else}
      <!-- Local Illustrations (10) -->
      <div class="adaptive-panel local-panel">
        {#if currentMode === "fixed"}
          <div class="local-carousel-wrap">
            <div class="local-header-info">
              <span class="local-title">({id}/10) · {currentLocalMeta.label}</span>
              <span class="local-subtitle">{currentLocalMeta.subtitle}</span>
            </div>

            <!-- Preview Carousel -->
            <div class="carousel-preview-row">
              <button
                type="button"
                class="carousel-arrow prev"
                on:click={prevBg}
                title="上一張背景 (←)"
                aria-label="上一張背景"
              >
                <ChevronLeft size={18} />
              </button>
              <img
                id="bg-preview"
                src={getLocalBgPath(id)}
                alt={currentLocalMeta.label}
                loading="lazy"
              />
              <button
                type="button"
                class="carousel-arrow next"
                on:click={nextBg}
                title="下一張背景 (→)"
                aria-label="下一張背景"
              >
                <ChevronRight size={18} />
              </button>
            </div>

            <!-- Sync with station toggle -->
            <div class="sync-toggle-box">
              <label class="switch-container">
                <input
                  type="checkbox"
                  checked={syncWithStation}
                  on:change={toggleSyncStation}
                />
                <span class="slider"></span>
                <span class="label-text">
                  隨電台同步切換主題
                  <strong class="sync-status">{syncWithStation ? "開啟" : "關閉"}</strong>
                </span>
              </label>
            </div>
          </div>
        {:else}
          <!-- Local Random Mode -->
          <div class="local-random-wrap">
            <div class="local-header-info">
              <span class="local-title">目前隨選：{currentLocalMeta.label}</span>
              <span class="local-subtitle">{currentLocalMeta.subtitle}</span>
            </div>
            <div class="random-preview-center">
              <img
                id="bg-preview-random"
                src={getLocalBgPath(id)}
                alt={currentLocalMeta.label}
                loading="lazy"
              />
            </div>
            <div class="actions-row">
              <button
                type="button"
                class="action-button local-action"
                on:click={refreshBackground}
                title="隨機切換 10 款插畫"
              >
                <Dices size={16} />
                <span>隨機切換 🎲</span>
              </button>
            </div>
          </div>
        {/if}
      </div>
    {/if}
  </div>
</div>

<style>
  .background-matrix-card {
    display: flex;
    flex-direction: column;
    gap: 14px;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.16);
    border-radius: 16px;
    padding: 16px;
    color: #ffffff;
  }

  .section-title-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 10px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.12);
  }

  .section-title-row h4 {
    margin: 0;
    font-size: 15px;
    font-weight: 700;
    letter-spacing: 0.2px;
    color: #ffffff;
  }

  .matrix-badge {
    font-size: 12px;
    font-weight: 600;
    color: #d8b4fe;
    background: rgba(168, 85, 247, 0.22);
    border: 1px solid rgba(192, 132, 252, 0.45);
    padding: 2px 9px;
    border-radius: 999px;
  }

  .matrix-layer {
    display: flex;
    flex-direction: column;
    gap: 9px;
  }

  .layer-header {
    display: flex;
    align-items: center;
    gap: 7px;
  }

  .layer-step {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.2);
    color: #ffffff;
    font-size: 12px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .layer-label {
    font-size: 13.5px;
    font-weight: 600;
    color: #ffffff;
    letter-spacing: 0.2px;
  }

  /* Source Grid */
  .source-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }

  .source-card {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: 10px 10px;
    border-radius: 12px;
    border: 1px solid rgba(255, 255, 255, 0.2);
    background: rgba(255, 255, 255, 0.06);
    color: #ffffff;
    cursor: pointer;
    text-align: left;
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .source-card:hover {
    background: rgba(255, 255, 255, 0.12);
    border-color: rgba(255, 255, 255, 0.35);
    transform: translateY(-1px);
  }

  .source-card.selected {
    background: rgba(56, 189, 248, 0.16);
    border-color: #38bdf8;
    box-shadow: 0 0 0 1px #38bdf8, 0 4px 14px rgba(56, 189, 248, 0.25);
  }

  .source-card:focus-visible {
    outline: 2px solid #38bdf8;
    outline-offset: 2px;
  }

  .card-icon-wrap {
    width: 30px;
    height: 30px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 6px;
  }

  .card-icon-wrap.bing {
    background: rgba(56, 189, 248, 0.2);
    color: #38bdf8;
  }

  .card-icon-wrap.beauty {
    background: rgba(244, 114, 182, 0.2);
    color: #f472b6;
  }

  .card-icon-wrap.local {
    background: rgba(251, 146, 60, 0.2);
    color: #fb923c;
  }

  .card-text {
    display: flex;
    flex-direction: column;
    gap: 3px;
    width: 100%;
  }

  .card-title {
    font-size: 13.5px;
    font-weight: 600;
    color: #ffffff;
    line-height: 1.3;
  }

  .card-desc {
    font-size: 12px;
    font-weight: 500;
    color: #cbd5e1;
    line-height: 1.35;
  }

  .check-indicator {
    position: absolute;
    top: 6px;
    right: 6px;
    width: 17px;
    height: 17px;
    border-radius: 50%;
    background: #38bdf8;
    color: #0f172a;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  /* Mode Capsule Group */
  .mode-capsule-group {
    display: flex;
    background: rgba(0, 0, 0, 0.45);
    border-radius: 12px;
    padding: 4px;
    gap: 4px;
    border: 1px solid rgba(255, 255, 255, 0.16);
  }

  .capsule-mode-btn {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    padding: 8px 12px;
    border-radius: 8px;
    border: 1px solid transparent;
    background: transparent;
    color: #cbd5e1;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .capsule-mode-btn:hover {
    color: #ffffff;
    background: rgba(255, 255, 255, 0.1);
  }

  .capsule-mode-btn.active {
    background: rgba(255, 255, 255, 0.22);
    border-color: rgba(255, 255, 255, 0.35);
    color: #ffffff;
    font-weight: 700;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
  }

  .capsule-mode-btn:focus-visible {
    outline: 2px solid #38bdf8;
    outline-offset: 2px;
  }

  .rotation-settings {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 12px;
    color: #e2e8f0;
    font-size: 13px;
  }

  .rotation-settings select {
    color-scheme: dark;
    background: #1e293b;
    color: #f8fafc;
    border: 1px solid #64748b;
    border-radius: 8px;
    min-height: 44px;
    padding: 8px 12px;
    font: inherit;
  }

  .rotation-settings select:focus-visible {
    outline: 2px solid #38bdf8;
    outline-offset: 2px;
  }

  .rotation-hint {
    margin: 8px 0 0;
    color: #cbd5e1;
    font-size: 12px;
    line-height: 1.6;
  }

  /* Adaptive Details Area */
  .adaptive-container {
    background: rgba(0, 0, 0, 0.35);
    border: 1px solid rgba(255, 255, 255, 0.14);
    border-radius: 14px;
    padding: 14px;
  }

  .adaptive-panel {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .panel-info-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .panel-badge {
    font-size: 12px;
    font-weight: 600;
    padding: 3px 9px;
    border-radius: 6px;
    background: rgba(56, 189, 248, 0.18);
    border: 1px solid rgba(56, 189, 248, 0.35);
    color: #38bdf8;
  }

  .panel-badge.beauty-badge {
    background: rgba(244, 114, 182, 0.18);
    border-color: rgba(244, 114, 182, 0.35);
    color: #f472b6;
  }

  .device-hint {
    font-size: 12px;
    font-weight: 500;
    color: #cbd5e1;
  }

  .bing-story-box {
    background: rgba(255, 255, 255, 0.06);
    border-radius: 10px;
    padding: 9px 12px;
    border: 1px solid rgba(255, 255, 255, 0.14);
  }

  .story-tag {
    font-size: 12px;
    font-weight: 600;
    text-transform: uppercase;
    color: #93c5fd;
    display: block;
    margin-bottom: 4px;
    letter-spacing: 0.3px;
  }

  .story-text {
    margin: 0;
    font-size: 13px;
    line-height: 1.5;
    color: #e2e8f0;
    font-weight: 500;
  }

  .panel-desc {
    margin: 0;
    font-size: 13px;
    line-height: 1.5;
    color: #cbd5e1;
    font-weight: 500;
  }

  .actions-row {
    display: flex;
    margin-top: 4px;
  }

  .action-button {
    width: 100%;
    padding: 9px 14px;
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.2);
    background: rgba(255, 255, 255, 0.1);
    color: #ffffff;
    font-size: 13.5px;
    font-weight: 600;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    cursor: pointer;
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .action-button:hover:not(:disabled) {
    background: rgba(255, 255, 255, 0.18);
    border-color: rgba(255, 255, 255, 0.35);
    transform: translateY(-1px);
  }

  .action-button:focus-visible {
    outline: 2px solid #38bdf8;
    outline-offset: 2px;
  }

  .action-button.primary {
    background: rgba(56, 189, 248, 0.25);
    border-color: rgba(56, 189, 248, 0.45);
    color: #e0f2fe;
  }

  .action-button.primary:hover:not(:disabled) {
    background: rgba(56, 189, 248, 0.35);
    color: #ffffff;
  }

  .action-button.beauty-action {
    background: rgba(244, 114, 182, 0.25);
    border-color: rgba(244, 114, 182, 0.45);
    color: #fdf2f8;
  }

  .action-button.beauty-action:hover:not(:disabled) {
    background: rgba(244, 114, 182, 0.35);
    color: #ffffff;
  }

  .action-button.local-action {
    background: rgba(251, 146, 60, 0.25);
    border-color: rgba(251, 146, 60, 0.45);
    color: #fff7ed;
  }

  .action-button.local-action:hover:not(:disabled) {
    background: rgba(251, 146, 60, 0.35);
    color: #ffffff;
  }

  .action-button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  /* Local Panel Carousel */
  .local-carousel-wrap,
  .local-random-wrap {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .local-header-info {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
  }

  .local-title {
    font-size: 14px;
    font-weight: 600;
    color: #ffffff;
  }

  .local-subtitle {
    font-size: 12.5px;
    font-weight: 500;
    color: #cbd5e1;
  }

  .carousel-preview-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    margin: 4px 0;
  }

  .carousel-arrow {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.12);
    border: 1px solid rgba(255, 255, 255, 0.22);
    color: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .carousel-arrow:hover {
    background: rgba(255, 255, 255, 0.22);
    border-color: rgba(255, 255, 255, 0.35);
    transform: scale(1.08);
  }

  .carousel-arrow:focus-visible {
    outline: 2px solid #38bdf8;
    outline-offset: 2px;
  }

  #bg-preview,
  #bg-preview-random {
    width: 170px;
    height: 96px;
    aspect-ratio: 16 / 9;
    border-radius: 8px;
    object-fit: cover;
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.4);
    border: 1px solid rgba(255, 255, 255, 0.25);
  }

  .random-preview-center {
    display: flex;
    justify-content: center;
    margin: 4px 0;
  }

  /* Switch Toggle */
  .sync-toggle-box {
    margin-top: 4px;
    display: flex;
    justify-content: center;
  }

  .switch-container {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    user-select: none;
  }

  .switch-container input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
    margin: 0;
    pointer-events: none;
  }

  .switch-container input:focus-visible + .slider {
    outline: 2px solid #38bdf8;
    outline-offset: 2px;
  }

  .slider {
    position: relative;
    display: inline-block;
    width: 34px;
    height: 18px;
    background-color: rgba(255, 255, 255, 0.25);
    border-radius: 20px;
    transition: 0.3s;
    flex-shrink: 0;
  }

  .slider:before {
    position: absolute;
    content: "";
    height: 12px;
    width: 12px;
    left: 3px;
    bottom: 3px;
    background-color: white;
    border-radius: 50%;
    transition: 0.3s;
  }

  input:checked + .slider {
    background-color: #38bdf8;
  }

  input:checked + .slider:before {
    transform: translateX(16px);
  }

  .label-text {
    font-size: 13px;
    font-weight: 500;
    color: #e2e8f0;
  }

  .sync-status {
    color: #38bdf8;
    font-weight: 600;
    margin-left: 2px;
  }

  :global(.spin) {
    animation: spin 1s linear infinite;
  }

  @keyframes spin {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }

  .mobile-desc,
  .mobile-text {
    display: none;
  }

  .desktop-desc,
  .desktop-text {
    display: inline;
  }

  @media only screen and (max-width: 480px) {
    .mobile-desc,
    .mobile-text {
      display: inline;
    }

    .desktop-desc,
    .desktop-text {
      display: none;
    }

    .source-grid {
      gap: 6px;
    }

    .source-card {
      padding: 8px 6px;
    }

    .card-title {
      font-size: 12.5px;
      white-space: nowrap;
    }

    .card-desc {
      font-size: 11px;
      white-space: nowrap;
    }

    .capsule-mode-btn {
      padding: 7px 8px;
      font-size: 12.5px;
      gap: 5px;
      white-space: nowrap;
    }

    #bg-preview,
    #bg-preview-random {
      width: 150px;
      height: 84px;
    }
  }
</style>
