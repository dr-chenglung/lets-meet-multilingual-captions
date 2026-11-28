import '../styles/globals.css';
import '@livekit/components-styles';
import '@livekit/components-styles/prefabs';
import type { Metadata, Viewport } from 'next';
import { Toaster } from 'react-hot-toast';

export const metadata: Metadata = {
  title: {
    default: "Let's Meet｜多語即時字幕會議",
    template: "%s｜Let's Meet",
  },
  description: '線上會議的即時字幕：自動辨識中文、英文、日文，每個人選擇自己要看的字幕語言。',
  icons: { icon: { rel: 'icon', url: '/images/caption-icon.svg', type: 'image/svg+xml' } },
};

export const viewport: Viewport = {
  themeColor: '#070707',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant">
      <body data-lk-theme="default">
        <Toaster />
        {children}
      </body>
    </html>
  );
}
