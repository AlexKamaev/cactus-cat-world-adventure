import Phaser from "phaser";
import { civilization } from "./civilization";
import { game } from "./state";
import { dayCycle } from "./day-cycle";

export const WORLD_PIPELINE = "WorldPalette",
  FOREST_PIPELINE = "ForestPalette";
const common = `
precision mediump float;
uniform sampler2D uMainSampler[%count%];
uniform float uSaturation;
varying vec2 outTexCoord;
varying float outTexId;
varying float outTintEffect;
varying vec4 outTint;
vec4 palette(vec4 color) {
  float gray=dot(color.rgb,vec3(0.213,0.715,0.072));
  return vec4(clamp(mix(vec3(gray),color.rgb,uSaturation),vec3(0.0),vec3(color.a)),color.a);
}
`;
export const SINGLE_PALETTE = common.replace(
  "uMainSampler[%count%]",
  "uMainSampler",
);
export const MULTI_PALETTE = common;
export class WorldPalette
  extends Phaser.Renderer.WebGL.Pipelines.MultiPipeline
{
  constructor(runtime: Phaser.Game) {
    super({
      game: runtime,
      fragShader:
        common +
        `
void main(){vec4 texture;%forloop%
vec4 color=texture*vec4(outTint.bgr*outTint.a,outTint.a);
gl_FragColor=palette(color);}`,
    });
  }
  onPreRender() {
    this.set1f(
      "uSaturation",
      civilization.enabled && game.state !== "epilogue"
        ? civilization.current.saturation
        : 1,
    );
  }
}
export class ForestPalette
  extends Phaser.Renderer.WebGL.Pipelines.MultiPipeline
{
  constructor(runtime: Phaser.Game) {
    // Each immutable source has five sway poses in a row, day above night.
    // Sway is encoded in each quad's red tint byte, keeping trees in one batch.
    super({
      game: runtime,
      fragShader:
        common +
        `
uniform float uDark;
vec4 readColor(vec2 outTexCoord){vec4 texture;%forloop% return texture;}
void main(){
vec2 uv=outTexCoord;
float blend=outTint.b;
vec4 day=mix(readColor(uv),readColor(uv+vec2(0.2,0.0)),blend);
vec4 night=mix(readColor(uv+vec2(0.0,0.5)),readColor(uv+vec2(0.2,0.5)),blend);
gl_FragColor=palette(mix(day,night,uDark)*outTint.a);
}`,
    });
  }
  onPreRender() {
    this.set1f(
      "uSaturation",
      civilization.enabled ? civilization.current.saturation : 1,
    );
    // World module provides light through each render frame's registry.
    this.set1f("uDark", dayCycle.sample(game.elapsed).dark);
  }
}
