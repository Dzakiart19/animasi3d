import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { spawn, execFile } from 'child_process';
import { promisify } from 'util';
import { GoogleGenAI, Type } from '@google/genai';
import {
  SKILLS,
  SKILL_MAP,
  computeSkillDuration,
  normalizeAndValidateSpec,
  type SkillId,
} from './src/shared/skills.ts';

const execFileAsync = promisify(execFile);

const ROOT = process.cwd();
const SKILLS_DIR = path.join(ROOT, 'animation-skills', 'skills');
const KIT_DIR = path.join(ROOT, 'animation-skills', 'kit');
const RENDERS_DIR = path.join(ROOT, '.renders');
fs.mkdirSync(RENDERS_DIR, { recursive: true });

const PORT = Number(process.env.PORT) || 3000;

let sharedBrowserPromise: Promise<any> | null = null;
async function getBrowser() {
  if (!sharedBrowserPromise) {
    const pwPath = path.join(KIT_DIR, 'node_modules', 'playwright', 'index.mjs');
    sharedBrowserPromise = import(pwPath).then(({ chromium }) =>
      chromium.launch({
        args: [
          '--no-sandbox',
          '--disable-dev-shm-usage',
          '--use-gl=angle',
          '--use-angle=swiftshader',
          '--enable-webgl',
          '--ignore-gpu-blocklist',
        ],
      })
    );
  }
  return sharedBrowserPromise;
}

