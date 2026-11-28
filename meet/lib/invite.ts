import toast from 'react-hot-toast';

/** The link other people open to join this room. */
export function inviteLink(roomName: string) {
  return `${window.location.origin}/rooms/${encodeURIComponent(roomName)}`;
}

/**
 * Copy text to the clipboard. navigator.clipboard only works on https or
 * localhost, so on a plain http LAN address we fall back to execCommand.
 */
async function copyText(text: string) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(area);
  if (!ok) throw new Error('copy failed');
}

export async function copyInviteLink(roomName: string) {
  const link = inviteLink(roomName);
  try {
    await copyText(link);
    toast.success('已複製邀請連結 Link copied', { duration: 2500 });
  } catch {
    toast(`請手動複製：${link}`, { duration: 6000 });
  }
}

/**
 * Read a meeting code from what the user typed: a code like "abcd-1234",
 * or a whole link like "http://host:3000/rooms/abcd-1234".
 */
export function parseMeetingCode(input: string): string | null {
  const text = input.trim();
  const m = text.match(/\/rooms\/([^/?#\s]+)/);
  const code = m ? decodeURIComponent(m[1]) : text;
  return /^[A-Za-z0-9_-]{1,64}$/.test(code) ? code : null;
}
