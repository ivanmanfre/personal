// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { RiseCallClose } from './DtcStoryShared';

const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
const report = '/scan/sample-ca/';
function share(clipboard?: { writeText: (value: string) => Promise<void> }) {
  Object.defineProperty(navigator, 'clipboard', { value: clipboard, configurable: true });
  render(<RiseCallClose companyName="Example" bookingUrl="https://example.org/booking" />);
  fireEvent.click(screen.getByRole('button', { name: 'Copy link for team' }));
}

afterEach(() => {
  cleanup();
  if (original) Object.defineProperty(navigator, 'clipboard', original);
  else Reflect.deleteProperty(navigator, 'clipboard');
  history.replaceState(null, '', '/');
});

describe('RISE team sharing', () => {
  it.each(['', '#finding-1', '#rise-conversation', '?me=1&utm_source=internal#rise-conversation'])('shares the report cover from %s', async suffix => {
    history.replaceState(null, '', report + suffix);
    const writeText = vi.fn().mockResolvedValue(undefined);
    share({ writeText });
    await screen.findByText('Link copied ✓');
    expect(writeText).toHaveBeenCalledWith(location.origin + report);
    expect(location.href).toBe(location.origin + report + suffix);
  });

  it('offers a selectable URL without the clipboard API', async () => {
    history.replaceState(null, '', report + '?me=1#finding-2');
    share();
    const input = await screen.findByRole('textbox') as HTMLInputElement;
    expect(input.readOnly).toBe(true);
    expect(input.value).toBe(location.origin + report);
    fireEvent.focus(input);
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, input.value.length]);
  });

  it('lets the reader retry a denied copy', async () => {
    history.replaceState(null, '', report + '#rise-conversation');
    const writeText = vi.fn().mockRejectedValueOnce(Error('Denied')).mockResolvedValueOnce(undefined);
    share({ writeText });
    await screen.findByRole('status');
    expect((screen.getByRole('textbox') as HTMLInputElement).value).toBe(location.origin + report);
    fireEvent.click(screen.getByRole('button', { name: 'Copy link for team' }));
    await screen.findByText('Link copied ✓');
    expect(screen.queryByRole('textbox')).toBeNull();
  });
});
