// @vitest-environment jsdom
import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { EvidenceDeck } from './DtcEvidenceDeck';

const store = { href: 'https://example.com', date: '1 Jan 2026', label: 'Your store', image: <img alt="Store" /> };
const ad = { href: 'https://example.org/ad', date: '2 Jan 2026', label: 'Public ad', image: <img alt="Ad" /> };
describe('Growth review proof deck', () => {
  it('keeps both dated sources in the static page', () => {
    const page = renderToStaticMarkup(<EvidenceDeck store={store} other={ad} />);
    for (const source of [store, ad]) {
      expect(page).toContain(source.href);
      expect(page).toContain(source.date);
    }
  });
  it('omits the selector for a single verified source', () => {
    const page = renderToStaticMarkup(<EvidenceDeck store={store} />);
    expect(page).not.toContain('type="radio"');
    expect(page).not.toContain('Public ad');
  });
  it('selects the actual ad and lets the reader switch back', () => {
    const { container, unmount } = render(<EvidenceDeck store={store} other={ad} />);
    const [home, other] = container.querySelectorAll('input');
    expect(home.checked).toBe(true);
    fireEvent.click(other);
    expect(other.checked).toBe(true);
    expect(home.checked).toBe(false);
    fireEvent.click(home);
    expect(home.checked).toBe(true);
    unmount();
  });
});
