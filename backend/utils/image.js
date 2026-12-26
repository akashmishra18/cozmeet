import sharp from "sharp";
import { check } from "./check.js";
export async function encode(file) {
  if (!file) return;
  try {
    const input = sharp(file.buffer, { limitInputPixels: 25000000 });
    const { format } = await input.metadata();
    if (
      ["jpeg", "png", "webp"].includes(format) &&
      file.mimetype === "image/" + format
    )
      return await input
        .rotate()
        .resize({
          width: 1800,
          height: 1800,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 84 })
        .toBuffer();
  } catch {}
  check(false, "Choose a valid JPEG, PNG or WebP under 25 megapixels.");
}
