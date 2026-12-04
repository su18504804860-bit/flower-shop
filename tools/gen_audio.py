#!/usr/bin/env python3
"""生成店铺环境声（柔和 ambient pad + 极轻噪声床），输出 mp3。
用法：python3 tools/gen_audio.py
说明：音频生成服务不可用时的本地替代方案，纯数学生成，无版权问题。
"""
import math
import subprocess
import tempfile
import wave

import imageio_ffmpeg
import numpy as np

SR = 44100
DUR = 32.0
OUT = 'assets/media/flower-radio.mp3'

n = int(SR * DUR)
t = np.arange(n) / SR

# 三个柔和正弦叠成 pad，缓慢 LFO 让音量起伏
pad = np.zeros(n)
for f, amp, lfo in [(174.0, 0.055, 0.07), (261.6, 0.045, 0.05), (349.2, 0.035, 0.09), (523.2, 0.012, 0.11)]:
    pad += amp * np.sin(2 * np.pi * f * t + 0.3 * np.sin(2 * np.pi * lfo * t)) * (0.75 + 0.25 * np.sin(2 * np.pi * lfo * t))

# 极轻的噪声床（低通过程用滑动平均近似），像远处街道与纸张摩擦
rng = np.random.default_rng(7)
noise = rng.normal(0, 1, n)
k = 900
noise = np.convolve(noise, np.ones(k) / k, mode='same')
noise = noise / (np.max(np.abs(noise)) + 1e-9) * 0.035

mix = pad + noise

# 淡入 1.2s / 淡出 3s
fade_in = int(SR * 1.2)
fade_out = int(SR * 3.0)
env = np.ones(n)
env[:fade_in] = np.linspace(0, 1, fade_in) ** 1.5
env[-fade_out:] = np.linspace(1, 0, fade_out) ** 1.5
mix *= env

# 归一化到 -14 dBFS 左右，避免刺耳
mix = mix / (np.max(np.abs(mix)) + 1e-9) * 0.20
pcm = (mix * 32767).astype(np.int16)

with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tmp:
    wav_path = tmp.name
with wave.open(wav_path, 'wb') as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())

ff = imageio_ffmpeg.get_ffmpeg_exe()
subprocess.run([ff, '-hide_banner', '-loglevel', 'error', '-y', '-i', wav_path,
                '-codec:a', 'libmp3lame', '-b:a', '96k', '-ar', '44100', OUT], check=True)
print('written', OUT)
