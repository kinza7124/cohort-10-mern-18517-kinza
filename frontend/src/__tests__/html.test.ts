import { formatDate, htmlToText, isHtmlEmpty, sanitizeHtml } from '../utils/html';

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

  it('htmlToText truncates long text with an ellipsis', () => {
    const text = htmlToText(`<p>${'word '.repeat(100)}</p>`, 20);
    expect(text.length).toBeLessThanOrEqual(20);
    expect(text.endsWith('…')).toBe(true);
  });

  it('isHtmlEmpty treats an empty editor document as empty', () => {
    expect(isHtmlEmpty('<p></p>')).toBe(true);
    expect(isHtmlEmpty('<p>x</p>')).toBe(false);
  });

  it('formatDate returns an empty string for invalid dates', () => {
    expect(formatDate('not a date')).toBe('');
    expect(formatDate('2026-02-01T09:00:00.000Z')).not.toBe('');
  });
});
