/** One cached noise loop and at most three short voices, all behind a separate bus. */
export function createRiverAmbience(ctx: AudioContext) {
  const bus = ctx.createGain(),
    water = ctx.createBufferSource();
  const low = ctx.createBiquadFilter(),
    waterGain = ctx.createGain();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 47823,
    previous = 0;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    previous = previous * 0.96 + ((seed / 4294967296) * 2 - 1) * 0.04;
    // Fade the seam so the reusable buffer loops without clicks.
    const edge = Math.min(1, i / 1000, (data.length - 1 - i) / 1000);
    data[i] = previous * edge;
  }
  water.buffer = buffer;
  water.loop = true;
  low.type = "lowpass";
  low.frequency.value = 1400;
  waterGain.gain.value = 0.24;
  bus.gain.value = 0;
  water.connect(low).connect(waterGain).connect(bus).connect(ctx.destination);
  water.start();
  const voices = new Set<() => void>();
  let last = -1,
    frogAt = -1,
    splashAt = -1,
    audible = false,
    lastVolume = -1;

  function voice(frog: boolean, dark: number) {
    if (voices.size >= 3) return;
    const start = ctx.currentTime,
      duration = frog ? 0.38 : 0.48;
    const source = frog ? ctx.createOscillator() : ctx.createBufferSource();
    const gain = ctx.createGain(),
      filter = ctx.createBiquadFilter();
    if (source instanceof OscillatorNode) {
      source.type = "triangle";
      source.frequency.setValueAtTime(260 - dark * 30, start);
      source.frequency.exponentialRampToValueAtTime(105, start + 0.32);
    } else {
      source.buffer = buffer;
      source.playbackRate.value = 2.5;
    }
    filter.type = frog ? "lowpass" : "highpass";
    filter.frequency.value = frog ? 750 : 1100;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(frog ? 0.032 : 0.14, start + 0.025);
    if (frog) {
      gain.gain.exponentialRampToValueAtTime(0.003, start + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.022, start + 0.17);
    }
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(gain).connect(bus);
    const cleanup = () => {
      voices.delete(stop);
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
    voices.add(stop);
    source.onended = cleanup;
    source.start(start);
    source.stop(start + duration + 0.02);
  }
  return {
    sample(active: boolean, volume: number, clock: number, dark: number) {
      const target = active ? volume : 0;
      if (target !== lastVolume) {
        bus.gain.setTargetAtTime(target, ctx.currentTime, 0.15);
        lastVolume = target;
      }
      if (!active || volume <= 0) {
        if (audible) for (const stop of [...voices]) stop();
        audible = false;
        last = clock;
        frogAt = splashAt = -1;
        return;
      }
      if (!audible || clock < last) {
        frogAt = clock + 3.2;
        splashAt = clock + 7.5;
      }
      audible = true;
      last = clock;
      if (ctx.state !== "running") return;
      if (clock >= frogAt) {
        voice(true, dark);
        frogAt = clock + (dark > 0.5 ? 5.5 : 10) + Math.sin(clock) * 1.2;
      }
      if (clock >= splashAt) {
        voice(false, dark);
        splashAt = clock + 11 + Math.cos(clock) * 2;
      }
    },
  };
}
