import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const sandbox = { window: {} };
sandbox.globalThis = sandbox.window;
vm.createContext(sandbox);

const dataCode = fs.readFileSync("./data.js", "utf8");
const codeLabCode = fs.readFileSync("./code-lab.js", "utf8");
vm.runInContext(dataCode, sandbox);
vm.runInContext(codeLabCode, sandbox);

const challenges = sandbox.window.CODE_LAB_CHALLENGES;
const evaluateCodeReview = sandbox.window.evaluateCodeReview;
const assets = sandbox.window.STUDY_ASSETS;

test("CODE_LAB_CHALLENGES contains 12 rich 4-5 YoE challenges with valid line numbers and related assets", () => {
  assert.ok(Array.isArray(challenges), "CODE_LAB_CHALLENGES should be an array");
  assert.ok(challenges.length >= 10, `Expected at least 10 senior code review challenges, got ${challenges.length}`);

  const assetIds = new Set(assets.map((a) => a.id));
  const challengeIds = new Set();

  for (const ch of challenges) {
    assert.ok(ch.id && !challengeIds.has(ch.id), `Unique challenge id required: ${ch.id}`);
    challengeIds.add(ch.id);
    assert.ok(ch.buggyCode.length >= 10, `${ch.id} should have at least 10 lines of buggy code`);
    assert.ok(ch.refactoredCode.length >= 10, `${ch.id} should have refactored production code`);
    assert.ok(assetIds.has(ch.relatedAssetId), `${ch.id} relatedAssetId ${ch.relatedAssetId} must exist in STUDY_ASSETS`);

    for (const lineNum of ch.defectiveLines) {
      assert.ok(
        lineNum >= 1 && lineNum <= ch.buggyCode.length,
        `${ch.id} defective line ${lineNum} out of range (1..${ch.buggyCode.length})`
      );
    }

    const realDefects = ch.options.filter((o) => o.isDefect);
    const distractors = ch.options.filter((o) => !o.isDefect);
    assert.ok(realDefects.length >= 2, `${ch.id} must have at least 2 real defects`);
    assert.ok(distractors.length >= 1, `${ch.id} must have at least 1 interviewer distractor trap`);
  }
});

test("evaluateCodeReview scores 100% and passes when all defective lines and real defect options are selected", () => {
  const ch = challenges[0];
  const realOptionIds = ch.options.filter((o) => o.isDefect).map((o) => o.id);
  const result = evaluateCodeReview(ch, ch.defectiveLines, realOptionIds);

  assert.equal(result.scorePercent, 100);
  assert.equal(result.passed, true);
  assert.equal(result.lineHits.length, ch.defectiveLines.length);
  assert.equal(result.lineMisses.length, 0);
  assert.equal(result.lineFalsePositives.length, 0);
});

test("evaluateCodeReview fails when an interviewer distractor trap is checked or defects are missed", () => {
  const ch = challenges[0];
  const allOptionIds = ch.options.map((o) => o.id); // includes distractors
  const result = evaluateCodeReview(ch, [2], allOptionIds);

  assert.equal(result.passed, false);
  assert.ok(result.scorePercent < 100);
  const triggeredTraps = result.optionResults.filter((r) => r.status === "trap-triggered");
  assert.ok(triggeredTraps.length >= 1, "Expected distractor trap to be flagged as trap-triggered");
});
