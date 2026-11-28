'use client';

import React from 'react';
import {
  ConnectionQualityIndicator,
  ParticipantName,
  ParticipantTile,
  ScreenShareIcon,
  TrackMutedIndicator,
  VideoTrack,
  isTrackReference,
  useTrackRefContext,
} from '@livekit/components-react';
import { Track } from 'livekit-client';
import styles from './meeting.module.css';

const COLORS = [
  '#3b6fb6', '#4e9a06', '#a35fa0', '#c4672b', '#2a9d8f',
  '#b5485d', '#6c5ce7', '#8a7a1e', '#1f7a99', '#9c4f2e',
];

/**
 * Gives each participant a colour in the order they first appear, so the
 * first 10 people in a meeting always get different colours, and a colour
 * never changes when someone else leaves.
 */
const AvatarColorContext = React.createContext<(identity: string) => string>(() => COLORS[0]);

export function AvatarColorProvider({ children }: { children: React.ReactNode }) {
  const seen = React.useRef(new Map<string, string>());
  const colorFor = React.useCallback((identity: string) => {
    let c = seen.current.get(identity);
    if (!c) {
      c = COLORS[seen.current.size % COLORS.length];
      seen.current.set(identity, c);
    }
    return c;
  }, []);
  return <AvatarColorContext.Provider value={colorFor}>{children}</AvatarColorContext.Provider>;
}

/** First character of the name, e.g. 王老師 -> 王, Emily -> E. */
function initialOf(name: string) {
  const first = Array.from(name.trim())[0] ?? '?';
  return first.toUpperCase();
}

/** What a tile shows. Same as LiveKit's default, but with a name avatar when the camera is off. */
function TileContent() {
  const trackRef = useTrackRefContext();
  const colorFor = React.useContext(AvatarColorContext);
  const p = trackRef.participant;
  const name = p.name || p.identity;
  const isCamera = trackRef.source === Track.Source.Camera;

  return (
    <>
      {isTrackReference(trackRef) && <VideoTrack trackRef={trackRef} />}
      <div className="lk-participant-placeholder">
        <div className={styles.avatarBox}>
          <div className={styles.avatar} style={{ background: colorFor(p.identity) }}>
            {initialOf(name)}
          </div>
        </div>
      </div>
      <div className="lk-participant-metadata">
        <div className="lk-participant-metadata-item">
          {isCamera ? (
            <>
              <TrackMutedIndicator
                trackRef={{ participant: p, source: Track.Source.Microphone }}
                show="muted"
              />
              <ParticipantName />
            </>
          ) : (
            <>
              <ScreenShareIcon style={{ marginRight: '0.25rem' }} />
              <ParticipantName>&apos;s screen</ParticipantName>
            </>
          )}
        </div>
        <ConnectionQualityIndicator className="lk-participant-metadata-item" />
      </div>
    </>
  );
}

export function MeetingTile() {
  return (
    <ParticipantTile>
      <TileContent />
    </ParticipantTile>
  );
}
