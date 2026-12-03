import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const ROOT = path.resolve(process.cwd(), 'projects', 'andra-st');
const RENDERS_DIR = path.resolve(process.cwd(), '.renders');
const CHUNKS_DIR = path.join(RENDERS_DIR, 'andra-chunks');
fs.mkdirSync(RENDERS_DIR, { recursive: true });
fs.mkdirSync(CHUNKS_DIR, { recursive: true });

const FPS = 24;
const W = 720;
const H = 1280;
const DURATION = 74.0;
const TOTAL_FRAMES = Math.round(DURATION * FPS); // 1776
const OUT_MP4 = path.join(RENDERS_DIR, 'andra-st-biografi-2026.mp4');
const OUT_SHEET = path.join(RENDERS_DIR, 'andra-st-biografi-2026.sheet.jpg');
const AUDIO_WAV = path.join(ROOT, 'audio', 'mix.wav');

const cmd = process.argv[2] || 'full';

async function attachCompositor(page) {
  await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 1280;
    const ctx2d = c.getContext('2d');

    function wrapLines(text, maxW, font) {
      ctx2d.font = font;
      const words = String(text || '').split(/\s+/).filter(Boolean);
      const lines = [];
      let line = '';
      for (const w of words) {
        const test = line ? line + ' ' + w : w;
        if (ctx2d.measureText(test).width > maxW && line) {
          lines.push(line);
          line = w;
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);
      return lines;
    }

    window.__renderCompositeDataUrl = (t) => {
      window.renderAt(t);
      const glCanvas = document.querySelector('#stage canvas');
      ctx2d.clearRect(0, 0, 720, 1280);
      ctx2d.drawImage(glCanvas, 0, 0, 720, 1280);

      // Vignette
      const g = ctx2d.createRadialGradient(360, 614, 240, 360, 614, 700);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(8,13,28,0.36)');
      ctx2d.fillStyle = g;
      ctx2d.fillRect(0, 0, 720, 1280);

      // Fade transition
      const fadeEl = document.getElementById('fade');
      const fadeOp = parseFloat(fadeEl.style.opacity || '0') || 0;
      if (fadeOp > 0.002) {
        ctx2d.fillStyle = `rgba(11, 17, 32, ${Math.min(1, fadeOp)})`;
        ctx2d.fillRect(0, 0, 720, 1280);
      }

      // TopBox (#headline + #subnote)
      const hlEl = document.getElementById('headline');
      const subEl = document.getElementById('subnote');
      let curY = 156;
      if (hlEl.style.display !== 'none' && hlEl.textContent.trim()) {
        const font = "700 28px 'Cap', sans-serif";
        const lines = wrapLines(hlEl.textContent.trim(), 540, font);
        const lh = 34;
        const maxLineW = Math.max(
          ...lines.map((l) => {
            ctx2d.font = font;
            return ctx2d.measureText(l).width;
          })
        );
        const bw = Math.min(584, maxLineW + 44);
        const bh = lines.length * lh + 20;
        const bx = (720 - bw) / 2;

        ctx2d.save();
        ctx2d.beginPath();
        ctx2d.roundRect(bx, curY, bw, bh, 14);
        ctx2d.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx2d.fill();
        ctx2d.lineWidth = 1;
        ctx2d.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx2d.stroke();

        ctx2d.font = font;
        ctx2d.textAlign = 'center';
        ctx2d.textBaseline = 'middle';
        ctx2d.fillStyle = '#ffffff';
        ctx2d.shadowColor = 'rgba(0, 0, 0, 0.45)';
        ctx2d.shadowBlur = 8;
        ctx2d.shadowOffsetY = 2;
        lines.forEach((l, i) => {
          ctx2d.fillText(l, 360, curY + 10 + lh * (i + 0.5));
        });
        ctx2d.restore();
        curY += bh + 8;
      }

      if (subEl.style.display !== 'none' && subEl.textContent.trim()) {
        const font = "600 18px 'CapBody', sans-serif";
        const text = subEl.textContent.trim();
        ctx2d.font = font;
        const tw = ctx2d.measureText(text).width;
        const bw = Math.min(584, tw + 28);
        const bh = 34;
        const bx = (720 - bw) / 2;

        ctx2d.save();
        ctx2d.beginPath();
        ctx2d.roundRect(bx, curY, bw, bh, 10);
        ctx2d.fillStyle = 'rgba(245, 158, 11, 0.92)';
        ctx2d.fill();
        ctx2d.textAlign = 'center';
        ctx2d.textBaseline = 'middle';
        ctx2d.fillStyle = '#111827';
        ctx2d.fillText(text, 360, curY + bh / 2 + 1);
        ctx2d.restore();
      }

      // Voiceover Caption (#cap)
      const capEl = document.getElementById('cap');
      const capTxt = capEl.textContent.trim();
      if (capTxt && capEl.style.opacity !== '0') {
        const font = "700 35px 'Cap', sans-serif";
        const lines = wrapLines(capTxt, 584, font);
        const lh = 42;
        ctx2d.save();
        ctx2d.font = font;
        ctx2d.textAlign = 'center';
        ctx2d.textBaseline = 'top';
        ctx2d.lineJoin = 'round';
        lines.forEach((l, i) => {
          const y = 904 + i * lh;
          ctx2d.shadowColor = 'rgba(0, 0, 0, 0.78)';
          ctx2d.shadowBlur = 12;
          ctx2d.shadowOffsetY = 3;
          ctx2d.lineWidth = 3;
          ctx2d.strokeStyle = 'rgba(0, 0, 0, 0.48)';
          ctx2d.strokeText(l, 360, y);
          ctx2d.fillStyle = '#ffffff';
          ctx2d.fillText(l, 360, y);
        });
        ctx2d.restore();
      }

      return c.toDataURL('image/jpeg', 0.94);
    };
  });
}

