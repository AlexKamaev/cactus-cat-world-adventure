import { city } from "./city";
import { beachLife } from "./beach-life";
import { wind } from "./wind";
import { riverLife } from "./river-life";
import { volcanoLife } from "./volcano-life";
import { volcanoForeground } from "./volcano";
import type { ActorFrame } from "./types";
import { mod, c, shade, tri, ellipse, line, circle } from "./graphics";
import { W, G } from "./config";

export const backgroundLife = (() => {
  function desertWildlife(dark: number, time: number, travel: number) {
    // Decorative animals are drawn independently of obstacles and collectibles.
    {
      // One bird crosses the sky, followed by a long gap outside the viewport.
      const x = mod(W + 160 - time * 80, 2800) - 80,
        birdY = 145;
      const flap = 10 + Math.sin(time * 2.4) * 7,
        scale = 0.8;
      c.save();
      c.translate(x, birdY);
      c.scale(scale, scale);
      c.globalAlpha = 0.8;
      const feather = shade("#665248", "#393440", dark);
      tri(7, 0, 27, 4, 8, 5, feather);
      ellipse(1, 1, 12, 5, feather);
      c.fillStyle = feather;
      c.beginPath();
      c.moveTo(-3, 0);
      c.quadraticCurveTo(5, -flap, 20, -flap - 5);
      c.lineTo(26, -flap - 3);
      c.lineTo(20, -flap);
      c.lineTo(24, -flap + 2);
      c.lineTo(18, -flap + 2);
      c.lineTo(20, -flap + 5);
      c.lineTo(14, -flap + 4);
      c.quadraticCurveTo(5, 5, -3, 3);
      c.closePath();
      c.fill();
      line(-7, 0, -12, -7, 4, shade("#c79c85", "#8d7771", dark));
      circle(-14, -8, 3, shade("#d8ab8f", "#9c8076", dark));
      tri(-16, -9, -21, -6, -16, -6, shade("#d7b36f", "#a28b68", dark));
      ellipse(-8, -1, 3, 4, shade("#d6c6ac", "#908780", dark));
      circle(-15, -9, 0.7, "#28232a");
      c.restore();
    }
    {
      const direction = -1,
        x = mod(1400 - time * 160, 3200) - 80;
      const stride = Math.sin(time * 19) * 3;
      const skin = shade("#798354", "#65674e", dark),
        leg = shade("#626b43", "#555540", dark);
      c.save();
      c.translate(x, G + 30);
      c.scale(direction * 0.8, 0.8);
      c.globalAlpha = 0.85;
      c.fillStyle = skin;
      c.beginPath();
      c.moveTo(-5, -2);
      c.quadraticCurveTo(-19, -7, -34, Math.sin(time * 9) * 3);
      c.quadraticCurveTo(-19, -1, -5, 3);
      c.closePath();
      c.fill();
      for (const side of [-1, 1]) {
        line(-4, -side, -8 + stride * side, side * 6, 1.8, leg);
        line(
          -8 + stride * side,
          side * 6,
          -4 + stride * side,
          side * 8,
          1.4,
          leg,
        );
        line(5, -side, 9 - stride * side, side * 5, 1.8, leg);
        line(
          9 - stride * side,
          side * 5,
          13 - stride * side,
          side * 7,
          1.4,
          leg,
        );
      }
      ellipse(0, 0, 10, 3.6, skin);
      ellipse(12, -1, 5.5, 3, skin);
      line(-5, -1, 7, -1, 1, shade("#a5aa78", "#898970", dark));
      circle(14, -2, 0.8, "#282c23");
      c.restore();
    }
    {
      // A separate, longer route leaves long gaps between background scorpions.
      const x = mod(3000 - time * 130, 4200) - 80,
        stride = Math.sin(time * 15) * 2;
      const shell = shade("#8b6748", "#a58a78", dark),
        leg = shade("#76563d", "#8f7568", dark);
      c.save();
      c.translate(x, G + 56);
      c.scale(-0.8, 0.8);
      c.globalAlpha = 0.85;
      for (const side of [-1, 1])
        for (let j = 0; j < 3; j++) {
          line(
            -5 + j * 5,
            side * 2,
            -8 + j * 5 + stride * side,
            side * 7,
            1.4,
            leg,
          );
          line(
            -8 + j * 5 + stride * side,
            side * 7,
            -4 + j * 5 + stride * side,
            side * 9,
            1.3,
            leg,
          );
        }
      c.strokeStyle = shell;
      c.lineWidth = 3;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(-6, -1);
      c.bezierCurveTo(-24, -5, -19, -23, -9, -17);
      c.quadraticCurveTo(-5, -15, -7, -11);
      c.stroke();
      tri(-8, -12, -4, -8, -8, -8, leg);
      ellipse(0, 0, 9, 4.5, shell);
      circle(8, 0, 3, shell);
      for (const side of [-1, 1]) {
        line(7, side * 2, 14, side * 8, 2, shell);
        line(14, side * 8, 19, side * 7, 2, shell);
        line(19, side * 7, 22, side * 4, 1.7, shell);
        line(19, side * 7, 23, side * 8, 1.7, shell);
      }
      line(-3, -3, -3, 3, 1, leg);
      line(1, -3, 1, 3, 1, leg);
      c.restore();
    }
  }

  function desertDetails(dark: number, time: number, travel: number) {
    {
      const x = mod(2300 - wind.current.windTime * 150, 4400) - 60,
        radius = 11;
      c.save();
      c.translate(
        x,
        G + 13 - Math.abs(Math.sin(time * 5)) * (3 + wind.current.gust),
      );
      c.rotate(-wind.current.windTime * 3.5);
      c.strokeStyle = shade("#9c784d", "#a28c80", dark);
      c.lineWidth = 1;
      c.globalAlpha = 0.75;
      for (let i = 0; i < 6; i++) {
        c.rotate(Math.PI / 3);
        c.beginPath();
        c.ellipse(0, 0, radius, 5 + (i % 2) * 2, 0, 0, Math.PI * 2);
        c.stroke();
        c.beginPath();
        c.moveTo(-radius + 1, -2);
        c.lineTo(2, 3);
        c.lineTo(radius + 2, -3);
        c.stroke();
      }
      c.restore();
    }
    {
      const x = mod(3300 - time * 110, 6100) - 80;
      c.save();
      c.translate(x, G + 42);
      c.scale(-0.85, 0.85);
      c.globalAlpha = 0.85;
      const body = shade("#7a784c", "#a09277", dark),
        stripe = shade("#b6a471", "#c3b38e", dark);
      c.beginPath();
      for (let i = 0; i <= 24; i++) {
        const px = -34 + i * 2,
          py = Math.sin(time * 6 - i * 0.44) * 3;
        i ? c.lineTo(px, py) : c.moveTo(px, py);
      }
      c.strokeStyle = body;
      c.lineWidth = 4;
      c.lineCap = "round";
      c.stroke();
      c.strokeStyle = stripe;
      c.lineWidth = 1;
      c.stroke();
      const headY = Math.sin(time * 6 - 24 * 0.44) * 3;
      ellipse(16, headY, 4.7, 2.8, body);
      circle(18, headY - 1, 0.7, "#252b22");
      if (Math.sin(time * 3) > 0.8) {
        line(20, headY, 25, headY, 1, "#b27765");
        line(25, headY, 27, headY - 1, 1, "#b27765");
      }
      c.restore();
    }
  }

  function snowWildlife(dark: number, time: number, travel: number) {
    const white = shade("#f8fbff", "#b5c7e2", dark),
      shadow = shade("#a4b8cc", "#7385a4", dark);
    {
      const x = mod(1900 - time * 150, 4800) - 80,
        hop = Math.abs(Math.sin(time * 7)) * 5;
      c.save();
      c.translate(x, G + 15 - hop);
      c.scale(-1.35, 1.35);
      circle(-10, 1, 3.5, white);
      ellipse(0, 0, 10, 6, white);
      ellipse(10, -4, 5, 4, white);
      line(8, -6, 7, -16, 3, white);
      line(12, -6, 14, -15, 3, white);
      line(8, -8, 7, -13, 1, shadow);
      line(2, 4, 8 + hop * 0.5, 6, 2, shadow);
      circle(12, -5, 0.8, "#34445b");
      c.restore();
    }
    {
      const x = mod(3900 - time * 95, 5600) - 90,
        stride = Math.sin(time * 14) * 3;
      c.save();
      c.translate(x, G + 31);
      c.scale(-1.4, 1.4);
      const fur = shade("#c58355", "#ac7d78", dark),
        leg = shade("#604c4c", "#46445b", dark);
      c.strokeStyle = fur;
      c.lineWidth = 8;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(-6, 0);
      c.quadraticCurveTo(-16, -7, -24, -3);
      c.stroke();
      line(-23, -3, -27, -1, 5, white);
      for (const sign of [-1, 1]) {
        line(-5, 2, -6 + stride * sign, 8, 2, leg);
        line(6, 2, 9 - stride * sign, 8, 2, leg);
      }
      ellipse(0, 0, 11, 5, fur);
      circle(12, -3, 5, fur);
      tri(8, -6, 8, -12, 13, -7, fur);
      tri(13, -7, 17, -12, 17, -3, fur);
      tri(13, -2, 22, 0, 13, 3, white);
      circle(21, 0, 1, leg);
      circle(14, -4, 0.8, leg);
      c.restore();
    }
    {
      const x = mod(2800 - time * 65, 5200) - 70,
        flap = 7 + Math.sin(time * 2.8) * 6;
      c.save();
      c.translate(x, 143);
      c.scale(0.8, 0.8);
      tri(5, 0, 18, 3, 6, 4, shadow);
      ellipse(0, 1, 8, 4, white);
      circle(-9, -3, 4.6, white);
      c.fillStyle = shadow;
      c.beginPath();
      c.moveTo(-3, 0);
      c.quadraticCurveTo(5, -flap, 18, -flap - 4);
      c.lineTo(23, -flap);
      c.lineTo(16, -flap + 2);
      c.lineTo(20, -flap + 4);
      c.quadraticCurveTo(7, 5, -3, 3);
      c.fill();
      circle(-11, -4, 1, "#34445b");
      tri(-13, -3, -17, -1, -13, 0, "#ac9779");
      c.restore();
    }
  }

  const scenes: Record<
    number,
    Array<(dark: number, time: number, travel: number) => void>
  > = {
    0: [desertWildlife, desertDetails],
    1: [snowWildlife],
    3: [riverLife],
    4: [volcanoLife],
    5: [beachLife],
  };
  function draw({ world, dark, time, distance }: ActorFrame) {
    const scene = scenes[world];
    if (!scene) return;
    for (const render of scene) render(dark, time, distance);
  }
  function drawForeground(
    { world, dark, time, distance, phase = 0 }: ActorFrame,
    traffic = true,
  ) {
    if (world === 2) {
      if (traffic) city.foreground(dark, time, distance);
      city.rats(dark, time);
    }
    if (world === 4) volcanoForeground(dark, time, distance, phase);
  }
  return { draw, drawForeground };
})();
