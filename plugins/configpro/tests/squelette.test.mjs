import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { RACINE } from "./aide.mjs";

const lireJson = (p) => JSON.parse(readFileSync(p, "utf8"));

test("le manifeste et la marketplace s'accordent", () => {
  const plugin = lireJson(join(RACINE, ".claude-plugin", "plugin.json"));
  const marche = lireJson(join(RACINE, "..", "..", ".claude-plugin", "marketplace.json"));
  assert.equal(plugin.name, "configpro");
  assert.equal(marche.name, "configpro");
  assert.deepEqual(marche.plugins.map((p) => p.name), ["configpro"]);
  assert.equal(marche.plugins[0].source, "./plugins/configpro");
  assert.deepEqual(marche.allowCrossMarketplaceDependenciesOn, ["claude-plugins-official"]);
  const deps = plugin.dependencies.map((d) => (typeof d === "string" ? d : `${d.name}@${d.marketplace}`));
  assert.deepEqual(deps.sort(), ["supabase@claude-plugins-official", "superpowers@claude-plugins-official", "vercel@claude-plugins-official"]);
});
