import Link from 'next/link';
import styles from './Logo.module.css';

/** "Let's Meet" logo: icon + name, with the Chinese subtitle under the name. Links to the home page. */
export function Logo() {
  return (
    <Link href="/" className={styles.logo} aria-label="Let's Meet 首頁">
      <img src="/images/caption-icon.svg" alt="" width={40} height={40} />
      <span className={styles.text}>
        <span className={styles.name}>Let&rsquo;s Meet</span>
        <span className={styles.sub}>多語即時字幕會議</span>
      </span>
    </Link>
  );
}
