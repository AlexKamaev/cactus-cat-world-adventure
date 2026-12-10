import { shade } from "./graphics";
/** Selective classic-mode accents; history keeps the original source palette. */
export const RIVER_VIVID_GLSL = `
uniform float uVivid;
vec4 riverAccent(vec4 color) {
  if (uVivid > 0.0) {
    float gray=dot(color.rgb,vec3(0.213,0.715,0.072));
    vec3 vivid=mix(vec3(gray),color.rgb,1.12)*1.055;
    vivid+=vec3(0.012,0.009,0.0)*color.a;
    color.rgb=mix(color.rgb,clamp(vivid,vec3(0.0),vec3(color.a)),uVivid);
  }
  return color;
}
`;
export function riverWaterColors(dark: number, story: boolean) {
  return {
    water: shade(story ? "#49a9c9" : "#32b5d5", "#294d77", dark),
    wave: shade(story ? "#b1e6ec" : "#c4f2ed", "#7798b8", dark),
  };
}