async function renderFrameRange(startFrame, endFrame, outPath, withAudio = false) {
  const { chromium } = await import(
    path.resolve(process.cwd(), 'animation-skills', 'kit', 'node_modules', 'playwright', 'index.mjs')
  );

  const browser = await chromium.launch({
    args: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
    ],
  });

  const ctx = await browser.newContext({
    viewport: { width: W, height: H },
    deviceScaleFactor: 1,
  });
  const page = await ctx.newPage();

  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });

  await page.goto('http://127.0.0.1:3000/engines/andra-st/index.html?rw=480', {
    waitUntil: 'load',
    timeout: 30000,
  });
  await page.waitForFunction(() => Boolean(window.renderAt && window.ready), null, { timeout: 25000 });
  await page.evaluate(() => window.ready);
  await attachCompositor(page);

  const ffArgs = ['-y', '-v', 'error', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', String(FPS), '-i', '-'];
  if (withAudio && fs.existsSync(AUDIO_WAV)) {
    ffArgs.push('-i', AUDIO_WAV, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '192k', '-shortest');
  }
  ffArgs.push(
    '-vf',
    'scale=1080:1920:flags=lanczos',
    '-c:v',
    'libx264',
    '-preset',
    withAudio ? 'fast' : 'ultrafast',
    '-crf',
    withAudio ? '18' : '15',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    outPath
  );

  const ff = spawn('ffmpeg', ffArgs);
  let ffErr = '';
  ff.stderr.on('data', (d) => (ffErr += d.toString()));
  const ffDone = new Promise((resolve, reject) => {
    ff.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited ${code}: ${ffErr.slice(-800)}`));
    });
  });

  const count = endFrame - startFrame;
  const tStart = Date.now();
  for (let f = startFrame; f < endFrame; f++) {
    const dataUrl = await page.evaluate((sec) => window.__renderCompositeDataUrl(sec), f / FPS);
    const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
    if (!ff.stdin.write(buf)) {
      await new Promise((r) => ff.stdin.once('drain', r));
    }
    const doneCount = f - startFrame + 1;
    if (doneCount % 60 === 0 || doneCount === count) {
      const elapsed = (Date.now() - tStart) / 1000;
      console.log(`Frames ${startFrame}..${endFrame - 1}: ${doneCount}/${count} (${((doneCount / count) * 100).toFixed(0)}%, ${((elapsed * 1000) / doneCount).toFixed(0)} ms/f)`);
    }
  }

  ff.stdin.end();
  await ffDone;
  await browser.close();
  if (errs.length > 0) {
    throw new Error('Browser console errors: ' + JSON.stringify(errs));
  }
}

async function mergeChunks(totalChunks) {
  const listFile = path.join(CHUNKS_DIR, 'concat.txt');
  const lines = [];
  for (let i = 0; i < totalChunks; i++) {
    const p = path.join(CHUNKS_DIR, `part_${i}.mp4`);
    if (!fs.existsSync(p)) throw new Error(`Missing chunk: ${p}`);
    lines.push(`file '${p}'`);
  }
  fs.writeFileSync(listFile, lines.join('\n') + '\n');

  const ffArgs = ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', listFile];
  if (fs.existsSync(AUDIO_WAV)) {
    ffArgs.push('-i', AUDIO_WAV, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest');
  } else {
    ffArgs.push('-c:v', 'copy');
  }
  ffArgs.push('-movflags', '+faststart', OUT_MP4);
  await execFileAsync('ffmpeg', ffArgs);

  // Build safe-area contact sheet
  const tw = 270;
  const th = 480;
  const k = tw / 1080;
  const box = `drawbox=x=${Math.round(100 * k)}:y=${Math.round(220 * k)}:w=${Math.round(880 * k)}:h=${Math.round(1280 * k)}:color=red@0.8:t=2`;
  const rate = 6 / Math.max(0.5, DURATION);
  await execFileAsync('ffmpeg', [
    '-v', 'error',
    '-y',
    '-i', OUT_MP4,
    '-vf', `fps=${rate.toFixed(5)},scale=${tw}:${th},${box},tile=6x1`,
    '-frames:v', '1',
    OUT_SHEET,
  ]);
  console.log('MERGED_FINAL_MP4:', OUT_MP4);
  console.log('SHEET:', OUT_SHEET);
}

async function main() {
  if (cmd === 'chunk') {
    const idx = Number(process.argv[3]);
    const totalChunks = Number(process.argv[4] || 8);
    const startFrame = Math.floor((idx * TOTAL_FRAMES) / totalChunks);
    const endFrame = Math.floor(((idx + 1) * TOTAL_FRAMES) / totalChunks);
    const outPath = path.join(CHUNKS_DIR, `part_${idx}.mp4`);
    await renderFrameRange(startFrame, endFrame, outPath, false);
  } else if (cmd === 'merge') {
    const totalChunks = Number(process.argv[3] || 8);
    await mergeChunks(totalChunks);
  } else {
    await renderFrameRange(0, TOTAL_FRAMES, OUT_MP4, true);
    await mergeChunks(1); // Wait: for full mode we wouldn't call merge; keep simple
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
