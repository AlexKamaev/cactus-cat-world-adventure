/** Opt-in trial, with Canvas fallback on devices without WebGL. */
export const webglRequested =
  new URLSearchParams(location.search).get("renderer") === "webgl";
function available() {
  if (!webglRequested) return false;
  try {
    const probe = document.createElement("canvas");
    const context = probe.getContext("webgl");
    if (!context) return false;
    context.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}
export const webglTrial = available();
