import { audio } from "./audio";
import "./style.css";
import {
  jump,
  frame,
  selectStartingWorld,
  selectStory,
  selectStartingEpoch,
  returnToMenu,
} from "./game";
import { canvas } from "./graphics";
import { game } from "./state";
import { catSkins } from "./cat-skins";
import { worldDefinitions } from "./config";

const skinPicker = document.querySelector<HTMLLabelElement>("#skin-picker")!;
const skinSelect = document.querySelector<HTMLSelectElement>("#cat-skin")!;
for (const skin of catSkins) skinSelect.add(new Option(skin.label, skin.id));
skinSelect.addEventListener("change", () => {
  const skin = catSkins.find((skin) => skin.id === skinSelect.value);
  if (game.state === "menu" && skin) game.skin = skin.id;
});

const levelPicker = document.querySelector<HTMLLabelElement>("#level-picker")!;
const levelSelect =
  document.querySelector<HTMLSelectElement>("#starting-level")!;
const modePicker = document.querySelector<HTMLLabelElement>("#mode-picker")!;
const modeSelect = document.querySelector<HTMLSelectElement>("#game-mode")!;
const menuButton = document.querySelector<HTMLButtonElement>("#menu")!;
const epochPicker = document.querySelector<HTMLLabelElement>("#epoch-picker")!;
const epochSelect =
  document.querySelector<HTMLSelectElement>("#starting-epoch")!;
epochSelect.addEventListener("change", () =>
  selectStartingEpoch(Number(epochSelect.value)),
);
modeSelect.addEventListener("change", () => {
  const story = modeSelect.value === "story";
  selectStory(story);
  epochPicker.hidden = !story;
});
menuButton.addEventListener("click", () => {
  returnToMenu();
  modePicker.hidden = skinPicker.hidden = false;
  levelPicker.hidden = false;
  epochPicker.hidden = modeSelect.value !== "story";
  menuButton.hidden = true;
});
for (const world of worldDefinitions)
  levelSelect.add(
    new Option(
      world.icon + " " + world.name,
      String(levelSelect.options.length),
    ),
  );
levelSelect.addEventListener("change", () =>
  selectStartingWorld(Number(levelSelect.value)),
);
function handleJump() {
  jump();
  levelPicker.hidden = game.state !== "menu";
  skinPicker.hidden = game.state !== "menu";
  modePicker.hidden = game.state !== "menu";
  epochPicker.hidden = game.state !== "menu" || modeSelect.value !== "story";
  menuButton.hidden = game.state === "menu";
}

window.addEventListener("keydown", (e) => {
  if (e.target instanceof HTMLSelectElement) return;
  if (["Space", "ArrowUp"].includes(e.code)) {
    e.preventDefault();
    if (!e.repeat) handleJump();
  }
});

canvas.addEventListener("pointerdown", handleJump);

document
  .querySelector<HTMLButtonElement>("#jump")!
  .addEventListener("click", handleJump);

requestAnimationFrame(frame);

const soundButton = document.querySelector<HTMLButtonElement>("#sound")!;
soundButton.addEventListener("click", () => {
  const enabled = audio.toggle();
  soundButton.setAttribute("aria-pressed", String(enabled));
  soundButton.textContent = enabled ? "♫" : "♩";
  soundButton.setAttribute(
    "aria-label",
    enabled ? "Выключить звук" : "Включить звук",
  );
});