function decodeSpecParam(raw: unknown): Record<string, unknown> {
  if (typeof raw !== 'string' || !raw) return {};
  try {
    const json = Buffer.from(raw, 'base64url').toString('utf8');
    const parsed = JSON.parse(json);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function buildStudioBridgeScript(skillId: SkillId, duration: number, initialTime = 0): string {
  return `
<script>
(function() {
  var SKILL = ${JSON.stringify(skillId)};
  var DUR = ${Number(duration.toFixed(3))};
  var INIT_T = ${Number(initialTime.toFixed(3))};

  function seekTo(t) {
    var clamped = Math.max(0, Math.min(DUR, Number(t) || 0));
    if (window.__timelines && window.__timelines.main) {
      window.__timelines.main.time(clamped);
    } else if (typeof window.renderFrame === 'function') {
      var total = window.TOTAL_FRAMES || Math.round(DUR * 30);
      var f = Math.min(total - 1, Math.max(0, Math.round(clamped * 30)));
      window.renderFrame(f);
    } else if (typeof window.renderAt === 'function') {
      window.renderAt(clamped);
    } else {
      window.dispatchEvent(new CustomEvent('hf-seek', { detail: { time: clamped } }));
    }
  }

  window.__studioSeek = seekTo;

  window.addEventListener('message', function(ev) {
    var msg = ev.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'studio-seek') {
      seekTo(msg.time);
    }
  });

  function notifyReady() {
    seekTo(INIT_T);
    window.__studioReady = true;
    try {
      window.parent.postMessage({ type: 'studio-ready', skill: SKILL, duration: window.DUR || window.DURATION || DUR }, '*');
    } catch (e) {}
  }

  function waitReady() {
    var readyFn = function() {
      if (SKILL === 'stick-figure' && typeof window.renderFrame !== 'function') {
        return setTimeout(readyFn, 30);
      }
      if ((SKILL === 'zach-d-films' || SKILL === 'zach-3d-films') && typeof window.renderAt !== 'function') {
        return setTimeout(readyFn, 30);
      }
      requestAnimationFrame(function() {
        requestAnimationFrame(notifyReady);
      });
    };
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(readyFn);
    } else {
      window.addEventListener('load', readyFn);
    }
  }

  waitReady();
})();
</script>`;
}

function buildQuickSkillHtml(skillId: SkillId, rawSpec: Record<string, unknown>, initialTime = 0): { html: string; duration: number } {
  const { spec } = normalizeAndValidateSpec(skillId, rawSpec);
  const dur = computeSkillDuration(skillId, spec);
  const templatePath = path.join(SKILLS_DIR, skillId, 'template.html');
  let html = fs.readFileSync(templatePath, 'utf8');

  const data = JSON.stringify(spec).replace(/<\//g, '<\\/');
  html = html
    .replace('__SPEC__', data)
    .replace(/__DURATION__/g, dur.toFixed(3))
    .replace(/url\(fonts\//g, 'url(/preview-assets/fonts/')
    .replace(/src="vendor\/gsap\.min\.js"/g, 'src="/preview-assets/vendor/gsap.min.js"')
    .replace(/\.\/vendor\/three\/three\.module\.js/g, '/preview-assets/vendor/three/three.module.js')
    .replace(/\.\/vendor\/three\/addons\//g, '/preview-assets/vendor/three/addons/');

  const bridge = buildStudioBridgeScript(skillId, dur, initialTime);
  html = html.replace('</body>', `${bridge}\n</body>`);
  return { html, duration: dur };
}

function buildStickFigureHtml(rawSpec: Record<string, unknown>, initialTime = 0): { html: string; duration: number } {
  const webDir = path.join(SKILLS_DIR, 'stick-figure', 'engine', 'template', 'web');
  let html = fs.readFileSync(path.join(webDir, 'index.html'), 'utf8');
  const overrides =
    rawSpec && typeof rawSpec.captionOverrides === 'object' && rawSpec.captionOverrides
      ? rawSpec.captionOverrides
      : {};
  const overrideScript = `
<script>
(function() {
  var O = ${JSON.stringify(overrides)};
  if (Array.isArray(window.WORDS) && Object.keys(O).length > 0) {
    window.WORDS = window.WORDS.map(function(w) {
      var key = String(w.w || '').toLowerCase().trim();
      return O[key] ? Object.assign({}, w, { w: String(O[key]) }) : w;
    });
  }
})();
</script>`;
  html = html
    .replace('<head>', '<head><base href="/engines/stick-figure/">')
    .replace('<script src="main.js"></script>', `${overrideScript}\n<script src="main.js"></script>`);
  const dur = 36.8;
  const bridge = buildStudioBridgeScript('stick-figure', dur, initialTime);
  html = html.replace('</body>', `${bridge}\n</body>`);
  return { html, duration: dur };
}

function buildZachHtml(
  skillId: 'zach-d-films' | 'zach-3d-films',
  rawSpec: Record<string, unknown>,
  initialTime = 0
): { html: string; duration: number } {
  const isAndra = rawSpec && rawSpec.project === 'andra-st';
  const engineDir = isAndra
    ? path.join(ROOT, 'projects', 'andra-st')
    : path.join(SKILLS_DIR, 'zach-d-films', 'engine');
  const baseHref = isAndra ? '/engines/andra-st/' : '/engines/zach-d-films/';
  const dur = isAndra ? 74.0 : 29.5;
  let html = fs.readFileSync(path.join(engineDir, 'index.html'), 'utf8');
  html = html
    .replace('<head>', `<head><base href="${baseHref}">`)
    .replace('</style>', '#hud{display:none!important}</style>');
  const bridge = buildStudioBridgeScript(skillId, dur, initialTime);
  html = html.replace('</body>', `${bridge}\n</body>`);
  return { html, duration: dur };
}

function getAiResponseSchema(skillId: SkillId) {
  switch (skillId) {
    case 'graph':
      return {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING, description: 'Short plain noun label like Followers, Monthly revenue, Users' },
          values: { type: Type.ARRAY, items: { type: Type.NUMBER }, description: '4 to 12 ascending or curve values >= 0' },
          labels: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Matching short axis labels (months, quarters, years)' },
          final: { type: Type.NUMBER, description: 'Final hero counter value' },
          prefix: { type: Type.STRING },
          suffix: { type: Type.STRING },
          decimals: { type: Type.INTEGER },
          dark: { type: Type.BOOLEAN },
        },
        required: ['label', 'values', 'labels', 'final', 'prefix', 'suffix', 'decimals', 'dark'],
      };
    case 'minimalistic-graphics':
      return {
        type: Type.OBJECT,
        properties: {
          lines: { type: Type.ARRAY, items: { type: Type.STRING }, description: '1 or 2 short lowercase lines ending with a period, under 30 chars each' },
          steps: { type: Type.INTEGER, description: 'Integer between 3 and 7' },
          light: { type: Type.BOOLEAN },
        },
        required: ['lines', 'steps', 'light'],
      };
    case 'map-route':
      return {
        type: Type.OBJECT,
        properties: {
          destination: { type: Type.STRING, description: 'Short destination name under 24 chars' },
          minutes: { type: Type.INTEGER, description: 'Trip duration in minutes' },
          distance: { type: Type.NUMBER, description: 'Trip distance' },
          unit: { type: Type.STRING, description: 'km or mi' },
          places: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Exactly 5 short neighborhood/landmark names' },
          accent: { type: Type.STRING, description: '6-digit hex color like #2f7cf6' },
          seed: { type: Type.INTEGER },
        },
        required: ['destination', 'minutes', 'distance', 'unit', 'places', 'accent', 'seed'],
      };
    case 'breakdown':
      return {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: 'Short 1-2 word title' },
          subtitle: { type: Type.STRING, description: 'Short subtitle like Exploded view' },
          labels: {
            type: Type.ARRAY,
            description: 'Exactly 6 layers top-to-bottom: Cover glass, OLED display, Titanium frame, Logic board, Battery, Back glass',
            items: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          time: { type: Type.STRING, description: 'Lockscreen time like 9:41' },
          date: { type: Type.STRING, description: 'Lockscreen date' },
          accent: { type: Type.STRING, description: '6-digit hex color like #F08A5D' },
        },
        required: ['title', 'subtitle', 'labels', 'time', 'date', 'accent'],
      };
    case 'dan-koe':
      return {
        type: Type.OBJECT,
        properties: {
          lines: { type: Type.ARRAY, items: { type: Type.STRING }, description: '1 or 2 short lowercase lines ending with a period, under 30 chars each' },
          depth: { type: Type.INTEGER, description: 'Integer 6 to 10 (9 is default)' },
          seed: { type: Type.INTEGER },
          light: { type: Type.BOOLEAN },
        },
        required: ['lines', 'depth', 'seed', 'light'],
      };
    case 'kurzgesagt':
      return {
        type: Type.OBJECT,
        properties: {
          lines: { type: Type.ARRAY, items: { type: Type.STRING }, description: '2 or 3 short astronomy captions under 30 chars each' },
          tag: { type: Type.STRING, description: 'Short payoff badge under 16 chars' },
        },
        required: ['lines', 'tag'],
      };
    case 'low-poly':
      return {
        type: Type.OBJECT,
        properties: {
          lines: { type: Type.ARRAY, items: { type: Type.STRING }, description: '2 short lowercase story captions without periods, under 26 chars each' },
          sign: { type: Type.STRING, description: 'Station name in ASCII letters/numbers/spaces/dashes, max 16 chars' },
          prev: { type: Type.STRING, description: 'Previous station max 9 ASCII chars' },
          next: { type: Type.STRING, description: 'Next station max 9 ASCII chars' },
          snow: { type: Type.BOOLEAN },
        },
        required: ['lines', 'sign', 'prev', 'next', 'snow'],
      };
    case 'minecraft':
    default:
      return {
        type: Type.OBJECT,
        properties: {
          lines: { type: Type.ARRAY, items: { type: Type.STRING }, description: '2 lines: line 1 under 16 chars, line 2 is a 1-word payoff under 8 chars' },
        },
        required: ['lines'],
      };
  }
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '2mb' }));

  // Serve vendored fonts, GSAP, Three.js, and engines
  app.use('/preview-assets/fonts', express.static(path.join(KIT_DIR, 'fonts')));
  app.get('/preview-assets/vendor/gsap.min.js', (_req: Request, res: Response) => {
    res.sendFile(path.join(KIT_DIR, 'vendor', 'gsap.min.js'));
  });
  app.get('/preview-assets/vendor/three/three.module.js', (_req: Request, res: Response) => {
    res.sendFile(path.join(KIT_DIR, 'node_modules', 'three', 'build', 'three.module.js'));
  });
  app.use(
    '/preview-assets/vendor/three/addons',
    express.static(path.join(KIT_DIR, 'node_modules', 'three', 'examples', 'jsm'))
  );
  app.use('/engines/stick-figure/audio', express.static(path.join(SKILLS_DIR, 'stick-figure', 'engine', 'template', 'audio')));
  app.use('/engines/stick-figure', express.static(path.join(SKILLS_DIR, 'stick-figure', 'engine', 'template', 'web')));
  app.use('/engines/zach-d-films', express.static(path.join(SKILLS_DIR, 'zach-d-films', 'engine')));
  app.use('/engines/andra-st', express.static(path.join(ROOT, 'projects', 'andra-st')));
  app.get('/api/renders/:file', (req: Request, res: Response, next) => {
    const file = path.basename(String(req.params.file || ''));
    const full = path.join(RENDERS_DIR, file);
    if (!fs.existsSync(full)) return next();
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (file.endsWith('.mp4')) {
      res.setHeader('Content-Type', 'video/mp4');
    }
    if (req.query.download === '1') {
      res.setHeader('Content-Disposition', `attachment; filename="${file}"`);
    }
    res.sendFile(full, (err) => {
      if (err && !res.headersSent) {
        res.status(500).end();
      }
    });
  });
  app.use('/api/renders', express.static(RENDERS_DIR));

  // List all 11 installed skills and verify installation status
  app.get('/api/skills', (_req: Request, res: Response) => {
    const homeDir = process.env.HOME || '/root';
    const claudeSkillsDir = path.join(homeDir, '.claude', 'skills');
    const items = SKILLS.map((s) => ({
      ...s,
      duration: computeSkillDuration(s.id, s.defaultSpec),
      installedLocally: fs.existsSync(path.join(SKILLS_DIR, s.id, 'SKILL.md')),
      linkedInClaude: fs.existsSync(path.join(claudeSkillsDir, s.id)),
    }));
    res.json({ skills: items, claudeSkillsDir });
  });

  // Return raw SKILL.md markdown
  app.get('/api/skills/:id/doc', (req: Request, res: Response) => {
    const id = req.params.id as SkillId;
    if (!SKILL_MAP[id]) {
      res.status(404).json({ error: 'Unknown skill id' });
      return;
    }
    const mdPath = path.join(SKILLS_DIR, id, 'SKILL.md');
    if (!fs.existsSync(mdPath)) {
      res.status(404).json({ error: 'SKILL.md not found' });
      return;
    }
    res.json({ id, markdown: fs.readFileSync(mdPath, 'utf8') });
  });

  // Live preview iframe HTML
  app.get('/api/preview/:skill', (req: Request, res: Response) => {
    const skillId = req.params.skill as SkillId;
    if (!SKILL_MAP[skillId]) {
      res.status(404).send('Unknown skill');
      return;
    }
    const rawSpec = decodeSpecParam(req.query.spec);
    const initialTime = Number(req.query.t ?? 0) || 0;
    try {
      let result: { html: string; duration: number };
      if (skillId === 'stick-figure') {
        result = buildStickFigureHtml(rawSpec, initialTime);
      } else if (skillId === 'zach-d-films' || skillId === 'zach-3d-films') {
        result = buildZachHtml(skillId, rawSpec, initialTime);
      } else {
        result = buildQuickSkillHtml(skillId, rawSpec, initialTime);
      }
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(result.html);
    } catch (err) {
      res.status(500).send(`Preview error: ${(err as Error).message}`);
    }
  });

  // AI Prompt-to-Spec generator via Gemini
  app.post('/api/ai/spec', async (req: Request, res: Response) => {
    const { skillId, prompt } = req.body as { skillId?: SkillId; prompt?: string };
    if (!skillId || !SKILL_MAP[skillId]) {
      res.status(400).json({ error: 'Valid skillId is required.' });
      return;
    }
    if (!prompt || !prompt.trim()) {
      res.status(400).json({ error: 'Prompt text is required.' });
      return;
    }
    if (!SKILL_MAP[skillId].supportsSpec) {
      res.status(400).json({ error: `${skillId} uses a full custom script engine rather than a quick JSON spec.` });
      return;
    }
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured in Secrets. You can still edit specs manually or load any preset.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: { 'User-Agent': 'aistudio-build' },
        },
      });
      const meta = SKILL_MAP[skillId];
      const sysInstruction = [
        `You generate strictly valid JSON specs for the "${meta.slashCommand}" vertical reel animation skill.`,
        `Follow the skill's taste rules: ${meta.tasteNotes.join(' ')}`,
        `Default example spec for shape reference: ${JSON.stringify(meta.defaultSpec)}`,
        `Match the user's language (Indonesian or English) if appropriate, except low-poly station signs must remain plain ASCII.`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt.trim(),
        config: {
          systemInstruction: sysInstruction,
          responseMimeType: 'application/json',
          responseSchema: getAiResponseSchema(skillId),
        },
      });

      const text = (response.text ?? '{}').trim();
      const parsed = JSON.parse(text);
      const { spec, warnings, error } = normalizeAndValidateSpec(skillId, parsed);
      if (error) {
        res.status(422).json({ error, spec });
        return;
      }
      res.json({ spec, warnings, duration: computeSkillDuration(skillId, spec) });
    } catch (err) {
      const message = (err as Error).message || 'AI generation failed';
      res.status(500).json({ error: message });
    }
  });

  // Render PNG still or full 1080x1920 MP4 + Instagram safe-area contact sheet
  app.post('/api/render', async (req: Request, res: Response) => {
    const { skillId, spec: rawSpec = {}, format = 'mp4', time = 0, clipSeconds } = req.body as {
      skillId?: SkillId;
      spec?: Record<string, unknown>;
      format?: 'still' | 'mp4';
      time?: number;
      clipSeconds?: number;
    };
    if (!skillId || !SKILL_MAP[skillId]) {
      res.status(400).json({ error: 'Unknown skillId' });
      return;
    }

    const meta = SKILL_MAP[skillId];
    const { spec, error } = normalizeAndValidateSpec(skillId, rawSpec);
    if (error) {
      res.status(400).json({ error });
      return;
    }

    const fullDuration = computeSkillDuration(skillId, spec);
    const renderDuration =
      format === 'mp4' && clipSeconds && clipSeconds > 0
        ? Math.min(fullDuration, Number(clipSeconds))
        : fullDuration;

    const jobId = `${skillId}-${crypto.randomBytes(4).toString('hex')}`;
    const encodedSpec = Buffer.from(JSON.stringify(spec), 'utf8').toString('base64url');
    const previewUrl = `http://127.0.0.1:${PORT}/api/preview/${skillId}?spec=${encodedSpec}&render=1`;

    let context: any = null;
    try {
      const browser = await getBrowser();
      context = await browser.newContext({
        viewport: { width: meta.width, height: meta.height },
        deviceScaleFactor: 1,
      });
      const page = await context.newPage();
      await page.goto(previewUrl, { waitUntil: 'load', timeout: 30000 });
      await page.waitForFunction(() => (window as any).__studioReady === true, null, { timeout: 25000 });

      if (format === 'still') {
        const targetT = Math.max(0, Math.min(fullDuration, Number(time) || 0));
        await page.evaluate((t: number) => (window as any).__studioSeek(t), targetT);
        await page.waitForTimeout(60);
        const pngName = `${jobId}.png`;
        const pngPath = path.join(RENDERS_DIR, pngName);
        await page.screenshot({ path: pngPath, type: 'png' });
        res.json({
          url: `/api/renders/${pngName}`,
          filename: pngName,
          width: meta.width,
          height: meta.height,
          time: targetT,
        });
        return;
      }

      const fps = 30;
      const totalFrames = Math.max(1, Math.round(renderDuration * fps));
      const mp4Name = `${jobId}.mp4`;
      const sheetName = `${jobId}.sheet.jpg`;
      const mp4Path = path.join(RENDERS_DIR, mp4Name);
      const sheetPath = path.join(RENDERS_DIR, sheetName);

      const hasStickAudio =
        skillId === 'stick-figure' &&
        spec.playbackAudio !== false &&
        fs.existsSync(path.join(SKILLS_DIR, 'stick-figure', 'engine', 'template', 'audio', 'vo_kokoro.wav'));
      const hasAndraAudio =
        (skillId === 'zach-3d-films' || skillId === 'zach-d-films') &&
        spec.project === 'andra-st' &&
        fs.existsSync(path.join(ROOT, 'projects', 'andra-st', 'audio', 'mix.wav'));

      const ffArgs = ['-y', '-f', 'image2pipe', '-vcodec', 'png', '-r', String(fps), '-i', '-'];
      const audioFile = hasStickAudio
        ? path.join(SKILLS_DIR, 'stick-figure', 'engine', 'template', 'audio', 'vo_kokoro.wav')
        : hasAndraAudio
        ? path.join(ROOT, 'projects', 'andra-st', 'audio', 'mix.wav')
        : null;
      if (audioFile) {
        ffArgs.push(
          '-i',
          audioFile,
          '-map',
          '0:v',
          '-map',
          '1:a',
          '-c:a',
          'aac',
          '-b:a',
          '192k',
          '-shortest'
        );
      }
      ffArgs.push(
        '-vf',
        'scale=1080:1920:flags=lanczos',
        '-c:v',
        'libx264',
        '-preset',
        'fast',
        '-crf',
        '18',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        mp4Path
      );

      const ff = spawn('ffmpeg', ffArgs);
      let ffErr = '';
      ff.stderr.on('data', (d) => {
        ffErr += d.toString();
      });

      const ffExit = new Promise<void>((resolve, reject) => {
        ff.on('close', (code) => {
          if (code === 0) resolve();
          else reject(new Error(`ffmpeg exited with ${code}: ${ffErr.slice(-800)}`));
        });
      });

      for (let f = 0; f < totalFrames; f++) {
        const t = f / fps;
        await page.evaluate((sec: number) => (window as any).__studioSeek(sec), t);
        const buf: Buffer = await page.screenshot({ type: 'png' });
        if (!ff.stdin.write(buf)) {
          await new Promise<void>((resolve) => ff.stdin.once('drain', resolve));
        }
      }
      ff.stdin.end();
      await ffExit;

      // Build Instagram safe-area contact sheet (same math as kit/anim.py)
      const tw = 270;
      const th = 480;
      const k = tw / 1080;
      const box = `drawbox=x=${Math.round(100 * k)}:y=${Math.round(220 * k)}:w=${Math.round(880 * k)}:h=${Math.round(1280 * k)}:color=red@0.8:t=2`;
      const rate = 6 / Math.max(0.5, renderDuration);
      await execFileAsync('ffmpeg', [
        '-v',
        'error',
        '-y',
        '-i',
        mp4Path,
        '-vf',
        `fps=${rate.toFixed(5)},scale=${tw}:${th},${box},tile=6x1`,
        '-frames:v',
        '1',
        sheetPath,
      ]);

      res.json({
        mp4Url: `/api/renders/${mp4Name}`,
        sheetUrl: `/api/renders/${sheetName}`,
        filename: mp4Name,
        duration: renderDuration,
        frames: totalFrames,
      });
    } catch (err) {
      res.status(500).json({ error: `Render failed: ${(err as Error).message}` });
    } finally {
      if (context) {
        await context.close().catch(() => {});
      }
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vitePromise = createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true as const,
        hmr: !disableHmr,
        ws: { server: httpServer },
        watch: disableHmr ? null : {},
      },
      appType: 'spa',
    });
    vitePromise.catch((err) => {
      console.error('Vite dev server initialization error:', err);
    });
    app.use((req, res, next) => {
      vitePromise
        .then((vite) => vite.middlewares(req, res, next))
        .catch(next);
    });
  } else {
    const distDir = path.join(ROOT, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Animation Skills Studio listening on http://localhost:${PORT}`);
  });
}

process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
});
process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection:', err);
});

startServer().catch((err) => {
  console.error(err);
  process.exit(1);
});
