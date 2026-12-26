import test from 'node:test';
import assert from 'node:assert/strict';
import { examples } from '../../dolby_tool/web/static/js/browser/examples.js';
import { startSession } from '../../dolby_tool/web/static/js/browser/session.js';
import { toSpec } from '../../dolby_tool/web/static/js/browser/report.js';

for (const [id, file] of examples) {
  test(`metadata-only sample: ${id}`, t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const reports = [];
    startSession(file, { onReport: report => reports.push(report) });
    t.mock.timers.tick(1000);
    assert.equal(reports.length, 2);
    assert.ok(reports.every(r => !r.terminal && !r.metrics && !r.tracks.length));
    t.mock.timers.tick(1000);
    const report = reports.at(-1);
    const { video } = toSpec(report);
    assert.equal(report.terminal.reason, 'resolved');
    assert.equal(video.dolby_vision.present, true);
    assert.equal(video.fourcc, id === 'original' ? 'hvc1' : 'dvh1');
    assert.equal(Boolean(video.fourcc_warning), id === 'original');
  });
}

test('paused and cancelled examples do not finish in the background', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const reports = [];
  const session = startSession(examples.get('original'), { onReport: report => reports.push(report) });
  session.pause();
  t.mock.timers.tick(5000);
  assert.equal(reports.at(-1).state, 'paused');
  session.resume();
  session.stop();
  t.mock.timers.tick(5000);
  assert.equal(reports.at(-1).terminal.reason, 'stopped');
});
