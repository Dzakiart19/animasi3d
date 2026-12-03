import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Shield, Volume2, VolumeX, Camera, Download } from 'lucide-react';
import type { SkillMeta } from '../shared/skills';
import { downloadAuthenticatedAsset } from '../utils/download';

interface SkillStageProps {
  skill: SkillMeta;
  spec: Record<string, unknown>;
  duration: number;
  revision: number;
  currentTime: number;
  jumpSignal: { time: number; seq: number } | null;
  downloadMp4Url?: string | null;
  downloadMp4Name?: string;
  onTimeChange: (t: number) => void;
  onCapturePng: (t: number) => void;
  capturingPng: boolean;
}

function encodeBase64Url(obj: Record<string, unknown>): string {
  const json = JSON.stringify(obj);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function SkillStage({
  skill,
  spec,
  duration,
  revision,
  currentTime,
  jumpSignal,
  downloadMp4Url,
  downloadMp4Name,
  onTimeChange,
  onCapturePng,
  capturingPng,
}: SkillStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [scale, setScale] = useState(0.32);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<number>(1);
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [downloadingMp4, setDownloadingMp4] = useState(false);
  const [downloadErr, setDownloadErr] = useState<string | null>(null);

  const isAndra = (skill.id === 'zach-3d-films' || skill.id === 'zach-d-films') && spec.project === 'andra-st';
  const hasAudio = skill.id === 'stick-figure' || isAndra;
  const audioSrc = isAndra ? '/engines/andra-st/audio/mix.mp3' : '/engines/stick-figure/audio/vo_kokoro.wav';

  const timeRef = useRef(currentTime);
  timeRef.current = currentTime;

  const previewUrl = useMemo(() => {
    const encoded = encodeBase64Url(spec);
    return `/api/preview/${skill.id}?spec=${encoded}&v=${revision}`;
  }, [skill.id, spec, revision]);

  // Measure available stage wrapper to fit 9:16 iframe cleanly
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const s = Math.min(rect.width / skill.width, rect.height / skill.height);
        setScale(s);
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [skill.width, skill.height]);

  // Reset readiness when preview URL reloads
  useEffect(() => {
    setReady(false);
    onTimeChange(0);
    setPlaying(true);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, [previewUrl]);

  // Listen for iframe studio-ready message
  useEffect(() => {
    const handler = (ev: MessageEvent) => {
      if (ev.data && ev.data.type === 'studio-ready' && ev.data.skill === skill.id) {
        setReady(true);
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [skill.id]);

  // Send seek command to iframe
  const postSeek = (t: number) => {
    const win = iframeRef.current?.contentWindow;
    if (win) {
      win.postMessage({ type: 'studio-seek', time: t }, '*');
    }
  };

  // Handle external shot bookmark jumps
  useEffect(() => {
    if (!jumpSignal) return;
    const clamped = Math.max(0, Math.min(duration, jumpSignal.time));
    timeRef.current = clamped;
    onTimeChange(clamped);
    postSeek(clamped);
    if (audioRef.current && hasAudio) {
      audioRef.current.currentTime = clamped;
    }
  }, [jumpSignal?.seq]);

  // Playback RAF loop
  useEffect(() => {
    if (!ready || !playing) return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = ((now - last) / 1000) * speed;
      last = now;
      let next = timeRef.current + dt;
      if (next >= duration) {
        next = 0;
        if (audioRef.current && hasAudio && audioEnabled) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().catch(() => {});
        }
      }
      timeRef.current = next;
      onTimeChange(next);
      postSeek(next);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [ready, playing, duration, speed, hasAudio, audioEnabled]);

  // Sync optional audio
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = speed;
    if (hasAudio && ready && playing && audioEnabled) {
      if (Math.abs(audio.currentTime - timeRef.current) > 0.25) {
        audio.currentTime = timeRef.current;
      }
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [hasAudio, ready, playing, audioEnabled, speed]);

  const handleScrub = (val: number) => {
    const clamped = Math.max(0, Math.min(duration, val));
    timeRef.current = clamped;
    onTimeChange(clamped);
    postSeek(clamped);
    if (audioRef.current && hasAudio) {
      audioRef.current.currentTime = clamped;
    }
  };

  const handleReplay = () => {
    handleScrub(0);
    setPlaying(true);
    if (audioRef.current && hasAudio && audioEnabled) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Stage Canvas Frame */}
      <div className="flex-1 min-h-0 flex items-center justify-center bg-slate-100/80 border border-slate-200 rounded-xl p-4 relative overflow-hidden">
        <div
          ref={containerRef}
          className="w-full h-full flex items-center justify-center min-h-[340px]"
        >
          <div
            className="relative bg-black rounded-lg overflow-hidden shadow-lg border border-slate-300"
            style={{
              width: Math.round(skill.width * scale),
              height: Math.round(skill.height * scale),
            }}
          >
            <iframe
              ref={iframeRef}
              src={previewUrl}
              title={`${skill.title} Live Preview`}
              className="border-0 block pointer-events-none select-none"
              style={{
                width: skill.width,
                height: skill.height,
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }}
            />

            {!ready && (
              <div className="absolute inset-0 bg-slate-950/75 flex flex-col items-center justify-center gap-2 text-white">
                <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span className="text-xs font-medium text-slate-200">Loading {skill.slashCommand}</span>
              </div>
            )}

            {/* Instagram Safe-Area Overlay (100..980 x 220..1500 on 1080x1920) */}
            {showSafeZone && (
              <div className="absolute inset-0 pointer-events-none">
                <div
                  className="absolute inset-x-0 top-0 bg-rose-500/20 border-b border-rose-500/70"
                  style={{ height: `${(220 / 1920) * 100}%` }}
                />
                <div
                  className="absolute inset-x-0 bottom-0 bg-rose-500/20 border-t border-rose-500/70"
                  style={{ height: `${(420 / 1920) * 100}%` }}
                />
                <div
                  className="absolute border-2 border-dashed border-rose-500/90"
                  style={{
                    left: `${(100 / 1080) * 100}%`,
                    right: `${(100 / 1080) * 100}%`,
                    top: `${(220 / 1920) * 100}%`,
                    bottom: `${(420 / 1920) * 100}%`,
                  }}
                >
                  <span className="absolute top-1.5 left-2 text-[10px] font-mono font-semibold text-rose-500 bg-black/70 px-1.5 py-0.5 rounded">
                    Instagram Safe Area
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Transport & Scrubber Bar */}
      <div className="mt-3 bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-col gap-2.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            disabled={!ready}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer shrink-0"
            aria-label={playing ? 'Pause animation' : 'Play animation'}
          >
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={handleReplay}
            disabled={!ready}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors cursor-pointer shrink-0"
            aria-label="Replay from start"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <input
            type="range"
            min={0}
            max={duration}
            step={0.02}
            value={Math.min(duration, currentTime)}
            onChange={(e) => {
              setPlaying(false);
              handleScrub(parseFloat(e.target.value));
            }}
            aria-label="Timeline scrubber"
            className="flex-1 accent-slate-900 cursor-pointer h-1.5"
          />

          <span className="text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap shrink-0">
            {currentTime.toFixed(2)}s / {duration.toFixed(2)}s
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
          <div className="flex items-center gap-1.5">
            {[0.5, 1, 1.5].map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSpeed(sp)}
                className={`px-2.5 py-1 text-xs font-mono rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  speed === sp
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {sp}x
              </button>
            ))}

            {hasAudio && (
              <button
                type="button"
                onClick={() => setAudioEnabled((v) => !v)}
                className={`ml-1 inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  audioEnabled
                    ? 'border-blue-200 bg-blue-50 text-blue-700'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                Audio
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSafeZone((s) => !s)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                showSafeZone
                  ? 'border-rose-300 bg-rose-50 text-rose-700'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              Safe Zone
            </button>

            <button
              type="button"
              onClick={() => onCapturePng(timeRef.current)}
              disabled={capturingPng || !ready}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Camera className="w-3.5 h-3.5" />
              {capturingPng ? 'Saving...' : 'Snap PNG'}
            </button>

            {downloadMp4Url && (
              <button
                type="button"
                disabled={downloadingMp4}
                data-download-mp4={downloadMp4Name || 'video.mp4'}
                onClick={async () => {
                  setDownloadErr(null);
                  setDownloadingMp4(true);
                  try {
                    await downloadAuthenticatedAsset(
                      downloadMp4Url,
                      downloadMp4Name || 'video.mp4',
                      'video/'
                    );
                  } catch (err) {
                    setDownloadErr((err as Error).message);
                  } finally {
                    setDownloadingMp4(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                {downloadingMp4 ? 'Downloading...' : 'Download .mp4'}
              </button>
            )}
          </div>
        </div>
        {downloadErr && (
          <p className="text-xs text-rose-600">{downloadErr}</p>
        )}
      </div>

      {hasAudio && (
        <audio ref={audioRef} src={audioSrc} preload="auto" />
      )}
    </div>
  );
}
