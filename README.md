<div align="center">

# dolby·tool

**Inspect Dolby Vision, HDR and Atmos media — and see what Apple TV.app actually plays.**

[![CI](https://github.com/plxzy/Dolby/actions/workflows/ci.yml/badge.svg)](https://github.com/plxzy/Dolby/actions/workflows/ci.yml)
![Python 3.14](https://img.shields.io/badge/python-3.14-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.152-009688?logo=fastapi&logoColor=white)
![No JS build step](https://img.shields.io/badge/frontend-vanilla%20ES%20modules-F7DF1E?logo=javascript&logoColor=black)
![macOS](https://img.shields.io/badge/platform-macOS-000000?logo=apple&logoColor=white)
![uv](https://img.shields.io/badge/managed%20by-uv-DE5FE9)

<img src="docs/screenshots/inspect-dark.png" alt="Inspect view: verdict strip and dashboard for a Dolby Vision 8.1 + Atmos file" width="900">
<br><sub>Inspect view with sample Dolby Vision 8.1 + Atmos data · dark theme</sub>

</div>

## Why

Apple TV.app silently falls back from Dolby Vision to plain HDR10 when an MP4's
video sample-entry FourCC is `hvc1` instead of `dvh1`/`dvhe` — even when a valid
`dvvC` configuration box is present. Diagnosing that means juggling `ffprobe`
side data, `log stream` predicates and HLS manifests. **dolby·tool** puts all of
it behind one local web UI and a scriptable CLI.

## Features

| | |
|---|---|
| **Inspect** | Dolby Vision profile & compatibility (5 / 7 / 8.1 / 8.2 / 8.4), sample-entry FourCC with a TV.app breakage warning, HDR10 mastering display / content light level, HDR10+, every audio track (codec, channels, layout, bitrate, Atmos/JOC), subtitles (default / forced / SDH), container stats. |
| **Compare** | Ranks several releases with a weighted score (DV, FourCC, HDR10+, Atmos, bitrate, resolution, subtitles), stacked score bars per component, per-dimension winners and adjustable weights. |
| **TV Capture** | Summarises what TV.app *actually* played. Administrators get the macOS unified log: DV profile, hardware decoder FourCC, audio format, channels, spatialisation, HLS audio group, bitrate. Every account, admin or not, also gets system evidence: hardware decode (codec, coded size, bit depth, DRM), HDR/EDR presentation, audio output, measured download rate, Now Playing title and opened media files. Saved logs can be imported on any OS. |
| **Convert / Tag** | Remux a local file to `.m4v`, optionally add Apple TV metadata, or tag an existing file or season folder. Replace episode cover art with a shared season image. |
| **CLI** | Everything above as scriptable commands with Markdown or JSON output, plus `.movpkg` inventory, local fMP4 HLS packaging/serving and an MKV → Apple-TV `.m4v` converter. |

<table>
<tr>
<td><img src="docs/screenshots/compare-dark.png" alt="Compare view with stacked score bars"></td>
<td><img src="docs/screenshots/capture-light.png" alt="TV Capture summary of an imported log in the light theme"></td>
</tr>
</table>

## Quick start

Requirements: macOS, [uv](https://docs.astral.sh/uv/) (`curl -LsSf https://astral.sh/uv/install.sh | sh`)
and FFmpeg (`brew install ffmpeg`). Optional: `mediainfo` for richer Atmos detection,
`AtomicParsley` and `bdsup2sub` for the converter.

```bash
./dolby-tool              # start the UI and open Safari at http://localhost:7878
./dolby-tool stop         # stop it
./dolby-tool --help       # list all commands
```

uv installs Python 3.14 and the locked dependencies on first run.

## Command line

| Command | What it does |
|---|---|
| `dolby-tool [serve] [--host H] [--port N]` | Start the web UI (loopback only by default). |
| `dolby-tool inspect FILE [--json]` | Dolby Vision / HDR / Atmos / track report for one file. |
| `dolby-tool compare FILE… [--weight KEY=N] [--json]` | Score and rank several files. |
| `dolby-tool tvlog-capture [--profile tv\|local-player] [--seconds N]` | Capture playback (macOS): unified log when admin, system evidence always. |
| `dolby-tool tvlog-parse LOG [--json]` | Summarise a saved `log stream --style compact` capture. |
| `dolby-tool movpkg PKG` / `movpkg-scan DIR` | Inventory downloaded TV.app `.movpkg` packages (audio groups, completeness, verdict). |
| `dolby-tool hls-package FILE OUT` | Stream-copy a local file into fMP4 HLS with Apple-friendly master tags. |
| `dolby-tool hls-serve DIR [--open quicktime]` | Serve an HLS folder with HTTP byte ranges on loopback. |
| `dolby-tool hls-prepare PKG OUT` | Flatten a persisted-HLS `.movpkg` into a servable folder. |
| `dolby-tool hls-package-capture FILE OUT` | Package, serve, open QuickTime and capture logs in one go. |
| `dolby-tool convert IN.mkv OUT.m4v` | Remux MKV → Apple-TV-ready `.m4v` (+ optional Apple TV metadata). |
| `dolby-tool tag FILE_OR_DIR [--season-artwork IMAGE]` | Write Apple TV metadata or replace artwork in one file or every immediate `.mp4`/`.m4v` in a folder. |
| `dolby-tool browser-build [--out DIR]` | Build the static browser inspector (Inspect and Compare, files read on-device) into `dist/browser`. |

`uv run dolby-tool …` and `uv run python -m dolby_tool …` work too.

## Convert MKV → Apple TV

`dolby-tool convert` stream-copies an MKV (or MP4) into an Apple-TV-ready `.m4v` — no re-encode.

The **Convert** view exposes conversion and in-place tagging without uploading files.
Metadata lookup is off by default for web conversions; enable it to search the Apple
TV catalogue. Existing conversion outputs are preserved unless **Overwrite** is selected.
The same workflows are available at `POST /api/convert` and `POST /api/tag`; see `/docs`
for their request fields.

```bash
dolby-tool convert "Movie (2024).mkv" "Movie (2024).m4v"            # interactive Apple TV metadata lookup
dolby-tool convert in.mkv out.m4v --no-metadata --json             # just the remux, machine-readable summary
dolby-tool tag "Severance S01E01.m4v" --non-interactive            # tag an existing file in place
dolby-tool tag "Season 1" --season-artwork poster.jpg --json       # replace art on immediate MP4/M4V files
```

- **Video** is tagged `hvc1` (Apple players reject FFmpeg's default `hev1`); Dolby Vision
  profile 5/8 sources are written as `dvh1` with their `dvcC` box. Profile 7 (dual-layer
  Blu-ray) is not playable on Apple devices — the base layer is kept and the summary says so.
- **Audio** keeps every track Apple can play from MP4 (E-AC-3/Atmos, AC-3, AAC, ALAC, FLAC,
  MP3, Opus) and lists skipped ones (TrueHD, DTS, PCM) under `audio_skipped`; E-AC-3 is
  preferred as the default track, commentary/AD tracks never are. If a file has *only*
  DTS or TrueHD, its best track is re-encoded to E-AC-3 (640k, 5.1 max, 48 kHz; reported
  under `audio_transcoded`) instead of refusing the file. Video is never re-encoded.
- **Subtitles**: text tracks become `mov_text`; PGS is converted to VobSub when
  [`bdsup2sub`](https://github.com/mjuhasz/BDSup2Sub) is installed; others are reported in `subs_skipped`.
- **Metadata** (optional) comes from the Apple TV catalogue for any storefront
  (`--storefront GB`), including artwork and content ratings, and is written with
  [AtomicParsley](https://github.com/wez/atomicparsley).
- **Season artwork:** catalogue season art is preferred over show and episode artwork
  when Apple publishes it. `tag FILE_OR_DIR --season-artwork IMAGE` replaces all cover
  images with the local image; without `--metadata-id` or `--show`, it skips catalogue
  lookup entirely. Folder tagging is non-recursive and modifies the media in place.
- Expert knobs: `--colr-from-source` / `--colr-*` patch the `colr` box in place;
  `--experimental-force-dec3-joc` only patches a `dec3` box that already reserves the JOC
  extension bytes and otherwise reports why it can't.

## Architecture

```mermaid
flowchart LR
    subgraph Browser
        UI["Single-page UI<br/>vanilla ES modules"]
    end
    subgraph web["dolby_tool.web"]
        APP["FastAPI app<br/>routers · OpenAPI /docs"]
        SEC["Host allow-list +<br/>Origin guard"]
    end
    subgraph core["Domain packages"]
        AN["analysis<br/>inspect · compare · report"]
        CAP["capture<br/>parser · session · summary"]
        HLS["hls<br/>movpkg · package · prepare · server"]
        CONV["convert<br/>mux · atoms · subs · metadata"]
    end
    CLI["dolby_tool.cli<br/>command registry"]
    TOOLS[("ffprobe · ffmpeg<br/>mediainfo · log stream")]

    UI -- "REST + WebSocket" --> SEC --> APP
    APP --> AN & CAP & CONV
    CLI --> AN & CAP & HLS & CONV
    AN & CAP & HLS & CONV --> COMMON["common<br/>run_tool · helpers"] --> TOOLS
```

```
dolby_tool/
├── cli.py            command registry (`dolby-tool …`)
├── common.py         shared helpers: run_tool/ToolError, ffprobe_json, coercion
├── analysis/         inspect (ffprobe → typed MediaSpec), compare (scoring), report (Markdown)
├── capture/          predicates, parser (log line → event), session (LogCapture), summary, system (non-admin sampler)
├── hls/              movpkg inventory, fMP4 packaging, .movpkg flattening, Range server
├── convert/          MKV → .m4v mux, MP4 box patching, PGS subtitles, Apple TV metadata
└── web/              FastAPI app factory, routers, security guards, static/ frontend
tests/                mirrors the packages; ffmpeg-generated clips via a shared fixture
harness/, reports/    research harness (Swift/dtrace) and notes on the TV.app spatial-audio gate
```

Design notes:

- **Typed core.** `inspect_file()` returns a Pydantic `MediaSpec`; the same models
  drive the JSON API, the OpenAPI docs at `/docs` and the CLI's `--json`.
- **One subprocess boundary.** Every external tool goes through `common.run_tool`
  (timeouts, detached stdin, lenient decoding, `ToolError` with the tool's last
  stderr line).
- **Loopback by design.** The server can read any local path, so it rejects
  foreign `Host` headers (DNS rebinding) and cross-origin WebSocket/POST requests.
- **No frontend build step.** Plain HTML, CSS custom properties (light/dark
  themes) and ES modules; data is rendered with DOM APIs, never `innerHTML`.

## Development

```bash
uv sync                      # create the venv (Python 3.14) with dev tools
uv run pytest                # test suite (ffmpeg-backed tests skip if ffmpeg is missing)
uv run ruff check .          # lint
uv run ruff format .         # format
uv run dolby-tool --reload   # UI with auto-reload
```

CI runs lint, format check and the full test suite on every push and pull
request; Dependabot keeps `uv.lock` and the GitHub Actions up to date.
Real-media fixtures set encoder colour signalling explicitly; the MP4 colour-box
fixture also sets frame colour properties and requests `write_colr`, rather than
depending on FFmpeg-version-specific defaults.

### Browser inspector

`dolby-tool browser-build` writes a static site to `dist/browser`: Inspect and Compare
in browser mode, an on-device analysis worker (`static/js/browser/`, tested with
`node --test "tests/js/*.test.mjs"`), vendored mediainfo.js (integrity-checked npm tarball,
cached in `~/.cache/dolby-tool/`) and a `_headers` file with the CSP and
`frame-ancestors` for psporidis.com. It is served by the assets-only Cloudflare
Worker in `wrangler.jsonc` at https://dolby.psporidis.com. Cloudflare Workers Builds
redeploys it on every push to `main` (build `pip install uv && uv run dolby-tool
browser-build --out dist/browser`, deploy `npx wrangler deploy`); to deploy by hand, run
`uv run dolby-tool browser-build && npx wrangler deploy`.

The build follows static imports/re-exports from `js/main.js` and adds
`modulepreload` links for the complete startup graph (including browser-mode UI).
Worker analysis and MediaInfo/WASM remain on demand after file selection.
All static files share a SHA-256 content-generation URL,
`/static/<hash>/…`, with one-year `immutable` browser caching. Relative imports,
worker URLs and absolute MediaInfo URLs stay in that same generation; a changed
module, stylesheet or vendored binary changes the generation for the entire tree.
This trades cache reuse across small releases for simple, skew-free module graphs,
rather than letting independently stale modules mix under short-TTL caching.
HTML remains revalidated on every visit. As with other fingerprinted static sites,
already-open old pages may need a reload if they request an uncached lazy asset
after a deploy removes that generation; they cannot silently load new-generation
code under an old URL. Keep prior generations available if uninterrupted old tabs
across releases become a requirement.
Cloudflare's [static asset header rules](https://developers.cloudflare.com/workers/static-assets/headers/)
honour these `_headers` overrides; the local Python preview does not apply them.

Without JavaScript, the browser build shows a local-file privacy notice, explains
that JavaScript is required, and links to the macOS app instead of exposing the
native path form or dead navigation. This also applies to `?embed=1`; native
`dolby-tool serve` keeps its existing page.

Browser Compare accepts two or more files through the picker or drop zone, with no
uploads or backend API calls. It uses the native comparison weights and scoring
rules; the same editable weights are remembered locally. Unresolved evidence
contributes its possible minimum–maximum points, never an assumed zero. Ranking
stays **Provisional** while any file is unfinished or any score is a range.
Overlapping (including touching) ranges have no decided order; a best pick needs
strictly separated ranges, or fully resolved scores (ties share best).

A complete, undamaged MP4/MKV track table with no video track is a structural
**No video** result, not an unsupported HDR/Dolby Vision scan. Audio evidence
still runs; incomplete/damaged structure and partial MediaInfo track lists cannot
prove video absence. Native `inspect_file()` rejects files without video and
native Compare records an error rather than assigning a score. The browser
therefore shows their audio evidence side by side but marks every component
**Not scored** and excludes these files from ranking — it invents neither zero
video points nor a native-equivalent audio-only score. Other unresolved evidence
keeps its ranges as above.

Only one comparison worker runs at a time, including during a pause, to bound
memory and CPU. Each file keeps the inspector’s automatic 512 MiB / 30-second
pause and **Continue deeper** increments (2 GiB / 120 seconds). Continue or stop a
paused file to advance the queue. Unsupported, stopped, or exhausted checks can
leave permanent ranges; “not seen” does not mean “No”. The `?embed=1` edition starts
on Inspect and provides an in-page Inspect / Compare switch. Its authenticated
host pause/resume messages control both views, including queued comparisons.

Browser evidence checks distinguish codec signalling from sampled absence:

- MKV reads `dvcC` / `dvvC` / `dvwC` block-addition mappings and HEVC
  `CodecPrivate` NAL arrays. With no positive configuration, a Dolby Vision
  negative needs a valid **complete HEVC packet sweep**, not a few keyframes.
  An RPU NAL is positive evidence even without a mapping. Unparsed block
  additions, codec-state changes, malformed configuration or packets prevent
  exhaustive negative conclusions.
- AVC `avcC` / `CodecPrivate` and in-stream SPS VUI supply explicit colour
  characteristics in MKV and MP4. BT.709 resolves SDR-transfer evidence;
  missing/unspecified transfer is **not** guessed from resolution, bit depth or
  encoder. AVC SEI metadata checks can finish even when transfer is unspecified.
  AVC Dolby Vision RPU syntax (including profile 9) is not supported: a missing
  MKV mapping remains scoped, even with SDR VUI.
- E-AC-3 packets are walked frame-by-frame through BSI/addbsi extension type A,
  the JOC signal also recognized by FFmpeg/MediaInfo. A positive is labelled
  **signalled**, not decoded object audio. A negative requires every packet/frame
  of that audio track to be checked without gaps or unsupported syntax, including
  laced Matroska frames and MP4 sample tables/fragments. A non-JOC sample alone
  remains scoped. CRCs and JOC object payloads are not decoded.
- AC-4 reads `ac4_dsi_v1` in MP4 `dac4` and Matroska `A_AC4` CodecPrivate
  ([ETSI TS 103 190-2 V1.3.1, Annex E.6/E.10/E.11](https://www.etsi.org/deliver/etsi_ts/103100_103199/10319002/01.03.01_60/ts_10319002v010301p.pdf)).
  The first presentation's active channel-group mask supplies its layout/count,
  not the sample entry's channelcount or the sum of alternative presentations.
  Height channels, immersive stereo (presentation version 2), the immersive-audio
  indicator, and object-based substream groups are **signalled** evidence, not
  decoded Atmos objects or proof of Apple playback. A negative requires every
  presentation and AC-4 sample description to be fully parsed without immersive
  or object signalling. Missing/truncated DSI, reserved syntax, unsupported
  versions and unparsed extensions remain scoped/unsupported; Compare keeps
  their Atmos score interval. Native Compare has no AC-4-specific score or Apple
  compatibility penalty, so the browser retains the same codec-independent rules.
  The real Dolby 5.1 test clip resolves to No Atmos; immersive/object/IMS paths
  have syntax-only unit fixtures and are **unverified on real AC-4 media**.

These deeper checks keep the same range-reader budget and automatic pause. Large
untagged AVC MKVs may need **Continue deeper** to finish their video SEI and audio
BSI checks; partial work never removes the remaining Compare score interval.
The evidence details state packet/frame counts and the exact checked scope.

## Notes

- Binding to all interfaces (`--host 0.0.0.0` or `--host ::`) keeps browser origins restricted
  to loopback. To use the UI over your LAN, explicitly trust its full origin (scheme, host and port):
  `DOLBY_TOOL_ALLOWED_ORIGINS=http://192.168.1.20:7878 ./dolby-tool --host 0.0.0.0`.
  Multiple trusted origins can be comma-separated. A specific `--host 192.168.1.20` also trusts
  that host. Only use these network modes on a trusted network: the tool accesses local files.
- Files are referenced by path, never uploaded — videos are too large. Drag from
  Finder, paste a path, or use the native picker.
- Drag-and-drop resolves names via Spotlight first and falls back to `find(1)`
  over `/Volumes` and common folders (covers external drives Spotlight skips).
- `log stream` only runs for administrators (macOS refuses it for standard
  accounts, as do Console and `xctrace`). On a standard account TV Capture skips it
  and collects system evidence only (`ioreg` decoder sessions, EDR headroom,
  `pmset` assertions, `nettop`, `lsof`, MediaRemote). That evidence cannot tell
  Dolby Vision from HDR10 or show the HLS variant and Atmos decisions; run as an
  admin for those.
- The Now Playing helper (`capture/nowplaying.m`) is compiled with `clang` on first
  use into `~/Library/Caches/dolby-tool/` and loaded into `/usr/bin/perl`. Without
  the Command Line Tools, that one field is left out.
- TV Capture works retroactively: start capture, play in TV.app, then stop.
