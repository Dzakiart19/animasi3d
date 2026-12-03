import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Copy,
  Check,
  Download,
  RefreshCw,
  ArrowRight,
  Terminal,
  FileCode2,
  Sliders,
  BookOpen,
} from 'lucide-react';
import {
  SKILLS,
  SKILL_MAP,
  computeSkillDuration,
  normalizeAndValidateSpec,
  type SkillCategory,
  type SkillId,
} from './shared/skills';
import { SkillStage } from './components/SkillStage';
import { SkillFormEditor } from './components/SkillFormEditor';
import { RenderModal, type RenderResult } from './components/RenderModal';

type TopView = 'studio' | 'catalog' | 'docs' | 'cli';
type InspectorTab = 'configure' | 'json' | 'docs';

interface InstalledStatus {
  id: SkillId;
  installedLocally: boolean;
  linkedInClaude: boolean;
}

export default function App() {
  const [topView, setTopView] = useState<TopView>('studio');
  const [selectedId, setSelectedId] = useState<SkillId>('zach-3d-films');
  const [specsBySkill, setSpecsBySkill] = useState<Record<string, Record<string, unknown>>>(() =>
    Object.fromEntries(SKILLS.map((s) => [s.id, { ...s.defaultSpec }]))
  );
  const [revision, setRevision] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [jumpSignal, setJumpSignal] = useState<{ time: number; seq: number } | null>(null);

  const [categoryFilter, setCategoryFilter] = useState<'all' | SkillCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('configure');

  const [jsonDraft, setJsonDraft] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [skillDoc, setSkillDoc] = useState<string>('');
  const [docLoading, setDocLoading] = useState(false);

  const [installStatuses, setInstallStatuses] = useState<Record<string, InstalledStatus>>({});
  const [claudeDir, setClaudeDir] = useState('~/.claude/skills');

  const [rendering, setRendering] = useState(false);
  const [renderResult, setRenderResult] = useState<RenderResult | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [capturingPng, setCapturingPng] = useState(false);
  const [mp4BySkill, setMp4BySkill] = useState<Record<string, { url: string; filename: string }>>({
    'zach-3d-films': {
      url: '/api/renders/andra-st-biografi-2026.mp4',
      filename: 'andra-st-biografi-2026.mp4',
    },
  });

  const activeSkill = SKILL_MAP[selectedId];
  const activeSpec = specsBySkill[selectedId] ?? activeSkill.defaultSpec;
  const activeDuration = useMemo(
    () => computeSkillDuration(selectedId, activeSpec),
    [selectedId, activeSpec]
  );

  // Fetch local installation & symlink status on mount
  useEffect(() => {
    fetch('/api/skills')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.skills)) {
          const map: Record<string, InstalledStatus> = {};
          for (const item of data.skills) {
            map[item.id] = {
              id: item.id,
              installedLocally: Boolean(item.installedLocally),
              linkedInClaude: Boolean(item.linkedInClaude),
            };
          }
          setInstallStatuses(map);
        }
        if (data.claudeSkillsDir) setClaudeDir(data.claudeSkillsDir);
      })
      .catch(() => {});
  }, []);

  // Sync JSON editor draft whenever skill or spec changes
  useEffect(() => {
    setJsonDraft(JSON.stringify(activeSpec, null, 2));
    setJsonError(null);
  }, [selectedId, activeSpec]);

  // Load SKILL.md markdown when needed
  useEffect(() => {
    if (inspectorTab !== 'docs' && topView !== 'docs') return;
    setDocLoading(true);
    fetch(`/api/skills/${selectedId}/doc`)
      .then((r) => r.json())
      .then((data) => {
        setSkillDoc(data.markdown || '');
      })
      .catch(() => {
        setSkillDoc('Failed to load SKILL.md');
      })
      .finally(() => setDocLoading(false));
  }, [selectedId, inspectorTab, topView]);

  const filteredSkills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SKILLS.filter((s) => {
      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.slashCommand.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, searchQuery]);

  const handleSelectSkill = (id: SkillId) => {
    setSelectedId(id);
    setCurrentTime(0);
    setJumpSignal(null);
    setRevision((r) => r + 1);
  };

  const handleUpdateSpec = (nextSpec: Record<string, unknown>) => {
    setSpecsBySkill((prev) => ({ ...prev, [selectedId]: nextSpec }));
    setRevision((r) => r + 1);
  };

  const handleApplyJson = () => {
    try {
      const parsed = JSON.parse(jsonDraft);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setJsonError('Spec must be a JSON object.');
        return;
      }
      const { spec, error } = normalizeAndValidateSpec(selectedId, parsed);
      if (error) {
        setJsonError(error);
        return;
      }
      setJsonError(null);
      handleUpdateSpec(spec);
    } catch (err) {
      setJsonError((err as Error).message);
    }
  };

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1600);
    });
  };

  const handleJumpToTime = (t: number) => {
    setJumpSignal((prev) => ({ time: t, seq: (prev?.seq ?? 0) + 1 }));
  };

  const handleCapturePng = async (time: number) => {
    setCapturingPng(true);
    setRenderError(null);
    setRenderResult(null);
    try {
      const res = await fetch('/api/render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skillId: selectedId,
          spec: activeSpec,
          format: 'still',
          time,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Snapshot failed');
      setRenderResult({
        type: 'still',
        url: data.url,
        filename: data.filename,
        time: data.time,
      });
    } catch (err) {
      setRenderError((err as Error).message);
    } finally {
      setCapturingPng(false);
    }
  };

  const handleRenderMp4 = async () => {
    setRendering(true);
    setRenderError(null);
    setRenderResult(null);
    try {
      const clipSeconds =
        activeSkill.category === 'explainer-engine' && activeSpec.project !== 'andra-st' ? 10 : undefined;
      const res = await fetch('/api/render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skillId: selectedId,
          spec: activeSpec,
          format: 'mp4',
          clipSeconds,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Render failed');
      setMp4BySkill((prev) => ({
        ...prev,
        [selectedId]: { url: data.mp4Url, filename: data.filename },
      }));
      setRenderResult({
        type: 'mp4',
        url: data.mp4Url,
        sheetUrl: data.sheetUrl,
        filename: data.filename,
        duration: data.duration,
        frames: data.frames,
      });
    } catch (err) {
      setRenderError((err as Error).message);
    } finally {
      setRendering(false);
    }
  };

  const handleDownloadSpec = () => {
    const blob = new Blob([JSON.stringify(activeSpec, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedId}.spec.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Three-Zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200 px-6 h-16 flex items-center justify-between gap-8 shrink-0">
        <button
          type="button"
          onClick={() => setTopView('studio')}
          className="text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Animation Skills Studio
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          {(
            [
              ['studio', 'Studio'],
              ['catalog', 'All 11 Skills'],
              ['docs', 'Skill Docs'],
              ['cli', 'CLI Setup'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTopView(id)}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                topView === id
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleRenderMp4}
            disabled={rendering}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {rendering
              ? 'Rendering...'
              : activeSkill.category === 'explainer-engine' && activeSpec.project !== 'andra-st'
              ? 'Render 10s MP4'
              : 'Render MP4'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      {topView === 'studio' && (
        <main className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[276px_1fr_420px] max-w-[1600px] w-full mx-auto gap-5 p-5">
          {/* Left Sidebar: Skill Switcher */}
          <aside className="bg-white border border-slate-200 rounded-xl flex flex-col min-h-[320px] lg:h-[calc(100vh-108px)] overflow-hidden">
            <div className="p-3.5 border-b border-slate-100 flex flex-col gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter 11 skills..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                />
              </div>

              <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    ['all', 'All'],
                    ['2d-gsap', '2D'],
                    ['3d-three', '3D'],
                    ['explainer-engine', 'Reels'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCategoryFilter(key)}
                    className={`py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      categoryFilter === key
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {filteredSkills.map((skill) => {
                const isSelected = skill.id === selectedId;
                return (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() => handleSelectSkill(skill.id)}
                    className={`w-full text-left px-4 py-3 transition-colors cursor-pointer flex flex-col gap-0.5 ${
                      isSelected ? 'bg-slate-900 text-white' : 'hover:bg-slate-50 text-slate-900'
                    }`}
                  >
                    <span className="text-sm font-display font-semibold truncate">{skill.title}</span>
                    <span
                      className={`text-xs truncate ${
                        isSelected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      <span className="font-mono">{skill.slashCommand}</span> · {skill.engineLabel}
                    </span>
                  </button>
                );
              })}

              {filteredSkills.length === 0 && (
                <div className="p-6 text-center text-xs text-slate-500">
                  No skills match "{searchQuery}".
                </div>
              )}
            </div>
          </aside>

          {/* Center Viewport: Live 9:16 Stage */}
          <section className="flex flex-col min-h-[520px] lg:h-[calc(100vh-108px)]">
            <div className="mb-3 flex items-baseline justify-between gap-4 px-1">
              <div className="min-w-0">
                <h1 className="text-xl font-display font-bold text-slate-900 truncate">
                  {activeSkill.title}
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  <span className="font-mono text-slate-700">{activeSkill.slashCommand}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{activeSkill.engineLabel}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono tabular-nums">
                    {activeSkill.width}×{activeSkill.height}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono tabular-nums">{activeDuration.toFixed(1)}s</span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleUpdateSpec({ ...activeSkill.defaultSpec })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 bg-white rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reset defaults
              </button>
            </div>

            <div className="flex-1 min-h-0">
              <SkillStage
                skill={activeSkill}
                spec={activeSpec}
                duration={activeDuration}
                revision={revision}
                currentTime={currentTime}
                jumpSignal={jumpSignal}
                downloadMp4Url={
                  activeSkill.id === 'zach-3d-films' && activeSpec.project === 'armour'
                    ? mp4BySkill['zach-d-films']?.url ?? null
                    : mp4BySkill[selectedId]?.url ?? null
                }
                downloadMp4Name={
                  activeSkill.id === 'zach-3d-films' && activeSpec.project === 'armour'
                    ? mp4BySkill['zach-d-films']?.filename
                    : mp4BySkill[selectedId]?.filename
                }
                onTimeChange={setCurrentTime}
                onCapturePng={handleCapturePng}
                capturingPng={capturingPng}
              />
            </div>
          </section>

          {/* Right Inspector: Configure / JSON Spec / SKILL.md */}
          <aside className="bg-white border border-slate-200 rounded-xl flex flex-col lg:h-[calc(100vh-108px)] overflow-hidden">
            <div className="px-4 pt-3 border-b border-slate-200 flex items-center gap-5 shrink-0">
              {(
                [
                  ['configure', 'Configure', Sliders],
                  ['json', 'JSON Spec', FileCode2],
                  ['docs', 'SKILL.md', BookOpen],
                ] as const
              ).map(([tabId, label, Icon]) => (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setInspectorTab(tabId)}
                  className={`inline-flex items-center gap-1.5 pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    inspectorTab === tabId
                      ? 'border-slate-900 text-slate-900'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {inspectorTab === 'configure' && (
                <SkillFormEditor
                  skill={activeSkill}
                  spec={activeSpec}
                  onChangeSpec={handleUpdateSpec}
                  onJumpToTime={handleJumpToTime}
                />
              )}

              {inspectorTab === 'json' && (
                <div className="flex flex-col gap-3 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-700">
                      {activeSkill.supportsSpec ? `${selectedId}.spec.json` : 'Engine config'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopy('json', jsonDraft)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
                      >
                        {copiedKey === 'json' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copiedKey === 'json' ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadSpec}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        Save
                      </button>
                    </div>
                  </div>

                  <textarea
                    value={jsonDraft}
                    onChange={(e) => setJsonDraft(e.target.value)}
                    spellCheck={false}
                    rows={14}
                    className="w-full flex-1 min-h-[260px] p-3 text-xs font-mono bg-slate-950 text-slate-100 rounded-lg border border-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400"
                  />

                  {jsonError && <p className="text-xs text-rose-600">{jsonError}</p>}

                  {activeSkill.supportsSpec && (
                    <button
                      type="button"
                      onClick={handleApplyJson}
                      className="w-full py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 cursor-pointer"
                    >
                      Apply JSON to Stage
                    </button>
                  )}

                  <div className="pt-2 border-t border-slate-100 flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-slate-500">Claude Code slash prompt</span>
                    <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                      <code className="text-xs text-slate-800 truncate flex-1">
                        {activeSkill.slashCommand} {activeSkill.examplePrompt}
                      </code>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy('cmd', `${activeSkill.slashCommand} ${activeSkill.examplePrompt}`)
                        }
                        className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer shrink-0"
                        aria-label="Copy slash command"
                      >
                        {copiedKey === 'cmd' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {inspectorTab === 'docs' && (
                <div className="flex flex-col gap-3">
                  {docLoading ? (
                    <p className="text-xs text-slate-500">Loading SKILL.md...</p>
                  ) : (
                    <pre className="text-xs font-mono text-slate-700 whitespace-pre-wrap leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-3">
                      {skillDoc}
                    </pre>
                  )}
                </div>
              )}
            </div>
          </aside>
        </main>
      )}

      {/* All 11 Skills Catalog View */}
      {topView === 'catalog' && (
        <main className="flex-1 max-w-[1280px] w-full mx-auto px-6 py-8 flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-display font-bold text-slate-900">
              All 11 Installed Animation Skills
            </h1>
            <p className="text-sm text-slate-600 max-w-2xl">
              Every skill from artemnovitckii/claude-animation-skills is installed locally, linked into Claude Code, and wired directly to its live template or 3D/Canvas engine.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {SKILLS.map((skill, idx) => {
              const st = installStatuses[skill.id];
              const dur = computeSkillDuration(skill.id, skill.defaultSpec);
              return (
                <div
                  key={skill.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
                >
                  <div className="flex flex-col gap-2">
                    <div className="text-xs text-slate-500 flex items-center gap-1.5">
                      <span className="font-mono tabular-nums">{String(idx + 1).padStart(2, '0')}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-slate-800">{skill.slashCommand}</span>
                      <span aria-hidden="true">·</span>
                      <span>{skill.engineLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{dur.toFixed(1)}s</span>
                    </div>
                    <h2 className="text-base font-display font-semibold text-slate-900">
                      {skill.title}
                    </h2>
                    <p className="text-xs text-slate-600 leading-relaxed">{skill.summary}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-500">
                      {st?.linkedInClaude ? 'Linked in Claude' : 'Installed locally'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        handleSelectSkill(skill.id);
                        setTopView('studio');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Open in Studio
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </main>
      )}

      {/* Skill Docs View */}
      {topView === 'docs' && (
        <main className="flex-1 max-w-[1160px] w-full mx-auto px-6 py-8 grid grid-cols-1 md:grid-cols-[240px_1fr] gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-2 h-fit">
            {SKILLS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedId(s.id)}
                className={`w-full text-left px-3 py-2 text-xs font-mono rounded-lg cursor-pointer ${
                  selectedId === s.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {s.slashCommand}
              </button>
            ))}
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="mb-4 pb-3 border-b border-slate-100 flex items-baseline justify-between">
              <h1 className="text-lg font-display font-bold text-slate-900">
                {activeSkill.title} — SKILL.md
              </h1>
              <span className="text-xs font-mono text-slate-500">
                animation-skills/skills/{selectedId}/SKILL.md
              </span>
            </div>
            {docLoading ? (
              <p className="text-sm text-slate-500">Loading documentation...</p>
            ) : (
              <pre className="text-xs font-mono text-slate-700 whitespace-pre-wrap leading-relaxed">
                {skillDoc}
              </pre>
            )}
          </div>
        </main>
      )}

      {/* CLI Setup View */}
      {topView === 'cli' && (
        <main className="flex-1 max-w-[960px] w-full mx-auto px-6 py-8 flex flex-col gap-6">
          <div>
            <h1 className="text-2xl font-display font-bold text-slate-900">
              CLI & Claude Code Integration
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              All 11 skills are installed under <code className="font-mono text-slate-800">animation-skills/</code> and symlinked into <code className="font-mono text-slate-800">{claudeDir}</code>.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Command</th>
                  <th className="px-4 py-3 font-semibold">Engine</th>
                  <th className="px-4 py-3 font-semibold">Skill Folder</th>
                  <th className="px-4 py-3 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {SKILLS.map((s) => {
                  const st = installStatuses[s.id];
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-2.5 font-mono font-medium text-slate-900">
                        {s.slashCommand}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{s.engineLabel}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-500">
                        animation-skills/skills/{s.id}
                      </td>
                      <td className="px-4 py-2.5 text-right font-medium">
                        {st?.installedLocally && st?.linkedInClaude ? (
                          <span className="text-emerald-700">Installed & Linked</span>
                        ) : st?.installedLocally ? (
                          <span className="text-slate-700">Installed</span>
                        ) : (
                          <span className="text-slate-400">Checking...</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-3">
            <div className="flex items-center gap-2 text-sm font-display font-semibold text-slate-900">
              <Terminal className="w-4 h-4 text-slate-600" />
              Command-Line Quick Render
            </div>
            <pre className="p-3.5 rounded-lg bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto leading-relaxed">
{`# Render any quick skill spec from terminal:
python3 animation-skills/skills/graph/build.py my-spec.graph.json

# Optional: install offline Kokoro + Parakeet voice models (~1 GB) for /stick-figure & /zach-d-films:
bash animation-skills/install.sh --voice`}
            </pre>
          </div>
        </main>
      )}

      {/* Render & Snapshot Modal */}
      <RenderModal
        result={renderResult}
        rendering={rendering}
        renderError={renderError}
        skillTitle={activeSkill.title}
        onClose={() => {
          setRendering(false);
          setRenderResult(null);
          setRenderError(null);
        }}
      />
    </div>
  );
}
