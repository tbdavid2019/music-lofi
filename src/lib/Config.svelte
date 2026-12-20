<!--
    Global Customization and Configuration
 -->

<script lang="ts">
  import { onMount } from "svelte";
  import { safeGetItem } from "./utils/storage";

  onMount(() => {
    const savedOpacity = safeGetItem("LofiEngine_MenuOpacity");
    if (savedOpacity !== null) {
      const parsed = parseFloat(savedOpacity);
      if (!isNaN(parsed)) {
        const clamped = Math.max(0.45, Math.min(1, parsed));
        document.documentElement.style.setProperty("--menu-opacity", clamped.toString());
      }
    }
  });
</script>
