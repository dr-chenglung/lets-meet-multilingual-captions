'use client';

import React from 'react';
import styles from './captions.module.css';
import { CaptionAgentState } from './data';
import {
  CaptionLang,
  CaptionPosition,
  CaptionSize,
  LANG_NAMES,
  SIZES,
  useCaptionSettings,
} from './settings';

const SIZE_LABELS: Record<CaptionSize, string> = { S: '小', M: '中', L: '大', XL: '特大' };

function CcIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <rect
        x="1"
        y="3"
        width="14"
        height="10"
        rx="2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <text x="8" y="10.6" textAnchor="middle" fontSize="6" fontWeight="700" fill="currentColor">
        CC
      </text>
    </svg>
  );
}

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
}

/** The CC button in the control bar, with a settings menu (like YouTube / Google Meet). */
export function CaptionControl({
  agent,
  showText,
}: {
  agent: CaptionAgentState;
  showText: boolean;
}) {
  const { settings, update } = useCaptionSettings();
  const [open, setOpen] = React.useState(false);
  const boxRef = React.useRef<HTMLDivElement>(null);

  // Keyboard shortcuts: C = captions on/off, + / - = text size.
  // A ref keeps the latest settings, so quick repeated key presses all count.
  const latest = React.useRef(settings);
  latest.current = settings;
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      const settings = latest.current;
      const i = SIZES.indexOf(settings.size);
      const press = (patch: Partial<typeof settings>) => {
        latest.current = { ...settings, ...patch };
        update(patch);
      };
      if (e.key === 'c' || e.key === 'C') press({ enabled: !settings.enabled });
      else if ((e.key === '+' || e.key === '=') && i < SIZES.length - 1)
        press({ size: SIZES[i + 1] });
      else if ((e.key === '-' || e.key === '_') && i > 0) press({ size: SIZES[i - 1] });
      else if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [update]);

  // Close the menu when clicking outside it.
  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const langOptions: { value: CaptionLang; label: string }[] = [
    { value: 'original', label: '原文 Original' },
    ...(agent.translate
      ? [
          ...agent.langs.map((l) => ({ value: l, label: LANG_NAMES[l] ?? l })),
          { value: 'all', label: '全部語言 All' },
        ]
      : []),
  ];
  const lang = agent.translate ? settings.lang : 'original';
  const oneLanguage = lang !== 'original' && lang !== 'all';
  const status = agent.connected ? '字幕服務已連線' : '字幕服務未連線';

  return (
    <div className={`lk-button-group ${styles.ccGroup}`} ref={boxRef}>
      <button
        className="lk-button"
        aria-pressed={settings.enabled}
        title={`${settings.enabled ? '關閉字幕' : '開啟字幕'} (C)｜${status}`}
        onClick={() => update({ enabled: !settings.enabled })}
      >
        <CcIcon />
        {showText && '字幕'}
        {!agent.connected && <span className={styles.warnDot} aria-label={status} />}
      </button>
      <div className="lk-button-group-menu">
        <button
          className="lk-button lk-button-menu"
          aria-label="字幕設定"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        />
      </div>

      {open && (
        <div className={styles.menu} role="dialog" aria-label="字幕設定">
          <div className={agent.connected ? styles.statusOk : styles.statusWarn}>
            ● {status}
            {!agent.connected && <div className={styles.hint}>請確認字幕代理已啟動。</div>}
            {agent.connected && !agent.translate && (
              <div className={styles.hint}>本場會議只提供原文字幕。</div>
            )}
          </div>

          <div className={styles.menuLabel}>字幕語言 Language</div>
          <div className={styles.optionList}>
            {langOptions.map((o) => (
              <label key={o.value} className={styles.option}>
                <input
                  type="radio"
                  name="caption-lang"
                  checked={lang === o.value}
                  onChange={() => update({ lang: o.value, enabled: true })}
                />
                {o.label}
              </label>
            ))}
          </div>
          {oneLanguage && (
            <label className={styles.option}>
              <input
                type="checkbox"
                checked={settings.showOriginal}
                onChange={(e) => update({ showOriginal: e.target.checked })}
              />
              同時顯示原文 Show original
            </label>
          )}

          <div className={styles.menuLabel}>字體大小 Size</div>
          <div className={styles.segment}>
            {SIZES.map((s) => (
              <button
                key={s}
                aria-pressed={settings.size === s}
                onClick={() => update({ size: s })}
              >
                {SIZE_LABELS[s]}
              </button>
            ))}
          </div>

          <div className={styles.menuLabel}>位置 Position</div>
          <div className={styles.segment}>
            {(
              [
                ['bottom', '畫面下方'],
                ['side', '右側欄'],
              ] as [CaptionPosition, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                aria-pressed={settings.position === value}
                onClick={() => update({ position: value })}
              >
                {label}
              </button>
            ))}
          </div>
          <div className={styles.hint}>有人分享螢幕時，字幕會自動移到右側欄。</div>

          <label className={styles.option}>
            <input
              type="checkbox"
              checked={settings.highContrast}
              onChange={(e) => update({ highContrast: e.target.checked })}
            />
            高對比 High contrast
          </label>

          <div className={styles.shortcuts}>快捷鍵：C 開關字幕，+ / − 調整字體</div>
        </div>
      )}
    </div>
  );
}
