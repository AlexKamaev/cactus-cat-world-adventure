import Phaser from "phaser";
import { SINGLE_PALETTE } from "./world-palette";
import { civilization } from "./civilization";
import { dayCycle } from "./day-cycle";
import { game } from "./state";
import { weather } from "./weather";
import { riverWaterColors } from "./river-vivid";
import { sampleRiverWater } from "./river-water";

export const SKY_PIPELINE = "RiverSky",
  WATER_PIPELINE = "RiverWater",
  HAZE_PIPELINE = "RiverHaze";

function rgb(color: string) {
  return color.startsWith("rgb")
    ? color
        .match(/\d+/g)!
        .slice(0, 3)
        .map((v) => Number(v) / 255)
    : [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255);
}

abstract class RiverPipeline
  extends Phaser.Renderer.WebGL.Pipelines.SinglePipeline
{
  constructor(runtime: Phaser.Game, shader: string) {
    super({ game: runtime, fragShader: SINGLE_PALETTE + shader });
  }
  protected color(name: string, color: string) {
    const values = rgb(color);
    this.set3f(name, values[0], values[1], values[2]);
  }
  protected saturation() {
    this.set1f(
      "uSaturation",
      civilization.enabled ? civilization.current.saturation : 1,
    );
  }
}

export class RiverSkyPipeline extends RiverPipeline {
  constructor(runtime: Phaser.Game) {
    super(
      runtime,
      `
uniform vec3 uTop, uBottom;
void main(){
  float t=clamp(outTexCoord.y*480.0/380.0,0.0,1.0);
  gl_FragColor=palette(vec4(mix(uTop,uBottom,t),1.0));
}`,
    );
  }
  onPreRender() {
    this.saturation();
    const light = dayCycle.sample(game.elapsed);
    this.color("uTop", light.top);
    this.color("uBottom", light.bottom);
  }
}

export class RiverWaterPipeline extends RiverPipeline {
  constructor(runtime: Phaser.Game) {
    super(
      runtime,
      `
uniform vec3 uWater, uWave;
uniform float uPhase, uAmplitude;
void main(){
  vec2 p=vec2(outTexCoord.x*960.0,358.0+outTexCoord.y*122.0);
  float coverage=0.0;
  float left=floor((p.x+20.0)/16.0)*16.0-20.0;
  float blend=(p.x-left)/16.0;
  for(int lane=0;lane<3;lane++){
    float base=404.0+float(lane)*26.0;
    float a=sin(left/65.0+uPhase+float(lane));
    float b=sin((left+16.0)/65.0+uPhase+float(lane));
    float y=base+mix(a,b,blend)*uAmplitude;
    coverage=max(coverage,clamp(1.0-abs(p.y-y),0.0,1.0));
  }
  gl_FragColor=palette(vec4(mix(uWater,uWave,coverage*0.22),1.0));
}`,
    );
  }
  onPreRender() {
    this.saturation();
    const dark = dayCycle.sample(game.elapsed).dark;
    const frame = sampleRiverWater(
      game.clock,
      game.distance,
      weather.sample(game.speed, game.clock, game.distance),
    );
    const colors = riverWaterColors(dark, civilization.enabled);
    this.color("uWater", colors.water);
    this.color("uWave", colors.wave);
    this.set1f("uPhase", frame.phase);
    this.set1f("uAmplitude", frame.amplitude);
  }
}

export class RiverHazePipeline extends RiverPipeline {
  constructor(runtime: Phaser.Game) {
    super(
      runtime,
      `
uniform vec3 uTop, uMiddle, uBottom, uVeil;
uniform float uGust, uBoost;
void main(){
  float y=outTexCoord.y;
  vec4 a=vec4(uTop*(28.0/255.0),28.0/255.0);
  vec4 b=vec4(uMiddle*(51.0/255.0),51.0/255.0);
  vec4 c=vec4(uBottom*(34.0/255.0),34.0/255.0);
  vec4 color=(y<0.7?mix(a,b,y/0.7):mix(b,c,(y-0.7)/0.3))*min(1.0,uGust);
  float veil=0.32*uBoost;
  color=vec4(uVeil*veil,veil)+color*(1.0-veil);
  gl_FragColor=palette(color);
}`,
    );
  }
  onPreRender() {
    this.saturation();
    const colors = weather.rainColors(dayCycle.sample(game.elapsed).dark);
    const frame = weather.sample(game.speed, game.clock, game.distance);
    this.color("uTop", colors.haze[0]);
    this.color("uMiddle", colors.haze[1]);
    this.color("uBottom", colors.haze[2]);
    this.color("uVeil", colors.veil);
    this.set1f("uGust", frame.gust);
    this.set1f("uBoost", frame.boost);
  }
}
