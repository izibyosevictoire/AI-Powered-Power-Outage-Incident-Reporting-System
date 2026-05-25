import { createCanvas, loadImage } from "canvas";
import { writeFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const brandDir = join(__dirname, "..", "public", "brand");
const refPath = join(brandDir, "eucl-reference.png");

const img = await loadImage(refPath);
const w = img.width;
const h = img.height;
console.log("Reference size:", w, "x", h);

function crop(sx, sy, sw, sh, outName) {
  const canvas = createCanvas(sw, sh);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  const out = join(brandDir, outName);
  writeFileSync(out, canvas.toBuffer("image/png"));
  console.log("Wrote", outName, sw, "x", sh);
}

// Header logo band (EUCL mark + wordmark)
crop(Math.round(w * 0.22), Math.round(h * 0.02), Math.round(w * 0.56), Math.round(h * 0.11), "eucl-logo.png");
// Digital stamp + signature label (bottom-right)
crop(Math.round(w * 0.34), Math.round(h * 0.79), Math.round(w * 0.52), Math.round(h * 0.13), "eucl-stamp.png");
