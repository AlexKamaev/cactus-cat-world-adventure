import { audio } from "./audio";
import "./style.css";
import { jump, frame, selectStartingWorld } from "./game";
import { canvas } from "./graphics";
import { game } from "./state";

const levelPicker = document.querySelector<HTMLLabelElement>("#level-picker")!;
const levelSelect =
  document.querySelector<HTMLSelectElement>("#starting-level")!;
levelSelect.addEventListener("change", () =>
  selectStartingWorld(Number(levelSelect.value)),
);
function handleJump() {
  jump();
  levelPicker.hidden = game.state !== "menu";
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
  soundButton.textContent = enabled ? "♫ Звук: вкл." : "♫ Звук: выкл.";
});
