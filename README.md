# 888 Music

<p align="center">
  <img alt="888 Music Icon" width="96" height="96" src="public/icons/icon-192.png" />
</p>

24/7 Lo-Fi & Chill 線上音樂電台與環境白噪音混音器，支援桌面瀏覽器、行動裝置 PWA 與 Tauri 2 桌面版。

- **線上體驗**：[music.david888.com](https://music.david888.com/)
- **版本**：`1.5.4`
- **致謝**：本專案最初基於 [meel-hd/lofi-engine](https://github.com/meel-hd/lofi-engine) 演進開發。

---

## 核心功能

### 1. 12 大 24/7 串流電台（含主／備援串流切換）

| 分類 | 電台 ID | 名稱 | 說明 |
|------|---------|------|------|
| 專注工作 | `lofi` | 專注 Lo-Fi Beats | 經典 24/7 Lo-Fi Hip Hop 讀書工作節拍 |
| 專注工作 | `chillhop` | Chillhop 律動 | 柔和輕快的爵士嘻哈與節奏感 |
| 專注工作 | `dronezone` | 深層冥想環境音 | SomaFM 殿堂級無人聲環境氛圍 |
| 專注工作 | `defcon` | 賽博駭客節拍 | DEF CON Radio 工程電子與編碼心流 |
| 咖啡弛放 | `cafe` | 咖啡廳輕音樂 | 溫暖慵懶的 Bossa 與午後咖啡廳氛圍 |
| 咖啡弛放 | `jazz` | 深夜爵士鋼琴 | 優雅醇厚的鋼琴爵士與酒廊時光 |
| 咖啡弛放 | `secretagent` | 復古秘密沙龍 | SomaFM 007 復古 Downtempo |
| 咖啡弛放 | `lush` | 空靈溫柔女聲 | SomaFM 夢幻空靈人聲與緩拍 |
| 器樂古典 | `piano` | 純淨療癒鋼琴 | 寧靜溫柔的純鋼琴獨奏 |
| 器樂古典 | `classical` | 經典古典管弦 | 室內樂與巴洛克古典交響 |
| 懷舊氛圍 | `nightwave` | 深夜放鬆氛圍 | SomaFM Groove Salad 經典弛放電台 |
| 懷舊氛圍 | `vaporwave` | 蒸氣波懷舊電台 | Nightwave Plaza 復古蒸氣波與 80s 氛圍 |

底部電台抽屜支援即時搜尋（按 `Enter` 播放首筆結果）、分類篩選與鍵盤直達（`1~9`、`0`、`-`、`=`）。

### 2. 環境白噪音與快捷自然原聲
- **4 種快捷自然原聲**（雙軌 HTML5 Audio 平滑交叉淡化雨聲、雷雨、叢林鳥鳴、營火聲）。
- **9 軌背景環境音軌**（風聲、海灘聲、夜晚氛圍、海鷗聲、辦公室、城市聲、伺服器、火車聲、水下白噪音），可各自調整音量並自由疊加。

### 3. 雙模式時鐘與無動作屏保（Ambient TV Mode）
- **自動偵測時區**，點擊右上角時鐘可切換 **數位模式（JetBrains Mono）** 與 **中文字方塊模式（Gen Jyuu Gothic）**。
- 畫面無操作 7.5 秒後自動淡出側邊音軌與控制塢，保留動態桌布、底部播放器與放大時鐘；任一鍵或指標移動立即喚醒（彈窗開啟或鍵盤聚焦於控制項時不會隱藏）。

### 4. 三來源桌布矩陣與自動輪播
- **三種來源**：Bing 官方風光、高解析人像寫真、10 款原創插畫。
- **兩種模式**：隨機輪播（預設每 **5 分鐘**，可調 `1 / 5 / 10 / 15 / 30` 分鐘）或固定／手動切換；原創插畫在固定模式下支援「隨電台同步切換」。
- **來源驗證與安全**：遠端桌布會驗證 HTTPS 協定並預載確認成功後才套用；失敗時保留目前畫面並於下一輪重試。

### 5. 專注定時器、情境預設與深度分享
- **專注定時器**：番茄鐘（預設 25/5 分鐘）、睡眠定時器（`1~240` 分鐘，結束平滑淡出靜音）、自訂倒數（`1~360` 分鐘）。
- **情境預設**：支援儲存、載入、兩段式內嵌確認刪除／重置，以及 JSON 匯出與匯入（含格式驗證與 ID 去重）。
- **專屬空間分享連結**：透過 `?st=...&bg=...&vol=...` 一鍵複製／開啟相同電台、桌布與混音音量。

### 6. PWA 安裝與離線快取
- 支援主動安裝提示與 iOS Safari 加入主畫面三步驟指引。
- Service Worker（`888-music-v4`）依 `registration.scope` 自動適應根路徑與 GitHub Pages 子路徑（`/music-lofi/`），離線時保留 App Shell 與靜態資源。Tauri 桌面版會自動略過註冊 Service Worker。
- PWA 捷徑支援 `?st=lofi`、`?st=jazz`、`?st=piano`。

### 7. 無障礙與動態偏好
- 完整 `:focus-visible` 焦點環、彈窗 `ESC` 關閉與 Focus Trap、環境音效 `aria-pressed` 狀態。
- 支援 `@media (prefers-reduced-motion: reduce)`，並將閃電特效改為柔和單次微閃。

---

## 鍵盤快捷鍵

### 一般功能
| 按鍵 | 動作 |
|------|------|
| `ESC` | 關閉目前開啟的面板／抽屜；若無開啟視窗則切換說明視窗 |
| `O` / `,` | 開啟／關閉設定面板 |
| `←` / `→` | 切換上／下一張本地桌布（固定模式） |

### 線上電台
| 按鍵 | 動作 |
|------|------|
| `Space` | 播放／暫停主電台 |
| `C` | 開啟／關閉電台抽屜並自動聚焦搜尋欄 |
| `Enter` | 於電台抽屜搜尋欄內直接播放第一筆匹配結果 |
| `1~9`、`0`、`-`、`=` | 於電台抽屜內直達 12 個頻道 |
| `N` / `P` | 切換下一／上一電台 |
| `U` | 複製專屬音樂空間分享連結 |

### 環境音效與背景音軌
| 按鍵 | 動作 |
|------|------|
| `R` / `Q` / `A` | 切換雨聲 |
| `W` / `F` | 切換營火聲 |
| `J` / `E` / `D` | 切換叢林鳥鳴 |
| `T` / `S` | 切換雷雨聲 |
| `1` ~ `9` | 播放／暫停對應背景音軌（未開啟電台抽屜時） |
| `↑` / `↓` | 捲動選取背景音軌卡片 |
| `K` | 停止所有背景音軌 |

---

## 技術棧

- **前端**：Svelte 5 + TypeScript + Vite 6 + `@lucide/svelte`
- **桌面端**：Tauri 2（Rust）
- **套件管理**：pnpm 10（Node.js `>=24.0.0`，CI 使用 `26.13.1`）
- **測試**：Node built-in test runner（`node --test`）

---

## 本地開發

### 環境需求
- Node.js `>=24.0.0`
- pnpm 10
- （僅桌面版建置需要）Rust 與 [Tauri 2 環境需求](https://v2.tauri.app/start/prerequisites/)

### 安裝與指令

```bash
pnpm install --frozen-lockfile

# 啟動 Web 開發伺服器 (http://localhost:1420)
pnpm dev

# 型別與 Svelte 檢查
pnpm check

# 執行單元測試
pnpm test

# 建置 Web 生產版本 (dist/)
pnpm build

# 預覽建置結果
pnpm preview

# 桌面版開發 / 打包
pnpm tauri:d
pnpm tauri:b
```

---

## 部署

- **Vercel**：匯入儲存庫即可零設定部署，並透過 `vercel.json` 代理 `/api/bing-official` 與 `/api/beauty-official`。
- **GitHub Pages**：推送至 `main` 分支時由 `.github/workflows/deploy.yml` 以 `VITE_BASE_PATH=/music-lofi/` 自動建置與發布（遠端桌布 API 會自動退回 Tier 2/3 直連與內建圖池）。
- **Desktop Release**：由 `.github/workflows/publish.yml` 依 `src-tauri/tauri.conf.json` 版號建立 `app-v<version>` 發行標籤。

---

## 授權與貢獻

歡迎透過 Issue 或 Pull Request 協助改進本專案，請以 `main` 分支為基準提交變更。
