<script lang="ts">
  import { Copy, Minus, Square, X } from "@lucide/svelte";
  import { onMount, onDestroy } from "svelte";

  let isMaximized = false;
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  export let appWindow: {
    close: () => unknown;
    minimize: () => unknown;
    maximize: () => unknown;
    unmaximize: () => unknown;
    isMaximized: () => Promise<boolean>;
  };
  export let noSideEffect = false;

  function handleMaximize() {
    if (isMaximized) {
      appWindow.unmaximize();
    } else {
      appWindow.maximize();
    }
    isMaximized = !isMaximized;
  }

  onMount(() => {
    if (!noSideEffect) {
      pollTimer = setInterval(() => {
        appWindow.isMaximized().then((maximized) => {
          isMaximized = maximized;
          document.body.style.borderRadius = isMaximized ? "0px" : "10px";
        }).catch(() => {});
      }, 300);
    }
  });

  onDestroy(() => {
    if (pollTimer) clearInterval(pollTimer);
  });
</script>

<div class="controls">
  <button
    type="button"
    class="minimize"
    aria-label="最小化視窗"
    on:click={() => appWindow.minimize()}
  >
    <Minus size={14} />
  </button>
  <button
    type="button"
    class="maximize"
    aria-label={isMaximized ? "還原視窗大小" : "最大化視窗"}
    on:click={handleMaximize}
  >
    {#if isMaximized}
      <Copy size={14} />
    {:else}
      <Square size={12} />
    {/if}
  </button>
  <button
    type="button"
    class="close"
    aria-label="關閉視窗"
    on:click={() => appWindow.close()}
  >
    <X size={14} />
  </button>
</div>

<style>
  .controls {
    position: absolute;
    right: 35px;
    display: flex;
    gap: 10px;
    color: white;
  }
  .controls button {
    width: 24px;
    height: 24px;
    padding: 0;
    background-color: transparent;
    color: inherit;
    border: none;
    cursor: pointer;
    border-radius: 50%;
    display: flex;
    justify-content: center;
    align-items: center;
  }
  .close:hover {
    background-color: #ff5f56;
  }
  .minimize:hover,
  .maximize:hover {
    background-color: #ffffff80;
  }
</style>
