'use client';

import React from 'react';
import styles from './captions.module.css';
import { CaptionAgentState, CaptionGroup, linesFor } from './data';
import { CaptionSettings, LANG_TAGS, useCaptionSettings } from './settings';

/** One spoken sentence: speaker name once, original first, translations below. */
function GroupBlock({
  group,
  settings,
  agent,
}: {
  group: CaptionGroup;
  settings: CaptionSettings;
  agent: CaptionAgentState;
}) {
  const lines = linesFor(group, settings, agent);
  if (lines.length === 0) return null;
  return (
    <div className={styles.group}>
      <div className={styles.speaker}>{group.speaker}</div>
      {lines.map((line) => (
        <div
          key={line.kind + line.lang}
          className={line.kind === 'original' ? styles.original : styles.translation}
        >
          {line.kind === 'translation' && (
            <span className={styles.tag}>{LANG_TAGS[line.lang] ?? line.lang}</span>
          )}
          {line.text}
        </div>
      ))}
    </div>
  );
}

function rootClass(settings: CaptionSettings, base: string) {
  return [base, styles[`size${settings.size}`], settings.highContrast ? styles.contrast : '']
    .filter(Boolean)
    .join(' ');
}

/** Captions over the bottom of the video: only the latest sentences, like film subtitles. */
export function CaptionOverlay({
  agent,
  groups,
}: {
  agent: CaptionAgentState;
  groups: CaptionGroup[];
}) {
  const { settings } = useCaptionSettings();
  const recent = groups
    .slice(-2)
    .filter((g) => linesFor(g, settings, agent).length > 0);
  if (!settings.enabled || recent.length === 0) return null;
  return (
    <div className={rootClass(settings, styles.overlay)} aria-live="polite">
      {recent.map((g) => (
        <GroupBlock key={g.id} group={g} settings={settings} agent={agent} />
      ))}
    </div>
  );
}

/** Captions in a side panel: the whole meeting, scrollable, never covers the video. */
export function CaptionSidebar({
  agent,
  groups,
}: {
  agent: CaptionAgentState;
  groups: CaptionGroup[];
}) {
  const { settings } = useCaptionSettings();
  const listRef = React.useRef<HTMLDivElement>(null);
  const stickToBottom = React.useRef(true);

  // Follow new captions, unless the viewer scrolled up to read older ones.
  const onScroll = () => {
    const el = listRef.current;
    if (el) stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
  };
  React.useEffect(() => {
    const el = listRef.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [groups, settings]);

  return (
    <aside className={rootClass(settings, styles.sidebar)}>
      <div className={styles.sidebarTitle}>字幕 Captions</div>
      <div className={styles.sidebarList} ref={listRef} onScroll={onScroll} aria-live="polite">
        {!agent.connected && <div className={styles.empty}>字幕服務未連線。</div>}
        {agent.connected && groups.length === 0 && (
          <div className={styles.empty}>還沒有字幕。有人說話時，字幕會出現在這裡。</div>
        )}
        {groups.map((g) => (
          <GroupBlock key={g.id} group={g} settings={settings} agent={agent} />
        ))}
      </div>
    </aside>
  );
}
