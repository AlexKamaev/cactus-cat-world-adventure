import Phaser from "phaser";
import { MULTI_PALETTE } from "./world-palette";
import { dayCycle } from "./day-cycle";
import { civilization } from "./civilization";
import { RIVER_VIVID_GLSL } from "./river-vivid";
import { game } from "./state";

export const REED_PIPELINE = "RiverReeds";
export const REED_BRIGHT_PIPELINE = "RiverReedsBright";
export class RiverReedPipeline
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
vec4 pose(vec2 uv){
  vec3 data=outTint.bgr;
  vec2 dx=vec2(data.b>0.5?-15.0/16.0:1.0/16.0,0.0), dy=vec2(0.0,1.0/24.0);
  return mix(mix(readColor(uv),readColor(uv+dx),data.r),
    mix(readColor(uv+dy),readColor(uv+dx+dy),data.r),data.g);
}
void main(){gl_FragColor=palette(${vivid ? "riverAccent(" : ""}mix(pose(outTexCoord),pose(outTexCoord+vec2(0.0,0.5)),uDark)${vivid ? ")" : ""}*outTint.a);}
`,
    });
  }
  onPreRender() {
    const dark = dayCycle.sample(game.elapsed).dark;
    this.set1f("uDark", dark);
    if (this.vivid)
      this.set1f("uVivid", civilization.enabled ? 0 : (1 - dark) * 0.65);
    this.set1f(
      "uSaturation",
      civilization.enabled ? civilization.current.saturation : 1,
    );
  }
}
