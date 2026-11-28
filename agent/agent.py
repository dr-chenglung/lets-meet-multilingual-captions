"""
Multilingual caption agent for LiveKit Meet.

For every participant who speaks:
  1. Silero VAD cuts the audio into sentences (0.9 s of silence ends a sentence).
  2. A speech-to-text (ASR) service turns the sentence into text. No language
     is sent, so the model detects it by itself. Mixed Chinese and English in
     one sentence works well with Whisper large models.
  3. The original text is sent to the room right away as a caption.
  4. A language model translates the text into the languages that viewers
     asked for (in parallel), and each translation is sent as its own caption.

Translation on demand:
  Each viewer's page sets the participant attribute "caption.want" to the
  caption language they chose: "" (original only, or captions off), a
  language code such as "en", or "all". The agent only translates into
  languages somebody wants, so when nobody wants a translation, no language
  model is called at all (pure caption mode).
  TRANSLATE=false in .env turns translation off for everyone.
  The agent publishes "caption.langs" and "caption.translate" as its own
  attributes, so the page knows which options to offer.

Which services to use is set in .env:
  ASR_PROVIDER = school | groq | gemini | local
  LLM_PROVIDER = school | groq | gemini | local
See ASR_PRESETS / LLM_PRESETS below for the URL, key and model of each.
ASR_MODEL / LLM_MODEL in .env (optional) override the preset model.

Every caption carries these extra attributes, so the frontend can show or
filter them:
  caption.lang   language code of this caption, e.g. "zh-TW", "en", "ja"
  caption.kind   "original" or "translation"
  caption.group  id shared by the original and its translations

Run:  .venv\\Scripts\\python.exe agent.py dev
"""

import asyncio
import base64
import logging
import os
import re
import time
from dataclasses import dataclass

import openai
from dotenv import load_dotenv
from livekit import rtc
from livekit.agents import (
    APIConnectOptions,
    AutoSubscribe,
    JobContext,
    WorkerOptions,
    cli,
    stt,
)
from livekit.agents.types import NOT_GIVEN, NotGivenOr
from livekit.agents.utils import AudioBuffer
from livekit.plugins import silero
from opencc import OpenCC

load_dotenv()

logger = logging.getLogger("multilang-caption-agent")
logger.setLevel(logging.INFO)

# ===== Service presets =====
SCHOOL = "https://www.iai.nkust.edu.tw/aihub/v1"
GROQ = "https://api.groq.com/openai/v1"
GEMINI = "https://generativelanguage.googleapis.com/v1beta/openai/"


@dataclass
class Service:
    url: str
    key_env: str | None  # name of the env var that holds the API key
    model: str
    # ASR: "transcriptions" = /audio/transcriptions (Whisper style)
    #      "chat-audio"     = send the audio to a chat model and ask for a transcript
    mode: str = "transcriptions"
    # LLM: reasoning_effort for thinking models (None = do not send)
    reasoning: str | None = None

    @property
    def api_key(self) -> str:
        # Self-hosted servers usually need no key, but the client wants one.
        return (os.getenv(self.key_env, "") if self.key_env else "") or "not-needed"


# "local" = your own OpenAI-compatible servers (e.g. a faster-whisper server
# and Ollama). Fill LOCAL_ASR_URL / LOCAL_ASR_MODEL / LOCAL_LLM_URL /
# LOCAL_LLM_MODEL (and LOCAL_API_KEY if needed) in .env.
ASR_PRESETS = {
    "local": Service(os.getenv("LOCAL_ASR_URL", ""), "LOCAL_API_KEY", os.getenv("LOCAL_ASR_MODEL", "")),
    "school": Service(SCHOOL, "SCHOOL_API_KEY", "Asr"),
    "groq": Service(GROQ, "GROQ_API_KEY", "whisper-large-v3"),
    "gemini": Service(GEMINI, "GEMINI_API_KEY", "gemini-3.1-flash-lite", mode="chat-audio"),
}
LLM_PRESETS = {
    "local": Service(os.getenv("LOCAL_LLM_URL", ""), "LOCAL_API_KEY", os.getenv("LOCAL_LLM_MODEL", "")),
    "school": Service(SCHOOL, "SCHOOL_API_KEY", "Furen-std"),
    "groq": Service(GROQ, "GROQ_API_KEY", "openai/gpt-oss-120b", reasoning="low"),
    "gemini": Service(GEMINI, "GEMINI_API_KEY", "gemini-3.1-flash-lite"),
}


