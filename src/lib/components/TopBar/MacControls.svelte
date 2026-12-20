<script lang="ts">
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
      isMaximized = false;
    } else {
      appWindow.maximize();
      isMaximized = true;
    }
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
    class="win-btn close"
    aria-label="關閉視窗"
    on:click={() => appWindow.close()}
  ></button>
  <button
    type="button"
    class="win-btn minimize"
    aria-label="最小化視窗"
    on:click={() => appWindow.minimize()}
  ></button>
  <button
    type="button"
    class="win-btn maximize"
    aria-label={isMaximized ? "還原視窗大小" : "最大化視窗"}
    on:click={handleMaximize}
  ></button>
</div>

<style>
  .controls {
    display: flex;
    gap: 10px;
    align-items: center;
  }
  .win-btn {
    width: 14px;
    height: 14px;
    padding: 0;
    border: none;
    cursor: pointer;
    border-radius: 50%;
  }
  .close {
    background-color: #ff5f56;
  }
  .minimize {
    background-color: #ffbd2e;
  }
  .maximize {
    background-color: #27c93f;
  }
  .maximize:hover {
    background-color: #1e9c30;
  }
  .minimize:hover {
    background-color: #e0a800;
  }
  .close:hover {
    background-color: #d63000;
  }
</style>
