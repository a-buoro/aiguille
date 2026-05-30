import { mkdir } from "node:fs/promises";
import path from "node:path";

import sharp from "sharp";

/**
 * Generates the favicon, app icons, PWA manifest icons and the Open Graph
 * share image from the soccer-ball source, composited on the brand green.
 *
 *   npx tsx scripts/generate-brand-assets.ts
 */
const ROOT = process.cwd();
const BALL = path.join(ROOT, "public/images/soccer-ball.png");
const GREEN = "#1b3022";
const APP_DIR = path.join(ROOT, "app");
const PUBLIC_DIR = path.join(ROOT, "public");

async function ballOnGreen(size: number, ballRatio: number, rounded: boolean) {
  const ballSize = Math.round(size * ballRatio);
  const offset = Math.round((size - ballSize) / 2);
  const ball = await sharp(BALL)
    .resize(ballSize, ballSize, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toBuffer();

  const radius = rounded ? Math.round(size * 0.22) : 0;
  const bg = rounded
    ? Buffer.from(
        `<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}" ry="${radius}" fill="${GREEN}"/></svg>`,
      )
    : null;

  const base = bg
    ? sharp(bg)
    : sharp({
        create: {
          width: size,
          height: size,
          channels: 4,
          background: GREEN,
        },
      });

  return base
    .composite([{ input: ball, top: offset, left: offset }])
    .png()
    .toBuffer();
}

async function writeOgImage() {
  const W = 1200;
  const H = 630;
  const ballSize = 360;
  const ball = await sharp(BALL)
    .resize(ballSize, ballSize, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toBuffer();

  const overlay = Buffer.from(`
    <svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#23362a"/>
          <stop offset="100%" stop-color="#121c16"/>
        </linearGradient>
      </defs>
      <rect width="${W}" height="${H}" fill="url(#bg)"/>
      <text x="84" y="300" font-family="Georgia, 'Times New Roman', serif" font-size="110" font-weight="700" fill="#f5f2e8">L'Aiguille</text>
      <text x="88" y="372" font-family="Georgia, serif" font-size="34" font-style="italic" fill="#8f9b7e">The greatest victories, forever.</text>
      <text x="88" y="430" font-family="Arial, Helvetica, sans-serif" font-size="24" letter-spacing="4" fill="rgba(245,242,232,0.55)">SPORTING MEMORIES</text>
    </svg>
  `);

  await sharp(overlay)
    .composite([{ input: ball, top: Math.round((H - ballSize) / 2), left: W - ballSize - 90 }])
    .png()
    .toFile(path.join(PUBLIC_DIR, "og-image.png"));
}

async function main() {
  await mkdir(APP_DIR, { recursive: true });

  // Browser favicon (Next.js serves app/icon.png at /icon).
  await sharp(await ballOnGreen(512, 0.82, true)).toFile(path.join(APP_DIR, "icon.png"));

  // Apple touch icon (no transparency, slight padding).
  await sharp(await ballOnGreen(180, 0.78, false)).toFile(path.join(APP_DIR, "apple-icon.png"));

  // PWA / maskable manifest icons (full-bleed bg, safe-zone padding).
  await sharp(await ballOnGreen(192, 0.66, false)).toFile(path.join(PUBLIC_DIR, "icon-192.png"));
  await sharp(await ballOnGreen(512, 0.66, false)).toFile(path.join(PUBLIC_DIR, "icon-512.png"));

  await writeOgImage();

  console.log("Generated app/icon.png, app/apple-icon.png, public/icon-192.png, public/icon-512.png, public/og-image.png");
}

main().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
