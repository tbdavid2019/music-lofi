<script lang="ts">
  import { assetUrl } from "../../../utils/storage";
  export let isRaining = false;
  const rainBg = `url("${assetUrl("rain.png")}")`;
</script>

<div>
  {#if isRaining}
    <div class="rain" style:background-image={rainBg} aria-hidden="true"></div>
  {/if}
</div>

<style>
  .rain {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    height: 100dvh;
    z-index: 10;
    animation: rain 0.3s linear infinite;
    pointer-events: none;
  }

  @keyframes rain {
    0% {
      background-position: 0px 0px;
    }
    100% {
      background-position: 150px 400px;
    }
  }
</style>
