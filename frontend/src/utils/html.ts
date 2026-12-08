import DOMPurify from 'dompurify';

/** Sanitizes note HTML before it is rendered (defence in depth: the API sanitizes too). */
export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html, { USE_PROFILES: { html: true } });
}

/** Plain-text preview of rich text content, used for note cards. */
export function htmlToText(html: string, maxLength = 160): string {
  const doc = new DOMParser().parseFromString(sanitizeHtml(html), 'text/html');
  // Put a space between block elements so words from adjacent paragraphs do not run together.
  doc.body.querySelectorAll('p, li, h1, h2, h3, blockquote, pre, br').forEach((el) => el.append(' '));
  const text = (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
  return text.length > maxLength ? `${text.slice(0, maxLength - 1).trimEnd()}…` : text;
}

/** True when the editor holds no visible text (TipTap emits "<p></p>" for an empty doc). */
export function isHtmlEmpty(html: string): boolean {
  return htmlToText(html).length === 0;
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}
