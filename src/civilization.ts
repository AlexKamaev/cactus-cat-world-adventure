/** Narrative time is independent of world selection and pauses between levels. */
export const STORY_DURATION = 360;
export const chapters = [
  {
    title: "ЖИВОЙ МИР",
    caption: "Вода чиста. Воздух прозрачен. Всё ещё впереди.",
  },
  {
    title: "ПЕРВЫЕ ПОСЕЛЕНИЯ",
    caption: "На берегах появляются дома и дороги.",
  },
  {
    title: "ПРОМЫШЛЕННОСТЬ",
    caption: "Трубы растут выше деревьев. Река принимает первые стоки.",
  },
  {
    title: "НЕФТЯНАЯ ЭПОХА",
    caption: "Бензин движет городами. Небо перестаёт быть голубым.",
  },
  {
    title: "ГОНКА ВООРУЖЕНИЙ",
    caption: "Заводы работают на войну. Улицы пустеют.",
  },
  { title: "ВОЙНА", caption: "Мир потерял цвет. Кот продолжает бежать." },
] as const;
const smooth = (from: number, to: number, value: number) => {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
export function sampleCivilization(seconds: number) {
  const chapter = Math.min(5, Math.max(0, Math.floor(seconds / 60)));
  return {
    chapter,
    ...chapters[chapter],
    saturation: 1.18 * (1 - smooth(60, 300, seconds)),
    settlement: smooth(60, 95, seconds),
    industry: smooth(120, 170, seconds),
    oil: smooth(180, 225, seconds),
    military: smooth(240, 285, seconds),
    war: smooth(300, 325, seconds),
    pollution: smooth(125, 295, seconds),
    captionOpacity: 1 - smooth(7, 13, seconds % 60),
  };
}
export const civilization = {
  enabled: false,
  elapsed: 0,
  endingTime: 0,
  reset() {
    this.elapsed = 0;
    this.endingTime = 0;
  },
  advance(dt: number) {
    this.elapsed = Math.min(STORY_DURATION, this.elapsed + dt);
    return this.elapsed >= STORY_DURATION;
  },
  get current() {
    return sampleCivilization(this.elapsed);
  },
};