def pick(presets: dict[str, Service], provider_env: str, model_env: str) -> Service:
    name = os.getenv(provider_env, "school").strip().lower()
    if name not in presets:
        raise SystemExit(f"{provider_env}={name!r} is not one of {list(presets)}")
    svc = presets[name]
    if os.getenv(model_env):
        svc = Service(**{**svc.__dict__, "model": os.environ[model_env]})
    if not svc.url or not svc.model:
        kind = "ASR" if provider_env.startswith("ASR") else "LLM"
        raise SystemExit(
            f"{provider_env}={name} needs LOCAL_{kind}_URL and LOCAL_{kind}_MODEL in .env"
        )
    return svc


CAPTION_LANGS = [
    x.strip() for x in os.getenv("CAPTION_LANGS", "zh-TW,en,ja").split(",") if x.strip()
]
# Admin switch: TRANSLATE=false means captions in the original language only.
TRANSLATE = os.getenv("TRANSLATE", "true").strip().lower() not in ("false", "0", "no", "off")


def wanted_targets(source: str, wants: list[str]) -> list[str]:
    """Languages to translate a sentence into.

    wants: the "caption.want" attribute of every viewer ("", a language code, or "all").
    Returns the wanted caption languages other than the sentence's own language.
    """
    if not TRANSLATE:
        return []
    langs: set[str] = set()
    for w in wants:
        if w == "all":
            langs.update(CAPTION_LANGS)
        elif w in CAPTION_LANGS:
            langs.add(w)
    return [lang for lang in CAPTION_LANGS if lang in langs and lang != source]

# Language names used in the prompts.
LANG_NAMES = {
    "zh-TW": "Traditional Chinese",
    "en": "English",
    "ja": "Japanese",
}

# Whisper sometimes "hears" these sentences in silence or noise. Drop them.
HALLUCINATIONS = {
    "謝謝觀看", "谢谢观看", "謝謝大家", "請不吝點贊訂閱轉發打賞支持明鏡與點點欄目",
    "字幕由amara.org社區提供", "thank you.", "thanks for watching!",
    "thank you for watching.", "ご視聴ありがとうございました",
}

_s2tw = OpenCC("s2twp")  # Simplified -> Traditional (Taiwan wording)

_KANA = re.compile(r"[぀-ヿ]")
_HAN = re.compile(r"[一-鿿]")


def detect_lang(text: str, asr_lang: str) -> str:
    """Decide the caption language from the text itself.

    Japanese almost always has kana; Chinese has Han characters without kana
    (mixed Chinese + English counts as Chinese); everything else is English.
    The ASR's own guess is only used when the text has no letters at all.
    """
    if _KANA.search(text):
        return "ja"
    if _HAN.search(text):
        return "zh-TW"
    if re.search(r"[A-Za-z]", text):
        return "en"
    return {"zh": "zh-TW", "chinese": "zh-TW", "ja": "ja", "japanese": "ja"}.get(
        asr_lang.lower(), "en"
    )


TRANSCRIBE_PROMPT = (
    "Transcribe this audio exactly as spoken. Keep every word in the language it "
    "was spoken in (for example, keep English words in English inside a Chinese "
    "sentence). Write Chinese in Traditional Chinese characters. Do not put spaces "
    "between Chinese or Japanese words. Output only the transcript, with no "
    "explanation. If there is no speech, output nothing."
)


