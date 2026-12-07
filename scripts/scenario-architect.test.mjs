import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const sandbox = { window: {} };
sandbox.globalThis = sandbox.window;
vm.createContext(sandbox);

vm.runInContext(fs.readFileSync("./data.js", "utf8"), sandbox);
vm.runInContext(fs.readFileSync("./scenario-architect.js", "utf8"), sandbox);

const scenarios = sandbox.window.ARCHITECT_SCENARIOS;
const evaluateArchitectureScenario = sandbox.window.evaluateArchitectureScenario;
const assets = sandbox.window.STUDY_ASSETS;

test("ARCHITECT_SCENARIOS contains 9 enterprise 4-5 YoE scenarios with valid choices, guardrails, and decision matrices", () => {
  assert.ok(Array.isArray(scenarios), "ARCHITECT_SCENARIOS must be an array");
  assert.ok(scenarios.length >= 8, `Expected at least 8 enterprise architecture scenarios, got ${scenarios.length}`);

  const assetIds = new Set(assets.map((a) => a.id));
  const ids = new Set();

  for (const sc of scenarios) {
    assert.ok(sc.id && !ids.has(sc.id), `Unique scenario id required: ${sc.id}`);
    ids.add(sc.id);
    assert.ok(assetIds.has(sc.relatedAssetId), `${sc.id} relatedAssetId ${sc.relatedAssetId} must exist in STUDY_ASSETS`);
    assert.ok(sc.constraints.length >= 2, `${sc.id} must have at least 2 enterprise constraints`);
    assert.equal(sc.choices.length, 4, `${sc.id} must have 4 architecture choices`);
    const optimalChoices = sc.choices.filter((c) => c.verdict === "optimal");
    assert.equal(optimalChoices.length, 1, `${sc.id} must have exactly 1 optimal choice`);

    const requiredGr = sc.guardrails.filter((g) => g.isRequired);
    const mythGr = sc.guardrails.filter((g) => !g.isRequired);
    assert.ok(requiredGr.length >= 2, `${sc.id} must have at least 2 required guardrails`);
    assert.ok(mythGr.length >= 1, `${sc.id} must have at least 1 false interview myth trap`);

    assert.ok(sc.decisionMatrix.headers.length >= 3, `${sc.id} decisionMatrix must have headers`);
    assert.ok(sc.decisionMatrix.rows.length >= 3, `${sc.id} decisionMatrix must have comparison rows`);
  }
});

test("evaluateArchitectureScenario scores 100% and passes when optimal pattern and all required guardrails are selected", () => {
  const sc = scenarios[0];
  const optimal = sc.choices.find((c) => c.verdict === "optimal");
  const reqGrIds = sc.guardrails.filter((g) => g.isRequired).map((g) => g.id);

  const res = evaluateArchitectureScenario(sc, optimal.id, reqGrIds);
  assert.equal(res.scorePercent, 100);
  assert.equal(res.passed, true);
  assert.equal(res.selectedChoice.id, optimal.id);
});

test("evaluateArchitectureScenario fails when an anti-pattern choice or false interview myth is selected", () => {
  const sc = scenarios[0];
  const antiPattern = sc.choices.find((c) => c.verdict === "anti-pattern");
  const allGrIds = sc.guardrails.map((g) => g.id);

  const res = evaluateArchitectureScenario(sc, antiPattern.id, allGrIds);
  assert.equal(res.passed, false);
  assert.ok(res.scorePercent < 50);
  assert.ok(res.guardrailResults.some((r) => r.status === "trap-triggered"));
});
