export type SkillId =
  | 'graph'
  | 'minimalistic-graphics'
  | 'map-route'
  | 'breakdown'
  | 'dan-koe'
  | 'kurzgesagt'
  | 'low-poly'
  | 'minecraft'
  | 'stick-figure'
  | 'zach-d-films'
  | 'zach-3d-films';

export type SkillCategory = '2d-gsap' | '3d-three' | 'explainer-engine';

export interface SkillPreset {
  name: string;
  spec: Record<string, unknown>;
}

export interface SkillMeta {
  id: SkillId;
  slashCommand: string;
  title: string;
  category: SkillCategory;
  engineLabel: string;
  summary: string;
  examplePrompt: string;
  width: number;
  height: number;
  supportsSpec: boolean;
  defaultSpec: Record<string, unknown>;
  presets: SkillPreset[];
  tasteNotes: string[];
}

export const SKILLS: SkillMeta[] = [
  {
    id: 'graph',
    slashCommand: '/graph',
    title: 'Minimal Line Graph',
    category: '2d-gsap',
    engineLabel: 'GSAP + SVG',
    summary:
      'A smooth curve draws itself across a clean grid while a single tabular counter climbs with the tip and lands on the final value.',
    examplePrompt: '0 to 100K followers in 9 months: 1.2K, 2.1K, 3.4K, 5K, 9K, 24K, 51K, 78K, 100K',
    width: 1080,
    height: 1920,
    supportsSpec: true,
    defaultSpec: {
      label: 'Followers',
      values: [1.2, 2.1, 3.4, 5, 9, 24, 51, 78, 100],
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'],
      final: 100000,
      prefix: '',
      suffix: '',
      decimals: 0,
      dark: false,
    },
    presets: [
      {
        name: '0 to 100K Followers',
        spec: {
          label: 'Followers',
          values: [1.2, 2.1, 3.4, 5, 9, 24, 51, 78, 100],
          labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'],
          final: 100000,
          prefix: '',
          suffix: '',
          decimals: 0,
          dark: false,
        },
      },
      {
        name: 'SaaS Monthly Revenue',
        spec: {
          label: 'Monthly revenue',
          values: [2.4, 3.1, 4.8, 7.5, 13.2, 21.0, 34.5, 52.0],
          labels: ['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7', 'Q8'],
          final: 52000,
          prefix: '$',
          suffix: '',
          decimals: 0,
          dark: true,
        },
      },
      {
        name: 'Marathon Weekly Volume',
        spec: {
          label: 'Weekly distance',
          values: [14, 18, 22, 27, 34, 42, 51, 64],
          labels: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8'],
          final: 64,
          prefix: '',
          suffix: ' km',
          decimals: 0,
          dark: false,
        },
      },
    ],
    tasteNotes: [
      'One number, one line. Use a plain noun label ("Followers", "Monthly revenue"), not a slogan.',
      'Values that grow slowly first and steepen late produce the cleanest curve.',
      'Keep prefix/suffix compact so the hero number stays on a single line.',
    ],
  },
  {
    id: 'minimalistic-graphics',
    slashCommand: '/minimalistic-graphics',
    title: 'Minimal Line Art Steps',
    category: '2d-gsap',
    engineLabel: 'GSAP + SVG',
    summary:
      'Hairline steps rise in monochrome while a single dot climbs each riser and receives an orbit ring at the peak.',
    examplePrompt: 'Every step feels small until you look back',
    width: 1080,
    height: 1920,
    supportsSpec: true,
    defaultSpec: {
      lines: ['every step feels small.', 'until you look back.'],
      steps: 5,
      light: false,
    },
    presets: [
      {
        name: 'Every Step Feels Small',
        spec: {
          lines: ['every step feels small.', 'until you look back.'],
          steps: 5,
          light: false,
        },
      },
      {
        name: 'Quiet Progress (Light)',
        spec: {
          lines: ['skip one day and nothing breaks.', 'repeat sixty days and everything shifts.'],
          steps: 6,
          light: true,
        },
      },
      {
        name: 'Slow Compounding',
        spec: {
          lines: ['most quit on step two.', 'the view starts at step five.'],
          steps: 5,
          light: false,
        },
      },
    ],
    tasteNotes: [
      'Quiet and plain: lowercase prose, no emojis, no exclamation marks.',
      'Steps range from 3 to 7; line two appears as the dot reaches the summit.',
      'Suited to compounding, patience, habits, and steady craft.',
    ],
  },
  {
    id: 'map-route',
    slashCommand: '/map-route',
    title: '3D Map Route',
    category: '3d-three',
    engineLabel: 'Three.js',
    summary:
      'A clean white architectural city with parks and a river, a glowing route drawing while the camera follows, an ETA countdown, and a pin drop.',
    examplePrompt: 'Home to the gym, 2.8 km, 9 minutes',
    width: 1080,
    height: 1920,
    supportsSpec: true,
    defaultSpec: {
      destination: 'Iron Yard Gym',
      minutes: 9,
      distance: 2.8,
      unit: 'km',
      places: ['North Quay', 'Botanic Gardens', 'Market Hall', 'Elm Park', 'The Canal'],
      accent: '#2f7cf6',
      seed: 7,
    },
    presets: [
      {
        name: 'Home to Iron Yard Gym',
        spec: {
          destination: 'Iron Yard Gym',
          minutes: 9,
          distance: 2.8,
          unit: 'km',
          places: ['North Quay', 'Botanic Gardens', 'Market Hall', 'Elm Park', 'The Canal'],
          accent: '#2f7cf6',
          seed: 7,
        },
      },
      {
        name: 'Shibuya Morning Run',
        spec: {
          destination: 'Yoyogi Park Gate',
          minutes: 18,
          distance: 3.4,
          unit: 'km',
          places: ['Tomigaya', 'Kamiyama', 'NHK Crossing', 'Cedar Grove', 'Shibuya River'],
          accent: '#10b981',
          seed: 14,
        },
      },
      {
        name: 'Downtown Espresso Run',
        spec: {
          destination: 'Kissa Roastery',
          minutes: 6,
          distance: 1.1,
          unit: 'mi',
          places: ['Station Square', 'Foundry Park', 'Mercer St', 'Clocktower', 'Mill Creek'],
          accent: '#f97316',
          seed: 23,
        },
      },
    ],
    tasteNotes: [
      'Keep destination names under 26 characters so the floating arrival card stays compact.',
      'Places provide subtle map atmosphere: start area, left park, mid block, right park, river.',
      'Change seed to regenerate the surrounding white city block heights and trees.',
    ],
  },
  {
    id: 'breakdown',
    slashCommand: '/breakdown',
    title: '3D Exploded View',
    category: '3d-three',
    engineLabel: 'Three.js',
    summary:
      'A sleek 3D smartphone floats on a dark studio backdrop, separates layer by layer, and draws technical leader lines to six labels.',
    examplePrompt: 'My phone, label every layer like a dry joke',
    width: 1080,
    height: 1920,
    supportsSpec: true,
    defaultSpec: {
      title: 'Phone',
      subtitle: 'Exploded view',
      labels: [
        ['Cover glass', 'toughened · 0.6 mm'],
        ['OLED display', '6.3 in · 120 Hz'],
        ['Titanium frame', 'grade 5 · 7.8 mm'],
        ['Logic board', '3 nm chip · 8 GB'],
        ['Battery', '3,582 mAh'],
        ['Back glass', 'matte · magnet ring'],
      ],
      time: '9:41',
      date: 'Saturday 1 November',
      accent: '#F08A5D',
    },
    presets: [
      {
        name: 'Flagship Phone Spec',
        spec: {
          title: 'Phone',
          subtitle: 'Exploded view',
          labels: [
            ['Cover glass', 'toughened · 0.6 mm'],
            ['OLED display', '6.3 in · 120 Hz'],
            ['Titanium frame', 'grade 5 · 7.8 mm'],
            ['Logic board', '3 nm chip · 8 GB'],
            ['Battery', '3,582 mAh'],
            ['Back glass', 'matte · magnet ring'],
          ],
          time: '9:41',
          date: 'Saturday 1 November',
          accent: '#F08A5D',
        },
      },
      {
        name: 'Honest Phone Teardown',
        spec: {
          title: 'My Phone',
          subtitle: 'Honest breakdown',
          labels: [
            ['Cover glass', 'cracked on day three'],
            ['OLED display', '6 hrs screen time'],
            ['Titanium frame', 'hidden inside plastic'],
            ['Logic board', 'runs 47 open tabs'],
            ['Battery', 'never enough'],
            ['Back glass', 'magnet for receipts'],
          ],
          time: '02:14',
          date: 'Sunday Doomscroll',
          accent: '#38bdf8',
        },
      },
    ],
    tasteNotes: [
      'Always 6 labels ordered top layer first (glass, display, frame, board, battery, back).',
      'Use ["", ""] on any row to hide a label while keeping spacing intact.',
      'Keep names under 16 chars and notes under 22 chars so labels never clip the safe area.',
    ],
  },
  {
    id: 'dan-koe',
    slashCommand: '/dan-koe',
    title: 'Branching Tree Line Art',
    category: '2d-gsap',
    engineLabel: 'GSAP + SVG',
    summary:
      'One root dot grows into a recursive hairline tree that bifurcates at every level, lights up 256 tips with sparks, and swaps the reflection line.',
    examplePrompt: 'One choice, then the next',
    width: 1080,
    height: 1920,
    supportsSpec: true,
    defaultSpec: {
      lines: ['one choice.', 'then the next.'],
      depth: 9,
      seed: 5,
      light: false,
    },
    presets: [
      {
        name: 'One Choice, Then the Next',
        spec: {
          lines: ['one choice.', 'then the next.'],
          depth: 9,
          seed: 5,
          light: false,
        },
      },
      {
        name: 'Attention & Direction',
        spec: {
          lines: ['every habit splits the path.', 'protect the root.'],
          depth: 8,
          seed: 12,
          light: false,
        },
      },
      {
        name: 'Daylight Ink Edition',
        spec: {
          lines: ['small inputs.', 'exponential branches.'],
          depth: 9,
          seed: 19,
          light: true,
        },
      },
    ],
    tasteNotes: [
      'Depth 6–10 controls branching density (9 yields 256 lit tips in ~4 seconds).',
      'Seed changes branch angles deterministically without altering overall tree span.',
      'Keep lines lowercase and concise (~30 chars max) ending with a period.',
    ],
  },
  {
    id: 'kurzgesagt',
    slashCommand: '/kurzgesagt',
    title: 'Flat-Vector Space Scale',
    category: '2d-gsap',
    engineLabel: 'GSAP + SVG',
    summary:
      'A twilight cosmos with twinkling stars and glowing flat-vector planets dropping to scale between Earth and the Moon at apogee.',
    examplePrompt: 'Do all the planets fit between Earth and the Moon?',
    width: 1080,
    height: 1920,
    supportsSpec: true,
    defaultSpec: {
      lines: [
        'Could every planet fit',
        'between Earth and the Moon?',
        'At its farthest, yes.',
      ],
      tag: 'They all fit',
    },
    presets: [
      {
        name: 'All Planets Fit (Apogee)',
        spec: {
          lines: [
            'Could every planet fit',
            'between Earth and the Moon?',
            'At its farthest, yes.',
          ],
          tag: 'They all fit',
        },
      },
      {
        name: '406,700 km Cosmic Gap',
        spec: {
          lines: [
            'Earth to Moon at apogee:',
            '406,700 km of open space.',
            '18,600 km left to spare.',
          ],
          tag: '18,600 km spare',
        },
      },
    ],
    tasteNotes: [
      'The visual scale is exact: 380,010 km of planet diameters inside 406,700 km Earth–Moon apogee.',
      'Keep "at its farthest" accurate because at average distance they do not quite fit.',
      'Tag stays under 18 characters so the payoff badge never collides with planets.',
    ],
  },
  {
    id: 'low-poly',
    slashCommand: '/low-poly',
    title: 'PS1 Low-Poly Station',
    category: '3d-three',
    engineLabel: 'Three.js (360×640 PS1)',
    summary:
      'Chunky PS1-era 3D rendered at 360×640 with vertex snapping and 15-bit dithering: a dog waits on a station platform as seasons shift.',
    examplePrompt: 'The dog who waited at Shibuya station for 10 years',
    width: 1080,
    height: 1920,
    supportsSpec: true,
    defaultSpec: {
      lines: ['he waited every day', 'for almost 10 years'],
      sign: 'SHIBUYA',
      prev: 'EBISU',
      next: 'HARAJUKU',
      snow: true,
    },
    presets: [
      {
        name: 'Hachiko at Shibuya',
        spec: {
          lines: ['he waited every day', 'for almost 10 years'],
          sign: 'SHIBUYA',
          prev: 'EBISU',
          next: 'HARAJUKU',
          snow: true,
        },
      },
      {
        name: 'Spring Platform Wait',
        spec: {
          lines: ['every evening at 5 pm', 'same corner of the platform'],
          sign: 'KYOTO',
          prev: 'OSAKA',
          next: 'NARA',
          snow: false,
        },
      },
    ],
    tasteNotes: [
      'Lowercase yellow captions without periods match the retro channel aesthetic.',
      'Station signs render on a crisp pixel bitmap font: letters, numbers, spaces, dots, and dashes only.',
      'Snow mode transitions falling sakura petals into winter snow after the train clears.',
    ],
  },
  {
    id: 'minecraft',
    slashCommand: '/minecraft',
    title: 'Voxel Block-by-Block Build',
    category: '3d-three',
    engineLabel: 'Three.js Voxels',
    summary:
      'Procedural 16×16 voxel textures construct a timber-and-stone cottage block by block on a terraced hill before the chimney slams in.',
    examplePrompt: 'Build a tiny cottage block by block',
    width: 1080,
    height: 1920,
    supportsSpec: true,
    defaultSpec: {
      lines: ['block by block', 'home.'],
    },
    presets: [
      {
        name: 'Block by Block Home',
        spec: {
          lines: ['block by block', 'home.'],
        },
      },
      {
        name: 'Day One Shelter',
        spec: {
          lines: ['before night falls', 'safe.'],
        },
      },
      {
        name: 'Tiny Craft',
        spec: {
          lines: ['one brick at a time', 'built.'],
        },
      },
    ],
    tasteNotes: [
      'Line 1 drops letter-by-letter (~17 chars max) and fades out as the roof finishes.',
      'Line 2 slams in at 150px pixel-font scale with the chimney (~9 chars max).',
      'All 16×16 textures are generated procedurally on canvas.',
    ],
  },
  {
    id: 'stick-figure',
    slashCommand: '/stick-figure',
    title: 'Stick-Figure Explainer Reel',
    category: 'explainer-engine',
    engineLabel: 'Canvas 2D + Audio',
    summary:
      'Full 37-second stick-figure explainer engine with expressive rigs, whip transitions, cartoon props, 1–2 word captions, and Kokoro voiceover.',
    examplePrompt: 'Why did pirates wear eye patches?',
    width: 1080,
    height: 1920,
    supportsSpec: false,
    defaultSpec: {
      captionOverrides: {},
      playbackAudio: true,
    },
    presets: [
      {
        name: 'Pirate Eye Patches (Built-in 37s)',
        spec: {
          captionOverrides: {},
          playbackAudio: true,
        },
      },
    ],
    tasteNotes: [
      'Built-in 37-second worked reel with 10+ animated ship, deck, cannon, and below-deck shots.',
      'Includes original Kokoro voiceover audio (`vo_kokoro.wav`) synced word-by-word to `words.js`.',
      'Use caption swaps to tweak on-screen words or export frames/MP4 directly.',
    ],
  },
  {
    id: 'zach-d-films',
    slashCommand: '/zach-d-films',
    title: '3D Cartoon "What If" Explainer',
    category: 'explainer-engine',
    engineLabel: 'Three.js + DoF + Bloom',
    summary:
      'Full 29.5-second 3D cartoon explainer engine with poseable characters, armour, slow-motion impacts, red force ripples, and whip cuts.',
    examplePrompt: 'Could ancient armour stop a bullet?',
    width: 720,
    height: 1280,
    supportsSpec: false,
    defaultSpec: {
      captionShiftSec: 0,
    },
    presets: [
      {
        name: 'Ancient Armour vs Bullet (Built-in 29.5s)',
        spec: {
          captionShiftSec: 0,
        },
      },
    ],
    tasteNotes: [
      'Built-in 9-shot short: gun shot, bullet flattening on vest, sword on chainmail, mace force ripple, archer & arrow.',
      'Renders with Three.js ACES tone mapping, soft shadows, bokeh depth of field, and bloom.',
      'Click any shot bookmark or scrub the timeline to inspect every impact frame.',
    ],
  },
  {
    id: 'zach-3d-films',
    slashCommand: '/zach-3d-films',
    title: '3D Cartoon Explainer',
    category: 'explainer-engine',
    engineLabel: 'Three.js + DoF + Bloom',
    summary:
      '3D cartoon explainer engine running the Andra ST 2026 biography (74s, voiceover + music) and the built-in Ancient Armour vs Bullet example.',
    examplePrompt: 'Andra ST career biography 2026',
    width: 720,
    height: 1280,
    supportsSpec: false,
    defaultSpec: {
      project: 'andra-st',
      captionShiftSec: 0,
    },
    presets: [
      {
        name: 'Andra ST — Biografi 2026 (74s)',
        spec: {
          project: 'andra-st',
          captionShiftSec: 0,
        },
      },
      {
        name: 'Ancient Armour vs Bullet (29.5s)',
        spec: {
          project: 'armour',
          captionShiftSec: 0,
        },
      },
    ],
    tasteNotes: [
      'Andra ST project follows all 7 career scenes synced to the ElevenLabs narration and low-volume inspirational music.',
      'Renders vertically at 1080×1920 with consistent illustrative character design and Instagram safe-area framing.',
      'Click any scene bookmark to inspect or scrub directly to that chapter.',
    ],
  },
];

