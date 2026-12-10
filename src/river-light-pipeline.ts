import Phaser from "phaser";
import { MULTI_PALETTE } from "./world-palette";
import { civilization } from "./civilization";
import { dayCycle } from "./day-cycle";
import { RIVER_VIVID_GLSL } from "./river-vivid";
import { game } from "./state";

export const RIVER_LIGHT_PIPELINE = "RiverLight";
export const RIVER_BRIGHT_PIPELINE = "RiverBright";

/** Immutable day/night atlases, both halves sampled in the same batch. */
export class RiverLightPipeline
  extends Phaser.Renderer.WebGL.Pipelines.MultiPipeline
{
  constructor(
    runtime: Phaser.Game,
    private readonly vivid = false,
  ) {
    super({
      game: runtime,
      fragShader:
        MULTI_PALETTE +
        (vivid ? RIVER_VIVID_GLSL : "") +
        `
uniform float uDark;
vec4 readColor(vec2 outTexCoord){vec4 texture;%forloop% return texture;}
void main(){
  vec4 color=mix(readColor(outTexCoord),readColor(outTexCoord+vec2(0.0,0.5)),uDark);
  gl_FragColor=palette(${vivid ? "riverAccent(color)" : "color"}*vec4(outTint.bgr*outTint.a,outTint.a));
}`,
    });
  }
  onPreRender() {
    const dark = dayCycle.sample(game.elapsed).dark;
    this.set1f("uDark", dark);
    if (this.vivid) this.set1f("uVivid", !civilization.enabled ? 1 - dark : 0);
    this.set1f(
      "uSaturation",
      civilization.enabled ? civilization.current.saturation : 1,
    );
  }
}