class AutoLangSTT(stt.STT):
    """Speech-to-text over an OpenAI-compatible API, with automatic language detection.

    The livekit openai plugin always sends a language ("en" by default, or ""
    when detection is on, which many servers reject), so we call the API
    ourselves and leave the language out.
    """

    def __init__(self, svc: Service) -> None:
        super().__init__(
            capabilities=stt.STTCapabilities(streaming=False, interim_results=False)
        )
        self._svc = svc
        self._client = openai.AsyncOpenAI(base_url=svc.url, api_key=svc.api_key)

    @property
    def model(self) -> str:
        return self._svc.model

    @property
    def provider(self) -> str:
        return self._svc.url

    async def transcribe_wav(self, wav: bytes) -> tuple[str, str]:
        """Return (text, language guessed by the service or "")."""
        if self._svc.mode == "chat-audio":
            resp = await self._client.chat.completions.create(
                model=self._svc.model,
                messages=[{
                    "role": "user",
                    "content": [
                        {"type": "text", "text": TRANSCRIBE_PROMPT},
                        {"type": "input_audio", "input_audio": {
                            "data": base64.b64encode(wav).decode(), "format": "wav"}},
                    ],
                }],
                timeout=30,
            )
            return (resp.choices[0].message.content or "").strip(), ""

        file = ("speech.wav", wav, "audio/wav")
        try:
            # verbose_json also returns the detected language.
            resp = await self._client.audio.transcriptions.create(
                file=file, model=self._svc.model, response_format="verbose_json", timeout=30
            )
            return resp.text or "", getattr(resp, "language", "") or ""
        except openai.BadRequestError:
            # Some servers do not support verbose_json.
            resp = await self._client.audio.transcriptions.create(
                file=file, model=self._svc.model, response_format="json", timeout=30
            )
            return resp.text or "", ""

    async def _recognize_impl(
        self,
        buffer: AudioBuffer,
        *,
        language: NotGivenOr[str] = NOT_GIVEN,
        conn_options: APIConnectOptions,
    ) -> stt.SpeechEvent:
        text, lang = await self.transcribe_wav(rtc.combine_audio_frames(buffer).to_wav_bytes())
        return stt.SpeechEvent(
            type=stt.SpeechEventType.FINAL_TRANSCRIPT,
            alternatives=[stt.SpeechData(text=text, language=lang)],
        )


class Translator:
    """Translate one sentence into one target language with a chat model."""

    def __init__(self, svc: Service) -> None:
        self._svc = svc
        self._client = openai.AsyncOpenAI(base_url=svc.url, api_key=svc.api_key)

    async def __call__(self, text: str, source: str, target: str) -> str:
        src, tgt = LANG_NAMES.get(source, source), LANG_NAMES.get(target, target)
        prompt = (
            f"You are a professional {src} ({source}) to {tgt} ({target}) translator. "
            f"Your goal is to accurately convey the meaning and nuances of the original "
            f"{src} text while adhering to {tgt} grammar, vocabulary, and cultural "
            f"sensitivities.\n"
            f"Produce only the {tgt} translation, without any additional explanations "
            f"or commentary. Please translate the following {src} text into {tgt}:\n\n\n"
            f"{text}"
        )
        extra = {"reasoning_effort": self._svc.reasoning} if self._svc.reasoning else {}
        resp = await self._client.chat.completions.create(
            model=self._svc.model,
            messages=[{"role": "user", "content": prompt}],
            max_tokens=1024,
            timeout=30,
            **extra,
        )
        out = (resp.choices[0].message.content or "").strip()
        if target == "zh-TW":
            out = _s2tw.convert(out)
        return out


