import { createMusicDecay } from "./music-decay";
import { createRiverAmbience } from "./river-ambience";
/** Starts only in a user gesture; browser audio failure never interrupts the game. */
const track = new Audio(`${import.meta.env.BASE_URL}audio/theme.mp3`);
track.loop = true;
track.volume = 0.12;
track.preload = "none";
let context: AudioContext | undefined;
let enabled = true;
let unlocked = false;
let storySilent = false;
let musicPollution = 0;
let decay: ReturnType<typeof createMusicDecay> | undefined;
let ambience: ReturnType<typeof createRiverAmbience> | undefined;
let ambienceVolume = 0.5,
  riverActive = false,
  riverClock = 0,
  riverDark = 0;
try {
  const saved = localStorage.getItem("river-ambience-volume");
  if (saved !== null && Number.isFinite(Number(saved)))
    ambienceVolume = Math.max(0, Math.min(1, Number(saved)));
} catch {}
function updateAmbience() {
  ambience?.sample(
    riverActive && enabled && unlocked && !storySilent && !document.hidden,
    ambienceVolume,
    riverClock,
    riverDark,
  );
}
function updateDecay() {
  decay?.(
    musicPollution,
    enabled && unlocked && !storySilent && !document.hidden,
  );
}
let thunderBuffer: AudioBuffer | undefined;
const thunders = new Set<() => void>();
function prepareThunder(ctx: AudioContext) {
  if (thunderBuffer) return;
  thunderBuffer = ctx.createBuffer(
    1,
    Math.ceil(ctx.sampleRate * 2),
    ctx.sampleRate,
  );
  const data = thunderBuffer.getChannelData(0);
  let seed = 18413,
    last = 0;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    last = (last + 0.025 * ((seed / 4294967296) * 2 - 1)) / 1.025;
    data[i] = last * 3;
  }
}

function unlock(): void {
  unlocked = true;
  if (!enabled || storySilent) return;
  context ??= new AudioContext();
  decay ??= createMusicDecay(context, track);
  ambience ??= createRiverAmbience(context);
  updateAmbience();
  updateDecay();
  prepareThunder(context);
  void context.resume().catch(() => {});
  void track.play().catch(() => {});
}

function toggle(): boolean {
  enabled = !enabled;
  if (enabled) unlock();
  else {
    track.pause();
    for (const stop of thunders) stop();
  }
  updateDecay();
  updateAmbience();
  return enabled;
}

function thunder(delay: number, strength = 0.7): () => void {
  if (
    !enabled ||
    storySilent ||
    !unlocked ||
    document.hidden ||
    !context ||
    context.state !== "running"
  )
    return () => {};
  prepareThunder(context);
  const source = context.createBufferSource(),
    filter = context.createBiquadFilter(),
    gain = context.createGain();
  const start = context.currentTime + delay;
  source.buffer = thunderBuffer!;
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(240, start);
  filter.frequency.exponentialRampToValueAtTime(65, start + 1.7);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(
    0.045 * Math.max(0.2, Math.min(1, strength)),
    start + 0.09,
  );
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.8);
  source.connect(filter).connect(gain).connect(context.destination);
  let finished = false;
  const cleanup = () => {
    if (finished) return;
    finished = true;
    thunders.delete(stop);
    source.disconnect();
    filter.disconnect();
    gain.disconnect();
  };
  const stop = () => {
    try {
      source.stop();
    } catch {}
    cleanup();
  };
  thunders.add(stop);
  source.onended = cleanup;
  source.start(start);
  source.stop(start + 1.85);
  return stop;
}

function landing(world: number, impact: number): void {
  if (
    !enabled ||
    storySilent ||
    !unlocked ||
    !context ||
    context.state !== "running"
  )
    return;
  const start = context.currentTime;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(world === 1 ? 145 : 110, start);
  oscillator.frequency.exponentialRampToValueAtTime(48, start + 0.09);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(
    0.018 * Math.min(1.2, impact / 850),
    start + 0.008,
  );
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.12);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + 0.13);
  oscillator.onended = () => {
    oscillator.disconnect();
    gain.disconnect();
  };
}

document.addEventListener("visibilitychange", () => {
  updateDecay();
  updateAmbience();
  if (document.hidden) {
    track.pause();
    for (const stop of thunders) stop();
  } else if (enabled && unlocked && !storySilent)
    void track.play().catch(() => {});
});

export const audio = {
  unlock,
  toggle,
  landing,
  thunder,
  riverMix(active: boolean, clock: number, dark: number) {
    riverActive = active;
    riverClock = clock;
    riverDark = dark;
    updateAmbience();
  },
  ambienceVolume: () => ambienceVolume,
  setAmbienceVolume(value: number) {
    ambienceVolume = Math.max(
      0,
      Math.min(1, Number.isFinite(value) ? value : 0),
    );
    try {
      localStorage.setItem("river-ambience-volume", String(ambienceVolume));
    } catch {}
    updateAmbience();
  },
  storyMix(pollution: number, ending = false) {
    musicPollution = pollution;
    storySilent = ending;
    updateAmbience();
    updateDecay();
    track.volume = 0.12 * (1 - 0.8 * pollution);
    if (ending) {
      track.pause();
      for (const stop of thunders) stop();
    }
  },
  isEnabled: () => enabled,
};
