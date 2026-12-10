/** Native scenes require WebGL; artwork tools still use offscreen Canvas. */
export const webglRequested = true;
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
