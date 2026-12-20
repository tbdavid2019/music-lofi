<script lang="ts">
  import { CodeXml } from "@lucide/svelte";
</script>

<div class="social-links">
  <a
    href="https://github.com/tbdavid2019/music-lofi"
    target="_blank"
    rel="noreferrer"
    aria-label="前往 GitHub 專案頁面"
  >
    <CodeXml size={16} />
    <span>GitHub</span>
  </a>
</div>

<style>
  .social-links {
    display: flex;
    align-items: center;
    margin-top: 6px;
  }
  .social-links a {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: #e2e8f0;
    font-size: 13px;
    text-decoration: none;
    padding: 4px 10px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.14);
    transition: background-color 0.2s ease, color 0.2s ease;
  }
  .social-links a:hover {
    background: rgba(255, 255, 255, 0.16);
    color: #ffffff;
  }
</style>
