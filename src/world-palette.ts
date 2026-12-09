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
  extends Phaser.Renderer.WebGL.Pipelines.SinglePipeline
{
  private blend = NaN;
  constructor(runtime: Phaser.Game) {
    // Each immutable source has five sway poses in a row, day above night.
    // All forest textures use one sampler per object and share these dimensions.
    super({
      game: runtime,
      fragShader:
        common.replace("uMainSampler[%count%]", "uMainSampler") +
        `
uniform float uBlend;
uniform float uDark;
void main(){
vec2 uv=outTexCoord;
vec4 day=mix(texture2D(uMainSampler,uv),texture2D(uMainSampler,uv+vec2(0.2,0.0)),uBlend);
vec4 night=mix(texture2D(uMainSampler,uv+vec2(0.0,0.5)),texture2D(uMainSampler,uv+vec2(0.2,0.5)),uBlend);
gl_FragColor=palette(mix(day,night,uDark)*vec4(outTint.bgr*outTint.a,outTint.a));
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
    this.blend = NaN;
  }
  onBind(object?: Phaser.GameObjects.GameObject) {
    if (!(object instanceof Phaser.GameObjects.Image)) return;
    const value: unknown =
      "swayBlend" in object.pipelineData ? object.pipelineData.swayBlend : 0;
    const blend = typeof value === "number" ? value : 0;
    if (blend !== this.blend) {
      this.flush();
      this.set1f("uBlend", blend);
      this.blend = blend;
    }
  }
}
