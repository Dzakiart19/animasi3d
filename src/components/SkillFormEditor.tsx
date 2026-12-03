import { useState } from 'react';
import { Wand2, Play } from 'lucide-react';
import type { SkillMeta } from '../shared/skills';

interface SkillFormEditorProps {
  skill: SkillMeta;
  spec: Record<string, unknown>;
  onChangeSpec: (next: Record<string, unknown>) => void;
  onJumpToTime: (t: number) => void;
}

const STICK_BOOKMARKS = [
  { label: '01. Hook on Deck', time: 0.5 },
  { label: '02. Common Myth', time: 5.8 },
  { label: '03. The Twist (But...)', time: 11.4 },
  { label: '04. Below Deck Dark', time: 17.8 },
  { label: '05. Eye Adaptation', time: 24.5 },
  { label: '06. Payoff', time: 32.0 },
];

const ZACH_BOOKMARKS = [
  { label: '01. Gun Shot Hook', time: 0.6 },
  { label: '02. Slow-Mo Bullet Vest', time: 3.4 },
  { label: '03. Sword on Chainmail', time: 7.2 },
  { label: '04. Mace Force Ripple', time: 11.4 },
  { label: '05. Archer Aim', time: 15.6 },
  { label: '06. Arrow & Impact', time: 19.8 },
  { label: '07. Bullet Dual Stands', time: 25.0 },
];

const ANDRA_BOOKMARKS = [
  { label: '01. Awal Menyukai Gim', time: 0.5 },
  { label: '02. Percobaan Pertama (~500 sub)', time: 9.0 },
  { label: '03. Format Konten & Klip', time: 19.5 },
  { label: '04. Konsistensi & Komunitas', time: 30.0 },
  { label: '05. ~15,2 Juta Subscriber (2026)', time: 40.5 },
  { label: '06. AP King & Rekor MURI 2026', time: 46.5 },
  { label: '07. Penutup 2026', time: 65.5 },
];

