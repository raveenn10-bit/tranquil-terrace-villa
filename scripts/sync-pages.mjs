// Copies public/ pages into lib/pages-content.ts, which is what the site actually serves.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const target = path.join(root, "lib", "pages-content.ts");
const source = fs.readFileSync(target, "utf8");
const marker = "export const pages: Record<string, string> = ";
const start = source.indexOf(marker) + marker.length;
const end = source.indexOf("\n};", start) + 3;
const names = Object.keys(JSON.parse(source.slice(start, end - 1)));
const pages = Object.fromEntries(
  names.map((name) => [name, fs.readFileSync(path.join(root, "public", name), "utf8")])
);
fs.writeFileSync(target, `${source.slice(0, start)}${JSON.stringify(pages, null, 2)};${source.slice(end)}`);
console.log(`Synced ${names.length} pages.`);
