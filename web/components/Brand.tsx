/** The mark: a tape line climbing through a tile, with the last tick lit. */
export function Mark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" style={{ display: "block", flexShrink: 0 }}>
      <rect x="0.5" y="0.5" width="31" height="31" rx="7" fill="var(--panel-2)" stroke="var(--line-2)" />
      <polyline points="6,24 11,19 15,21 20,13 24,15" fill="none" stroke="var(--body)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="24,15 27,9" fill="none" stroke="var(--cyan)" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="27" cy="9" r="2.6" fill="var(--cyan)" />
    </svg>
  );
}
export function Lockup({ size = 15 }: { size?: number }) {
  return (
    <span className="lockup" style={{ fontSize: size }}>
      <Mark size={Math.round(size * 1.9)} />
      <span>MINTLOG</span>
    </span>
  );
}