export function SkillFormEditor({
  skill,
  spec,
  onChangeSpec,
  onJumpToTime,
}: SkillFormEditorProps) {
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiWarnings, setAiWarnings] = useState<string[]>([]);

  const updateField = (key: string, value: unknown) => {
    onChangeSpec({ ...spec, [key]: value });
  };

  const handleGenerateAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim() || aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    setAiWarnings([]);
    try {
      const res = await fetch('/api/ai/spec', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skillId: skill.id, prompt: aiPrompt.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || 'Failed to generate spec');
      } else {
        onChangeSpec(data.spec);
        if (Array.isArray(data.warnings)) setAiWarnings(data.warnings);
      }
    } catch (err) {
      setAiError((err as Error).message || 'Network error');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* AI Prompt Generator for Quick Skills */}
      {skill.supportsSpec && (
        <form onSubmit={handleGenerateAi} className="flex flex-col gap-2">
          <label className="text-xs font-medium text-slate-700">
            Generate spec from prompt
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder={skill.examplePrompt}
              className="flex-1 min-w-0 px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400"
            />
            <button
              type="submit"
              disabled={aiLoading || !aiPrompt.trim()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Wand2 className="w-3.5 h-3.5" />
              {aiLoading ? 'Generating...' : 'Generate'}
            </button>
          </div>
          {aiError && (
            <p className="text-xs text-rose-600">{aiError}</p>
          )}
          {aiWarnings.length > 0 && (
            <p className="text-xs text-amber-700">{aiWarnings.join(' ')}</p>
          )}
        </form>
      )}

      {/* Presets Strip */}
      {skill.presets.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-slate-500">Ready-to-use presets</span>
          <div className="flex flex-wrap gap-1.5">
            {skill.presets.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => onChangeSpec(preset.spec)}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {preset.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="border-t border-slate-100 pt-4 flex flex-col gap-4">
        {/* /graph */}
        {skill.id === 'graph' && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-slate-700">Metric label</label>
                <input
                  type="text"
                  value={String(spec.label ?? '')}
                  onChange={(e) => updateField('label', e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-slate-700">Final counter value</label>
                <input
                  type="number"
                  value={Number(spec.final ?? 0)}
                  onChange={(e) => updateField('final', Number(e.target.value))}
                  className="px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-slate-700">Values (comma-separated)</label>
              <input
                type="text"
                value={Array.isArray(spec.values) ? spec.values.join(', ') : ''}
                onChange={(e) => {
                  const nums = e.target.value
                    .split(',')
                    .map((s) => Number(s.trim()))
                    .filter((n) => !Number.isNaN(n) && n >= 0);
                  if (nums.length >= 2) updateField('values', nums);
                }}
                className="px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-slate-700">Axis labels (comma-separated)</label>
              <input
                type="text"
                value={Array.isArray(spec.labels) ? spec.labels.join(', ') : ''}
                onChange={(e) =>
                  updateField(
                    'labels',
                    e.target.value.split(',').map((s) => s.trim())
                  )
                }
                className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-slate-700">Prefix</label>
                <input
                  type="text"
                  value={String(spec.prefix ?? '')}
                  onChange={(e) => updateField('prefix', e.target.value)}
                  placeholder="$"
                  className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-slate-700">Suffix</label>
                <input
                  type="text"
                  value={String(spec.suffix ?? '')}
                  onChange={(e) => updateField('suffix', e.target.value)}
                  placeholder=" km"
                  className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-slate-700">Decimals</label>
                <input
                  type="number"
                  min={0}
                  max={4}
                  value={Number(spec.decimals ?? 0)}
                  onChange={(e) => updateField('decimals', Math.max(0, Math.min(4, Number(e.target.value))))}
                  className="px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(spec.dark)}
                onChange={(e) => updateField('dark', e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 accent-slate-900"
              />
              Dark mode (white line on pure black)
            </label>
          </>
        )}

        {/* /minimalistic-graphics */}
        {skill.id === 'minimalistic-graphics' && (
          <>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-slate-700">Setup line</label>
              <input
                type="text"
                value={Array.isArray(spec.lines) ? String(spec.lines[0] ?? '') : ''}
                onChange={(e) => {
                  const lines = Array.isArray(spec.lines) ? [...spec.lines] : ['', ''];
                  lines[0] = e.target.value;
                  updateField('lines', lines);
                }}
                className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-slate-700">Turn line</label>
              <input
                type="text"
                value={Array.isArray(spec.lines) ? String(spec.lines[1] ?? '') : ''}
                onChange={(e) => {
                  const lines = Array.isArray(spec.lines) ? [...spec.lines] : ['', ''];
                  lines[1] = e.target.value;
                  updateField('lines', lines.filter((x, i) => i === 0 || x !== ''));
                }}
                className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Steps</span>
                <span className="font-mono tabular-nums">{Number(spec.steps ?? 5)}</span>
              </div>
              <input
                type="range"
                min={3}
                max={7}
                step={1}
                value={Number(spec.steps ?? 5)}
                onChange={(e) => updateField('steps', Number(e.target.value))}
                className="accent-slate-900"
              />
            </div>
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(spec.light)}
                onChange={(e) => updateField('light', e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 accent-slate-900"
              />
              Light mode (black lines on white)
            </label>
          </>
        )}

        {/* /map-route */}
        {skill.id === 'map-route' && (
          <>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-slate-700">Destination name</label>
              <input
                type="text"
                value={String(spec.destination ?? '')}
                onChange={(e) => updateField('destination', e.target.value)}
                className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-slate-700">Minutes</label>
                <input
                  type="number"
                  min={1}
                  value={Number(spec.minutes ?? 9)}
                  onChange={(e) => updateField('minutes', Math.max(1, Number(e.target.value)))}
                  className="px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-slate-700">Distance</label>
                <input
                  type="number"
                  step={0.1}
                  min={0.1}
                  value={Number(spec.distance ?? 2.8)}
                  onChange={(e) => updateField('distance', Math.max(0.1, Number(e.target.value)))}
                  className="px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-slate-700">Unit</label>
                <select
                  value={String(spec.unit ?? 'km')}
                  onChange={(e) => updateField('unit', e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  <option value="km">km</option>
                  <option value="mi">mi</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-slate-700">Route accent color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={String(spec.accent ?? '#2f7cf6')}
                    onChange={(e) => updateField('accent', e.target.value)}
                    className="w-9 h-9 rounded border border-slate-200 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={String(spec.accent ?? '#2f7cf6')}
                    onChange={(e) => updateField('accent', e.target.value)}
                    className="flex-1 min-w-0 px-2.5 py-2 text-xs font-mono border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-slate-700">City layout seed</label>
                <input
                  type="number"
                  value={Number(spec.seed ?? 7)}
                  onChange={(e) => updateField('seed', Math.round(Number(e.target.value)))}
                  className="px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-slate-700">Map landmark labels (5)</label>
              <div className="grid grid-cols-2 gap-2">
                {[0, 1, 2, 3, 4].map((idx) => {
                  const places = Array.isArray(spec.places) ? spec.places : [];
                  return (
                    <input
                      key={idx}
                      type="text"
                      value={String(places[idx] ?? '')}
                      placeholder={`Landmark ${idx + 1}`}
                      onChange={(e) => {
                        const next = [...places, '', '', '', '', ''].slice(0, 5);
                        next[idx] = e.target.value;
                        updateField('places', next);
                      }}
                      className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
                    />
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* /breakdown */}
        {skill.id === 'breakdown' && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-slate-700">Header title</label>
                <input
                  type="text"
                  value={String(spec.title ?? '')}
                  onChange={(e) => updateField('title', e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-slate-700">Subtitle</label>
                <input
                  type="text"
                  value={String(spec.subtitle ?? '')}
                  onChange={(e) => updateField('subtitle', e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-slate-700">Lock time</label>
                <input
                  type="text"
                  value={String(spec.time ?? '9:41')}
                  onChange={(e) => updateField('time', e.target.value)}
                  className="px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex flex-col gap-1.5 col-span-2">
                <label className="text-xs font-medium text-slate-700">Lock date</label>
                <input
                  type="text"
                  value={String(spec.date ?? '')}
                  onChange={(e) => updateField('date', e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-slate-700">Accent color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={String(spec.accent ?? '#F08A5D')}
                  onChange={(e) => updateField('accent', e.target.value)}
                  className="w-9 h-9 rounded border border-slate-200 cursor-pointer"
                />
                <input
                  type="text"
                  value={String(spec.accent ?? '#F08A5D')}
                  onChange={(e) => updateField('accent', e.target.value)}
                  className="w-28 px-2.5 py-2 text-xs font-mono border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs font-medium text-slate-700">Six device layers (top to bottom)</label>
              {(Array.isArray(spec.labels) ? spec.labels : []).slice(0, 6).map((row, idx) => {
                const pair = Array.isArray(row) ? row : ['', ''];
                return (
                  <div key={idx} className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={String(pair[0] ?? '')}
                      placeholder={`Layer ${idx + 1} name`}
                      onChange={(e) => {
                        const next = (Array.isArray(spec.labels) ? spec.labels : []).map((r, i) =>
                          i === idx ? [e.target.value, Array.isArray(r) ? r[1] ?? '' : ''] : r
                        );
                        updateField('labels', next);
                      }}
                      className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
                    />
                    <input
                      type="text"
                      value={String(pair[1] ?? '')}
                      placeholder="Short note"
                      onChange={(e) => {
                        const next = (Array.isArray(spec.labels) ? spec.labels : []).map((r, i) =>
                          i === idx ? [Array.isArray(r) ? r[0] ?? '' : '', e.target.value] : r
                        );
                        updateField('labels', next);
                      }}
                      className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
                    />
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* /dan-koe */}
        {skill.id === 'dan-koe' && (
          <>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-slate-700">Opening line</label>
              <input
                type="text"
                value={Array.isArray(spec.lines) ? String(spec.lines[0] ?? '') : ''}
                onChange={(e) => {
                  const lines = Array.isArray(spec.lines) ? [...spec.lines] : ['', ''];
                  lines[0] = e.target.value;
                  updateField('lines', lines);
                }}
                className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-slate-700">Payoff line</label>
              <input
                type="text"
                value={Array.isArray(spec.lines) ? String(spec.lines[1] ?? '') : ''}
                onChange={(e) => {
                  const lines = Array.isArray(spec.lines) ? [...spec.lines] : ['', ''];
                  lines[1] = e.target.value;
                  updateField('lines', lines.filter((x, i) => i === 0 || x !== ''));
                }}
                className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-xs font-medium text-slate-700">
                  <span>Branch depth</span>
                  <span className="font-mono tabular-nums">{Number(spec.depth ?? 9)}</span>
                </div>
                <input
                  type="range"
                  min={6}
                  max={10}
                  step={1}
                  value={Number(spec.depth ?? 9)}
                  onChange={(e) => updateField('depth', Number(e.target.value))}
                  className="accent-slate-900"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-slate-700">Shape seed</label>
                <input
                  type="number"
                  value={Number(spec.seed ?? 5)}
                  onChange={(e) => updateField('seed', Math.round(Number(e.target.value)))}
                  className="px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                />
              </div>
            </div>
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(spec.light)}
                onChange={(e) => updateField('light', e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 accent-slate-900"
              />
              Light mode (black lines on white)
            </label>
          </>
        )}

        {/* /kurzgesagt */}
        {skill.id === 'kurzgesagt' && (
          <>
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-slate-700">
                  Caption {idx + 1} {idx === 2 ? '(Payoff)' : ''}
                </label>
                <input
                  type="text"
                  value={Array.isArray(spec.lines) ? String(spec.lines[idx] ?? '') : ''}
                  onChange={(e) => {
                    const lines = Array.isArray(spec.lines) ? [...spec.lines] : ['', '', ''];
                    lines[idx] = e.target.value;
                    updateField('lines', lines.filter((x, i) => i === 0 || x !== ''));
                  }}
                  className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
            ))}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-slate-700">Hero tag</label>
              <input
                type="text"
                value={String(spec.tag ?? '')}
                onChange={(e) => updateField('tag', e.target.value)}
                className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
          </>
        )}

        {/* /low-poly */}
        {skill.id === 'low-poly' && (
          <>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-slate-700">Caption 1 (waiting)</label>
              <input
                type="text"
                value={Array.isArray(spec.lines) ? String(spec.lines[0] ?? '') : ''}
                onChange={(e) => {
                  const lines = Array.isArray(spec.lines) ? [...spec.lines] : ['', ''];
                  lines[0] = e.target.value;
                  updateField('lines', lines);
                }}
                className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-slate-700">Caption 2 (after train)</label>
              <input
                type="text"
                value={Array.isArray(spec.lines) ? String(spec.lines[1] ?? '') : ''}
                onChange={(e) => {
                  const lines = Array.isArray(spec.lines) ? [...spec.lines] : ['', ''];
                  lines[1] = e.target.value;
                  updateField('lines', lines.filter((x, i) => i === 0 || x !== ''));
                }}
                className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-slate-700">Prev station</label>
                <input
                  type="text"
                  maxLength={9}
                  value={String(spec.prev ?? '')}
                  onChange={(e) => updateField('prev', e.target.value.replace(/[^A-Za-z0-9 .\-]/g, ''))}
                  className="px-2.5 py-2 text-xs font-mono border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-slate-700">Station sign</label>
                <input
                  type="text"
                  maxLength={20}
                  value={String(spec.sign ?? '')}
                  onChange={(e) => updateField('sign', e.target.value.replace(/[^A-Za-z0-9 .\-]/g, ''))}
                  className="px-2.5 py-2 text-xs font-mono border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-slate-700">Next station</label>
                <input
                  type="text"
                  maxLength={9}
                  value={String(spec.next ?? '')}
                  onChange={(e) => updateField('next', e.target.value.replace(/[^A-Za-z0-9 .\-]/g, ''))}
                  className="px-2.5 py-2 text-xs font-mono border border-slate-200 rounded-lg"
                />
              </div>
            </div>
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(spec.snow)}
                onChange={(e) => updateField('snow', e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 accent-slate-900"
              />
              Winter snow transition after train passes
            </label>
          </>
        )}

        {/* /minecraft */}
        {skill.id === 'minecraft' && (
          <>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-slate-700">Build line (max ~17 chars)</label>
              <input
                type="text"
                value={Array.isArray(spec.lines) ? String(spec.lines[0] ?? '') : ''}
                onChange={(e) => {
                  const lines = Array.isArray(spec.lines) ? [...spec.lines] : ['', ''];
                  lines[0] = e.target.value;
                  updateField('lines', lines);
                }}
                className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-slate-700">Payoff word (max ~9 chars)</label>
              <input
                type="text"
                value={Array.isArray(spec.lines) ? String(spec.lines[1] ?? '') : ''}
                onChange={(e) => {
                  const lines = Array.isArray(spec.lines) ? [...spec.lines] : ['', ''];
                  lines[1] = e.target.value;
                  updateField('lines', lines.filter((x, i) => i === 0 || x !== ''));
                }}
                className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
          </>
        )}

        {/* /stick-figure */}
        {skill.id === 'stick-figure' && (
          <div className="flex flex-col gap-3">
            <span className="text-xs font-medium text-slate-700">Jump to shot timestamp</span>
            <div className="grid grid-cols-2 gap-2">
              {STICK_BOOKMARKS.map((bm) => (
                <button
                  key={bm.label}
                  type="button"
                  onClick={() => onJumpToTime(bm.time)}
                  className="flex items-center justify-between px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer text-left"
                >
                  <span className="truncate">{bm.label}</span>
                  <span className="font-mono tabular-nums text-slate-400 ml-2">{bm.time.toFixed(1)}s</span>
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Full 37-second stick-figure reel installed in{' '}
              <code className="text-slate-700">animation-skills/skills/stick-figure/engine/</code> with Kokoro voiceover synced frame-by-frame.
            </p>
          </div>
        )}

        {/* /zach-d-films & /zach-3d-films */}
        {(skill.id === 'zach-d-films' || skill.id === 'zach-3d-films') && (
          <div className="flex flex-col gap-3">
            <span className="text-xs font-medium text-slate-700">
              {spec.project === 'andra-st' ? 'Jump to Andra ST scene' : 'Jump to 3D shot'}
            </span>
            <div className="grid grid-cols-1 gap-1.5">
              {(spec.project === 'andra-st' ? ANDRA_BOOKMARKS : ZACH_BOOKMARKS).map((bm) => (
                <button
                  key={bm.label}
                  type="button"
                  onClick={() => onJumpToTime(bm.time)}
                  className="flex items-center justify-between px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer text-left"
                >
                  <span className="flex items-center gap-2">
                    <Play className="w-3 h-3 text-slate-400" />
                    {bm.label}
                  </span>
                  <span className="font-mono tabular-nums text-slate-400">{bm.time.toFixed(1)}s</span>
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              {spec.project === 'andra-st'
                ? 'Biografi 3D Andra ST (74 detik, 1080×1920) lengkap dengan narasi ElevenLabs & musik latar inspiratif lembut.'
                : 'Full 29.5-second Three.js explainer engine with ACES tone mapping, bokeh DoF, bloom, and red force ripples.'}
            </p>
          </div>
        )}
      </div>

      {/* Taste Rules */}
      <div className="border-t border-slate-100 pt-4 flex flex-col gap-2">
        <span className="text-xs font-medium text-slate-500">Skill guidelines</span>
        <ul className="space-y-1.5">
          {skill.tasteNotes.map((note, i) => (
            <li key={i} className="text-xs text-slate-600 leading-relaxed">
              {note}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
