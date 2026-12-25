export type CharacterPack = "quaternius" | "mint";
export type CharacterGender = "woman" | "man";

type RGB = [number, number, number];

function readColor(hex: string): RGB {
  if (!/^#[\da-f]{6}$/i.test(hex)) throw new RangeError(`Invalid character color: ${hex}`);
  return [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ];
}

function hueAndSaturation(r: number, g: number, b: number): [number, number, number] {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const maximum = Math.max(red, green, blue);
  const minimum = Math.min(red, green, blue);
  const difference = maximum - minimum;
  let hue = 0;

  if (difference > 0) {
    if (maximum === red) hue = ((green - blue) / difference) % 6;
    else if (maximum === green) hue = (blue - red) / difference + 2;
    else hue = (red - green) / difference + 4;
    hue = (hue / 6 + 1) % 1;
  }

  return [hue, maximum === 0 ? 0 : difference / maximum, maximum];
}

function tintPixel(source: RGB, target: RGB): RGB {
  const luminance = (source[0] * 0.2126 + source[1] * 0.7152 + source[2] * 0.0722) / 255;
  const shade = Math.max(0.48, Math.min(1.18, 0.5 + luminance * 0.78));
  return target.map(channel => Math.round(channel * shade)) as RGB;
}

export function recolorCharacterAtlasPixels(
  source: Uint8ClampedArray,
  outfitColor: string,
  skinColor: string,
  pack: CharacterPack,
  gender: CharacterGender,
): Uint8ClampedArray {
  if (source.length % 4 !== 0) throw new RangeError("Character atlas pixels must be RGBA");
  const outfit = readColor(outfitColor);
  const skin = readColor(skinColor);
  const pixels = new Uint8ClampedArray(source);

  for (let index = 0; index < pixels.length; index += 4) {
    if (pixels[index + 3] === 0) continue;
    const red = pixels[index];
    const green = pixels[index + 1];
    const blue = pixels[index + 2];
    const [hue, saturation, value] = hueAndSaturation(red, green, blue);
    const isSkin = pack === "quaternius"
      ? hue >= 0.015 && hue <= 0.14 && saturation > 0.12 && value > 0.2
      : (hue <= 0.1 || hue >= 0.96) && saturation > 0.08 && value > 0.42;
    const isClothing = pack === "quaternius"
      ? saturation < 0.22 && value > 0.22
      : gender === "woman"
        ? hue >= 0.4 && hue <= 0.68 && saturation > 0.18 && value > 0.12
        : hue >= 0.12 && hue <= 0.44 && saturation > 0.12 && value > 0.12;
    const target = isSkin ? skin : isClothing ? outfit : undefined;
    if (!target) continue;

    const tinted = tintPixel([red, green, blue], target);
    pixels[index] = tinted[0];
    pixels[index + 1] = tinted[1];
    pixels[index + 2] = tinted[2];
  }

  return pixels;
}
