import { formatDate, formatRelative, htmlToText, isHtmlEmpty, sanitizeHtml, wordCount } from '../utils/html';
import { initials } from '../utils/user';

describe('html utils', () => {
  it('sanitizeHtml removes scripts and event handlers but keeps formatting', () => {
    const dirty = '<p onclick="steal()">Hi <strong>there</strong><script>alert(1)</script></p><img src=x onerror=alert(1)>';
    const clean = sanitizeHtml(dirty);
    expect(clean).toContain('<strong>there</strong>');
    expect(clean).not.toMatch(/script|onclick|onerror/);
  });

  it('htmlToText separates blocks and decodes entities', () => {
    expect(htmlToText('<h2>Title</h2><p>Fish &amp; chips</p><ul><li>one</li><li>two</li></ul>')).toBe(
      'Title Fish & chips one two',
    );
  });

  it('htmlToText can join blocks with a custom separator', () => {
    expect(htmlToText('<h2>Goals</h2><ul><li><p>Ship it</p></li><li>Test it</li></ul>', 100, ' · ')).toBe(
      'Goals · Ship it · Test it',
    );
  });

  it('htmlToText truncates long text with an ellipsis', () => {
    const text = htmlToText(`<p>${'word '.repeat(100)}</p>`, 20);
    expect(text.length).toBeLessThanOrEqual(20);
    expect(text.endsWith('…')).toBe(true);
  });

  it('isHtmlEmpty treats an empty editor document as empty', () => {
    expect(isHtmlEmpty('<p></p>')).toBe(true);
    expect(isHtmlEmpty('<p>x</p>')).toBe(false);
  });

  it('formatRelative describes how long ago something happened', () => {
    const now = new Date('2026-03-10T12:00:00Z');
    expect(formatRelative('2026-03-10T11:59:50Z', now)).toBe('just now');
    expect(formatRelative('2026-03-10T09:00:00Z', now)).toBe('3 hours ago');
    expect(formatRelative('2026-03-09T12:00:00Z', now)).toBe('yesterday');
    expect(formatRelative('nonsense', now)).toBe('');
  });

  it('wordCount counts words across blocks', () => {
    expect(wordCount('<p>one two</p><ul><li>three</li></ul>')).toBe(3);
    expect(wordCount('<p></p>')).toBe(0);
  });

  it('initials uses the first and last name', () => {
    expect(initials('Kinza Ali Khan')).toBe('KK');
    expect(initials('kinza')).toBe('K');
    expect(initials(undefined)).toBe('?');
  });

  it('formatDate returns an empty string for invalid dates', () => {
    expect(formatDate('not a date')).toBe('');
    expect(formatDate('2026-02-01T09:00:00.000Z')).not.toBe('');
  });
});