async def entrypoint(ctx: JobContext):
    asr_svc = pick(ASR_PRESETS, "ASR_PROVIDER", "ASR_MODEL")
    llm_svc = pick(LLM_PRESETS, "LLM_PROVIDER", "LLM_MODEL")
    translate = Translator(llm_svc)

    await ctx.connect(auto_subscribe=AutoSubscribe.AUDIO_ONLY)
    logger.info(f"🎙️ Joined room: {ctx.room.name}")
    # Tell the pages which caption languages exist and whether translation is on.
    await ctx.room.local_participant.set_attributes({
        "caption.langs": ",".join(CAPTION_LANGS),
        "caption.translate": "true" if TRANSLATE else "false",
    })

    # StreamAdapter + VAD turns the non-streaming HTTP ASR into a stream:
    # it buffers audio until VAD says the sentence has ended.
    stt_service = stt.StreamAdapter(
        stt=AutoLangSTT(asr_svc),
        vad=silero.VAD.load(min_silence_duration=0.9),
    )

    async def send_caption(
        text: str,
        *,
        lang: str,
        kind: str,
        group: str,
        track: rtc.Track,
        participant: rtc.RemoteParticipant,
    ) -> None:
        name = participant.name or participant.identity
        await ctx.room.local_participant.send_text(
            text,
            topic="lk.transcription",
            attributes={
                "lk.transcribed_track_id": track.sid,
                "lk.transcription_final": "true",
                "lk.segment_id": f"{group}-{lang}",
                "lk.participant_identity": participant.identity,
                "lk.participant_name": name,
                "caption.lang": lang,
                "caption.kind": kind,
                "caption.group": group,
            },
        )

    async def handle_sentence(
        text: str, asr_lang: str, track: rtc.Track, participant: rtc.RemoteParticipant
    ) -> None:
        name = participant.name or participant.identity
        source = detect_lang(text, asr_lang)
        if source == "zh-TW":
            text = _s2tw.convert(text)
        group = f"{track.sid}-{int(time.time() * 1_000_000)}"
        logger.info(f"💬 {name} [{source}]: {text}")

        # 1. Original caption first, so people see it without waiting.
        await send_caption(
            text, lang=source, kind="original", group=group,
            track=track, participant=participant,
        )

        # 2. Translations into the languages viewers asked for, in parallel.
        wants = [
            (p.attributes or {}).get("caption.want", "")
            for p in ctx.room.remote_participants.values()
        ]
        targets = wanted_targets(source, wants)

        async def one(target: str) -> None:
            try:
                out = await translate(text, source, target)
            except Exception as e:
                logger.error(f"❌ Translate {source}->{target} failed: {e}")
                return
            if out:
                logger.info(f"🌐 {name} [{target}]: {out}")
                await send_caption(
                    out, lang=target, kind="translation", group=group,
                    track=track, participant=participant,
                )

        await asyncio.gather(*(one(t) for t in targets))

    async def transcribe_participant(track: rtc.Track, participant: rtc.RemoteParticipant):
        name = participant.name or participant.identity
        logger.info(f"📝 Start captioning {name}")
        audio_stream = rtc.AudioStream(track)
        stt_stream = stt_service.stream()

        async def push_audio():
            async for event in audio_stream:
                stt_stream.push_frame(event.frame)
            await stt_stream.aclose()

        async def read_results():
            async for event in stt_stream:
                if event.type != stt.SpeechEventType.FINAL_TRANSCRIPT:
                    continue
                alt = event.alternatives[0]
                text = alt.text.strip()
                if not text or text.lower() in HALLUCINATIONS:
                    continue
                # Do not block the next sentence while this one is translated.
                asyncio.create_task(handle_sentence(text, alt.language, track, participant))

        try:
            await asyncio.gather(push_audio(), read_results())
        except Exception as e:
            logger.error(f"❌ Caption task error ({name}): {e}")

    @ctx.room.on("track_subscribed")
    def on_track_subscribed(track, publication, participant):
        if track.kind == rtc.TrackKind.KIND_AUDIO:
            asyncio.create_task(transcribe_participant(track, participant))

    for participant in ctx.room.remote_participants.values():
        for pub in participant.track_publications.values():
            if pub.track is not None and pub.kind == rtc.TrackKind.KIND_AUDIO:
                asyncio.create_task(transcribe_participant(pub.track, participant))

    logger.info(
        f"✅ Ready. ASR={asr_svc.model} @ {asr_svc.url}, "
        f"LLM={llm_svc.model} @ {llm_svc.url}, langs={CAPTION_LANGS}, translate={TRANSLATE}"
    )


if __name__ == "__main__":
    cli.run_app(WorkerOptions(entrypoint_fnc=entrypoint))
