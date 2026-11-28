'use client';

/**
 * The meeting screen. Based on LiveKit's <VideoConference> prefab, with these changes:
 *  - the caption agent gets no video tile (it is not a person);
 *  - tiles show a name avatar when the camera is off (MeetingTile);
 *  - the control bar has a CC button with a caption settings menu;
 *  - captions show over the bottom of the video or in a side panel.
 *    While someone shares a screen, captions move to the side panel so they
 *    do not cover the slides.
 */
import React from 'react';
import type { MessageFormatter, WidgetState } from '@livekit/components-react';
import {
  CarouselLayout,
  Chat,
  ChatIcon,
  ChatToggle,
  ConnectionStateToast,
  DisconnectButton,
  FocusLayout,
  FocusLayoutContainer,
  GearIcon,
  GridLayout,
  LayoutContextProvider,
  LeaveIcon,
  MediaDeviceMenu,
  RoomAudioRenderer,
  StartMediaButton,
  TrackToggle,
  isTrackReference,
  useCreateLayoutContext,
  useLayoutContext,
  useLocalParticipantPermissions,
  usePersistentUserChoices,
  usePinnedTracks,
  useRoomContext,
  useTracks,
} from '@livekit/components-react';
import { RoomEvent, Track } from 'livekit-client';
import { CaptionControl } from './captions/CaptionControl';
import { CaptionOverlay, CaptionSidebar } from './captions/CaptionView';
import {
  CaptionAgentState,
  useCaptionAgent,
  useCaptionGroups,
  usePublishCaptionWant,
} from './captions/data';
import { CaptionSettingsProvider, useCaptionSettings } from './captions/settings';
import { AvatarColorProvider, MeetingTile } from './MeetingTile';
import { copyInviteLink } from './invite';
import { showDeviceError } from './deviceErrors';
import styles from './meeting.module.css';

function useMediaQuery(query: string) {
  const [matches, setMatches] = React.useState(false);
  React.useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatches(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return matches;
}

/** Opens LiveKit's settings panel (the prefab toggle is not exported). */
function SettingsButton({ showText }: { showText: boolean }) {
  const { widget } = useLayoutContext();
  return (
    <button className="lk-button" onClick={() => widget.dispatch?.({ msg: 'toggle_settings' })}>
      <GearIcon />
      {showText && '設定'}
    </button>
  );
}

function LinkIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    >
      <path d="M6.5 9.5l3-3" />
      <path d="M7 4.5l1-1a2.8 2.8 0 014 4l-1 1" />
      <path d="M9 11.5l-1 1a2.8 2.8 0 01-4-4l1-1" />
    </svg>
  );
}

/** Meeting code at the left of the control bar; click it to copy the invite link. */
function MeetingCode() {
  const room = useRoomContext();
  const [copyable, setCopyable] = React.useState(false);
  // Only /rooms/<code> pages have a link others can open (not the developer "custom" page).
  React.useEffect(() => setCopyable(window.location.pathname.startsWith('/rooms/')), []);
  if (!room.name) return null;
  return copyable ? (
    <button
      className={styles.meetingCode}
      title="複製邀請連結 Copy invite link"
      onClick={() => copyInviteLink(room.name)}
    >
      <LinkIcon />
      {room.name}
    </button>
  ) : (
    <span className={styles.meetingCode}>{room.name}</span>
  );
}

/** LiveKit's ControlBar, plus the CC button before "Leave", and the meeting code on the left. */
function MeetingControlBar({
  agent,
  showSettings,
  chatOpen,
}: {
  agent: CaptionAgentState;
  showSettings: boolean;
  chatOpen: boolean;
}) {
  const narrow = useMediaQuery(`(max-width: ${chatOpen ? 1000 : 760}px)`);
  const showText = !narrow;
  const perms = useLocalParticipantPermissions();
  const canPublish = !!perms?.canPublish;
  const [sharing, setSharing] = React.useState(false);
  const {
    saveAudioInputEnabled,
    saveVideoInputEnabled,
    saveAudioInputDeviceId,
    saveVideoInputDeviceId,
  } = usePersistentUserChoices({ preventSave: false });

  return (
    <div className={`lk-control-bar ${styles.controlBar}`}>
      <div className={styles.barSide}>{showText && <MeetingCode />}</div>
      <div className={styles.barButtons}>
        {canPublish && (
          <div className="lk-button-group">
            <TrackToggle
              source={Track.Source.Microphone}
              showIcon
              title="麥克風 Microphone"
              onDeviceError={(e) => showDeviceError(e, 'audioinput')}
              onChange={(enabled, user) => (user ? saveAudioInputEnabled(enabled) : null)}
            >
              {showText && '麥克風'}
            </TrackToggle>
            <div className="lk-button-group-menu">
              <MediaDeviceMenu
                kind="audioinput"
                onActiveDeviceChange={(_k, id) => saveAudioInputDeviceId(id ?? 'default')}
              />
            </div>
          </div>
        )}
        {canPublish && (
          <div className="lk-button-group">
            <TrackToggle
              source={Track.Source.Camera}
              showIcon
              title="攝影機 Camera"
              onDeviceError={(e) => showDeviceError(e, 'videoinput')}
              onChange={(enabled, user) => (user ? saveVideoInputEnabled(enabled) : null)}
            >
              {showText && '攝影機'}
            </TrackToggle>
            <div className="lk-button-group-menu">
              <MediaDeviceMenu
                kind="videoinput"
                onActiveDeviceChange={(_k, id) => saveVideoInputDeviceId(id ?? 'default')}
              />
            </div>
          </div>
        )}
        {canPublish && (
          <TrackToggle
            source={Track.Source.ScreenShare}
            captureOptions={{ audio: true, selfBrowserSurface: 'include' }}
            showIcon
            title="分享螢幕 Share screen"
            onDeviceError={(e) => showDeviceError(e, 'screen')}
            onChange={(enabled) => setSharing(enabled)}
          >
            {showText && (sharing ? '停止分享' : '分享螢幕')}
          </TrackToggle>
        )}
        {perms?.canPublishData && (
          <ChatToggle>
            <ChatIcon />
            {showText && '聊天'}
          </ChatToggle>
        )}
        <CaptionControl agent={agent} showText={showText} />
        {showSettings && <SettingsButton showText={showText} />}
        <DisconnectButton>
          <LeaveIcon />
          {showText && '離開'}
        </DisconnectButton>
        <StartMediaButton label="開始播放影音" />
      </div>
      <div className={styles.barSide} />
    </div>
  );
}

