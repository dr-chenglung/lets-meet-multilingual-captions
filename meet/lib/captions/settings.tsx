'use client';

import React from 'react';

/** 'original' = the language each sentence was spoken in; 'all' = every caption language. */
export type CaptionLang = 'original' | 'all' | string;
export type CaptionSize = 'S' | 'M' | 'L' | 'XL';
export type CaptionPosition = 'bottom' | 'side';

export interface CaptionSettings {
  enabled: boolean;
  lang: CaptionLang;
  /** When a translation language is chosen, also show the original sentence. */
  showOriginal: boolean;
  size: CaptionSize;
  position: CaptionPosition;
  highContrast: boolean;
}

export const DEFAULT_SETTINGS: CaptionSettings = {
  enabled: true,
  lang: 'original',
  showOriginal: true,
  size: 'M',
  position: 'bottom',
  highContrast: false,
};

export const SIZES: CaptionSize[] = ['S', 'M', 'L', 'XL'];

/** Display names of the caption languages, written in each language. */
export const LANG_NAMES: Record<string, string> = {
  'zh-TW': '中文',
  en: 'English',
  ja: '日本語',
};

/** Short tags shown in front of each caption line. */
export const LANG_TAGS: Record<string, string> = {
  'zh-TW': '中',
  en: 'EN',
  ja: '日',
};

const STORAGE_KEY = 'caption-settings-v1';

/** Saved caption choices (also used by the pre-join page, before the meeting starts). */
export function loadCaptionSettings(): CaptionSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    return { ...DEFAULT_SETTINGS, ...saved };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveCaptionSettings(settings: CaptionSettings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    /* private mode: keep the choice for this visit only */
  }
}

interface CaptionSettingsContextValue {
  settings: CaptionSettings;
  update: (patch: Partial<CaptionSettings>) => void;
}

const CaptionSettingsContext = React.createContext<CaptionSettingsContextValue | null>(null);

/** Holds each viewer's caption choices and keeps them in localStorage. */
export function CaptionSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = React.useState<CaptionSettings>(DEFAULT_SETTINGS);

  // Read the saved choices after mount (localStorage only exists in the browser).
  React.useEffect(() => setSettings(loadCaptionSettings()), []);

  const update = React.useCallback((patch: Partial<CaptionSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveCaptionSettings(next);
      return next;
    });
  }, []);

  const value = React.useMemo(() => ({ settings, update }), [settings, update]);
  return (
    <CaptionSettingsContext.Provider value={value}>{children}</CaptionSettingsContext.Provider>
  );
}

export function useCaptionSettings(): CaptionSettingsContextValue {
  const ctx = React.useContext(CaptionSettingsContext);
  if (!ctx) throw new Error('useCaptionSettings must be used inside CaptionSettingsProvider');
  return ctx;
}
