import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

function loadWindowData() {
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(new URL("../data.js", import.meta.url), "utf8"), sandbox);
  vm.runInContext(readFileSync(new URL("../interview-points.js", import.meta.url), "utf8"), sandbox);
  return sandbox.window;
}

function curatedPointForAsset(asset, points) {
  const byId = points.find((item) => item.assetId && item.assetId === asset.id);
  if (byId) return byId;
  const haystack = `${asset.title} ${asset.fileName} ${asset.topic} ${asset.path || ""}`.toLowerCase();
  return points.find((item) => {
    return Array.isArray(item.patterns) && item.patterns.some((pattern) => pattern.test(haystack));
  }) || null;
}

test("All 93 study assets have a dedicated 1:1 curated 4-5 YoE talking point", () => {
  const win = loadWindowData();
  const assets = win.STUDY_ASSETS;
  const points = win.INTERVIEW_TALKING_POINTS;

  assert.equal(assets.length, 93, "Expected 93 study assets in data.js");
  assert.equal(points.length, 93, "Expected 93 curated talking points in interview-points.js");

  const matchedIds = new Set();

  for (const asset of assets) {
    const matched = curatedPointForAsset(asset, points);
    assert.ok(matched, `Missing curated talking point for asset: ${asset.id} (${asset.path})`);
    assert.equal(matched.assetId, asset.id, `Asset ${asset.id} did not match exact assetId`);
    assert.ok(!matchedIds.has(matched.id), `Duplicate talking point id ${matched.id} used for multiple assets`);
    matchedIds.add(matched.id);

    // Ensure fallback regex pattern also matches the asset
    const haystack = `${asset.title} ${asset.fileName} ${asset.topic} ${asset.path || ""}`.toLowerCase();
    const patternMatches = matched.patterns.some((pattern) => pattern.test(haystack));
    assert.ok(patternMatches, `Fallback regex pattern failed to match for ${asset.id} (${haystack})`);

    // Validate 4-5 YoE senior fields are substantive
    assert.ok(matched.title && matched.title.length >= 10, `Short title on ${matched.id}`);
    assert.ok(matched.question && matched.question.length >= 30, `Short question on ${matched.id}`);
    assert.ok(matched.answer30s && matched.answer30s.length >= 80, `Short answer30s on ${matched.id}`);
    assert.ok(matched.example && matched.example.length >= 50, `Short example on ${matched.id}`);
    assert.ok(matched.followUp && matched.followUp.length >= 40, `Short followUp on ${matched.id}`);
    assert.ok(matched.gotcha && matched.gotcha.length >= 40, `Short gotcha on ${matched.id}`);
  }

  assert.equal(matchedIds.size, 93, "All 93 assets must map to 93 distinct talking points");
});
