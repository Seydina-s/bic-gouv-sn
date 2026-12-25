// The app's icons, from two official sources:
// - apps/mobile/assets/brand/app-icon-mark.svg (owner, 25/12/2026): "BIC" over "GOUV",
//   letters retraced from the BIC-GOUV logo (brand/bic-gouv-logo.svg), above the
//   bands of icon-source.svg: iPhone and store icon, Android adaptive icon
//   (foreground, background, themed monochrome), web and console favicons;
// - apps/mobile/assets/brand/icon-source.svg (owner, 03/10/2026), the flag's three
//   bands and its star: native launch screen (the star alone) and notification icon,
//   too small for letters.
// Both are used as supplied, never redrawn here.
//   pnpm app:icons   regenerate them
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import {
  BRAND_MARK,
  STAR_CENTER,
  STAR_POINTS,
  STAR_WIDTH,
} from "../packages/ui/src/tokens/brand-mark";
import { NATIVE_STAR_SHARE } from "../apps/mobile/src/features/launch/native-splash";

const repo = fileURLToPath(new URL("..", import.meta.url));
const assets = join(repo, "apps/mobile/assets");

/** An SVG source: its drawing area and its content. */
interface Mark {
  viewBox: string;
  width: number;
  height: number;
  inner: string;
}

function readMark(file: string): Mark {
  const svg = readFileSync(join(assets, "brand", file), "utf8");
  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1] ?? "";
  const [, , width = 0, height = 0] = viewBox.trim().split(/\s+/).map(Number);
  const inner = svg.slice(svg.indexOf(">", svg.indexOf("<svg")) + 1, svg.lastIndexOf("</svg>"));
  return { viewBox, width, height, inner };
}

const bands = readMark("icon-source.svg");
const appMark = readMark("app-icon-mark.svg");
const source = bands.inner;

/** The app mark in one colour, its star cut out of the yellow band (themed icon). */
function appSilhouette(color: string): string {
  const star = /<polygon id="star"[^>]*\/>/.exec(appMark.inner)?.[0] ?? "";
  const cut = star.replace(/fill="[^"]*"/, 'fill="#000000"').replace('id="star"', "");
  const body = appMark.inner
    .replace(star, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/fill="#[0-9A-Fa-f]{6}"/g, `fill="${color}"`);
  // The star sits in the bands' group: cut it with a mask in the same coordinates.
  const group = /<g transform="([^"]+)">/.exec(body)?.[1] ?? "";
  const mask = `<mask id="star-cut" maskUnits="userSpaceOnUse"><rect x="-1e5" y="-1e5" width="2e5" height="2e5" fill="#FFFFFF"/><g transform="${group}">${cut}</g></mask>`;
  return `${mask}<g mask="url(#star-cut)">${body}</g>`;
}

/** The bands and the star as one shape, the star cut out (one-colour icons). */
function silhouettePath(): string {
  const rects = [...source.matchAll(/<rect[^>]*>/g)].map(([tag]) => {
    // A missing x or y is 0, as in SVG.
    const attr = (name: string) => new RegExp(`\\s${name}="([\\d.]+)"`).exec(tag)?.[1] ?? "0";
    const w = attr("width");
    return `M${attr("x")} ${attr("y")}h${w}v${attr("height")}h-${w}Z`;
  });
  const stars = [...source.matchAll(/<polygon[^>]*points="([^"]+)"/g)].map(([, points]) => {
    const numbers = (points ?? "").trim().split(/\s+/);
    const pairs = numbers.flatMap((x, i) => (i % 2 === 0 ? [`${x} ${numbers[i + 1] ?? ""}`] : []));
    return `M${pairs.join("L")}Z`;
  });
  return [...rects, ...stars].join("");
}

/**
 * `content`, drawn in `mark`'s area, `markHeight` tall and centred on a `size`
 * square, on `background` or none.
 */
function square(
  size: number,
  markHeight: number,
  content: string,
  background?: string,
  mark: Mark = bands,
): string {
  const markWidth = (markHeight * mark.width) / mark.height;
  const s = String(size);
  const x = String((size - markWidth) / 2);
  const y = String((size - markHeight) / 2);
  const w = String(markWidth);
  const h = String(markHeight);
  const fill =
    background === undefined ? "" : `<rect width="${s}" height="${s}" fill="${background}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">${fill}<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${mark.viewBox}">${content}</svg></svg>`;
}

const shape = (color: string) =>
  `<path d="${silhouettePath()}" fill="${color}" fill-rule="evenodd"/>`;

/** The app mark `markHeight` tall on a `size` square. */
const app = (size: number, markHeight: number, content = appMark.inner, background?: string) =>
  square(size, markHeight, content, background, appMark);

/**
 * Sizes, in pixels of a 1024 square unless said otherwise. iPhone: "GOUV" 560 px
 * wide, as validated by the owner on 25/12/2026. Android masks its adaptive icon to
 * a circle of about 61 % of the square (radius 313 px): measured on the letters'
 * and bands' boxes, the mark stays inside it up to 583 px tall; 575 leaves a margin.
 */
const APP_ICON = 733;
const IN_CIRCLE = 575;

/**
 * The phone's own launch screen shows the icon's star alone, centred, at the size
 * the launch animation starts from (native-splash.ts): the bands then grow out of it.
 */
function launchStar(): string {
  const size = 1024;
  const scale = (NATIVE_STAR_SHARE * size) / STAR_WIDTH;
  const at = `translate(${String(size / 2)} ${String(size / 2)}) scale(${String(scale)}) translate(${String(-STAR_CENTER.x)} ${String(-STAR_CENTER.y)})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${String(size)}" height="${String(size)}"><polygon points="${STAR_POINTS}" fill="${BRAND_MARK.green}" transform="${at}"/></svg>`;
}

const ICONS: { file: string; svg: string }[] = [
  // iPhone and stores: opaque, square, the phone rounds the corners.
  { file: "icon.png", svg: app(1024, APP_ICON, appMark.inner, "#FFFFFF") },
  { file: "android-icon-foreground.png", svg: app(1024, IN_CIRCLE) },
  { file: "android-icon-background.png", svg: square(1024, 0, "", "#FFFFFF") },
  { file: "android-icon-monochrome.png", svg: app(1024, IN_CIRCLE, appSilhouette("#000000")) },
  { file: "splash-icon.png", svg: launchStar() },
  // Android draws it in one colour: white on transparent, the star cut out.
  { file: "notification-icon.png", svg: square(96, 80, shape("#FFFFFF")) },
  { file: "favicon.png", svg: app(48, 44) },
];

async function main() {
  for (const { file, svg } of ICONS) {
    await sharp(Buffer.from(svg)).png().toFile(join(assets, file));
  }
  // The console's favicon stays a vector (Next.js serves app/icon.svg).
  writeFileSync(join(repo, "apps/admin/src/app/icon.svg"), `${app(64, 60)}\n`);
  process.stdout.write(`${String(ICONS.length + 1)} icons written\n`);
}

void main();
