'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { Suspense, useState } from 'react';
import { generateRoomId } from '@/lib/client-utils';
import { parseMeetingCode } from '@/lib/invite';
import { Logo } from '@/lib/Logo';
import styles from '../styles/Home.module.css';

const FEATURES = [
  { title: '自動辨識語言', text: '說中文、英文、日文都可以，中英夾雜的句子也能辨識。' },
  { title: '選擇自己的字幕語言', text: '每個人可以只看原文，或加上中文、English、日本語翻譯。' },
  { title: '分享螢幕不擋畫面', text: '有人分享投影片時，字幕自動移到右側欄。' },
];

/** Home: start a new meeting, or join one with a meeting code (like Google Meet). */
function HomeView() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  const join = (e: React.FormEvent) => {
    e.preventDefault();
    const room = parseMeetingCode(code);
    if (!room) {
      setError('會議代碼只能有英文字母、數字和「-」，例如 abcd-1234。');
      return;
    }
    router.push(`/rooms/${room}`);
  };

  return (
    <div className={styles.hero}>
      <section className={styles.intro}>
        <h1 className={styles.title}>
          說哪種語言，
          <br />
          都看得懂
        </h1>
        <p className={styles.lead}>
          線上會議的即時字幕。系統自動辨識每一句話的語言，每個人可以選擇自己要看的字幕語言。
        </p>
        <p className={styles.leadEn}>
          Live captions for meetings in Chinese, English and Japanese.
        </p>

        <div className={styles.actions}>
          <button
            className={`lk-button ${styles.primary}`}
            onClick={() => router.push(`/rooms/${generateRoomId()}`)}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <path
                d="M10 4v12M4 10h12"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            建立新會議 <small>New meeting</small>
          </button>
          <form className={styles.joinForm} onSubmit={join}>
            <input
              className={`lk-form-control ${styles.codeInput}`}
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setError('');
              }}
              placeholder="輸入會議代碼或連結 Meeting code"
              aria-label="會議代碼"
            />
            <button
              className={`lk-button ${styles.joinButton}`}
              type="submit"
              disabled={!code.trim()}
            >
              加入 Join
            </button>
          </form>
        </div>
        {error && <p className={styles.error}>{error}</p>}
        <p className={styles.note}>建立會議後，把網址或會議代碼傳給其他人，他們就能加入。</p>
      </section>

      <section className={styles.preview}>
        <img
          src="/images/home-preview.png"
          alt="會議畫面：日文的句子下方顯示中文翻譯字幕"
          width={1280}
          height={720}
        />
        <ul className={styles.features}>
          {FEATURES.map((f) => (
            <li key={f.title}>
              <strong>{f.title}</strong>
              <span>{f.text}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** For developers: connect with your own LiveKit server URL and token. */
function CustomConnectionView() {
  const router = useRouter();
  const onSubmit: React.FormEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault();
    const formData = new FormData(event.target as HTMLFormElement);
    const serverUrl = String(formData.get('serverUrl'));
    const token = String(formData.get('token'));
    router.push(
      `/custom/?liveKitUrl=${encodeURIComponent(serverUrl)}&token=${encodeURIComponent(token)}`,
    );
  };
  return (
    <form className={styles.custom} onSubmit={onSubmit}>
      <h1>進階連線 Advanced</h1>
      <p>
        給開發者使用：填入自己的 LiveKit 伺服器網址，以及連線用的
        token（通行證），直接連進指定的會議室。
      </p>
      <input
        className="lk-form-control"
        name="serverUrl"
        type="url"
        placeholder="LiveKit 伺服器網址：wss://*.livekit.cloud"
        required
      />
      <textarea className="lk-form-control" name="token" placeholder="Token" required rows={5} />
      <button className={`lk-button ${styles.primary}`} type="submit">
        連線 Connect
      </button>
      <Link href="/" className={styles.back}>
        ← 回到首頁
      </Link>
    </form>
  );
}

function Content() {
  const searchParams = useSearchParams();
  return searchParams?.get('tab') === 'custom' ? <CustomConnectionView /> : <HomeView />;
}

export default function Page() {
  return (
    <>
      <header className={styles.topBar} data-lk-theme="default">
        <Logo />
      </header>
      <main className={styles.main} data-lk-theme="default">
        <Suspense fallback="Loading">
          <Content />
        </Suspense>
      </main>
      <footer className={styles.footer} data-lk-theme="default">
        使用{' '}
        <a href="https://livekit.io" rel="noopener">
          LiveKit
        </a>{' '}
        建置 · <Link href="/?tab=custom">進階連線</Link>
      </footer>
    </>
  );
}
