/** Height reporting and host pause/resume for the browser-only iframe. */
import { PARENT_ORIGIN } from './mode.js';
import * as inspect from './views/inspect.js';
import * as compare from './views/compare.js';

export function initEmbed() {
  if (!PARENT_ORIGIN) return;
  const post = (message) => window.parent.postMessage({ source: 'dolby-inspector', v: 1, ...message }, PARENT_ORIGIN);
  // Root scrollHeight includes the previous iframe height, preventing shrink on reset.
  const app = document.querySelector('.app');
  let frame = 0;
  const reportHeight = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      post({ type: 'height', height: Math.ceil(app.getBoundingClientRect().height) });
    });
  };
  const observer = new ResizeObserver(reportHeight);
  observer.observe(app);
  const onMessage = (event) => {
    const data = event.data;
    if (event.origin !== PARENT_ORIGIN || event.source !== window.parent ||
        !data || data.source !== 'psporidis-portfolio' || data.v !== 1) return;
    if (data.type === 'pause') { inspect.pauseFromHost(); compare.pauseFromHost(); }
    if (data.type === 'resume') { inspect.resumeFromHost(); compare.resumeFromHost(); }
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
}
