import Phaser from "phaser";
import { MULTI_PALETTE } from "./world-palette";
import { civilization } from "./civilization";
import { dayCycle } from "./day-cycle";
import { game } from "./state";

export const RIVER_LIGHT_PIPELINE = "RiverLight";

/** Immutable day/night atlases, both halves sampled in the same batch. */
export class RiverLightPipeline
  extends Phaser.Renderer.WebGL.Pipelines.MultiPipeline
{
  constructor(runtime: Phaser.Game) {
    super({
      game: runtime,
      fragShader:
        MULTI_PALETTE +
        `
uniform float uDark;
vec4 readColor(vec2 outTexCoord){vec4 texture;%forloop% return texture;}
void main(){
  vec4 color=mix(readColor(outTexCoord),readColor(outTexCoord+vec2(0.0,0.5)),uDark);
  gl_FragColor=palette(color*vec4(outTint.bgr*outTint.a,outTint.a));
}`,
    });
  }
  onPreRender() {
    this.set1f("uDark", dayCycle.sample(game.elapsed).dark);
    this.set1f(
      "uSaturation",
      civilization.enabled ? civilization.current.saturation : 1,
    );
  }
}
