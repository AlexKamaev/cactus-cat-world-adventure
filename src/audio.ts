/** Starts only in a user gesture; browser audio failure never interrupts the game. */
const track = new Audio(`${import.meta.env.BASE_URL}audio/theme.mp3`);
track.loop = true;
track.volume = 0.12;
track.preload = "none";
let context: AudioContext | undefined;
let enabled = true;
let unlocked = false;

function unlock(): void {
  unlocked = true;
  if (!enabled) return;
  context ??= new AudioContext();
  void context.resume().catch(() => {});
  void track.play().catch(() => {});
}

function toggle(): boolean {
  enabled = !enabled;
  if (enabled) unlock();
  else track.pause();
  return enabled;
}

function landing(world: number, impact: number): void {
  if (!enabled || !unlocked || !context || context.state !== "running") return;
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
  if (document.hidden) track.pause();
  else if (enabled && unlocked) void track.play().catch(() => {});
});

export const audio = { unlock, toggle, landing, isEnabled: () => enabled };
