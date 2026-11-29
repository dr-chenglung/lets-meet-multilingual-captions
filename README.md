<p align="center">
  <img src="meet/public/images/caption-icon.svg" width="88" alt="Let's Meet logo">
</p>

<h1 align="center">Let's Meet：多語即時字幕會議</h1>

<p align="center">
  <b>中文</b> | <a href="README.en.md">English</a>
</p>

Let's Meet 是一個多人視訊會議系統，會為每一句話加上即時字幕。與會者說中文、英文或日文都可以，系統會自動辨識每一句話的語言，先顯示**原文字幕**，需要的人可以再加上**翻譯字幕**。中英夾雜的句子（例如「這個 model 的 performance 很好」）也能正確辨識。

字幕的操作方式和 YouTube、Google Meet 類似：每個人按下底部的「字幕」按鈕開關字幕，並在字幕選單裡選擇自己要看的語言、字體大小和位置。每個人的選擇只影響自己的畫面。

## 示範影片

點下面的圖片，會到 YouTube 觀看完整的示範影片（約 1 分半鐘，有聲音）。影片上方的步驟說明會標出目前在展示哪個功能。

[![Let's Meet 示範影片](docs/images/video-cover.png)](https://youtu.be/hmqudMFKDrw)

## 主要功能

| 功能 | 說明 |
|---|---|
| 自動辨識語言 | 說中文、英文、日文或中英夾雜都可以，不用事先設定 |
| 純字幕模式 | 預設只顯示原文。適合聽障者、全中文的課堂、語言學習（看英文原文練聽力） |
| 選擇翻譯語言 | 每個人可以選「中文」「English」「日本語」或「全部語言」，翻譯接在原文下方 |
| 只翻譯有人需要的語言 | 字幕代理只翻成「有人選了」的語言；沒有人需要翻譯時，完全不呼叫翻譯模型 |
| 調整字幕外觀 | 字體大小四段、位置（畫面下方或右側欄）、高對比，設定會自動記住 |
| 分享螢幕時自動移位 | 有人分享螢幕時，字幕自動移到右側欄，不擋住投影片；結束後回到下方 |
| 用會議代碼加入 | 首頁可以建立新會議，或輸入會議代碼加入；會議中按左下角的代碼就能複製邀請連結 |
| 名字圓圈 | 沒開鏡頭的人顯示名字的第一個字，每個人顏色不同；正在說話的人會亮起光圈 |

## 使用情境：國際學生的期末專題討論

一場線上會議裡有三位與會者，各自說自己習慣的語言：

- **王老師**說中文，講到專有名詞時會夾雜英文。
- **Emily** 說英文。
- **Yuki** 說日文。

觀看者**林同學**懂中文。他一開始只看原文字幕，聽到外語時，再把字幕語言改成「中文」，讓外語的句子下方出現中文翻譯。下面六張是示範影片中的畫面。

**① 首頁**：可以建立新會議，也可以輸入別人給的會議代碼或連結加入。

![首頁](docs/images/01-home.png)

**② 入會前的畫面**：輸入名字，也可以先選好字幕語言。麥克風和攝影機預設是關閉的，需要時再打開。右邊的「複製邀請連結」可以把會議連結傳給其他人。

![入會前的畫面](docs/images/02-prejoin.png)

**③ 預設只顯示原文**：說什麼語言，就顯示什麼語言的字幕。每一句話是一個區塊，上面一行是說話者的名字。

![預設只顯示原文字幕](docs/images/03-original-captions.png)

**④ 打開字幕選單，選擇「中文」**：按下「字幕」旁的箭頭就會打開選單。選單最上方會顯示字幕服務有沒有連線。

![字幕設定選單](docs/images/04-caption-menu.png)

**⑤ 外語的句子加上中文翻譯**：選了「中文」之後，外語的句子下方會出現標著「中」的中文翻譯，例如 Yuki 的日文。王老師說的本來就是中文，所以不需要翻譯。

![原文加上中文翻譯](docs/images/05-chinese-translation.png)

**⑥ 老師分享投影片**：投影片放大顯示，字幕自動移到右側欄，不會擋住投影片，而且可以往回捲動，看整場會議的紀錄。

![分享螢幕時字幕移到右側欄](docs/images/06-screen-share-sidebar.png)

> 這些畫面是用三個模擬的與會者錄製的，他們的聲音由語音合成產生，沒有開鏡頭。

## 字幕選單與快捷鍵

| 項目 | 選項 | 預設 |
|---|---|---|
| 字幕語言 | 原文、中文、English、日本語、全部語言 | 原文 |
| 同時顯示原文 | 選了某一種翻譯語言時，是否也顯示原文 | 開啟 |
| 字體大小 | 小、中、大、特大 | 中 |
| 位置 | 畫面下方（只顯示最近兩句）、右側欄（保留整場紀錄） | 畫面下方 |
| 高對比 | 全黑背景、粗體字 | 關閉 |

快捷鍵：按 `C` 開關字幕，按 `+`、`-` 調整字體大小。在聊天室打字時，快捷鍵不會作用。設定存在瀏覽器裡，下次開會會自動套用。手機等窄螢幕上，字幕一律顯示在下方，只顯示最近一句。

## 系統怎麼運作

系統分成兩個部分：

- **會議網頁**（`meet/`）：用 Next.js 寫成，負責視訊、按鈕和字幕的顯示。
- **字幕代理**（`agent/`）：一支 Python 程式，以「代理（agent）」的身分加入每一場會議，聽每個人說話，再把字幕送回會議室。

兩者都連到 [LiveKit](https://livekit.io)。LiveKit 是一套開源的即時影音平台，負責在與會者之間傳送聲音、影像和字幕。

```mermaid
flowchart LR
    P["與會者說話"] --> R["LiveKit 會議室"]
    R --> V
    subgraph A["字幕代理 agent/agent.py"]
        V["① 切句子<br/>Silero VAD"] --> S["② 語音轉文字<br/>ASR 服務"]
        S --> O["③ 原文字幕"]
        S --> T["④ 翻譯<br/>LLM 服務"]
    end
    O --> B["每個人的瀏覽器<br/>依自己的設定顯示"]
    T --> B
    W["每個人選的字幕語言<br/>caption.want"] -. 決定要翻成哪些語言 .-> T
```

每一句話都會經過下面四個步驟：

1. **切句子**：Silero VAD（語音活動偵測）判斷一句話何時說完，安靜超過 0.9 秒就算一句。
2. **語音轉文字**：把這句話送到語音辨識服務（ASR）。程式不指定語言，讓模型自己辨識。
3. **送出原文字幕**：依照文字判斷語言（有假名是日文；有漢字是中文；其他是英文）。中文會從簡體轉成繁體，然後馬上顯示。
4. **送出翻譯字幕**：只翻譯成「目前有人選了」的語言，多種語言同時進行。每個人在網頁上選的字幕語言，會存在自己的參與者屬性 `caption.want` 裡，字幕代理就是看這個屬性決定要翻成哪些語言。如果大家都只看原文，就完全不會呼叫翻譯模型。

## 安裝與啟動

### 需要準備的東西

| 項目 | 說明 |
|---|---|
| [LiveKit Cloud](https://cloud.livekit.io) 帳號 | 免費方案就可以用。建立專案後，可以拿到 `LIVEKIT_URL`、`LIVEKIT_API_KEY`、`LIVEKIT_API_SECRET` |
| 語音辨識和翻譯服務的金鑰 | 至少要有一個，例如 [Groq](https://console.groq.com)（有免費方案）或 [Gemini](https://aistudio.google.com)。也可以用自己架設的服務 |
| Python 3.11 和 [uv](https://docs.astral.sh/uv/) | 執行字幕代理 |
| Node.js 18 以上和 [pnpm](https://pnpm.io) | 執行會議網頁 |
| [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/)（選用） | 讓別台電腦透過公開網址加入會議。Windows 用 `winget install Cloudflare.cloudflared` 安裝，不需要註冊帳號 |

### 步驟

**1. 下載專案**

```bash
git clone https://github.com/dr-chenglung/lets-meet-multilingual-captions.git
cd lets-meet-multilingual-captions
```

**2. 安裝字幕代理**

```bash
cd agent
uv venv --python 3.11
uv pip install -r requirements-lock.txt
cp .env.example .env      # Windows 用 copy .env.example .env
```

打開 `agent/.env`，填入 LiveKit 的三個設定，並選擇語音辨識和翻譯服務（見下方「設定」）。

**3. 安裝會議網頁**

```bash
cd ../meet
pnpm install
cp .env.example .env.local      # Windows 用 copy .env.example .env.local
```

打開 `meet/.env.local`，填入和 `agent/.env` 相同的 LiveKit 三個設定。

**4. 啟動**

Windows 可以在專案最上層執行：

```powershell
.\start.ps1           # 啟動字幕代理、會議網頁和公開網址，好了會自動打開瀏覽器
.\start.ps1 -Local    # 只在這台電腦使用，不開公開網址
.\stop.ps1            # 全部停止，並關掉所有視窗
```

也可以直接雙擊 `start.bat`、`stop.bat`。`start.ps1` 啟動前會先檢查你選的語音辨識和翻譯服務連不連得上。

**公開網址**：如果有安裝 cloudflared，`start.ps1` 會用 Cloudflare 的臨時通道產生一個 `https://xxxx.trycloudflare.com` 網址，顯示在視窗裡並複製到剪貼簿，再用這個網址打開瀏覽器。這樣會議裡的邀請連結就是公開網址，別台電腦點了就能加入。

- 一定要用 HTTPS：瀏覽器只允許 `https://` 網址或 `localhost` 使用麥克風和攝影機，用 `http://IP:3000` 連進來的人沒辦法說話。
- 網址每次啟動都不一樣，要重新傳連結。
- 網址剛產生時，可能要等十幾秒才連得上。
- 拿到網址的人都能進會議，並使用你的 LiveKit 和語音服務額度，用完請執行 `stop.ps1`。

其他作業系統請開兩個終端機，分別執行：

```bash
cd agent && .venv/bin/python agent.py dev     # 字幕代理
cd meet && pnpm dev                           # 會議網頁
```

最後用瀏覽器打開 <http://localhost:3000>，按「建立新會議」，再把會議連結傳給其他人。要讓別台電腦加入，可以另外執行 `cloudflared tunnel --url http://localhost:3000` 取得公開網址，再用那個網址打開會議。

> 專案資料夾的路徑請只用英文、數字和符號。路徑裡有中文字時，`pnpm install` 在 Windows 上可能會直接中止、不顯示錯誤訊息。

## 設定（`agent/.env`）

語音辨識和翻譯各自可以選一個服務，修改 `agent/.env` 之後重新啟動即可：

| 設定 | 預設值 | 說明 |
|---|---|---|
| `ASR_PROVIDER` | `school` | 語音辨識用哪個服務：`school`、`groq`、`gemini`、`local` |
| `LLM_PROVIDER` | `school` | 翻譯用哪個服務：`school`、`groq`、`gemini`、`local` |
| `ASR_MODEL`、`LLM_MODEL` | （不設定） | 想用同一個服務的其他模型時才填，例如 `LLM_MODEL=Furen-large` |
| `CAPTION_LANGS` | `zh-TW,en,ja` | 提供的字幕語言，也就是字幕選單裡可以選的語言 |
| `TRANSLATE` | `true` | 管理者開關。設成 `false` 時完全不翻譯，字幕選單只剩「原文」，適合內容敏感、不想把內容送去翻譯的會議 |
| `SCHOOL_API_KEY`、`GROQ_API_KEY`、`GEMINI_API_KEY` | （自己填） | 各雲端服務的金鑰，只要填你選用的服務 |
| `LIVEKIT_URL`、`LIVEKIT_API_KEY`、`LIVEKIT_API_SECRET` | （自己填） | LiveKit Cloud 專案的連線資訊；`meet/.env.local` 也要填同一組 |

每個服務預設使用的模型如下（寫在 `agent.py` 的 `ASR_PRESETS`、`LLM_PRESETS`）：

| 服務 | 語音辨識模型 | 翻譯模型 |
|---|---|---|
| `school`（高雄科技大學 iAI 平台，需要該平台的金鑰） | `Asr` | `Furen-std` |
| `groq`（Groq） | `whisper-large-v3` | `openai/gpt-oss-120b` |
| `gemini`（Google Gemini） | `gemini-3.1-flash-lite`（把聲音交給模型寫逐字稿） | `gemini-3.1-flash-lite` |
| `local`（自己架設的服務） | 自己填 | 自己填 |

### 使用自己架設的服務（`local`）

如果你有自己的語音辨識或翻譯伺服器，只要它提供和 OpenAI 相同格式的 API（例如 faster-whisper 伺服器、Ollama），就可以把服務設成 `local`，再填入下面這些設定：

| 設定 | 範例 | 說明 |
|---|---|---|
| `LOCAL_ASR_URL` | `http://localhost:8000/v1` | 語音辨識伺服器的網址，要提供 `/audio/transcriptions` |
| `LOCAL_ASR_MODEL` | `large-v3` | 語音辨識模型名稱。要處理中英夾雜，建議用 Whisper large 版 |
| `LOCAL_LLM_URL` | `http://localhost:11434/v1` | 翻譯模型伺服器的網址，要提供 `/chat/completions`（Ollama 的預設埠是 11434） |
| `LOCAL_LLM_MODEL` | `translategemma:4b` | 翻譯模型名稱 |
| `LOCAL_API_KEY` | （留空） | 伺服器需要金鑰時才填 |

語音辨識和翻譯可以分開選，例如 `ASR_PROVIDER=groq`、`LLM_PROVIDER=local`。選了 `local` 卻沒填網址或模型名稱時，代理啟動後會直接告訴你缺少哪一項。

## 各服務的測試結果

用中文、英文、日文、中英夾雜各一句測試錄音（約 3–5 秒）比較：

| 服務 | 語音辨識速度 | 翻譯速度 | 備註 |
|---|---|---|---|
| 高科大 iAI | 約 0.2–1.3 秒 | 約 0.4 秒（Furen-std） | 準確度和 Groq 相當，但辨識結果沒有標點符號 |
| Groq | 約 0.4 秒 | 約 0.4 秒 | 最穩定、有標點符號；免費方案有使用次數限制 |
| Gemini | 約 2.5–6.6 秒 | 約 1.6–3.6 秒 | 準確，但太慢，不適合即時字幕 |

## 資料夾內容

| 路徑 | 內容 |
|---|---|
| `agent/agent.py` | 字幕代理程式 |
| `agent/.env.example` | 設定檔範本（不含金鑰） |
| `agent/requirements-lock.txt` | Python 套件版本清單 |
| `meet/` | 會議網頁（Next.js） |
| `meet/app/page.tsx` | 首頁：建立新會議、輸入會議代碼加入 |
| `meet/lib/JoinScreen.tsx` | 入會前的畫面：預覽鏡頭、輸入名字、複製邀請連結、選擇字幕語言 |
| `meet/lib/MeetingRoom.tsx` | 會議畫面：視訊方框、按鈕列（含字幕按鈕和左下角的會議代碼）、字幕位置 |
| `meet/lib/MeetingTile.tsx` | 參與者方框：沒開鏡頭時顯示名字圓圈 |
| `meet/lib/captions/` | 字幕功能：設定（`settings.tsx`）、字幕資料與按需翻譯（`data.ts`）、顯示（`CaptionView.tsx`）、字幕選單（`CaptionControl.tsx`） |
| `meet/lib/Logo.tsx` | Let's Meet 標誌（圖示檔是 `meet/public/images/caption-icon.svg`） |
| `start.ps1`、`stop.ps1` | Windows 的啟動和停止腳本 |
| `docs/images/` | README 用的執行畫面 |

## 致謝與授權

- 會議網頁改自 LiveKit 官方的 [LiveKit Meet](https://github.com/livekit-examples/meet)，依照 Apache License 2.0 使用，原始授權條款保留在 `meet/LICENSE`。
- 字幕代理使用 [LiveKit Agents](https://github.com/livekit/agents) 框架和 [Silero VAD](https://github.com/snakers4/silero-vad)。
