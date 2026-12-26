import { sampleSessions } from './session.js';

// Metadata only. Identity, never a filename, selects the demo path.
export const examples = new Map([
  ['original', { name: 'Original.mp4', fourcc: 'hvc1' }],
  ['retagged', { name: 'Retagged.mp4', fourcc: 'dvh1' }],
].map(([id, fields]) => [id, Object.freeze({ ...fields, size: 3685, lastModified: 0 })]));

const finding = (value, summary) => ({
  value, state: value ? 'signaled' : 'absent', summary,
  evidence: [{ source: 'Sample metadata' }], limitations: [],
});

function metadata(file) {
  return {
    structureComplete: true, videoPresent: true,
    container: { format: 'mp4', formatLongName: 'QuickTime / MOV', durationS: 1, overallBitRateBps: file.size * 8 },
    tracks: [{ id: 1, kind: 'video', codec: 'hevc', fourcc: file.fourcc, profile: 'Main 10',
      width: 1920, height: 1080, fps: 24, color: { primaries: 'bt2020', transfer: 'smpte2084', matrix: 'bt2020nc' } }],
    findings: {
      'video.dolby_vision': finding({ profile_raw: 8, compatibility_id: 1, rpu_present: true, bl_present: true, el_present: false }, 'Dolby Vision 8.1'),
      'video.hdr10.mdcv': finding(true, 'Mastering display metadata'),
      'video.hdr10.cll': finding(true, 'Content light level'),
      'video.hdr10_plus': finding(false, 'No HDR10+ metadata'),
    },
  };
}

// Two short beats explain the difference without simulating disk reads.
function startExample(file, onReport) {
  let step = 0, timer, due, remaining = 1000, state = 'running';
  const report = (activity, terminal) => onReport({
    demo: true, file, state, activity, terminal, container: {}, tracks: [], findings: {},
    ...(terminal?.reason === 'resolved' ? metadata(file) : {}),
  });
  const show = () => {
    report(step ? 'Checking the video tag' : 'Reading Dolby Vision metadata');
    due = performance.now() + remaining;
    timer = setTimeout(() => {
      if (++step === 2) {
        state = 'done';
        report('Sample metadata', { reason: 'resolved' });
      } else {
        remaining = 1000;
        show();
      }
    }, remaining);
  };
  show();
  return {
    pause() {
      if (state !== 'running') return;
      clearTimeout(timer);
      remaining = Math.max(0, due - performance.now());
      state = 'paused';
      report('Sample paused');
    },
    resume() {
      if (state !== 'paused') return;
      state = 'running';
      show();
    },
    stop() {
      if (state === 'done') return;
      clearTimeout(timer);
      state = 'done';
      report('Sample stopped', { reason: 'stopped' });
    },
  };
}

for (const file of examples.values()) sampleSessions.set(file, startExample);
