#!/usr/bin/env node
/**
 * Programmatic Cross-Platform Remotion + Three.js Renderer
 * Supports Windows 10/11 & macOS, automatic WebGL backend fallback,
 * spaces in file paths, live progress reporting, and clean exit status.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ENGINE_ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const out = {};
  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--storyboard' && argv[i + 1]) out.storyboard = argv[++i];
    else if (arg === '--composition' && argv[i + 1]) out.composition = argv[++i];
    else if (arg === '--output' && argv[i + 1]) out.output = argv[++i];
    else if (arg === '--gl' && argv[i + 1]) out.gl = argv[++i];
    else if (arg === '--concurrency' && argv[i + 1]) out.concurrency = argv[++i];
    else if (arg === '--no-webgl') out.noWebGL = true;
  }
  return out;
}

function findCachedBrowser() {
  const candidates = [
    path.join(ENGINE_ROOT, 'node_modules', '.remotion'),
    path.join(ENGINE_ROOT, '.remotion'),
    path.resolve(ENGINE_ROOT, '..', '..', '.remotion'),
    path.resolve(ENGINE_ROOT, '..', '..', '..', '.remotion'),
  ];
  const exeName = process.platform === 'win32' ? 'chrome-headless-shell.exe' : 'chrome-headless-shell';
  const walk = (dir, depth = 0) => {
    if (depth > 5 || !fs.existsSync(dir)) return null;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isFile() && entry.name === exeName) return full;
      if (entry.isDirectory()) {
        const hit = walk(full, depth + 1);
        if (hit) return hit;
      }
    }
    return null;
  };
  for (const base of candidates) {
    const found = walk(base);
    if (found) return found;
  }
  return null;
}

async function renderWithGl(
  bundleLocation,
  compositionId,
  inputProps,
  outputPath,
  glBackend,
  concurrency
) {
  const browserExecutable = findCachedBrowser();
  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: compositionId,
    inputProps,
    ...(browserExecutable ? { browserExecutable } : {}),
    chromiumOptions: { gl: glBackend },
  });

  let lastPct = -1;
  await renderMedia({
    composition,
    serveUrl: bundleLocation,
    codec: 'h264',
    pixelFormat: 'yuv420p',
    crf: 18,
    audioCodec: 'aac',
    audioBitrate: '192k',
    outputLocation: outputPath,
    inputProps,
    concurrency,
    ...(browserExecutable ? { browserExecutable } : {}),
    chromiumOptions: { gl: glBackend },
    onProgress: ({ progress, renderedFrames, encodedFrames }) => {
      const pct = Math.floor(progress * 100);
      if (pct !== lastPct && (pct % 5 === 0 || pct === 100)) {
        lastPct = pct;
        console.log(
          `[render] ${pct}% | rendered=${renderedFrames}/${composition.durationInFrames} | encoded=${encodedFrames}`
        );
      }
    },
  });
}

async function main() {
  const args = parseArgs(process.argv);
  const compositionId = args.composition || (args.storyboard ? 'KineticPMV' : 'BespokePMV');
  if (!args.output || (compositionId === 'KineticPMV' && !args.storyboard)) {
    console.error(
      'Usage:\n' +
        '  Bespoke mode : node scripts/render_pmv.mjs --composition BespokePMV --output <out.mp4>\n' +
        '  Fallback mode: node scripts/render_pmv.mjs --storyboard <storyboard.json> --output <out.mp4>'
    );
    process.exit(1);
  }

  const outputPath = path.resolve(args.output);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });

  let storyboard = null;
  let frameSummary = compositionId;
  if (compositionId === 'KineticPMV') {
    const storyboardPath = path.resolve(args.storyboard);
    storyboard = JSON.parse(fs.readFileSync(storyboardPath, 'utf-8'));
    frameSummary = `${storyboard.meta.totalFrames} frames @ ${storyboard.meta.fps}fps`;
  } else {
    const projPath = path.join(ENGINE_ROOT, 'src', 'generated', 'project_data.json');
    if (fs.existsSync(projPath)) {
      const pd = JSON.parse(fs.readFileSync(projPath, 'utf-8'));
      frameSummary = `BespokePMV: ${pd.totalFrames} frames @ ${pd.fps}fps`;
    }
  }

  const entryPoint = path.join(ENGINE_ROOT, 'src', 'index.ts');
  const publicDir = path.join(ENGINE_ROOT, 'public');

  const cpuCount = Math.max(1, os.cpus().length);
  const concurrency =
    args.concurrency && args.concurrency !== 'auto'
      ? Math.max(1, parseInt(args.concurrency, 10))
      : Math.max(2, Math.min(4, Math.floor(cpuCount / 2)));

  console.log(`[bundle] Bundling 3D Motion Graphics Engine (${frameSummary})...`);
  const bundleLocation = await bundle({
    entryPoint,
    publicDir,
    onProgress: (p) => {
      if (p === 100) console.log('[bundle] Bundle ready (100%).');
    },
  });

  const glCandidates = args.gl ? [args.gl] : ['angle', 'swiftshader', 'swangle'];
  const enableWebGL = !args.noWebGL;

  let rendered = false;
  let lastError = null;

  for (const glBackend of glCandidates) {
    try {
      const inputProps = compositionId === 'KineticPMV' ? { storyboard, enableWebGL } : {};
      console.log(
        `[render] Starting '${compositionId}' with WebGL backend='${glBackend}', webgl=${enableWebGL}, concurrency=${concurrency}...`
      );
      await renderWithGl(bundleLocation, compositionId, inputProps, outputPath, glBackend, concurrency);
      rendered = true;
      break;
    } catch (err) {
      lastError = err;
      console.warn(`[render] Backend '${glBackend}' failed: ${err?.message || err}`);
    }
  }

  // Final safety fallback: render pure 3D CSS perspective stage if system has zero WebGL drivers
  if (!rendered && enableWebGL && compositionId === 'KineticPMV') {
    try {
      console.warn('[render] Falling back to CSS-3D-only mode (no WebGL canvas)...');
      await renderWithGl(
        bundleLocation,
        compositionId,
        { storyboard, enableWebGL: false },
        outputPath,
        'swiftshader',
        concurrency
      );
      rendered = true;
    } catch (err) {
      lastError = err;
    }
  }

  if (!rendered) {
    console.error('[render] FATAL: All rendering attempts failed:', lastError);
    process.exit(2);
  }

  console.log(`[render] SUCCESS -> ${outputPath}`);
}

main().catch((err) => {
  console.error('[render] Unhandled error:', err);
  process.exit(1);
});
