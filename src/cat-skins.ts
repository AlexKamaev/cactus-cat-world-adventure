export const catSkins = [
  {
    id: "ginger",
    label: "Рыжий",
    fur: "#e98740",
    paws: "#d27b3b",
    stripes: "#ad5025",
    ears: "#ffb28a",
    eye: "#302134",
    nose: "#713a3f",
  },
  {
    id: "gray",
    label: "Серый",
    fur: "#92969e",
    paws: "#7f838b",
    stripes: "#606570",
    ears: "#d7a7ad",
    eye: "#302134",
    nose: "#785363",
  },
  {
    id: "black",
    label: "Чёрный",
    fur: "#33313b",
    paws: "#28262f",
    stripes: "#1e1d25",
    ears: "#a57888",
    eye: "#e5cc79",
    nose: "#b17c91",
  },
  {
    id: "white",
    label: "Белый",
    fur: "#f2eee5",
    paws: "#d8d4ce",
    stripes: "#c5beb8",
    ears: "#e9b3b4",
    eye: "#4a6d83",
    nose: "#be8594",
  },
  {
    id: "silver",
    label: "Серебряный",
    fur: "#c3ccd5",
    paws: "#aab6c1",
    stripes: "#8796a7",
    ears: "#d7b4c3",
    eye: "#3e596f",
    nose: "#946f87",
  },
] as const;

export type CatSkinId = (typeof catSkins)[number]["id"];
export function getCatSkin(id: string) {
  return catSkins.find((skin) => skin.id === id) ?? catSkins[0];
}
