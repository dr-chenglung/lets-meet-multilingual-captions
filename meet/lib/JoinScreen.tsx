'use client';

/**
 * The screen before joining a meeting (like Google Meet's "Ready to join?"):
 * camera preview, mic / camera, name and the join button on the left;
 * meeting code, "copy invite link" and the caption language on the right.
 */
import React from 'react';
import Link from 'next/link';
import { LocalUserChoices, PreJoin } from '@livekit/components-react';
import { copyInviteLink } from './invite';
import {
  CaptionLang,
  DEFAULT_SETTINGS,
  LANG_NAMES,
  loadCaptionSettings,
  saveCaptionSettings,
} from './captions/settings';
import { Logo } from './Logo';
import styles from './JoinScreen.module.css';

const LANG_OPTIONS: { value: CaptionLang; label: string }[] = [
  { value: 'original', label: '原文（說什麼語言就顯示什麼語言）' },
  ...Object.entries(LANG_NAMES).map(([value, name]) => ({
    value,
    label: `${name}（外語加上${name}翻譯）`,
  })),
  { value: 'all', label: '全部語言 All' },
];

function CaptionLanguagePicker() {
  const [settings, setSettings] = React.useState(DEFAULT_SETTINGS);
  React.useEffect(() => setSettings(loadCaptionSettings()), []);

  const choose = (lang: CaptionLang) => {
    const next = { ...settings, lang, enabled: true };
    setSettings(next);
    saveCaptionSettings(next);
  };

  return (
    <label className={styles.field}>
      <span className={styles.label}>字幕語言 Caption language</span>
      <select
        className={`lk-form-control ${styles.select}`}
        value={settings.lang}
        onChange={(e) => choose(e.target.value)}
      >
        {LANG_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <span className={styles.hint}>進入會議後，也可以從 CC 按鈕旁的選單更改。</span>
    </label>
  );
}

export function JoinScreen({
  roomName,
  defaults,
  onSubmit,
  onError,
}: {
  roomName: string;
  defaults: Partial<LocalUserChoices>;
  onSubmit: (values: LocalUserChoices) => void;
  onError: (e: any) => void;
}) {
  return (
    <div className={styles.screen}>
      <header className={styles.topBar}>
        <Logo />
      </header>
      <div className={styles.page}>
        <section className={styles.info}>
          <h1 className={styles.title}>準備好加入了嗎？</h1>
          <p className={styles.subtitle}>Ready to join?</p>

          <div className={styles.field}>
            <span className={styles.label}>會議代碼 Meeting code</span>
            <div className={styles.codeRow}>
              <code className={styles.code}>{roomName}</code>
              <button
                className={`lk-button ${styles.copy}`}
                onClick={() => copyInviteLink(roomName)}
              >
                複製邀請連結
              </button>
            </div>
            <span className={styles.hint}>把連結傳給其他人，他們就能加入這場會議。</span>
          </div>

          <CaptionLanguagePicker />

          <Link href="/" className={styles.back}>
            ← 回到首頁
          </Link>
        </section>

        <section className={styles.preview}>
          <PreJoin
            defaults={defaults}
            onSubmit={onSubmit}
            onError={onError}
            micLabel="麥克風"
            camLabel="攝影機"
            userLabel="你的名字 Your name"
            joinLabel="加入會議 Join"
          />
        </section>
      </div>
    </div>
  );
}
