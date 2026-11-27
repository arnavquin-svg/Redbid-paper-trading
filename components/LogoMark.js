// Redbid logo: an "R" whose leg becomes a rising tick.
export default function LogoMark() {
  return (
    <span className="logo-mark" aria-hidden="true">
      <svg viewBox="0 0 64 64" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 47 V17 H29 a8 8 0 0 1 8 8" />
        <path d="M19 33 H25 L32.5 42.5 L47 21" />
      </svg>
    </span>
  );
}
