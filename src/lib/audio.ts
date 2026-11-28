let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let muted = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  return audioCtx;
}

export function setAudioMuted(nextMuted: boolean) {
  muted = nextMuted;
}

export function isAudioMuted(): boolean {
  return muted;
}

export function unlockAudio() {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType,
  gainPeak: number,
  delaySec = 0,
  endFreq?: number,
) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }

  const start = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, endFreq),
      start + durationSec,
    );
  }

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(gainPeak, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + durationSec + 0.02);
}

function getNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const sampleCount = Math.floor(ctx.sampleRate * durationSec);
  if (
    noiseBuffer &&
    noiseBuffer.sampleRate === ctx.sampleRate &&
    noiseBuffer.length === sampleCount
  ) {
    return noiseBuffer;
  }
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

export function playSwoosh() {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }

  const start = ctx.currentTime;
  const source = ctx.createBufferSource();
  source.buffer = getNoiseBuffer(ctx, 0.19);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.setValueAtTime(1.5, start);
  filter.frequency.setValueAtTime(380, start);
  filter.frequency.exponentialRampToValueAtTime(2200, start + 0.085);
  filter.frequency.exponentialRampToValueAtTime(680, start + 0.19);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(0.26, start + 0.055);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.19);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  source.start(start);
  source.stop(start + 0.2);
}

export function playTick(urgent = false) {
  playTone(urgent ? 980 : 680, 0.045, 'triangle', urgent ? 0.12 : 0.06);
}

export function playCountdown(isGo: boolean) {
  if (isGo) {
    playTone(587.33, 0.14, 'triangle', 0.18, 0);
    playTone(880, 0.24, 'triangle', 0.2, 0.08);
  } else {
    playTone(440, 0.1, 'sine', 0.14, 0);
  }
}

export function playSnatch() {
  playTone(523.25, 0.11, 'triangle', 0.18, 0);
  playTone(659.25, 0.11, 'triangle', 0.18, 0.06);
  playTone(783.99, 0.2, 'triangle', 0.2, 0.12);
}

export function playSwallow() {
  playTone(230, 0.22, 'sawtooth', 0.14, 0, 75);
  playTone(130, 0.16, 'square', 0.08, 0.04, 65);
}

export function playTurnEnd(isSweep: boolean) {
  if (isSweep) {
    playTone(523.25, 0.12, 'triangle', 0.18, 0);
    playTone(659.25, 0.12, 'triangle', 0.18, 0.09);
    playTone(783.99, 0.12, 'triangle', 0.18, 0.18);
    playTone(1046.5, 0.3, 'triangle', 0.22, 0.27);
  } else {
    playTone(392, 0.15, 'triangle', 0.14, 0);
    playTone(330, 0.22, 'triangle', 0.12, 0.12);
  }
}