function MeetingInner({
  chatMessageFormatter,
  SettingsComponent,
}: {
  chatMessageFormatter?: MessageFormatter;
  SettingsComponent?: React.ComponentType;
}) {
  const [widget, setWidget] = React.useState<WidgetState>({
    showChat: false,
    unreadMessages: 0,
    showSettings: false,
  });
  const lastAutoFocused = React.useRef<string | null>(null);
  const layoutContext = useCreateLayoutContext();
  const { settings } = useCaptionSettings();
  const agent = useCaptionAgent();
  usePublishCaptionWant(settings, agent);
  // Collect captions here, once for the whole meeting: useTranscriptions only
  // sees captions that arrive after it mounts, so the overlay / side panel
  // must not collect them themselves (switching would lose the history).
  const captionGroups = useCaptionGroups();
  const narrow = useMediaQuery('(max-width: 700px)');

  // Every camera (with a placeholder when off) and screen share, except the caption agent's.
  const tracks = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: true },
      { source: Track.Source.ScreenShare, withPlaceholder: false },
    ],
    { updateOnlyOn: [RoomEvent.ActiveSpeakersChanged], onlySubscribed: false },
  ).filter((t) => !t.participant.isAgent);

  const screenShares = tracks
    .filter(isTrackReference)
    .filter((t) => t.publication.source === Track.Source.ScreenShare);
  const focusTrack = usePinnedTracks(layoutContext)?.[0];
  const carouselTracks = tracks.filter(
    (t) =>
      !focusTrack ||
      t.participant.identity !== focusTrack.participant.identity ||
      t.source !== focusTrack.source,
  );

  // Same as the prefab: focus a new screen share, and clear the focus when it ends.
  React.useEffect(() => {
    const first = screenShares.find((t) => t.publication.isSubscribed);
    if (first && lastAutoFocused.current === null) {
      layoutContext.pin.dispatch?.({ msg: 'set_pin', trackReference: first });
      lastAutoFocused.current = first.publication.trackSid;
    } else if (
      lastAutoFocused.current &&
      !screenShares.some((t) => t.publication.trackSid === lastAutoFocused.current)
    ) {
      layoutContext.pin.dispatch?.({ msg: 'clear_pin' });
      lastAutoFocused.current = null;
    }
  }, [screenShares.map((t) => `${t.publication.trackSid}_${t.publication.isSubscribed}`).join()]);

  // Where captions go: the side panel while a screen is shared; always the bottom on phones.
  const position = narrow ? 'bottom' : screenShares.length > 0 ? 'side' : settings.position;

  return (
    <div className="lk-video-conference">
      <LayoutContextProvider value={layoutContext} onWidgetChange={setWidget}>
        <div className="lk-video-conference-inner" style={{ position: 'relative' }}>
          {!focusTrack ? (
            <div className="lk-grid-layout-wrapper">
              <GridLayout tracks={tracks}>
                <MeetingTile />
              </GridLayout>
            </div>
          ) : (
            <div className="lk-focus-layout-wrapper">
              <FocusLayoutContainer>
                <CarouselLayout tracks={carouselTracks}>
                  <MeetingTile />
                </CarouselLayout>
                <FocusLayout trackRef={focusTrack} />
              </FocusLayoutContainer>
            </div>
          )}
          {position === 'bottom' && <CaptionOverlay agent={agent} groups={captionGroups} />}
          <MeetingControlBar
            agent={agent}
            showSettings={!!SettingsComponent}
            chatOpen={!!widget.showChat}
          />
        </div>
        {position === 'side' && settings.enabled && (
          <CaptionSidebar agent={agent} groups={captionGroups} />
        )}
        <Chat
          style={{ display: widget.showChat ? 'grid' : 'none' }}
          messageFormatter={chatMessageFormatter}
        />
        {SettingsComponent && (
          <div
            className="lk-settings-menu-modal"
            style={{ display: widget.showSettings ? 'block' : 'none' }}
          >
            <SettingsComponent />
          </div>
        )}
      </LayoutContextProvider>
      <RoomAudioRenderer />
      <ConnectionStateToast />
    </div>
  );
}

export function MeetingRoom(props: {
  chatMessageFormatter?: MessageFormatter;
  SettingsComponent?: React.ComponentType;
}) {
  return (
    <CaptionSettingsProvider>
      <AvatarColorProvider>
        <MeetingInner {...props} />
      </AvatarColorProvider>
    </CaptionSettingsProvider>
  );
}
