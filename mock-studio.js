(function (root) {
  const STAR_PROJECT_STORIES = [
    {
      id: "star-claim-approval-validation",
      title: "Insurance Claim Validation & Multi-Tier Approval Engine",
      domain: "Flows & Approval Processes",
      relatedAssetId: "content-sfdc-interview-prep-project-deliverable-1-claim-approval-flow-png",
      roleTag: "Lead Salesforce Developer (4–5 YoE)",
      elevatorHook:
        "Architected a two-stage Claim Validation & Dynamic Approval pipeline for 15,000+ monthly insurance claims, cutting manual underwriting triage by 68% while eliminating invalid submission rollbacks.",
      situation:
        "In our Insurance Service Cloud org (~15,000 claims/month), claims adjusters were submitting incomplete `Claim__c` records into a legacy Approval Process. Because validation happened AFTER submission, 32% of claims bounced back mid-approval, causing SLA breaches and row-lock contention on parent `Policy__c` records.",
      task:
        "Design a declarative-first pre-validation gate and multi-tier routing engine that blocks invalid claims before record locking, routes high-value claims (>$50k) through parallel Fraud + Senior Underwriter sign-off, and remains 100% maintainable by Business Admins.",
      action:
        "1. Built a **Before-Save Flow** (`Claim Validation Flow`) checking policy active status, deductible thresholds, and mandatory document attachments before database commit (0 extra DML).\n2. Used **Custom Metadata Types (`Approval_Matrix__mdt`)** queried in an After-Save orchestrator to dynamically resolve approver queues by Claim Type & Amount without hardcoding IDs.\n3. Invoked the standard **Approval Process** for record locking (`Approval.lock`) and audit history (`ProcessInstance`), paired with an `@InvocableMethod` Apex helper for complex multi-signer routing.",
      result:
        "Reduced bounced claim submissions from 32% to under 2%, shortened average claim approval cycle time from 4.2 days to 19 hours, and survived 2,000-record bulk API claim imports with 0 governor limit exceptions.",
      grillQuestions: [
        {
          q: "Why didn't you put all validation rules inside standard Validation Formulas instead of a Flow?",
          a: "Standard Validation Rules cannot query sibling/child objects (such as verifying that at least 2 required `ContentDocumentLink` / `Claim_Document__c` records exist). We used standard Validation Rules for single-record field checks and a Flow/Apex check for cross-object document verification."
        },
        {
          q: "How did you prevent users from editing child `Claim_Line_Item__c` records while the parent `Claim__c` was locked in the Approval Process?",
          a: "Standard Approval Process record locks only lock the target object (`Claim__c`), not child records unless Master-Detail rollups fire. We added a lightweight `before update/delete` check (or Validation Rule checking `Parent_Claim__r.Approval_Status__c == 'Pending'`) on child line items."
        }
      ]
    },
    {
      id: "star-policy-renewal-docgen",
      title: "Automated Policy Renewal Reminder & Claim Document Generation Pipeline",
      domain: "Scheduled Automation & Async Document Generation",
      relatedAssetId: "content-sfdc-interview-prep-project-deliverable-2-policy-renewal-reminder-flow-png",
      roleTag: "Senior Salesforce Developer (4–5 YoE)",
      elevatorHook:
        "Engineered an idempotent 30/15/7-day Policy Renewal Engine and async PDF Document Generator handling 250,000+ active policies, increasing on-time renewals by 22%.",
      situation:
        "With 250,000 active `Policy__c` records, our legacy daily Scheduled Flow was timing out and sending duplicate renewal emails whenever a batch partially failed, and synchronous PDF claim packet generation was hitting the 10-second CPU timeout.",
      task:
        "Architect a high-volume renewal notification engine that guarantees exactly-once notifications at 30, 15, and 7 days prior to expiration, and decouple heavy PDF generation from the user's UI save transaction.",
      action:
        "1. Replaced the unindexed Flow scan with a selective query on an **Indexed Formula / Date field (`Next_Renewal_Notice_Date__c`)** and stamped `Last_Reminder_Tier_Sent__c = '30_DAY'` inside the same transaction for strict idempotency.\n2. Offloaded PDF claim document generation to a **Queueable Apex (`Database.AllowsCallouts`)** job triggered after commit, linking the generated `ContentVersion` via `ContentDocumentLink` with `ShareType = 'V'`.\n3. Attached a **Transaction Finalizer (`System.Finalizer`)** to log any document generation failures to `Automation_Log__c` without rolling back the adjuster's claim update.",
      result:
        "Eliminated 100% of duplicate customer emails, reduced UI save latency on claim approval from 8.4s to 0.6s, and boosted on-time policy renewals by 22%.",
      grillQuestions: [
        {
          q: "Why use `ContentVersion` + `ContentDocumentLink` instead of the legacy `Attachment` object?",
          a: "Salesforce Files (`ContentVersion`) support versioning, granular sharing via `ContentDocumentLink`, previewing in Lightning Experience without downloading, and higher file size limits compared to legacy `Attachment` records."
        },
        {
          q: "What happens if your Scheduled Flow or Batch runs twice on the same day due to an admin manual trigger?",
          a: "Because the entry query checks `Last_Reminder_Tier_Sent__c != '30_DAY'` and stamps that field atomically when queuing the notification, a second run on the same day selects 0 rows—making it 100% idempotent."
        }
      ]
    },
    {
      id: "star-auto-assign-technician-trigger",
      title: "Bulkified Territory & Workload-Balanced Technician Assignment Trigger",
      domain: "Apex Triggers & In-Memory State Management",
      relatedAssetId: "content-sfdc-interview-prep-project-deliverable-auto-assign-technician-trigger-code-png",
      roleTag: "Senior Apex Developer (4–5 YoE)",
      elevatorHook:
        "Designed an O(1) in-memory load-balancing `before insert` Apex Trigger that assigns incoming Field Service Work Orders to the least-loaded technician per territory across 200-record bulk batches.",
      situation:
        "Dispatchers were manually assigning 800+ daily Field Service orders, or relying on a naive round-robin rule that ignored current active workload—resulting in some technicians having 18 open orders while others in the same territory had 2.",
      task:
        "Build a bulk-safe Apex Trigger that automatically assigns every newly inserted `Work_Order__c` (and auto-generated `Service_Order__c`) to the available `Technician__c` in the matching territory with the lowest active order count, even during 500-record bulk imports.",
      action:
        "1. Collected a distinct `Set<String> territories` from `Trigger.new` in `before insert` and queried available `Technician__c` records once into a `Map<String, List<Technician__c>>` grouped by territory (1 SOQL query total, 0 DML in `before insert`).\n2. Inside the assignment loop, selected the technician with the minimum `Active_Orders__c` and **immediately incremented `bestTech.Active_Orders__c += 1` in memory** so the next Work Order in the same 200-record batch balanced onto the next technician.\n3. In `after insert / after update`, recalculated and persisted the parent `Technician__c.Active_Orders__c` totals using a single bulk `AggregateResult` query.",
      result:
        "Achieved 99.4% even workload distribution across 140 field technicians, reduced dispatch time from 45 minutes to instant 0-second assignment on insert, and maintained < 400ms Apex CPU time on 200-record batches.",
      grillQuestions: [
        {
          q: "What subtle bug occurs if you forget to increment `bestTech.Active_Orders__c += 1` in memory during the `before insert` loop?",
          a: "Without incrementing the in-memory counter on each iteration, every single Work Order in a 200-record bulk import sees the exact same initial SOQL values and assigns all 200 Work Orders to the single technician who started with the lowest count!"
        },
        {
          q: "Why did you set `wo.Technician__c = bestTech.Id` in `before insert` instead of `after insert`?",
          a: "In `before insert`, mutating `wo.Technician__c` on `Trigger.new` commits automatically with the initial database insert—saving 150 DML statements and avoiding recursive trigger invocations."
        }
      ]
    },
    {
      id: "star-telstra-unum-omnistudio",
      title: "Enterprise Telecom & Insurance Guided Onboarding (Telstra / Unum OmniStudio Workflow)",
      domain: "OmniStudio (FlexCards, OmniScripts, Integration Procedures, DataRaptors)",
      relatedAssetId: "content-sfdc-interview-prep-project-deliverable-unum-os-workflow-pdf",
      roleTag: "Senior OmniStudio & LWC Developer (4–5 YoE)",
      elevatorHook:
        "Delivered an end-to-end OmniStudio guided quote-to-order workflow using Integration Procedures and Org Scale Cache, cutting multi-API screen transition times by 62%.",
      situation:
        "In our enterprise quoting and benefits enrollment workflow (modeled in the Telstra & Unum deliverables), agents navigated a 6-step wizard that called 4 separate external REST APIs (eligibility, pricing, credit, provisioning) and updated 5 Salesforce objects—taking 11 seconds per step transition.",
      task:
        "Refactor the multi-step guided interaction to achieve sub-2-second step transitions, resilient error recovery when external APIs fail, and modular summary displays on the Customer 360 console.",
      action:
        "1. Built **FlexCards** backed by **DataRaptor Turbo Extract** for lightweight single-object policy/service summaries.\n2. Consolidated all server-side calls in the **OmniScript** into a single **Integration Procedure** per step—combining DataRaptor Extracts, conditional `HTTP Action` callouts, and DataRaptor Loads in one network hop.\n3. Enabled **Session / Org Scale Cache** on reference pricing blocks inside the Integration Procedure and wrapped external callouts in **Try-Catch Blocks** that returned structured fallback JSON on HTTP 5xx timeouts.",
      result:
        "Cut average OmniScript step transition latency from 11.2 seconds to 1.8 seconds (62%+ faster), reduced Apex CPU usage by 45% via Turbo Extracts and IP caching, and prevented 100% of external API timeouts from crashing user sessions.",
      grillQuestions: [
        {
          q: "When did you use a custom LWC inside the OmniScript versus standard OmniScript elements?",
          a: "We used standard OmniScript inputs, Repeat Blocks, and TypeAheads for 85% of the form to preserve declarative maintenance, and embedded a custom LWC extending `OmniscriptBaseMixin` (`this.omniApplyCallResp()`) only for an interactive matrix comparison widget."
        },
        {
          q: "How did your Integration Procedure handle a failure on the 2nd HTTP callout after the 1st DataRaptor Load had already run?",
          a: "We ordered all read/HTTP callouts BEFORE any DataRaptor Load DML inside the Integration Procedure (avoiding `Uncommitted work pending` and dirty writes), and used an Error Block / Try-Catch Block to log failures cleanly."
        }
      ]
    }
  ];

  const MOCK_INTERVIEW_BANK = [
    {
      id: "mock-trig-order-of-execution",
      track: "Apex & Triggers",
      relatedAssetId: "content-sfdc-interview-prep-admin-order-of-execution-png",
      question:
        "A record update on `Opportunity` modifies `Amount`, which updates a Roll-Up Summary field on `Account`. Walk me through the exact Order of Execution from Before-Save Flow to Roll-Up Summary calculation, and explain where validation rules and after triggers fire.",
      timeLimitSec: 120,
      modelAnswer:
        "1. System validation -> 2. **Before-Save Record-Triggered Flows** -> 3. **Before Apex Triggers** -> 4. Custom Validation Rules -> 5. Duplicate Rules -> 6. Record saved to DB (not committed) -> 7. **After Apex Triggers** -> 8. Assignment/Auto-Response/Workflow Rules -> 9. Escalation/Entitlement Rules -> 10. **After-Save Record-Triggered Flows** -> 11. **Roll-Up Summary calculation on Parent (`Account`)** -> Parent `Account` goes through its own save cycle -> 12. Commit to DB -> 13. Post-commit async (`@future`, Queueable, Platform Events).",
      rubricPoints: [
        "Stated that **Before-Save Flows** run BEFORE **Before Apex Triggers**, and Custom Validation Rules run AFTER both.",
        "Stated that **After Apex Triggers** run BEFORE **After-Save Record-Triggered Flows**.",
        "Explained that **Roll-Up Summary fields** calculate on the parent record AFTER child after-triggers/flows, triggering a full parent save cycle.",
        "Noted that async jobs (`@future`, `Queueable`, `AfterCommit` Platform Events) only fire after the final database commit."
      ]
    },
    {
      id: "mock-apex-recursion-trap",
      track: "Apex & Triggers",
      relatedAssetId: "content-sfdc-interview-prep-triggers-avoid-recursion-triggers-png",
      question:
        "Why is `public static Boolean isFirstRun = true;` considered a dangerous anti-pattern for trigger recursion control in a 4–5 YoE code review, and how do you implement bulk-safe recursion control instead?",
      timeLimitSec: 120,
      modelAnswer:
        "A static boolean breaks any bulk operation over 200 records because Salesforce chunks a 1,000-record DML into five 200-record trigger invocations inside the SAME transaction. Flipping `isFirstRun = false` in chunk 1 causes chunks 2–5 (records 201–1,000) to be silently skipped! Instead, track a `private static Set<Id> processedRecordIds` per trigger context/operation (or allow re-entry when specific watched fields transition in `Trigger.oldMap`).",
      rubricPoints: [
        "Explained the 200-record trigger chunking behavior inside a single transaction (records 201+ get skipped by a static boolean).",
        "Mentioned that a single boolean also blocks `after` triggers if flipped during `before` triggers, or blocks partial retry loops (`allOrNone = false`).",
        "Proposed `Set<Id> processedIds` scoped per trigger context (`BEFORE_UPDATE`, `AFTER_UPDATE`) as the fix.",
        "Mentioned checking field state transitions (`oldRec.Status__c != newRec.Status__c`) as the first line of defense before relying on static sets."
      ]
    },
    {
      id: "mock-async-matrix",
      track: "Apex & Triggers",
      relatedAssetId: "content-sfdc-interview-prep-apex-futurevsqueueablevsbatchapex-png",
      question:
        "Compare `@future`, `Queueable`, and `Batch Apex`. Specifically: what are the calling restrictions between them, how do you pass complex state across Batch chunks, and how do you catch uncatchable `LimitException` errors in Queueable?",
      timeLimitSec: 120,
      modelAnswer:
        "`@future` only accepts primitives, returns no Job ID, and cannot be called from `@future` or `Batch`. `Queueable` accepts SObjects/custom classes, returns an `AsyncApexJob` ID, and can chain jobs (`Limit: 1` `System.enqueueJob` inside async context). `Batch Apex` processes up to 50M rows via `Database.getQueryLocator` and preserves member state across chunks using `Database.Stateful`. To recover from uncatchable `LimitException` in Queueable, implement and attach `System.Finalizer` (`System.attachFinalizer(this)`).",
      rubricPoints: [
        "Contrasted primitive-only `@future` vs non-primitive/SObject support in `Queueable` + `AsyncApexJob` ID tracking.",
        "Stated the async chaining limit: `System.enqueueJob()` can only be called **once (`Limit: 1`)** from inside an async `execute()` context, and `@future` cannot call `@future`.",
        "Explained `Database.Stateful` in Batch Apex (and its serialization/heap trade-off if large collections are stored).",
        "Named `System.Finalizer` (`FinalizerContext`) as the only way to handle/log uncatchable `System.LimitException` after a Queueable thread terminates."
      ]
    },
    {
      id: "mock-security-sharing-fls",
      track: "Admin, Security & Flows",
      relatedAssetId: "content-sfdc-interview-prep-apex-ols-fls-in-apex-png",
      question:
        "An interviewer asks: 'My Apex controller has `public with sharing class MyController`. Does that mean my SOQL queries and DML are secure for a partner portal user?' How do you answer?",
      timeLimitSec: 120,
      modelAnswer:
        "No! `with sharing` ONLY enforces record-level sharing (OWD, Role Hierarchy, Sharing Rules, Manual/Apex Sharing). It does NOT enforce Object-level CRUD or Field-Level Security (FLS). Even with `with sharing`, a standard user can read or overwrite restricted fields unless you enforce FLS/CRUD via `WITH USER_MODE` in SOQL, `Database.query(q, AccessLevel.USER_MODE)`, `insert as user records`, or `Security.stripInaccessible(AccessType.READABLE, records)`.",
      rubricPoints: [
        "Clarified that `with sharing` only enforces **Record-Level Sharing (OWD/Sharing Rules)**, NOT Object CRUD or Field-Level Security (FLS).",
        "Named `WITH USER_MODE` (SOQL) and `as user` / `AccessLevel.USER_MODE` (DML) as modern platform enforcement.",
        "Explained `Security.stripInaccessible()` and how it differs from `WITH USER_MODE` (gracefully strips restricted fields vs throwing `SecurityException`).",
        "Explained `inherited sharing` as the best practice for reusable service/utility classes so they adopt the caller's sharing mode."
      ]
    },
    {
      id: "mock-lwc-wire-lifecycle",
      track: "LWC & Integration",
      relatedAssetId: "content-sfdc-interview-prep-lwc-lwc-lifecycle-hooks-png",
      question:
        "In LWC, walk through the Parent-Child execution order of `constructor()`, `connectedCallback()`, and `renderedCallback()`. Why does mutating a `@wire` object throw a TypeError, and why does `refreshApex(this.data)` fail?",
      timeLimitSec: 120,
      modelAnswer:
        "`constructor()` and `connectedCallback()` execute Top-Down (Parent -> Child), whereas `renderedCallback()` executes Bottom-Up (Child finishes rendering before Parent). `@wire` objects are frozen in an immutable read-only LDS proxy membrane, so mutating `this.record.Name = 'X'` throws a TypeError unless you clone first (`{ ...data }`). `refreshApex()` fails when passed `this.data` because it requires the entire non-destructured wired result wrapper (`wiredResult`, not `{ error, data }`).",
      rubricPoints: [
        "Stated Top-Down (`Parent -> Child`) order for `constructor` and `connectedCallback`, and Bottom-Up (`Child -> Parent`) order for `renderedCallback`.",
        "Mentioned guarding `renderedCallback()` with a boolean flag to prevent infinite re-render loops.",
        "Explained that `@wire` provisions immutable read-only proxy objects, requiring shallow/deep cloning (`{ ...data }`) before local mutation.",
        "Explained that `refreshApex()` requires the full non-destructured wire result reference (not the destructured `data` property)."
      ]
    },
    {
      id: "mock-integration-named-cred-callout",
      track: "LWC & Integration",
      relatedAssetId: "content-sfdc-interview-prep-integration-http-callout-explanation-png",
      question:
        "You are making an outbound REST callout from Apex after a user clicks a button. What causes `System.CalloutException: You have uncommitted work pending`, why doesn't `try/catch (CalloutException)` catch an HTTP 500 error, and how do Named Credentials + OAuth JWT Bearer differ?",
      timeLimitSec: 120,
      modelAnswer:
        "`Uncommitted work pending` occurs if any DML, `@future` enqueue, or email send executes in the same transaction BEFORE `Http.send()`; fix by executing all callouts before any DML. `CalloutException` only catches network/timeout/DNS failures—valid HTTP `4xx`/`5xx` responses do not throw exceptions, so you must inspect `res.getStatusCode()`. Named Credentials + External Credentials secure **Outbound** calls from Salesforce, whereas a Connected App with OAuth 2.0 JWT Bearer Flow secures headless **Inbound** server-to-server calls into Salesforce.",
      rubricPoints: [
        "Explained `Uncommitted work pending`: no DML is allowed prior to an HTTP callout in the same transaction thread.",
        "Stated that `Http.send()` does NOT throw `CalloutException` on HTTP `4xx` or `5xx` responses; `res.getStatusCode()` must be checked explicitly.",
        "Stated the callout limits: 100 callouts per transaction, 10s default timeout, 120s maximum cumulative timeout.",
        "Distinguished **Named Credentials** (Outbound from Salesforce) vs **Connected App + OAuth JWT Bearer** (Headless Inbound into Salesforce)."
      ]
    },
    {
      id: "mock-omnistudio-agentforce",
      track: "OmniStudio & Agentforce",
      relatedAssetId: "content-sfdc-interview-prep-agentforce-einstein-trust-layer-png",
      question:
        "In OmniStudio, when do you choose DataRaptor Turbo Extract vs standard Extract vs Integration Procedure? And in Agentforce, how does the Einstein Trust Layer protect enterprise CRM data when invoking an external LLM?",
      timeLimitSec: 120,
      modelAnswer:
        "Use **DataRaptor Turbo Extract** for single-object reads (+ parent lookup fields) without formulas for lower CPU/heap overhead; use standard **DataRaptor Extract** for multi-object JSON mapping with formulas; and use an **Integration Procedure** as the primary server-side orchestrator whenever combining multiple DataRaptors, REST APIs, or Apex in 1 network hop. In **Agentforce**, ground prompts via Flow/Apex/Data Cloud RAG, while the **Einstein Trust Layer** tokenizes/masks PII before leaving Salesforce, enforces **Zero-Data Retention** at the LLM gateway, demasks the response, and logs toxicity/audit trails.",
      rubricPoints: [
        "Differentiated **DataRaptor Turbo Extract** (single SObject, no formulas, fastest CPU) vs standard **DataRaptor Extract** (multi-object + formulas).",
        "Positioned **Integration Procedures** as the single-network-hop server orchestrator supporting Try-Catch blocks and Scale Cache.",
        "Explained **Agentforce Grounding** (Flow, Apex, Data Cloud RAG) + Topic/Action instructions.",
        "Outlined the **Einstein Trust Layer** pipeline: PII masking/tokenization -> Zero-Data Retention LLM -> Demasking & Toxicity scoring -> Audit Trail."
      ]
    },
    {
      id: "mock-project-deliverable-defense",
      track: "Project Deliverables",
      relatedAssetId: "content-sfdc-interview-prep-project-deliverable-auto-assign-technician-trigger-code-png",
      question:
        "Tell me about the most technically challenging Salesforce automation or trigger you delivered in your last project. Walk through the business scale, why declarative tools alone weren't enough, how you bulkified it, and the measurable production result.",
      timeLimitSec: 120,
      modelAnswer:
        "Use the STAR structure from our Project Deliverable portfolio (e.g., Auto-Assign Technician Trigger or Insurance Claim Validation & Renewal Pipeline): state the data volume, explain why Apex `Map<String, List<Technician__c>>` + in-memory workload incrementing (`bestTech.Active_Orders__c += 1`) was required over O(N²) nested Flow loops, highlight `before insert` vs `after insert` separation, and cite concrete business metrics (99%+ balanced distribution, 0 LimitExceptions on 200-record batches).",
      rubricPoints: [
        "Opened with clear **Situation & Scale** (record volume, concurrent users, and specific production pain point).",
        "Justified the **Architecture Trade-Off** (why Apex Trigger / Integration Procedure / Before-Save Flow was chosen over alternatives).",
        "Detailed concrete **Bulkification & Guardrails** (Map collections, in-memory state updates, 0 SOQL/DML in loops, `WITH USER_MODE`).",
        "Closed with **Quantified Results** (latency reduction, error-rate drop, or SLA improvement)."
      ]
    }
  ];

  function evaluateStarPitch(pitch) {
    const s = String(pitch?.situation || "").trim();
    const t = String(pitch?.task || "").trim();
    const a = String(pitch?.action || "").trim();
    const r = String(pitch?.result || "").trim();
    const combined = `${s} ${t} ${a} ${r}`;
    const wordCount = combined.split(/\s+/).filter(Boolean).length;

    const checks = [
      {
        id: "star-completeness",
        label: "Complete 4-Part STAR Structure (Situation, Task, Action, Result all populated)",
        passed: s.length >= 25 && t.length >= 25 && a.length >= 40 && r.length >= 25
      },
      {
        id: "star-bulk-governor",
        label: "Includes Bulkification & Governor Guardrails (`Map`, `Set`, `200`, `bulk`, `SOQL`, `DML`, `before`, `Queueable`, `Turbo`, `Integration Procedure`)",
        passed: /\b(map|set|200|bulk|bulkif|soql|dml|before|after|queueable|batch|finalizer|turbo|integration procedure|cache)\b/i.test(
          combined
        )
      },
      {
        id: "star-tradeoff",
        label: "Articulates Architectural Trade-Off ('Why chosen over alternative': `instead of`, `versus`, `vs`, `because`, `O(1)`, `in-memory`, `avoid`, `decouple`)",
        passed: /\b(instead|versus|vs\.?|because|avoid|decoupl|o\(1\)|trade-off|prevent|without|in[- ]memory|round-robin|single bulk|consolidat|one network hop)/i.test(
          combined
        )
      },
      {
        id: "star-quantified-impact",
        label: "Quantifies Production Scale & Business Result (numbers, `%`, `seconds`, `hours`, `0 LimitException`, `SLA`)",
        passed: /(\d+\s*%|\d+\s*(ms|sec|second|min|hour|day|record|row|claim|order|polic)|0\s+limit|sla)/i.test(
          combined
        )
      }
    ];

    const passedCount = checks.filter((c) => c.passed).length;
    const scorePercent = Math.round((passedCount / checks.length) * 100);
    const estimatedSpeakSec = Math.round((wordCount / 135) * 60);

    return {
      scorePercent,
      passed: scorePercent >= 75,
      wordCount,
      estimatedSpeakSec,
      checks
    };
  }

  function evaluateMockInterviewSession(questions, checkedRubricsByQuestion) {
    const list = Array.isArray(questions) ? questions : [];
    if (!list.length) {
      return {
        scorePercent: 0,
        verdict: "No Questions Graded",
        passed: false,
        totalPoints: 0,
        earnedPoints: 0,
        weakAssetIds: [],
        questionScores: []
      };
    }

    let totalPoints = 0;
    let earnedPoints = 0;
    const weakAssetIds = [];
    const questionScores = [];

    list.forEach((q) => {
      const rubrics = q.rubricPoints || [];
      const qTotal = rubrics.length || 1;
      const checkedIndices = new Set(checkedRubricsByQuestion?.[q.id] || []);
      let qEarned = 0;
      rubrics.forEach((_, idx) => {
        if (checkedIndices.has(idx)) qEarned += 1;
      });
      totalPoints += qTotal;
      earnedPoints += qEarned;
      const qPercent = Math.round((qEarned / qTotal) * 100);
      if (qPercent < 75 && q.relatedAssetId && !weakAssetIds.includes(q.relatedAssetId)) {
        weakAssetIds.push(q.relatedAssetId);
      }
      questionScores.push({
        id: q.id,
        track: q.track,
        question: q.question,
        earned: qEarned,
        total: qTotal,
        scorePercent: qPercent
      });
    });

    const scorePercent = Math.round((earnedPoints / (totalPoints || 1)) * 100);
    let verdict = "Needs Focused Revision — Review Flagged Weak Sheets";
    if (scorePercent >= 80) {
      verdict = "Strong Senior Hire Signal (4–5 YoE Bar Cleared)";
    } else if (scorePercent >= 60) {
      verdict = "Mid-Level Pass — Sharpen Governor & Security Guardrails";
    }

    return {
      scorePercent,
      verdict,
      passed: scorePercent >= 75,
      totalPoints,
      earnedPoints,
      weakAssetIds,
      questionScores
    };
  }

  root.STAR_PROJECT_STORIES = STAR_PROJECT_STORIES;
  root.MOCK_INTERVIEW_BANK = MOCK_INTERVIEW_BANK;
  root.evaluateStarPitch = evaluateStarPitch;
  root.evaluateMockInterviewSession = evaluateMockInterviewSession;
})(typeof window !== "undefined" ? window : globalThis);
