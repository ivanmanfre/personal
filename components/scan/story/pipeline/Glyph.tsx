import React from 'react';

const artwork = {
  search: (
    <>
      <circle cx="10" cy="10" r="6.5" />
      <path d="m15 15 6 6" />
    </>
  ),
  network: (
    <>
      <rect width="24" height="24" rx="3" stroke="none" fill="#0a66c2" />
      <path
        fill="#fff"
        stroke="none"
        d="M4 9h3.45v11H4zm5.7 0H13v1.5h.1a3.62 3.62 0 0 1 3.3-1.8c3.5 0 4.05 2.1 4.05 5.1V20H17v-5.5c0-1.35 0-3-1.9-3S13.15 13 13.15 14.4V20H9.7z"
      />
      <circle cx="5.7" cy="5.5" r="2.05" stroke="none" fill="#fff" />
    </>
  ),
  right: (
    <>
      <path d="M3 12h17m-7-7 7 7-7 7" />
    </>
  ),
  restart: (
    <>
      <path d="M3 10a9 9 0 1 1 2 8M3 4v6h6" />
    </>
  ),
  plus: (
    <>
      <path d="M5 12h14M12 5v14" />
    </>
  ),
  x: (
    <>
      <path d="m5 5 14 14M19 5 5 19" />
    </>
  ),
  up: (
    <>
      <path d="M5 19 19 5M6 5H19V18" />
    </>
  ),
  down: (
    <>
      <path d="M12 3v17m-7-7 7 7 7-7" />
    </>
  ),
  back: (
    <>
      <path d="M21 12H4m7 7-7-7 7-7" />
    </>
  ),
  magnify: (
    <>
      <circle cx="10" cy="10" r="7" />
      <path d="m15 15 6 6M7 10h6m-3-3v6" />
    </>
  ),
  like: (
    <>
      <path d="M7 9v12H3V9h4l5-7c2 0 2.8 2.3 2 5l-.6 2h5.8q2.6 0 1.9 3l-1.7 7q-.5 2-3 2H7" />
    </>
  ),
};
export function Glyph({ name }: { name: keyof typeof artwork }) {
  return (
    <svg className="ic" aria-hidden="true" viewBox="0 0 24 24">
      {artwork[name]}
    </svg>
  );
}

export function Plane() {
  return (
    <svg viewBox="0 0 132 123" aria-hidden="true">
      <defs>
        <linearGradient id="backFold" x1=".3" y1="0" x2=".7" y2="1">
          <stop stopColor="#661608" />
          <stop offset="1" stopColor="#fd6534" />
        </linearGradient>
        <linearGradient id="wing" x1=".9" y1=".1" x2=".1" y2="1">
          <stop stopColor="#fffcee" />
          <stop offset=".51" stopColor="#f8e8d4" />
          <stop offset="1" stopColor="#dbb591" />
        </linearGradient>
        <linearGradient id="fore" x1=".42" y1="0" x2=".88" y2="1">
          <stop stopColor="#ffb185" />
          <stop offset=".52" stopColor="#ff5c29" />
          <stop offset=".98" stopColor="#c32e15" />
        </linearGradient>
      </defs>
      <path fill="url(#backFold)" d="M29 46 24 100 124 20Z" />
      <path fill="url(#fore)" d="m24 100 27-40 32 9Z" />
      <path fill="url(#wing)" stroke="#fff7e4" strokeWidth=".8" d="m3 19 121 1-93 36Z" />
      <path fill="#e6461f" d="m31 56 93-36-83 49-17 31Z" />
      <path fill="url(#fore)" stroke="#fe845e" strokeWidth=".8" d="m41 69 83-49-46 89Z" />
      <path d="m42 69 81-48" stroke="#ffdfbb" strokeWidth="1.35" />
    </svg>
  );
}
