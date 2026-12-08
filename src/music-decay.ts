/** Cached lo-fi graph for the music only; gameplay sounds keep their own path. */
export function createMusicDecay(
  context: AudioContext,
  track: HTMLAudioElement,
) {
  const source = context.createMediaElementSource(track);
  const dry = context.createGain();
  const wet = context.createGain();
  const delay = context.createDelay(0.1);
  const flutter = context.createOscillator();
  const depth = context.createGain();
  const filter = context.createBiquadFilter();
  const drive = context.createGain();
  const distortion = context.createWaveShaper();
  const noise = context.createBufferSource();
  const crackle = context.createGain();
  const curve = new Float32Array(2048);
  for (let i = 0; i < curve.length; i++) {
    const value = (i * 2) / (curve.length - 1) - 1;
    curve[i] = Math.tanh(value * 9);
  }
  distortion.curve = curve;
  distortion.oversample = "2x";
  filter.type = "lowpass";
  filter.Q.value = 0.5;
  dry.gain.value = 1;
  wet.gain.value = crackle.gain.value = 0;
  delay.delayTime.value = 0.005;
  depth.gain.value = 0;
  flutter.frequency.value = 0.9;
  source.connect(dry).connect(context.destination);
  source
    .connect(delay)
    .connect(filter)
    .connect(drive)
    .connect(distortion)
    .connect(wet)
    .connect(context.destination);
  flutter.connect(depth).connect(delay.delayTime);
  flutter.start();
  const buffer = context.createBuffer(
    1,
    context.sampleRate * 4,
    context.sampleRate,
  );
  const samples = buffer.getChannelData(0);
  let seed = 49113,
    pop = 0;
  for (let i = 0; i < samples.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const value = (seed / 4294967296) * 2 - 1;
    if (seed % 6007 === 0) pop = value * 0.9;
    samples[i] = value * 0.05 + pop;
    pop *= 0.91;
  }
  noise.buffer = buffer;
  noise.loop = true;
  noise.connect(crackle).connect(context.destination);
  noise.start();
  let last = NaN,
    wasAudible = false;
  const target = (parameter: AudioParam, value: number) => {
    parameter.cancelScheduledValues(context.currentTime);
    parameter.setTargetAtTime(value, context.currentTime, 0.08);
  };
  return (pollution: number, audible: boolean) => {
    const amount = Math.max(0, Math.min(1, pollution));
    if (amount !== last) {
      target(dry.gain, 1 - amount * 0.98);
      // Harder clipping has more energy; keep its output gain below the old mix.
      target(wet.gain, amount * 0.14);
      target(drive.gain, 1 + amount * 24);
      target(filter.frequency, 18000 * (1 - amount) + 750 * amount);
      target(delay.delayTime, 0.005 + amount * 0.023);
      target(depth.gain, amount * 0.007);
      target(flutter.frequency, 0.9 + amount * 3.1);
    }
    if (amount !== last || audible !== wasAudible) {
      crackle.gain.cancelScheduledValues(context.currentTime);
      if (audible) target(crackle.gain, amount * amount * 0.03);
      else crackle.gain.setValueAtTime(0, context.currentTime);
    }
    last = amount;
    wasAudible = audible;
  };
}