export const SKILL_MAP: Record<SkillId, SkillMeta> = Object.fromEntries(
  SKILLS.map((s) => [s.id, s])
) as Record<SkillId, SkillMeta>;

export function computeSkillDuration(skillId: SkillId, spec: Record<string, unknown>): number {
  const hold = Number(spec.hold ?? 0) || 0;
  switch (skillId) {
    case 'graph':
      return 4.0 + hold;
    case 'minimalistic-graphics': {
      const steps = Math.min(7, Math.max(3, Number(spec.steps ?? 5) || 5));
      const step = Math.min(0.5, Math.max(0.3, 1.6 / (steps - 1)));
      const payoff = 0.42 + step * (steps - 2) + 0.58;
      return payoff + 1.6 + hold;
    }
    case 'map-route':
      return 4.0 + hold;
    case 'breakdown':
      return 4.2 + hold;
    case 'dan-koe': {
      const depth = Math.min(10, Math.max(6, Number(spec.depth ?? 9) || 9));
      const payoff = 0.3 + (depth - 1) * 0.25 + 0.27;
      return payoff + 1.43 + hold;
    }
    case 'kurzgesagt':
      return 4.0 + hold;
    case 'low-poly':
      return 4.8 + hold;
    case 'minecraft':
      return 4.0 + hold;
    case 'stick-figure':
      return 36.8;
    case 'zach-d-films':
    case 'zach-3d-films':
      return spec.project === 'andra-st' ? 74.0 : 29.5;
  }
}

