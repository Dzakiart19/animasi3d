import math
import struct
import subprocess
import wave
from pathlib import Path

SR = 44100
DUR = 74.0
N = int(SR * DUR)

# Warm inspirational progression: Cadd9 -> G/B -> Am7 -> Fmaj7
CHORDS = [
    [130.81, 196.00, 261.63, 293.66, 329.63],  # C3, G3, C4, D4, E4
    [123.47, 196.00, 246.94, 293.66, 392.00],  # B2, G3, B3, D4, G4
    [110.00, 164.81, 220.00, 261.63, 329.63],  # A2, E3, A3, C4, E4
    [87.31, 174.61, 220.00, 261.63, 329.63],   # F2, F3, A3, C4, E4
]

BEAT = 0.85  # ~70.6 BPM gentle pulse
BAR = BEAT * 4

buf_l = [0.0] * N
buf_r = [0.0] * N

# 1. Soft warm pad per 4-beat bar
for bar_idx in range(int(DUR // BAR) + 1):
    t0 = bar_idx * BAR
    chord = CHORDS[bar_idx % len(CHORDS)]
    start_s = int(t0 * SR)
    end_s = min(N, int((t0 + BAR + 0.5) * SR))
    for i in range(start_s, end_s):
        t = i / SR
        lt = t - t0
        env = min(1.0, lt / 0.7) * max(0.0, min(1.0, (BAR + 0.45 - lt) / 0.6))
        val_l = 0.0
        val_r = 0.0
        for idx, freq in enumerate(chord[:3]):
            det = 1.0 + (idx - 1) * 0.0018
            s1 = math.sin(2 * math.pi * freq * t)
            s2 = math.sin(2 * math.pi * freq * det * t) * 0.5
            pan = 0.5 + (idx - 1) * 0.15
            val_l += (s1 + s2) * (1.0 - pan) * 0.12
            val_r += (s1 + s2) * pan * 0.12
        buf_l[i] += val_l * env
        buf_r[i] += val_r * env

# 2. Gentle electric-piano / bell arpeggio plucks on beats
for step in range(int(DUR // (BEAT * 0.5))):
    t0 = step * (BEAT * 0.5)
    bar_idx = int(t0 // BAR)
    chord = CHORDS[bar_idx % len(CHORDS)]
    note_idx = [0, 2, 3, 4, 2, 3, 1, 4][step % 8]
    freq = chord[note_idx] * (2.0 if step % 8 == 3 else 1.0)
    pan = 0.35 if step % 2 == 0 else 0.65
    start_s = int(t0 * SR)
    dur_s = int(1.6 * SR)
    end_s = min(N, start_s + dur_s)
    amp = 0.16 if step % 2 == 0 else 0.10
    for i in range(start_s, end_s):
        lt = (i - start_s) / SR
        env = min(1.0, lt / 0.015) * math.exp(-lt * 3.1)
        tone = (
            math.sin(2 * math.pi * freq * lt) * 0.78
            + math.sin(2 * math.pi * freq * 2.0 * lt) * 0.16 * math.exp(-lt * 6.0)
            + math.sin(2 * math.pi * freq * 3.0 * lt) * 0.06 * math.exp(-lt * 9.0)
        )
        buf_l[i] += tone * env * amp * (1.0 - pan)
        buf_r[i] += tone * env * amp * pan

# Master fade in/out
out_dir = Path(__file__).resolve().parent / 'audio'
out_dir.mkdir(parents=True, exist_ok=True)
bgm_wav = out_dir / 'bgm.wav'

with wave.open(str(bgm_wav), 'w') as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    frames = bytearray()
    for i in range(N):
        t = i / SR
        master = min(1.0, t / 1.5) * min(1.0, max(0.0, (DUR - t) / 2.5))
        l = max(-0.98, min(0.98, buf_l[i] * master))
        r = max(-0.98, min(0.98, buf_r[i] * master))
        frames += struct.pack('<hh', int(l * 32767), int(r * 32767))
    wf.writeframes(frames)

vo_src = Path(__file__).resolve().parents[2] / 'public' / 'assets' / 'aistudio' / 'ElevenLabs_2026-12-03T15_59_19_Mahaputra_-_News_Anchor_-_Young__Calm___Informative_pvc_s50_sim75_v4_d2adede8.mp3'
mix_wav = out_dir / 'mix.wav'
mix_mp3 = out_dir / 'mix.mp3'

# Mix normalized voiceover with gentle low-volume music (-18dB relative / sidechain ducked)
subprocess.run([
    'ffmpeg', '-y', '-v', 'error',
    '-i', str(vo_src),
    '-i', str(bgm_wav),
    '-filter_complex',
    '[0:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,loudnorm=I=-15:TP=-1.5,apad=whole_dur=74.0[vo];'
    '[1:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=0.16[mus];'
    '[vo]asplit=2[vo_sc][vo_mix];'
    '[mus][vo_sc]sidechaincompress=threshold=0.02:ratio=3.0:attack=40:release=400[mus_duck];'
    '[vo_mix][mus_duck]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[out]',
    '-map', '[out]', '-ar', '44100', '-ac', '2', str(mix_wav)
], check=True)

subprocess.run([
    'ffmpeg', '-y', '-v', 'error', '-i', str(mix_wav), '-b:a', '192k', str(mix_mp3)
], check=True)
print('Generated mix.wav and mix.mp3 successfully')
