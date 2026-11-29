<p align="center">
  <img src="meet/public/images/caption-icon.svg" width="88" alt="Let's Meet logo">
</p>

<h1 align="center">Let's Meet: Multilingual Live Captions for Meetings</h1>

<p align="center">
  <a href="README.md">中文</a> | <b>English</b>
</p>

Let's Meet is a video meeting system for many people. It adds live captions to every sentence. People can speak Chinese, English or Japanese. The system finds the language of each sentence by itself. It first shows the sentence in the **original language**. If you want, it can also show a **translation**. It also works when one sentence mixes Chinese and English, for example "這個 model 的 performance 很好" ("The performance of this model is very good").

The captions work like the captions on YouTube or Google Meet. Each person clicks the **字幕 (Captions)** button at the bottom to turn captions on or off. In the caption menu, each person chooses the language, the text size and the position. Your choices change only your own screen.

> The user interface is in Chinese, with English words next to the main items. The captions can be in Chinese, English or Japanese.

## Demo video

Click the picture below to watch the full demo video on YouTube (about 1.5 minutes, with sound). A note at the top of the video tells you which feature you are looking at, in Chinese and in English.

[![Let's Meet demo video](docs/images/video-cover.png)](https://youtu.be/hmqudMFKDrw)

## Main features

| Feature | What it does |
|---|---|
| Finds the language by itself | You can speak Chinese, English, Japanese, or mix Chinese and English. You do not need to set anything first |
| Captions only | By default, the captions show only the original language. This is useful for people who cannot hear well, for classes in one language, and for language learning (for example, read the English while you listen) |
| Choose a translation language | Each person can choose 中文 (Chinese), English, 日本語 (Japanese) or 全部語言 (all languages). The translation is shown under the original sentence |
| Translates only what people need | The caption agent translates only into the languages that someone has chosen. If nobody wants a translation, it does not call the translation model at all |
| Change how captions look | Four text sizes, two positions (bottom of the screen or a side panel), and a high-contrast mode. Your choices are saved |
| Moves away from shared screens | When someone shares a screen, the captions move to the side panel, so they do not cover the slides. When sharing stops, they go back to the bottom |
| Join with a meeting code | On the home page you can start a new meeting, or type a meeting code to join one. In the meeting, click the code in the lower-left corner to copy the invite link |
| Name circles | If a camera is off, the tile shows the first letter of the person's name, in a different color for each person. A ring lights up around the person who is speaking |

## Example: a class project meeting

Three people join an online meeting. Each person speaks a different language:

- **王老師 (Teacher Wang)** speaks Chinese, and uses some English words for technical terms.
- **Emily** speaks English.
- **Yuki** speaks Japanese.

The viewer, **林同學 (student Lin)**, reads Chinese. At first, Lin reads the captions in the original languages. Then Lin changes the caption language to 中文 (Chinese), so a Chinese translation appears under each sentence in another language. The six pictures below come from the demo video.

**① Home page**: Start a new meeting, or type a meeting code or link that someone sent you.

![Home page](docs/images/01-home.png)

**② Before joining**: Type your name. You can also choose the caption language here. The microphone and the camera are off at first; you turn them on when you need them. Click 複製邀請連結 (Copy invite link) to send the meeting link to other people.

![Before joining](docs/images/02-prejoin.png)

**③ Original language by default**: Each sentence is shown in the language that was spoken. Each sentence is one block, with the speaker's name on top.

![Captions in the original language](docs/images/03-original-captions.png)

**④ Open the caption menu and choose 中文 (Chinese)**: Click the arrow next to the 字幕 (Captions) button to open the menu. The top line of the menu shows whether the caption service is connected.

![Caption menu](docs/images/04-caption-menu.png)

**⑤ Chinese translation under sentences in other languages**: After Lin chooses Chinese, a Chinese translation marked 中 appears under sentences in other languages, for example under Yuki's Japanese. Teacher Wang already speaks Chinese, so those sentences need no translation.

![Original sentences with Chinese translations](docs/images/05-chinese-translation.png)

**⑥ The teacher shares slides**: The slides are shown large, and the captions move to the side panel so they do not cover the slides. You can scroll up in the side panel to read the whole meeting.

![Captions move to the side panel during screen sharing](docs/images/06-screen-share-sidebar.png)

> These pictures were made with three simulated people. Their voices were made by text-to-speech, and their cameras are off.

## Caption menu and keyboard shortcuts

| Item | Choices | Default |
|---|---|---|
| 字幕語言 (Caption language) | Original, 中文, English, 日本語, All languages | Original |
| 同時顯示原文 (Show original) | When you choose one translation language, also show the original sentence | On |
| 字體大小 (Text size) | Small, Medium, Large, Extra large | Medium |
| 位置 (Position) | Bottom of the screen (shows the last two sentences), Side panel (keeps the whole meeting) | Bottom |
| 高對比 (High contrast) | Black background and bold text | Off |

Keyboard shortcuts: press `C` to turn captions on or off, and `+` or `-` to change the text size. The shortcuts do not work while you type in the chat. Your settings are saved in the browser and used again in your next meeting. On narrow screens, such as phones, the captions are always at the bottom and show only the last sentence.

## How it works

The system has two parts:

- **The meeting web app** (`meet/`): made with Next.js. It shows the video, the buttons and the captions.
- **The caption agent** (`agent/`): a Python program. It joins every meeting as an "agent", listens to each person, and sends the captions back to the meeting.

Both parts connect to [LiveKit](https://livekit.io). LiveKit is an open-source platform for real-time audio and video. It sends the sound, the video and the captions between the people in a meeting.

```mermaid
flowchart LR
    P["A person speaks"] --> R["LiveKit meeting room"]
    R --> V
    subgraph A["Caption agent: agent/agent.py"]
        V["1. Find the end of the sentence<br/>Silero VAD"] --> S["2. Speech to text<br/>ASR service"]
        S --> O["3. Original caption"]
        S --> T["4. Translate<br/>LLM service"]
    end
    O --> B["Each person's browser<br/>shows captions by their own settings"]
    T --> B
    W["Caption language each person chose<br/>caption.want"] -. decides which languages to translate into .-> T
```

Every sentence goes through these four steps:

1. **Find the end of the sentence**: Silero VAD (voice activity detection) decides when a sentence ends. A pause longer than 0.9 seconds ends a sentence.
2. **Speech to text**: The sentence is sent to a speech recognition (ASR) service. The program does not tell the model the language; the model finds it by itself.
3. **Send the original caption**: The program finds the language from the text: Japanese if it has kana, Chinese if it has Chinese characters, and English for everything else. Simplified Chinese is changed to Traditional Chinese. Then the caption is shown at once.
4. **Send the translations**: The sentence is translated only into the languages that someone has chosen. Several languages are translated at the same time. The caption language that each person chooses is saved in that person's participant attribute `caption.want`. The caption agent reads these attributes to decide which languages it needs. If everyone reads only the original language, the translation model is not called at all.

## Install and run

### What you need

| Item | Notes |
|---|---|
| A [LiveKit Cloud](https://cloud.livekit.io) account | The free plan is enough. After you create a project, you get `LIVEKIT_URL`, `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET` |
| A key for a speech recognition and translation service | You need at least one, for example [Groq](https://console.groq.com) (has a free plan) or [Gemini](https://aistudio.google.com). You can also use your own servers |
| Python 3.11 and [uv](https://docs.astral.sh/uv/) | To run the caption agent |
| [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) (optional) | Lets people on other computers join through a public address. On Windows, install it with `winget install Cloudflare.cloudflared`. No account is needed |
| Node.js 18 or newer and [pnpm](https://pnpm.io) | To run the meeting web app |

### Steps

**1. Download the project**

```bash
git clone https://github.com/dr-chenglung/lets-meet-multilingual-captions.git
cd lets-meet-multilingual-captions
```

**2. Install the caption agent**

```bash
cd agent
uv venv --python 3.11
uv pip install -r requirements-lock.txt
cp .env.example .env      # on Windows: copy .env.example .env
```

Open `agent/.env`. Fill in the three LiveKit settings, and choose your speech recognition and translation services (see "Settings" below).

**3. Install the meeting web app**

```bash
cd ../meet
pnpm install
cp .env.example .env.local      # on Windows: copy .env.example .env.local
```

Open `meet/.env.local` and fill in the same three LiveKit settings as in `agent/.env`.

**4. Start**

On Windows, run these in the top folder of the project:

```powershell
.\start.ps1           # starts the caption agent, the web app and a public address, then opens the browser
.\start.ps1 -Local    # use it on this computer only, with no public address
.\stop.ps1            # stops everything and closes the windows
```

You can also double-click `start.bat` and `stop.bat`. Before it starts, `start.ps1` checks that it can reach the services you chose.

**Public address**: if cloudflared is installed, `start.ps1` uses a Cloudflare quick tunnel to get an address like `https://xxxx.trycloudflare.com`. It shows the address in the window, copies it to the clipboard, and opens the browser with it. Because of this, the invite link in the meeting is the public address, and people on other computers can join with it.

- HTTPS is required. Browsers allow the microphone and camera only on `https://` addresses or on `localhost`. People who open `http://IP:3000` cannot speak.
- The address is different every time you start, so send the new link each time.
- A new address can take 10 to 20 seconds before it works.
- Anyone with the address can join the meeting and use your LiveKit and speech service quota. Run `stop.ps1` when you finish.

On other systems, open two terminals and run:

```bash
cd agent && .venv/bin/python agent.py dev     # caption agent
cd meet && pnpm dev                           # meeting web app
```

Then open <http://localhost:3000> in your browser, click 建立新會議 (New meeting), and send the meeting link to other people. To let other computers join, also run `cloudflared tunnel --url http://localhost:3000` to get a public address, and open the meeting with that address.

> Use only English letters, numbers and symbols in the path of the project folder. On Windows, `pnpm install` can stop without an error message when the path has Chinese characters.

## Settings (`agent/.env`)

You can choose one service for speech recognition and one for translation. Change `agent/.env`, then start the agent again:

| Setting | Default | What it does |
|---|---|---|
| `ASR_PROVIDER` | `school` | The speech recognition service: `school`, `groq`, `gemini` or `local` |
| `LLM_PROVIDER` | `school` | The translation service: `school`, `groq`, `gemini` or `local` |
| `ASR_MODEL`, `LLM_MODEL` | (not set) | Set these only to use another model of the same service, for example `LLM_MODEL=Furen-large` |
| `CAPTION_LANGS` | `zh-TW,en,ja` | The caption languages. These are the languages you can choose in the caption menu |
| `TRANSLATE` | `true` | A switch for the meeting owner. With `false`, nothing is translated and the caption menu shows only the original language. Use it when the meeting content must not be sent to a translation service |
| `SCHOOL_API_KEY`, `GROQ_API_KEY`, `GEMINI_API_KEY` | (your keys) | Keys for the cloud services. You only need the keys of the services you use |
| `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | (your keys) | The connection details of your LiveKit Cloud project. Put the same values in `meet/.env.local` |

The default models of each service are listed below. They are set in `ASR_PRESETS` and `LLM_PRESETS` in `agent.py`.

| Service | Speech recognition model | Translation model |
|---|---|---|
| `school` (the iAI platform of National Kaohsiung University of Science and Technology; you need a key for it) | `Asr` | `Furen-std` |
| `groq` (Groq) | `whisper-large-v3` | `openai/gpt-oss-120b` |
| `gemini` (Google Gemini) | `gemini-3.1-flash-lite` (the model writes down what it hears) | `gemini-3.1-flash-lite` |
| `local` (your own servers) | You set it | You set it |

### Use your own servers (`local`)

If you run your own speech recognition or translation server, you can use it when it has the same API format as OpenAI (for example, a faster-whisper server or Ollama). Set the service to `local` and fill in these settings:

| Setting | Example | What it does |
|---|---|---|
| `LOCAL_ASR_URL` | `http://localhost:8000/v1` | The address of your speech recognition server. It must offer `/audio/transcriptions` |
| `LOCAL_ASR_MODEL` | `large-v3` | The speech recognition model. For sentences that mix Chinese and English, use a large Whisper model |
| `LOCAL_LLM_URL` | `http://localhost:11434/v1` | The address of your translation server. It must offer `/chat/completions` (Ollama uses port 11434 by default) |
| `LOCAL_LLM_MODEL` | `translategemma:4b` | The translation model |
| `LOCAL_API_KEY` | (empty) | Fill this in only if your server needs a key |

You can choose speech recognition and translation separately, for example `ASR_PROVIDER=groq` and `LLM_PROVIDER=local`. If you choose `local` but leave out the address or the model name, the agent tells you which setting is missing when it starts.

## Test results of the services

We tested one short recording (about 3 to 5 seconds) in each of Chinese, English, Japanese, and mixed Chinese and English:

| Service | Speech recognition time | Translation time | Notes |
|---|---|---|---|
| NKUST iAI | about 0.2–1.3 s | about 0.4 s (Furen-std) | As accurate as Groq, but the text has no punctuation |
| Groq | about 0.4 s | about 0.4 s | The most stable, with punctuation. The free plan has usage limits |
| Gemini | about 2.5–6.6 s | about 1.6–3.6 s | Accurate, but too slow for live captions |

## Folder contents

| Path | Contents |
|---|---|
| `agent/agent.py` | The caption agent |
| `agent/.env.example` | A settings template (no keys) |
| `agent/requirements-lock.txt` | The list of Python package versions |
| `meet/` | The meeting web app (Next.js) |
| `meet/app/page.tsx` | The home page: start a new meeting, or join with a meeting code |
| `meet/lib/JoinScreen.tsx` | The page before joining: camera preview, name, copy invite link, caption language |
| `meet/lib/MeetingRoom.tsx` | The meeting screen: video tiles, the button bar (with the Captions button and the meeting code in the lower-left corner), and the caption position |
| `meet/lib/MeetingTile.tsx` | A person's tile: shows a name circle when the camera is off |
| `meet/lib/captions/` | The caption feature: settings (`settings.tsx`), caption data and on-demand translation (`data.ts`), display (`CaptionView.tsx`), caption menu (`CaptionControl.tsx`) |
| `meet/lib/Logo.tsx` | The Let's Meet logo (the icon file is `meet/public/images/caption-icon.svg`) |
| `start.ps1`, `stop.ps1` | Start and stop scripts for Windows |
| `docs/images/` | Screenshots for the README |

## Credits and license

- The meeting web app is based on [LiveKit Meet](https://github.com/livekit-examples/meet) by LiveKit, used under the Apache License 2.0. The original license is kept in `meet/LICENSE`.
- The caption agent uses the [LiveKit Agents](https://github.com/livekit/agents) framework and [Silero VAD](https://github.com/snakers4/silero-vad).
