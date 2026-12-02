import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const logoImage = await fs.readFile(path.resolve(root, "../public/fitvidapro-logo-final.png"));
const res = path.resolve(root, "android/app/src/main/res");
const background = "#071A2B";

async function makeLegacy(size, file) {
  const logoSize = Math.round(size * 0.76);
  const logo = await sharp(logoImage).resize(logoSize, logoSize, { fit: "contain" }).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite([{ input: logo, gravity: "center" }])
    .png().toFile(file);
}

async function makeForeground(size, file) {
  const logoSize = Math.round(size * 0.68);
  const logo = await sharp(logoImage).resize(logoSize, logoSize, { fit: "contain" }).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: logo, gravity: "center" }])
    .png().toFile(file);
}

const legacy = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
const adaptive = { mdpi: 108, hdpi: 162, xhdpi: 216, xxhdpi: 324, xxxhdpi: 432 };

for (const [density, size] of Object.entries(legacy)) {
  const dir = path.join(res, `mipmap-${density}`);
  await fs.mkdir(dir, { recursive: true });
  await makeLegacy(size, path.join(dir, "ic_launcher.png"));
  await makeLegacy(size, path.join(dir, "ic_launcher_round.png"));
}

for (const [density, size] of Object.entries(adaptive)) {
  const dir = path.join(res, `mipmap-${density}`);
  await fs.mkdir(dir, { recursive: true });
  await makeForeground(size, path.join(dir, "ic_launcher_foreground.png"));
}

const anydpi = path.join(res, "mipmap-anydpi-v26");
await fs.mkdir(anydpi, { recursive: true });
const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
`;
await fs.writeFile(path.join(anydpi, "ic_launcher.xml"), adaptiveXml);
await fs.writeFile(path.join(anydpi, "ic_launcher_round.xml"), adaptiveXml);

const values = path.join(res, "values");
await fs.mkdir(values, { recursive: true });
await fs.writeFile(path.join(values, "ic_launcher_background.xml"), `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">${background}</color>
</resources>
`);
console.log("Ícones Android do FitVidaPro atualizados com a logomarca oficial.");
