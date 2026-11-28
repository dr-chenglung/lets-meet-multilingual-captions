import { MediaDeviceFailure } from 'livekit-client';
import toast from 'react-hot-toast';

export type DeviceKind = 'audioinput' | 'videoinput' | 'screen';

const NAMES: Record<DeviceKind, string> = {
  audioinput: '麥克風',
  videoinput: '攝影機',
  screen: '分享螢幕',
};

/**
 * Show a Chinese message when the microphone, camera or screen share cannot start
 * (for example "Requested device not found" on a computer without a camera).
 * The meeting goes on with that device off; one message per device at a time.
 */
export function showDeviceError(error: unknown, kind: DeviceKind) {
  const failure = MediaDeviceFailure.getFailure(error);
  // Closing the "choose what to share" window is not an error.
  if (kind === 'screen' && failure === MediaDeviceFailure.PermissionDenied) return;

  const name = NAMES[kind];
  // How to try again (the screen share has no device to plug in, so no hint there).
  const retry = kind === 'screen' ? '' : `再按「${name}」按鈕開啟。`;
  let text: string;
  switch (failure) {
    case MediaDeviceFailure.NotFound:
      text = `找不到${name}，先以關閉${name}的方式參加會議。接上${name}後，可以${retry}`;
      break;
    case MediaDeviceFailure.PermissionDenied:
      text = `瀏覽器沒有允許使用${name}。請按網址列左邊的圖示開啟權限，${retry}`;
      break;
    case MediaDeviceFailure.DeviceInUse:
      text = `${name}正被其他程式使用。請先關閉那個程式，${retry}`;
      break;
    default:
      text = `無法開啟${name}：${error instanceof Error ? error.message : String(error)}`;
  }
  console.warn(`[device] ${kind}`, error);
  toast.error(text, { id: `device-${kind}`, duration: 8000 });
}