export function normalizeAndValidateSpec(
  skillId: SkillId,
  raw: Record<string, unknown>
): { spec: Record<string, unknown>; warnings: string[]; error?: string } {
  const meta = SKILL_MAP[skillId];
  const spec: Record<string, unknown> = { ...meta.defaultSpec, ...raw };
  const warnings: string[] = [];

  if (skillId === 'graph') {
    const vals = Array.isArray(spec.values) ? spec.values.map(Number) : [];
    if (vals.length < 2 || vals.some((n) => !Number.isFinite(n) || n < 0)) {
      return { spec, warnings, error: '"values" needs 2 or more numbers, all 0 or above.' };
    }
    if (Math.max(...vals) <= 0) {
      return { spec, warnings, error: 'At least one value in "values" must be above 0.' };
    }
    spec.values = vals;
    spec.labels = Array.isArray(spec.labels) ? spec.labels.map(String) : [];
    spec.decimals = Math.max(0, Math.min(4, Number(spec.decimals ?? 0) || 0));
    spec.dark = Boolean(spec.dark);
  } else if (skillId === 'minimalistic-graphics') {
    const steps = Math.round(Number(spec.steps ?? 5));
    if (!Number.isFinite(steps) || steps < 3 || steps > 7) {
      return { spec, warnings, error: '"steps" must be a whole number from 3 to 7.' };
    }
    spec.steps = steps;
    const lines = Array.isArray(spec.lines) ? spec.lines.map(String).slice(0, 2) : [];
    if (lines.length < 1) {
      return { spec, warnings, error: '"lines" needs 1 or 2 short lines.' };
    }
    lines.forEach((l) => {
      if (l.length > 34) warnings.push(`Line "${l.slice(0, 20)}..." is over 34 chars and may wrap.`);
    });
    spec.lines = lines;
    spec.light = Boolean(spec.light);
  } else if (skillId === 'map-route') {
    if (!String(spec.destination || '').trim() || spec.minutes == null || spec.distance == null) {
      return { spec, warnings, error: '"destination", "minutes", and "distance" are required.' };
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(String(spec.accent || ''))) {
      return { spec, warnings, error: '"accent" must be a 6-digit hex color like #2f7cf6.' };
    }
    if (String(spec.destination).length > 26) {
      warnings.push('Destination over 26 characters may widen the floating card.');
    }
    const places = Array.isArray(spec.places) ? spec.places.map(String) : [];
    spec.places = [...places, '', '', '', '', ''].slice(0, 5);
    spec.minutes = Math.max(1, Number(spec.minutes));
    spec.distance = Math.max(0.1, Number(spec.distance));
    spec.seed = Math.round(Number(spec.seed ?? 7) || 7);
  } else if (skillId === 'breakdown') {
    const labels = Array.isArray(spec.labels) ? spec.labels : [];
    if (labels.length !== 6) {
      return { spec, warnings, error: '"labels" needs exactly 6 entries, top layer first.' };
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(String(spec.accent || ''))) {
      return { spec, warnings, error: '"accent" must be a 6-digit hex color like #F08A5D.' };
    }
    spec.labels = labels.map((item) => {
      const arr = Array.isArray(item) ? item.map(String) : [String(item), ''];
      const name = arr[0] ?? '';
      const note = arr[1] ?? '';
      if (name.length > 16 || note.length > 22) {
        warnings.push(`Label "${name}" exceeds recommended 16/22 character limit.`);
      }
      return [name, note];
    });
  } else if (skillId === 'dan-koe') {
    const depth = Math.round(Number(spec.depth ?? 9));
    if (!Number.isFinite(depth) || depth < 6 || depth > 10) {
      return { spec, warnings, error: '"depth" must be a whole number from 6 to 10.' };
    }
    spec.depth = depth;
    const lines = Array.isArray(spec.lines) ? spec.lines.map(String).slice(0, 2) : [];
    if (lines.length < 1) {
      return { spec, warnings, error: '"lines" needs 1 or 2 short lines.' };
    }
    lines.forEach((l) => {
      if (l.length > 34) warnings.push(`Line "${l.slice(0, 20)}..." is over 34 chars and may wrap.`);
    });
    spec.lines = lines;
    spec.seed = Math.round(Number(spec.seed ?? 5) || 5);
    spec.light = Boolean(spec.light);
  } else if (skillId === 'kurzgesagt') {
    const lines = Array.isArray(spec.lines) ? spec.lines.map(String).slice(0, 3) : [];
    if (lines.length < 1) {
      return { spec, warnings, error: '"lines" needs 1 to 3 captions.' };
    }
    lines.forEach((l) => {
      if (l.length > 32) warnings.push(`Caption "${l.slice(0, 20)}..." may wrap (keep under 32 chars).`);
    });
    if (String(spec.tag || '').length > 18) {
      warnings.push('Tag over 18 chars may appear wide on screen.');
    }
    spec.lines = lines;
  } else if (skillId === 'low-poly') {
    const lines = Array.isArray(spec.lines) ? spec.lines.map(String).slice(0, 2) : [];
    if (lines.length < 1) {
      return { spec, warnings, error: '"lines" needs 1 or 2 captions.' };
    }
    for (const [k, maxLen] of [
      ['sign', 20],
      ['prev', 9],
      ['next', 9],
    ] as const) {
      const val = String(spec[k] ?? '');
      if (!/^[A-Za-z0-9 .\-]*$/.test(val)) {
        return { spec, warnings, error: `"${k}" can only use letters, digits, spaces, dots, and dashes.` };
      }
      if (val.length > maxLen) {
        return { spec, warnings, error: `"${k}" fits up to ${maxLen} characters on the pixel sign.` };
      }
    }
    spec.lines = lines;
    spec.snow = Boolean(spec.snow);
  } else if (skillId === 'minecraft') {
    const lines = Array.isArray(spec.lines) ? spec.lines.map(String).slice(0, 2) : [];
    if (lines.length < 1) {
      return { spec, warnings, error: '"lines" needs 1 or 2 short lines.' };
    }
    if (lines[0].length > 17) warnings.push('Line 1 over 17 characters may extend past frame.');
    if (lines[1] && lines[1].length > 9) warnings.push('Line 2 is 150px pixel type; keep under 9 characters.');
    spec.lines = lines;
  }

  return { spec, warnings };
}
