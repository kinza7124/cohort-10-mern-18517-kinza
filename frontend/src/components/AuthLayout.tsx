import { Lock, Search, Type } from 'lucide-react';
import type { ReactNode } from 'react';
import { APP_NAME } from '../brand';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Logo } from './Logo';

export interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

const HIGHLIGHTS = [
  { icon: Type, title: 'Rich text editing', text: 'Headings, lists, quotes and code blocks.' },
  { icon: Search, title: 'Find anything fast', text: 'Search across every title and note.' },
  { icon: Lock, title: 'Private by default', text: 'Your notes are visible only to you.' },
];

export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps): React.JSX.Element {
  useDocumentTitle(title);
  return (
    <div className="auth-page">
      <aside className="auth-aside" aria-hidden="true">
        <div className="auth-brand">
          <Logo size={36} />
        </div>
        <div className="auth-pitch">
          <h2>Capture ideas the moment they happen.</h2>
          <p>A calm, focused place for everything you need to remember.</p>
          <ul>
            {HIGHLIGHTS.map(({ icon: Icon, title: itemTitle, text }) => (
              <li key={itemTitle}>
                <span className="auth-pitch-icon">
                  <Icon size={18} />
                </span>
                <div>
                  <strong>{itemTitle}</strong>
                  <span>{text}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="auth-aside-footer">© {new Date().getFullYear()} {APP_NAME}</p>
      </aside>
      <main className="auth-main">
        <div className="auth-card">
          <div className="auth-brand auth-brand-mobile">
            <Logo size={32} />
          </div>
          <h1>{title}</h1>
          <p className="auth-subtitle">{subtitle}</p>
          {children}
          <p className="auth-switch">{footer}</p>
        </div>
      </main>
    </div>
  );
}
