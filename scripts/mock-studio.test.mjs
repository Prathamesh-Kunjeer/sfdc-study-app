import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

function loadCatalogAndMockStudio() {
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  const dataCode = fs.readFileSync(new URL("../data.js", import.meta.url), "utf8");
  const mockCode = fs.readFileSync(new URL("../mock-studio.js", import.meta.url), "utf8");
  vm.runInContext(dataCode, sandbox);
  vm.runInContext(mockCode, sandbox);
  return {
    assets: sandbox.window.STUDY_ASSETS,
    stories: sandbox.window.STAR_PROJECT_STORIES,
    mockBank: sandbox.window.MOCK_INTERVIEW_BANK,
    evaluateStarPitch: sandbox.window.evaluateStarPitch,
    evaluateMockInterviewSession: sandbox.window.evaluateMockInterviewSession
  };
}

describe("Project Deliverable STAR Story Studio & Mock Interview Simulator (Step D)", () => {
  const {
    assets,
    stories,
    mockBank,
    evaluateStarPitch,
    evaluateMockInterviewSession
  } = loadCatalogAndMockStudio();

  it("exports 4 Project Deliverable STAR stories mapped to valid STUDY_ASSETS", () => {
    assert.ok(Array.isArray(stories));
    assert.equal(stories.length, 4);
    const assetIdSet = new Set(assets.map((a) => a.id));

    for (const story of stories) {
      assert.ok(story.id, "story must have id");
      assert.ok(story.title, "story must have title");
      assert.ok(assetIdSet.has(story.relatedAssetId), `Story ${story.id} has unknown relatedAssetId ${story.relatedAssetId}`);
      assert.ok(story.elevatorHook.length > 30, "elevatorHook should be detailed");
      assert.ok(story.situation && story.task && story.action && story.result);
      assert.ok(Array.isArray(story.grillQuestions) && story.grillQuestions.length >= 2);

      // Every curated STAR story should score 100% on evaluateStarPitch
      const evalResult = evaluateStarPitch(story);
      assert.equal(evalResult.scorePercent, 100, `Curated blueprint ${story.id} should pass all 4 senior STAR checks`);
    }
  });

  it("evaluateStarPitch detects missing metrics and missing Salesforce architecture keywords", () => {
    const weakPitch = {
      situation: "We had an issue in our org.",
      task: "I needed to fix it.",
      action: "I wrote some code.",
      result: "Users were happy."
    };
    const res = evaluateStarPitch(weakPitch);
    assert.ok(res.scorePercent < 50, `Expected weak pitch to score <50%, got ${res.scorePercent}%`);
    const quantifiedCheck = res.checks.find((c) => c.id === "star-quantified-impact");
    assert.equal(quantifiedCheck.passed, false);
  });

  it("exports 8 timed 4-5 YoE Mock Interview questions with 4 rubric points each and valid relatedAssetId", () => {
    assert.ok(Array.isArray(mockBank));
    assert.equal(mockBank.length, 8);
    const assetIdSet = new Set(assets.map((a) => a.id));

    for (const q of mockBank) {
      assert.ok(q.id);
      assert.ok(q.track);
      assert.ok(assetIdSet.has(q.relatedAssetId), `Mock question ${q.id} has invalid relatedAssetId: ${q.relatedAssetId}`);
      assert.equal(q.rubricPoints.length, 4, `Mock question ${q.id} must have 4 rubric points`);
      assert.ok(q.modelAnswer && q.modelAnswer.length > 60);
    }
  });

  it("evaluateMockInterviewSession computes overall readiness and flags weakAssetIds when <75% on a question", () => {
    // Check all 4 points on first 4 questions, 1 point on last 4 questions
    const checkedByQ = {};
    mockBank.forEach((q, idx) => {
      if (idx < 4) {
        checkedByQ[q.id] = [0, 1, 2, 3];
      } else {
        checkedByQ[q.id] = [0];
      }
    });

    const summary = evaluateMockInterviewSession(mockBank, checkedByQ);
    assert.equal(summary.totalPoints, 32);
    assert.equal(summary.earnedPoints, 20);
    assert.equal(summary.scorePercent, 63);
    assert.equal(summary.weakAssetIds.length, 4);
  });
});
