'use client';

import React from 'react';
import {
  useConnectionState,
  useRoomContext,
  useTranscriptions,
} from '@livekit/components-react';
import { ConnectionState, RoomEvent } from 'livekit-client';
import { CaptionSettings } from './settings';

const FALLBACK_LANGS = ['zh-TW', 'en', 'ja'];

export interface CaptionAgentState {
  /** The caption agent is in the room. */
  connected: boolean;
  /** Caption languages the agent offers, e.g. ['zh-TW', 'en', 'ja']. */
  langs: string[];
  /** false when the admin turned translation off (TRANSLATE=false). */
  translate: boolean;
}

/** Finds the caption agent in the room and reads the attributes it publishes. */
export function useCaptionAgent(): CaptionAgentState {
  const room = useRoomContext();

  const read = React.useCallback((): CaptionAgentState => {
    const agent = Array.from(room.remoteParticipants.values()).find((p) => p.isAgent);
    if (!agent) return { connected: false, langs: FALLBACK_LANGS, translate: false };
    const attrs = agent.attributes ?? {};
    const langs = (attrs['caption.langs'] ?? '').split(',').filter(Boolean);
    return {
      connected: true,
      langs: langs.length ? langs : FALLBACK_LANGS,
      translate: attrs['caption.translate'] !== 'false',
    };
  }, [room]);

  const [state, setState] = React.useState<CaptionAgentState>(read);

  React.useEffect(() => {
    const refresh = () => setState(read());
    const events = [
      RoomEvent.Connected,
      RoomEvent.ParticipantConnected,
      RoomEvent.ParticipantDisconnected,
      RoomEvent.ParticipantAttributesChanged,
    ];
    events.forEach((e) => room.on(e, refresh));
    refresh();
    return () => {
      events.forEach((e) => room.off(e, refresh));
    };
  }, [room, read]);

  return state;
}

/**
 * Tells the caption agent which translation this viewer wants, through the
 * "caption.want" attribute: '' (original only or captions off), a language
 * code, or 'all'. The agent only translates into languages somebody wants.
 */
export function usePublishCaptionWant(settings: CaptionSettings, agent: CaptionAgentState) {
  const room = useRoomContext();
  const connection = useConnectionState();

  const want =
    !settings.enabled || !agent.translate || settings.lang === 'original' ? '' : settings.lang;

  React.useEffect(() => {
    if (connection !== ConnectionState.Connected) return;
    if ((room.localParticipant.attributes ?? {})['caption.want'] === want) return;
    room.localParticipant.setAttributes({ 'caption.want': want }).catch((e) => {
      console.warn('Could not set caption.want (token needs canUpdateOwnMetadata)', e);
    });
  }, [room, connection, want]);
}

export interface CaptionGroup {
  /** Id shared by a sentence and its translations. */
  id: string;
  speaker: string;
  originalLang: string;
  original?: string;
  /** Translations of the sentence, by language code. */
  translations: Record<string, string>;
}

/** Groups the caption streams sent by the agent: one group per spoken sentence. */
export function useCaptionGroups(): CaptionGroup[] {
  const transcriptions = useTranscriptions();

  return React.useMemo(() => {
    const groups = new Map<string, CaptionGroup>();
    for (const t of transcriptions) {
      const info = (t as any).streamInfo;
      const attrs: Record<string, string> = info?.attributes ?? {};
      const id = attrs['caption.group'] ?? info?.id ?? `${groups.size}`;
      const lang = attrs['caption.lang'] ?? '';
      const kind = attrs['caption.kind'] ?? 'original';
      const speaker =
        attrs['lk.participant_name'] ||
        attrs['lk.participant_identity'] ||
        t.participantInfo?.identity ||
        '';

      let g = groups.get(id);
      if (!g) {
        g = { id, speaker, originalLang: '', translations: {} };
        groups.set(id, g);
      }
      if (kind === 'translation') {
        g.translations[lang] = t.text;
      } else {
        g.original = t.text;
        g.originalLang = lang;
      }
    }
    return Array.from(groups.values());
  }, [transcriptions]);
}

export interface CaptionLine {
  lang: string;
  text: string;
  kind: 'original' | 'translation';
}

/** Which lines of a sentence this viewer should see, based on their settings. */
export function linesFor(
  g: CaptionGroup,
  settings: CaptionSettings,
  agent: CaptionAgentState,
): CaptionLine[] {
  const original: CaptionLine | null =
    g.original !== undefined ? { lang: g.originalLang, text: g.original, kind: 'original' } : null;
  const tr = (lang: string): CaptionLine | null =>
    g.translations[lang] ? { lang, text: g.translations[lang], kind: 'translation' } : null;
  const keep = (lines: (CaptionLine | null)[]) => lines.filter((l): l is CaptionLine => !!l);

  if (!agent.translate || settings.lang === 'original') return keep([original]);

  if (settings.lang === 'all') {
    return keep([original, ...agent.langs.filter((l) => l !== g.originalLang).map(tr)]);
  }

  // One chosen language.
  if (g.originalLang === settings.lang) return keep([original]);
  const translation = tr(settings.lang);
  if (!translation) return keep([original]); // translation still on its way
  return keep(settings.showOriginal ? [original, translation] : [translation]);
}
