import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

function read(rel) {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf-8");
}

test("visible editorial years are computed dynamically", () => {
  const year = read("src/lib/year.ts");
  assert.match(year, /export function useCurrentYear\(/);
  assert.match(year, /export function formatDynamicYear\(/);
  assert.match(year, /new Date\(\)\.getFullYear\(\)/);

  const nextConfig = read("next.config.ts");
  assert.match(nextConfig, /NEXT_PUBLIC_BUILD_YEAR/);

  const home = read("src/app/page.tsx");
  assert.match(home, /useCurrentYear\(\)/);
  assert.match(home, /formatDynamicYear\(/);
  assert.match(home, /`ZAMBIA STORE Collection \$\{year\}`/);
  assert.doesNotMatch(home, /Collection 2026/);

  const card = read("src/components/ProductCard.tsx");
  assert.match(card, /useCurrentYear\(\)/);
  assert.match(card, /`Édition \$\{year\}`/);
  assert.doesNotMatch(card, /Édition 2026/);

  const video = read("src/components/VideoDemoModal.tsx");
  assert.match(video, /useCurrentYear\(\)/);
  assert.match(video, /`Édition \$\{year\}/);
  assert.match(video, /ZAMBIA STORE • \$\{year\}/);
  assert.doesNotMatch(video, /Édition 2026|ZAMBIA STORE • 2026/);

  const sav = read("src/app/sav/page.tsx");
  assert.match(sav, /`ZMB-\$\{year\}-1042`/);
  assert.match(sav, /SAV-\$\{year\}-001/);

  const tracking = read("src/app/suivi/page.tsx");
  assert.match(tracking, /`ZMB-\$\{year\}-1042`/);

  const footer = read("src/components/Footer.tsx");
  assert.match(footer, /useCurrentYear\(\)/);
  assert.match(footer, /© \{year\} ZAMBIA STORE/);
  assert.doesNotMatch(footer, /new Date\(\)\.getFullYear\(\)/);

  const seed = read("src/lib/seed-data.ts");
  assert.match(seed, /heroBadgeFr: "Maison Textile Africaine \{year\}"/);
  assert.doesNotMatch(seed, /heroBadgeFr: "Maison Textile Africaine 2026"/);
});
