import { audio } from "./audio";
import "./style.css";
import { jump, frame } from "./game";
import { canvas } from "./graphics";

window.addEventListener("keydown", (e) => {
  if (["Space", "ArrowUp"].includes(e.code)) {
    e.preventDefault();
    if (!e.repeat) jump();
  }
});

canvas.addEventListener("pointerdown", jump);

document
  .querySelector<HTMLButtonElement>("#jump")!
  .addEventListener("click", jump);

requestAnimationFrame(frame);

const soundButton = document.querySelector<HTMLButtonElement>("#sound")!;
soundButton.addEventListener("click", () => {
  const enabled = audio.toggle();
  soundButton.setAttribute("aria-pressed", String(enabled));
  soundButton.textContent = enabled ? "♫ Звук: вкл." : "♫ Звук: выкл.";
});
