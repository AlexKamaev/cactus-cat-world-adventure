interface WindFrame {
  boost: number;
  gust: number;
  windTime: number;
  bend: number;
  drift: number;
}
const state: WindFrame = {
  boost: 0,
  gust: 0.7,
  windTime: 0,
  bend: -1,
  drift: -15,
};
export const bendForGust = (gust: number) => -0.4 - gust * 0.9;
let lastSpeed = NaN,
  lastTime = NaN,
  lastTravel = NaN;
function sample(
  speed: number,
  time: number,
  travel: number,
): Readonly<WindFrame> {
  if (speed === lastSpeed && time === lastTime && travel === lastTravel)
    return state;
  const boost = Math.max(0, Math.min(1, (speed - 320) / 1280));
  const gust =
    (0.55 +
      0.45 * (0.5 + 0.5 * Math.sin(time * 0.65 + Math.sin(time * 0.21)))) *
    (1 + 1.15 * boost);
  state.boost = boost;
  state.gust = gust;
  state.windTime = time + travel / 700;
  state.bend = bendForGust(gust);
  state.drift = -8 - gust * 10;
  lastSpeed = speed;
  lastTime = time;
  lastTravel = travel;
  return state;
}
export const wind = {
  sample,
  get current(): Readonly<WindFrame> {
    return state;
  },
};
