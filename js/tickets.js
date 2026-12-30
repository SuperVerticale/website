/**
 * Where did a visitor come from? Our own links (superverticale.com/go/<source>) arrive with ?from=<source>.
 * The source goes on to Luma with the ticket link, and a click on it is counted. Nothing is stored on the device.
 * Counter: Worker sv-links (repo insights, folder links/). Loaded on every page with a ticket link.
 */
const DEFAULT = window.location.pathname.startsWith('/gear') ? 'gear' : 'website';
const from = new URLSearchParams(window.location.search).get('from') || '';
const source = /^[a-z0-9-]{1,30}$/.test(from) ? from : DEFAULT;

const extend = (link, name) => {
  const url = new URL(link.href);
  url.searchParams.set(name, source);
  link.href = url.href;
};

document.querySelectorAll('a[href^="https://luma.com/"]').forEach((link) => {
  extend(link, 'utm_source');
  const report = () => navigator.sendBeacon?.('/go/ticket', source);
  link.addEventListener('click', report);
  // a middle click opens a new tab without a "click" event
  link.addEventListener('auxclick', (event) => { if (event.button === 1) report(); });
});

// Our own pages hand the source on to each other, otherwise it would be lost after one click.
if (source !== 'website') {
  document.querySelectorAll('a[href="/"], a[href^="/gear/"]').forEach((link) => extend(link, 'from'));
}
