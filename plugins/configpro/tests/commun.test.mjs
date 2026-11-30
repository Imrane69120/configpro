import assert from "node:assert/strict";
import { mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { test } from "node:test";
import { estLance } from "../hooks/commun.mjs";

test("estLance reconnaît un hook lancé par un lien symbolique", () => {
  const d = mkdtempSync(join(tmpdir(), "configpro-lien-"));
  const vrai = join(d, "hook.mjs");
  const lien = join(d, "lien.mjs");
  writeFileSync(vrai, "");
  try {
    symlinkSync(vrai, lien);
  } catch {
    return; // Windows sans droit de créer un lien : rien à vérifier
  }
  const avant = process.argv[1];
  try {
    process.argv[1] = lien;
    assert.equal(estLance(pathToFileURL(vrai).href), true);
    process.argv[1] = join(d, "autre.mjs");
    assert.equal(estLance(pathToFileURL(vrai).href), false);
  } finally {
    process.argv[1] = avant;
  }
});
