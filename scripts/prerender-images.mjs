// Keep original image URLs in baked HTML without downloading remote image bodies.
// A valid image avoids onError fallbacks that would hide or replace those URLs.
const placeholder =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aN1sAAAAASUVORK5CYII=';

// Only image requests are intercepted, over the page's own CDP session. Playwright's context.route() pauses every
// request and turns the browser cache off, so each page downloaded and compiled the whole app again.
export async function configurePrerenderImages(cdp, localOrigin) {
  cdp.on('Fetch.requestPaused', ({ requestId, request }) => {
    const reply = new URL(request.url).origin === localOrigin
      ? cdp.send('Fetch.continueRequest', { requestId })
      : cdp.send('Fetch.fulfillRequest', {
        requestId,
        responseCode: 200,
        responseHeaders: [
          { name: 'content-type', value: 'image/png' },
          // An image with a crossorigin attribute fails to load without these.
          { name: 'access-control-allow-origin', value: localOrigin },
          { name: 'access-control-allow-credentials', value: 'true' },
        ],
        body: placeholder,
      });
    reply.catch(() => {});  // the page closed while a request was pending
  });
  await cdp.send('Fetch.enable', { patterns: [{ resourceType: 'Image' }] });
}
