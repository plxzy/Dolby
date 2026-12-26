/** Browser-only iframe controls for the portfolio. */
import { PARENT_ORIGIN } from './mode.js';
import * as inspect from './views/inspect.js';
import * as compare from './views/compare.js';

export function initEmbed() {
  if (!PARENT_ORIGIN) return;
  const post = (message) => window.parent.postMessage({ source: 'dolby-inspector', v: 1, ...message }, PARENT_ORIGIN);
  // Root scrollHeight includes the previous iframe height, preventing shrink on reset.
  const app = document.querySelector('.app');
  const art = document.querySelector('.dropzone-art');
  const nav = document.querySelector('.embed-switch');
  let frame = 0, docked = false;
  const reportHeight = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (docked) {
        const icon = art.getBoundingClientRect();
        post({ type: 'sample-position', y: icon.height ? icon.top + icon.height / 2 : 0 });
      }
      post({ type: 'height', height: Math.ceil(app.getBoundingClientRect().height) });
    });
  };
  const observer = new ResizeObserver(reportHeight);
  observer.observe(app);
  observer.observe(art);
  let examples;
  let paused = false;
  const onMessage = (event) => {
    const data = event.data;
    if (event.origin !== PARENT_ORIGIN || event.source !== window.parent ||
        !data || data.source !== 'psporidis-portfolio' || data.v !== 1) return;
    if (data.type === 'pause') { paused = true; inspect.pauseFromHost(); compare.pauseFromHost(); }
    if (data.type === 'resume') { paused = false; inspect.resumeFromHost(); compare.resumeFromHost(); }
    if (data.type === 'dock-examples' && examples) {
      docked = data.docked === true;
      nav.classList.toggle('with-examples', docked);
      reportHeight();
    }
    if (data.type === 'load-example' && !paused) {
      const file = examples?.get(data.id);
      if (!file) return;
      if (!document.querySelector('[data-view="compare"]').hidden) compare.receiveFiles([file]);
      else if (!document.querySelector('[data-view="inspect"]').hidden) inspect.receiveFiles([file]);
    }
  };
  window.addEventListener('message', onMessage);
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) return;
    observer.disconnect();
    cancelAnimationFrame(frame);
    window.removeEventListener('message', onMessage);
  }, { once: true });
  post({ type: 'ready', hasWebsiteLink: true });
  reportHeight();
  // Standalone inspections don't need the optional demo module.
  import('./browser/examples.js').then(module => {
    examples = module.examples;
    post({ type: 'examples-ready' });
  }).catch(() => { /* The regular picker remains available. */ });
}
