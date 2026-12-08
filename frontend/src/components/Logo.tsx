import { useId } from 'react';
import { APP_NAME } from '../brand';

export interface LogoProps {
  size?: number;
  /** Show the product name next to the mark. */
  withWordmark?: boolean;
}

/** Quillnote brand mark: a page with a folded corner and a pen. */
export function Logo({ size = 30, withWordmark = true }: LogoProps): React.JSX.Element {
  const gradientId = useId();
  return (
    <span className="logo">
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="logo-mark">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#14B8A6" />
            <stop offset="1" stopColor="#0B5F58" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill={`url(#${gradientId})`} />
        <path d="M19 13h16.5L45 22.5V47a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4V17a4 4 0 0 1 4-4z" fill="#fff" />
        <path d="M35.5 13v6.5a3 3 0 0 0 3 3H45z" fill="#99F6E4" />
        <path d="M21 30h13M21 36h9M21 42h6" stroke="#0F766E" strokeWidth="3" strokeLinecap="round" />
        <path
          d="M52.5 27.5 37 43l-4.6 1.6 1.6-4.6L49.5 24.5a2.1 2.1 0 0 1 3 0 2.1 2.1 0 0 1 0 3z"
          fill="#F59E0B"
          stroke="#0B5F58"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
      {withWordmark && <span className="logo-wordmark">{APP_NAME}</span>}
    </span>
  );
}
