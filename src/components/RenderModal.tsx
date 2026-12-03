import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { downloadAuthenticatedAsset } from '../utils/download';

export interface RenderResult {
  type: 'still' | 'mp4';
  url: string;
  sheetUrl?: string;
  filename: string;
  duration?: number;
  frames?: number;
  time?: number;
}

interface RenderModalProps {
  result: RenderResult | null;
  rendering: boolean;
  renderError: string | null;
  skillTitle: string;
  onClose: () => void;
}

export function RenderModal({
  result,
  rendering,
  renderError,
  skillTitle,
  onClose,
}: RenderModalProps) {
  const [downloading, setDownloading] = useState<string | null>(null);
  const [dlError, setDlError] = useState<string | null>(null);

  if (!rendering && !result && !renderError) return null;

  const triggerDownload = async (url: string, filename: string, mime?: string) => {
    setDlError(null);
    setDownloading(filename);
    try {
      await downloadAuthenticatedAsset(url, filename, mime);
    } catch (err) {
      setDlError((err as Error).message);
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 shadow-xl flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-display font-semibold text-slate-900">
              {rendering ? `Rendering ${skillTitle}` : renderError ? 'Render Error' : `${skillTitle} Export Ready`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              1080×1920 vertical reel · Instagram safe-area verification
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {rendering && (
          <div className="py-12 flex flex-col items-center justify-center gap-3 text-center">
            <div className="w-8 h-8 border-2 border-slate-200 border-t-slate-900 rounded-full animate-spin" />
            <p className="text-sm font-medium text-slate-700">
              Capturing frames in Chromium and encoding MP4 with ffmpeg...
            </p>
            <p className="text-xs text-slate-500 max-w-sm">
              2D animations finish in ~5–10 seconds. 3D WebGL scenes take longer.
            </p>
          </div>
        )}

        {renderError && !rendering && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
            {renderError}
          </div>
        )}

        {dlError && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {dlError}
          </div>
        )}

        {result && !rendering && (
          <div className="flex flex-col gap-5">
            {result.type === 'mp4' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                <div className="bg-black rounded-xl overflow-hidden border border-slate-200 aspect-[9/16] max-h-[420px] mx-auto w-full max-w-[240px]">
                  <video
                    src={result.url}
                    controls
                    autoPlay
                    loop
                    playsInline
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="flex flex-col gap-3">
                  <div className="text-xs text-slate-600 space-y-1">
                    <p className="font-medium text-slate-900">Render Summary</p>
                    <p className="font-mono tabular-nums">
                      {result.frames} frames · {result.duration?.toFixed(2)}s · 1080×1920 H.264
                    </p>
                  </div>

                  {result.sheetUrl && (
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-medium text-slate-700">
                        Instagram Safe-Area Contact Sheet
                      </span>
                      <img
                        src={result.sheetUrl}
                        alt="Contact sheet with Instagram safe area"
                        className="w-full rounded-lg border border-slate-200"
                      />
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="button"
                      disabled={downloading === result.filename}
                      onClick={() => triggerDownload(result.url, result.filename, 'video/')}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {downloading === result.filename ? 'Downloading...' : 'Download MP4'}
                    </button>
                    {result.sheetUrl && (
                      <button
                        type="button"
                        disabled={downloading === `${result.filename.replace(/\.mp4$/, '')}.sheet.jpg`}
                        onClick={() =>
                          triggerDownload(
                            result.sheetUrl!,
                            `${result.filename.replace(/\.mp4$/, '')}.sheet.jpg`,
                            'image/'
                          )
                        }
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Contact Sheet
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4">
                <img
                  src={result.url}
                  alt={`${skillTitle} snapshot`}
                  className="max-h-[460px] rounded-xl border border-slate-200 shadow-sm"
                />
                <button
                  type="button"
                  disabled={downloading === result.filename}
                  onClick={() => triggerDownload(result.url, result.filename, 'image/')}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  {downloading === result.filename
                    ? 'Downloading...'
                    : `Download PNG (${result.time?.toFixed(2)}s)`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
