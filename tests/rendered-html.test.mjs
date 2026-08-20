import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const readProjectFile = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("keeps the public landing page before authentication", async () => {
  const [onboarding, styles] = await Promise.all([
    readProjectFile("app/OnboardingFlow.tsx"),
    readProjectFile("app/globals.css"),
  ]);

  assert.match(onboarding, /publicStage === "landing"/);
  assert.match(onboarding, /Consistência vence/);
  assert.match(onboarding, /0–29 min/);
  assert.match(onboarding, /90\+ min/);
  assert.match(onboarding, /70 · 20 · 10%/);
  assert.match(onboarding, /Curioso testa grátis/);
  assert.match(styles, /\.landing-page/);
  assert.match(styles, /\.registration-layout \.auth-visual > img \{ object-fit: contain; object-position: center;/);
});

test("generates the production Pix BR Code without a demo fallback", async () => {
  const [route, pix] = await Promise.all([
    readProjectFile("app/api/pix/route.ts"),
    readProjectFile("lib/pix.ts"),
  ]);

  assert.match(route, /grodriguessegalla@gmail\.com/);
  assert.match(route, /amount: 50/);
  assert.match(route, /configured: true/);
  assert.doesNotMatch(route, /DEMO|demonstração|PIX_COPY_PASTE/i);
  assert.match(pix, /br\.gov\.bcb\.pix/);
  assert.match(pix, /tlv\("53", "986"\)/);
  assert.match(pix, /tlv\("58", "BR"\)/);
  assert.match(pix, /0x1021/);
  assert.match(pix, /0xffff/);
});
