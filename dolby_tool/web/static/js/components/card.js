/** Dashboard card shell plus the two body layouts cards use: key/value grids and checklists. */

import { el, uid } from '../dom.js';
import { DASH } from '../format.js';
import { icon } from './icon.js';

/** A titled card section. `body` is any child (or list of children). */
export function card({ title, iconName, meta, actions, className, body }) {
  const titleId = uid('card');
  return el(
    'section',
    { class: ['card', className], 'aria-labelledby': titleId },
    el(
      'header',
      { class: 'card-header' },
      el('h3', { class: 'card-title', id: titleId }, iconName && icon(iconName, { size: 16 }), title),
      meta != null && el('span', { class: 'card-meta' }, meta),
      actions,
    ),
    el('div', { class: 'card-body' }, body),
  );
}

/**
 * Key/value grid. Items: [label, value, { mono, hint, wide }] where value may be
 * a node; empty values render as a dash, and `hint` adds a quiet suffix.
 */
export function kvList(items) {
  return el(
    'dl',
    { class: 'kv' },
    items.map(([label, value, { mono = false, hint, wide = false } = {}]) =>
      el(
        'div',
        { class: ['kv-item', wide && 'kv-wide'] },
        el('dt', {}, label),
        el(
          'dd',
          { class: mono ? 'mono' : null },
          value === '' || value == null ? DASH : value,
          hint && el('span', { class: 'kv-hint' }, hint),
        ),
      ),
    ),
  );
}

/** Presence checklist. Items: [label, present (true/false/null), detail]. */
export function checklist(items) {
  return el(
    'ul',
    { class: 'checklist' },
    items.map(([label, present, detail]) => {
      const state = present === true ? 'yes' : present === false ? 'no' : 'unknown';
      const glyph = { yes: 'checkCircle', no: 'minusCircle', unknown: 'help' }[state];
      const spoken = { yes: 'present', no: 'absent', unknown: 'unknown' }[state];
      return el(
        'li',
        { dataset: { state } },
        icon(glyph, { size: 18 }),
        el('span', { class: 'checklist-label' }, label),
        el('span', { class: 'checklist-state' }, detail ?? spoken),
      );
    }),
  );
}

// In the portfolio, keep the verdicts and ranks visible and use each card's
// existing heading and track count as the disclosure label.
export function foldCard(section) {
  const header = section.querySelector('.card-header');
  const title = header.querySelector('.card-title');
  const summary = el('summary', {}, ...title.childNodes, header.querySelector('.card-meta'),
    icon('chevronDown', { size: 16, className: 'drawer-chevron' }));
  const fold = el('details', { class: 'drawer report-fold', dataset: { section: summary.textContent } }, summary);
  section.replaceWith(fold);
  title.remove();
  if (!header.childElementCount) header.remove();
  section.removeAttribute('aria-labelledby');
  fold.append(section);
}

// Live analysis replaces results as evidence arrives. Keep open sections and
// keyboard focus even when a newly discovered Dolby Vision card changes order.
export function replaceReport(host, report) {
  const previous = new Map([...host.querySelectorAll('details')].map(node => {
    const summary = node.querySelector('summary');
    return [node.dataset.section ?? summary.textContent, { open: node.open, focused: summary === document.activeElement }];
  }));
  report.querySelectorAll('.spec-grid > .card, .dimensions-card').forEach(foldCard);
  host.replaceChildren(report);
  for (const node of report.querySelectorAll('details')) {
    const summary = node.querySelector('summary');
    const state = previous.get(node.dataset.section ?? summary.textContent);
    if (state?.open) node.open = true;
    if (state?.focused) summary.focus({ preventScroll: true });
  }
}
