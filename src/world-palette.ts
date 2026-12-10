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
vec4 tint=vec4(outTint.bgr*outTint.a,outTint.a);
vec4 color=outTintEffect==2.0?tint:texture*tint;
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
    // Red encodes signed sway, green the root's source coordinate. Move four
    // vertices instead of painting five sway poses or sampling four tree images.
    super({
      game: runtime,
      vertShader: `
precision mediump float;
uniform mat4 uProjectionMatrix;
attribute vec2 inPosition;
attribute vec2 inTexCoord;
attribute float inTexId;
attribute float inTintEffect;
attribute vec4 inTint;
varying vec2 outTexCoord;
varying float outTexId;
varying float outTintEffect;
varying vec4 outTint;
void main(){
  float sway=(inTint.b*255.0-128.0)/127.0*3.0;
  vec2 position=inPosition;
  position.x+=(inTint.g-inTexCoord.y*2.0)*sway;
  gl_Position=uProjectionMatrix*vec4(position,1.0,1.0);
  outTexCoord=inTexCoord;outTexId=inTexId;outTint=inTint;outTintEffect=inTintEffect;
}`,
      fragShader:
        common +
        `
uniform float uDark;
vec4 readColor(vec2 outTexCoord){vec4 texture;%forloop% return texture;}
void main(){
vec2 uv=outTexCoord;
vec4 day=readColor(uv);
vec4 night=readColor(uv+vec2(0.0,0.5));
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
