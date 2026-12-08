export const W = 960,
  H = 480,
  G = 380;
export const worldDefinitions = [
  {
    id: "desert",
    name: "Пустыня",
    icon: "🏜️",
    obstacle: "cactus",
    weather: "sand",
  },
  {
    id: "snow",
    name: "Снежный лес",
    icon: "❄️",
    obstacle: "stump",
    weather: "snow",
  },
  { id: "city", name: "Город", icon: "🏙️", obstacle: "barrier", weather: null },
  {
    id: "river",
    name: "Река",
    icon: "🌊",
    obstacle: "riverWood",
    weather: "rain",
  },
  {
    id: "volcano",
    name: "Вулканический остров",
    icon: "🌋",
    obstacle: "volcanic",
    weather: "ash",
  },
  {
    id: "beach",
    name: "Морское побережье",
    icon: "🏖️",
    obstacle: "beachCargo",
    weather: "fog",
  },
] as const;
export type WorldId = (typeof worldDefinitions)[number]["id"];
export type WeatherKind = Exclude<
  (typeof worldDefinitions)[number]["weather"],
  null
>;
export const worlds = worldDefinitions.map((world) => world.name);
export const MAX_LIVES = 3,
  TRANSITION_SECONDS = 5;
// Temporary test pace: ten seconds per day/night, twenty seconds per full cycle.
export const DAY_NIGHT_SECONDS = 10;
export const LEVEL_SECONDS = DAY_NIGHT_SECONDS * 2;
