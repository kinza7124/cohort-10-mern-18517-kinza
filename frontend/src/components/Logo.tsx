export interface LogoProps {
  size?: number;
}

/** Brand mark: a folded note. Decorative, so it is hidden from screen readers. */
export function Logo({ size = 28 }: LogoProps): React.JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="logo-mark">
      <rect x="4" y="3" width="24" height="26" rx="6" fill="currentColor" />
      <path d="M10 11.5h12M10 16h12M10 20.5h7" stroke="var(--on-primary)" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
