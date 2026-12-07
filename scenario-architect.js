(function (root) {
  const ARCHITECT_SCENARIOS = [
    {
      id: "arch-automation-flow-vs-apex",
      category: "Automation Architecture",
      difficulty: "4-5 YoE Core",
      title: "Record-Triggered Flow vs. Apex Trigger: Multi-Object Credit & Territory Recalculation",
      relatedAssetId: "content-sfdc-interview-prep-flows-flows-vs-triggers-png",
      constraints: [
        "Trigger Object: Order__c (bulk API loads of 1,000 rows)",
        "Logic: Query 3 parent/sibling objects, compute tiered discount map, update Credit_Limit__c",
        "Error Handling: Partial success required with custom error logging table",
        "Org Governance: 2 existing Record-Triggered Flows already on Order__c"
      ],
      prompt:
        "An enterprise ERP integration upserts 1,000 `Order__c` records every 15 minutes. For each batch, you must cross-reference `Account`, `Partner_Tier__mdt`, and open `Invoice__c` balances using in-memory `Map<Id, Decimal>` aggregation, allow partial success (`allOrNone = false`), and log failed rows to `Integration_Error__c` without rolling back valid orders. Which architecture do you recommend?",
      choices: [
        {
          id: "choice-apex-trigger",
          title: "Single Trigger Handler Framework in Apex (`Database.update(..., false)`)",
          verdict: "optimal",
          verdictLabel: "Optimal 4–5 YoE Choice",
          rationale:
            "Apex provides O(1) `Map<Id, SObject>` lookups across multiple objects, explicit `Database.update(records, false)` partial commit handling with `Database.SaveResult` inspection, and predictable bulk CPU performance at 200-record chunks."
        },
        {
          id: "choice-after-flow",
          title: "After-Save Record-Triggered Flow with Nested `Loop` and `Get Records`",
          verdict: "anti-pattern",
          verdictLabel: "Governor Limit Failure",
          rationale:
            "Flow lacks native `Map<Id, SObject>` key-value indexing. Correlating 3 related objects across 200 records inside Flow requires nested loops or O(N²) `Filter` elements that rapidly breach the 10,000-element Flow limit and 10,000ms CPU timeout."
        },
        {
          id: "choice-hybrid-invocable",
          title: "Record-Triggered Flow Orchestrator calling an `@InvocableMethod` Apex Action",
          verdict: "acceptable",
          verdictLabel: "Viable Hybrid (With Caveats)",
          rationale:
            "Bulkified `@InvocableMethod(label='Calculate Credit')` receives `List<Request>` for all 200 records in the flow interview batch. However, adding a 3rd Flow on a high-volume ERP object adds Flow interview overhead compared to a unified Apex Trigger handler."
        },
        {
          id: "choice-before-flow",
          title: "Before-Save (Fast Field Updates) Record-Triggered Flow",
          verdict: "anti-pattern",
          verdictLabel: "Impossible in Before-Save",
          rationale:
            "Fast Field Updates (`before-save`) Flows cannot perform DML on related objects (`Account` or `Integration_Error__c`)."
        }
      ],
      guardrails: [
        {
          id: "gr-1",
          isRequired: true,
          label: "Use `Map<Id, Decimal>` in Apex to avoid O(N²) nested loops that cause CPU timeouts in Flow.",
          explanation:
            "Apex Maps provide O(1) lookup complexity, whereas matching child collections in Flow loops scales quadratically."
        },
        {
          id: "gr-2",
          isRequired: true,
          label: "Use `Database.update(accountsToUpdate, false)` and iterate `Database.SaveResult[]` to persist `Integration_Error__c` rows for failed records only.",
          explanation:
            "Standard DML or unhandled Flow faults roll back the entire 200-record chunk unless partial DML (`allOrNone = false`) is used."
        },
        {
          id: "gr-3",
          isRequired: true,
          label: "Follow the One-Trigger-Per-Object pattern and document exact Order of Execution (Before-Save Flow runs at Step 3 BEFORE `before` Apex Triggers at Step 4).",
          explanation:
            "Knowing that Before-Save Flows execute prior to Before Triggers—and After-Save Flows execute after After Triggers—is a staple 4–5 YoE interview check."
        },
        {
          id: "gr-4",
          isRequired: false,
          label: "Record-Triggered Flows always execute one record at a time and never bulkify `Get Records` or `Update Records` elements.",
          explanation:
            "False myth: Salesforce DOES bulkify Flow DML/SOQL across the 200-record batch at pause/commit points; the real limitation in Flow is lack of `Map` data structures and high CPU overhead on complex collection matching."
        }
      ],
      decisionMatrix: {
        headers: ["Dimension", "Before-Save Flow", "After-Save Flow", "Apex Trigger"],
        rows: [
          ["Same-Record Field Edit", "Best (Fastest, 0 DML)", "Slower (Extra DML)", "Fast (`before` context)"],
          ["Cross-Object Map Logic", "Not suited", "Poor (No Map type, O(N²))", "Best (`Map<Id, SObject>`)"],
          ["Partial DML (`allOrNone=false`)", "No", "Limited Fault Paths", "Full `Database.SaveResult`"],
          ["Order of Execution Step", "Step 3 (Before Triggers)", "Step 14 (After Entitlements)", "Step 4 (Before) / Step 8 (After)"]
        ]
      },
      curveball:
        "Interviewer Curveball: 'What if the business wants Admins to control the entry criteria (e.g., Region = EMEA), while developers own the heavy Map calculation?' Answer: Use a Custom Metadata Type (`Trigger_Config__mdt`) read by the Apex Trigger OR use a lightweight After-Save Flow for declarative entry criteria that delegates 100% of the collection processing to a bulkified `@InvocableMethod`."
    },
    {
      id: "arch-async-primitive-selection",
      category: "Async & LDV",
      difficulty: "4-5 YoE Core",
      title: "Choosing @future vs. Queueable vs. Batch Apex vs. Scheduled Batch",
      relatedAssetId: "content-sfdc-interview-prep-apex-async-apex-master-comparison-png",
      constraints: [
        "Scenario: When an Opportunity closes, call 3 sequential external REST APIs (Credit -> Tax -> ERP)",
        "Payload: Pass complex custom `OrderPayloadWrapper` state between steps",
        "Error Recovery: Must log uncatchable `LimitException` and auto-enqueue retry",
        "Volume: Triggered interactively by sales reps (1–50 records per save)"
      ],
      prompt:
        "When an Opportunity reaches `Closed Won`, you must execute a 3-step sequential integration pipeline (Step 1: Credit Check API -> Step 2: Tax Calculation API -> Step 3: ERP Order Creation API), passing an in-memory `OrderPayloadWrapper` object from step to step and recovering gracefully if any step hits a governor `LimitException`. Which asynchronous architecture do you design?",
      choices: [
        {
          id: "choice-queueable-finalizer",
          title: "Chained Queueable Apex (`Database.AllowsCallouts`) with `System.Finalizer`",
          verdict: "optimal",
          verdictLabel: "Optimal 4–5 YoE Choice",
          rationale:
            "Queueable supports non-primitive member variables (`OrderPayloadWrapper`), returns an `AsyncApexJob` ID for tracking, chains sequential jobs (`System.enqueueJob`), and supports `System.Finalizer` to recover from uncatchable `LimitException`."
        },
        {
          id: "choice-future",
          title: "Three `@future(callout=true)` Methods Calling Each Other Sequentially",
          verdict: "anti-pattern",
          verdictLabel: "Platform Violation",
          rationale:
            "A `@future` method CANNOT call another `@future` method (`AsyncException`), and `@future` only accepts primitive types or collections of primitives—never custom wrapper classes or SObjects."
        },
        {
          id: "choice-batch",
          title: "Database.Batchable with `Database.Stateful` Launched on Every Opportunity Save",
          verdict: "anti-pattern",
          verdictLabel: "Flex Queue Exhaustion",
          rationale:
            "Launching a Batch job from a user trigger for 1–50 records quickly exhausts the 100-job Batch Flex Queue limit (`System.AsyncException: You've exceeded the limit of 100 jobs in the flex queue`)."
        },
        {
          id: "choice-sync-trigger",
          title: "Synchronous HTTP Callouts Directly Inside `OpportunityTrigger`",
          verdict: "anti-pattern",
          verdictLabel: "Forbidden by Compiler/Runtime",
          rationale:
            "Triggers cannot make synchronous HTTP callouts because the database transaction holds uncommitted work locks during trigger execution."
        }
      ],
      guardrails: [
        {
          id: "gr-1",
          isRequired: true,
          label: "Attach a `System.Finalizer` inside `execute(QueueableContext ctx)` so `ParentJobResult.UNHANDLED_EXCEPTION` logs failures even on uncatchable `LimitException`.",
          explanation:
            "Standard `try/catch` blocks cannot catch `LimitException`; only Transaction Finalizers run after a Queueable crashes due to governor limits."
        },
        {
          id: "gr-2",
          isRequired: true,
          label: "Enforce a maximum chain depth counter (`this.stepDepth <= 3`) and circuit-breaker flag in Custom Metadata to prevent runaway infinite Queueable loops.",
          explanation:
            "In Production orgs, Queueable chaining depth is uncapped (Developer/Trial editions cap at 5), so an explicit depth guard is mandatory."
        },
        {
          id: "gr-3",
          isRequired: true,
          label: "Remember that inside any asynchronous context (`execute()`), you can call `System.enqueueJob()` at most ONCE per transaction (`Limit: 1`).",
          explanation:
            "Synchronous transactions allow 50 `System.enqueueJob()` calls, but async transactions allow strictly 1 child enqueue."
        },
        {
          id: "gr-4",
          isRequired: false,
          label: "`@future` methods can accept `List<SObject>` as long as the SObjects are serialized via `@AuraEnabled` annotations.",
          explanation:
            "False myth: `@future` methods strictly forbid SObject and custom class parameters at compile time; you must pass primitive IDs or JSON strings."
        }
      ],
      decisionMatrix: {
        headers: ["Capability", "@future", "Queueable Apex", "Batch Apex"],
        rows: [
          ["Non-Primitive / SObject State", "No (Primitives only)", "Yes (SObjects & Wrappers)", "Yes (with `Database.Stateful`)"],
          ["Chaining Sequential Jobs", "No (Cannot call @future)", "Yes (`System.enqueueJob`)", "Yes (In `finish()` method)"],
          ["Job ID & Monitoring", "No ID returned", "Returns `Id` (`AsyncApexJob`)", "Returns `Id` (`AsyncApexJob`)"],
          ["Max Records / Scale", "Up to 200 per call", "Single async chunk / chained", "Up to 50 Million (`QueryLocator`)"],
          ["Transaction Finalizer", "Not supported", "Supported (`System.Finalizer`)", "Use `Database.RaisesPlatformEvents`"]
        ]
      },
      curveball:
        "Interviewer Curveball: 'What if a nightly reconciliation needs to run this same logic across 2.5 million archived Opportunities?' Answer: Switch the entry point to `Database.Batchable` using `Database.getQueryLocator()` (which supports up to 50M rows), and have each 200-record `execute()` chunk invoke the shared service class directly without spawning 12,500 separate Queueables."
    },
    {
      id: "arch-integration-event-vs-rest",
      category: "Integration Patterns",
      difficulty: "4-5 YoE Core",
      title: "Platform Events vs. Change Data Capture (CDC) vs. Outbound REST Callouts",
      relatedAssetId: "content-sfdc-interview-prep-integration-integration-decision-making-jpg",
      constraints: [
        "Consumers: 4 downstream systems (SAP, Data Warehouse, Billing, Shipping)",
        "Trigger Condition: Only fire when an Order passes custom fraud & inventory validation",
        "Payload: Denormalized JSON combining Order + Account + Line Item summary",
        "Reliability: Replayable 72-hour durability via Pub/Sub API without tight endpoint coupling"
      ],
      prompt:
        "Four external enterprise systems need real-time notifications ONLY when an `Order__c` passes multi-object validation, and they require a custom denormalized payload combining `Order__c`, `Account.ERP_External_Id__c`, and aggregated line-item totals. You want zero point-to-point coupling in Apex and 72-hour replay durability. Which integration pattern do you select?",
      choices: [
        {
          id: "choice-platform-events",
          title: "Custom Platform Event (`Order_Approved__e`, Publish After Commit) via Pub/Sub API",
          verdict: "optimal",
          verdictLabel: "Optimal 4–5 YoE Choice",
          rationale:
            "Platform Events decouple 1 publisher from N subscribers, support custom denormalized schemas (combining Account + Order + Line Items), fire only when your business logic calls `EventBus.publish()`, and offer 72-hour replay via `ReplayId`."
        },
        {
          id: "choice-cdc",
          title: "Change Data Capture (CDC) on `Order__c` (`Order__ChangeEvent`)",
          verdict: "acceptable",
          verdictLabel: "Sub-Optimal (Requires Extra Callbacks)",
          rationale:
            "CDC requires zero Apex to publish and has a 72-hour replay window, but it broadcasts EVERY field change on `Order__c` and only includes changed fields on the single SObject—forcing all 4 downstream consumers to call back into Salesforce to fetch `Account.ERP_External_Id__c` and line items."
        },
        {
          id: "choice-4-callouts",
          title: "Queueable Apex Making 4 Sequential Point-to-Point HTTP POST Callouts",
          verdict: "anti-pattern",
          verdictLabel: "Tight Coupling & Fan-Out Fragility",
          rationale:
            "Hardcoding 4 separate callouts in Apex means adding a 5th subscriber requires an Apex code deployment, and partial failures across the 4 endpoints complicate retry orchestration."
        },
        {
          id: "choice-outbound-msg",
          title: "Workflow / Flow SOAP Outbound Message",
          verdict: "anti-pattern",
          verdictLabel: "Single-Object XML Limitation",
          rationale:
            "Outbound Messaging only supports SOAP XML for a single object's fields (no child line-item aggregation) and lacks multi-subscriber pub/sub replay."
        }
      ],
      guardrails: [
        {
          id: "gr-1",
          isRequired: true,
          label: "Configure the Platform Event as **Publish After Commit** so external systems never receive an event for a transaction that later rolls back.",
          explanation:
            "Use `Publish Immediately` only for error/telemetry logging that must survive a transaction rollback; business state events must use `Publish After Commit`."
        },
        {
          id: "gr-2",
          isRequired: true,
          label: "Inspect `Database.SaveResult` returned by `EventBus.publish(events)` because Platform Event publication does not throw standard DML exceptions on failure.",
          explanation:
            "Always iterate `Database.SaveResult` after `EventBus.publish()` to log any publication errors."
        },
        {
          id: "gr-3",
          isRequired: true,
          label: "External subscribers should persist the last processed `ReplayId` so they can resume from the 72-hour event bus retention window after downtime.",
          explanation:
            "Storing `ReplayId` guarantees at-least-once delivery across subscriber restarts."
        },
        {
          id: "gr-4",
          isRequired: false,
          label: "`Publish Immediately` Platform Events roll back automatically if an Apex exception occurs later in the same transaction.",
          explanation:
            "False myth: `Publish Immediately` bypasses the database transaction boundary and CANNOT be rolled back—which is why using it for business state causes phantom order bugs."
        }
      ],
      decisionMatrix: {
        headers: ["Feature", "Platform Events (`__e`)", "Change Data Capture (CDC)", "Outbound REST Callout"],
        rows: [
          ["Payload Schema", "Custom Denormalized Fields", "Fixed Single-Object Diff", "Arbitrary JSON/XML"],
          ["Publish Trigger", "Explicit (`EventBus.publish` or Flow)", "Automatic on Any DB DML", "Explicit (`Http.send`)"],
          ["Multi-Consumer Fan-Out", "Native Pub/Sub (1-to-N)", "Native Pub/Sub (1-to-N)", "Point-to-Point (1-to-1)"],
          ["Replay Durability", "72 Hours (`ReplayId`)", "72 Hours (`ReplayId`)", "Requires Custom Retry Table"]
        ]
      },
      curveball:
        "Interviewer Curveball: 'What if the sales rep needs an immediate synchronous confirmation number from SAP on screen within 3 seconds before they can proceed?' Answer: Pub/Sub is asynchronous fire-and-forget. For a real-time synchronous response in an LWC/Screen Flow, use the **Request and Reply** pattern (LWC -> `@AuraEnabled` Continuation or synchronous HTTP Callout via Named Credential)."
    },
    {
      id: "arch-lwc-data-access-strategy",
      category: "LWC & UI Layer",
      difficulty: "4-5 YoE Core",
      title: "LWC Data Layer: LDS Base Components vs. @wire Adapter vs. Imperative Apex",
      relatedAssetId: "content-sfdc-interview-prep-lwc-fetch-data-lwc-png",
      constraints: [
        "Requirement 1: Display & edit 6 standard Account fields respecting Page Layout & FLS automatically",
        "Requirement 2: Load a 3-object aggregated Financial Health Scorecard on component mount",
        "Requirement 3: Execute a 'Run Credit Freeze' button click that performs DML and callout on demand"
      ],
      prompt:
        "You are architecting an Account 360 workspace with three distinct data requirements: (1) an inline form to view/edit 6 standard Account fields, (2) a read-only aggregated scorecard calculated across `Account`, `Asset`, and `Invoice__c` on load, and (3) a user-triggered button that freezes credit via DML. How do you assign the optimal LWC data-access mechanism to each requirement?",
      choices: [
        {
          id: "choice-layered-lds-wire-imp",
          title: "Requirement 1: `lightning-record-form` (LDS) • Requirement 2: `@wire` Cacheable Apex • Requirement 3: Imperative Apex + `notifyRecordUpdateAvailable`",
          verdict: "optimal",
          verdictLabel: "Optimal 4–5 YoE Choice",
          rationale:
            "Uses Lightning Data Service (`lightning-record-form`) for zero-Apex single-record CRUD with automatic FLS/cache sync, `@wire` with `@AuraEnabled(cacheable=true)` for reactive read-only multi-object aggregation, and Imperative Apex (`cacheable=false`) for user-initiated DML followed by `notifyRecordUpdateAvailable()`."
        },
        {
          id: "choice-all-imperative",
          title: "Use Imperative Apex in `connectedCallback()` for All Three Requirements",
          verdict: "anti-pattern",
          verdictLabel: "Bypasses LDS Cache & Wastes Apex",
          rationale:
            "Writing custom Apex for standard single-record CRUD bypasses the shared Lightning Data Service cache (so standard page components go stale), requires manual FLS checks, and requires custom unit tests."
        },
        {
          id: "choice-all-wire",
          title: "Use `@wire` Apex for All Three Requirements, Including the 'Run Credit Freeze' DML Action",
          verdict: "anti-pattern",
          verdictLabel: "Platform Violation (0 DML in @wire)",
          rationale:
            "`@wire` requires `@AuraEnabled(cacheable=true)`, which enforces a strict 0-DML governor limit (`LimitException: Too many DML statements: 1`)."
        },
        {
          id: "choice-all-lds",
          title: "Use `getRecord` Wire Adapter from `lightning/uiRecordApi` for All Three Requirements",
          verdict: "anti-pattern",
          verdictLabel: "LDS Cannot Aggregate Child Objects",
          rationale:
            "Lightning Data Service (`uiRecordApi`) operates on single records and cannot execute multi-object `GROUP BY` / `SUM()` aggregations across `Asset` and `Invoice__c`."
        }
      ],
      guardrails: [
        {
          id: "gr-1",
          isRequired: true,
          label: "Call `notifyRecordUpdateAvailable([{ recordId: this.recordId }])` AND `refreshApex(this.wiredScorecardResult)` after the Imperative Apex DML completes.",
          explanation:
            "`notifyRecordUpdateAvailable` refreshes all standard LDS components on the Lightning page, while `refreshApex` invalidates the custom `@wire` Apex cache."
        },
        {
          id: "gr-2",
          isRequired: true,
          label: "Enforce `WITH USER_MODE` in the custom `@AuraEnabled(cacheable=true)` Apex SOQL query because Apex does not automatically enforce FLS like LDS does.",
          explanation:
            "While `lightning-record-form` enforces FLS/CRUD out of the box, custom Apex controllers must explicitly enforce `WITH USER_MODE` or `Security.stripInaccessible()`."
        },
        {
          id: "gr-3",
          isRequired: true,
          label: "Shallow-clone any `@wire` data (`{ ...result.data }`) before mutating properties in JavaScript to avoid `TypeError: Cannot assign to read only property`.",
          explanation:
            "Wired objects are frozen by the LDS membrane to prevent corrupting shared client-side cache entries."
        },
        {
          id: "gr-4",
          isRequired: false,
          label: "`lightning-record-edit-form` automatically generates a custom Apex controller in your org's metadata.",
          explanation:
            "False myth: Base LDS components communicate directly with the UI API (`uiRecordApi`) without generating any Apex classes."
        }
      ],
      decisionMatrix: {
        headers: ["Mechanism", "Apex Required?", "Supports DML?", "Shared Page Cache?", "Best Use Case"],
        rows: [
          ["`lightning-record-form`", "No (0 Apex)", "Yes (Single Record)", "Yes (Auto LDS Sync)", "Standard Single-Object CRUD"],
          ["`@wire(getRecord)`", "No (0 Apex)", "Read-Only (Use `updateRecord`)", "Yes (Auto LDS Sync)", "Custom UI with Single-Record Fields"],
          ["`@wire(apexMethod)`", "Yes (`cacheable=true`)", "No (Strictly 0 DML)", "Yes (Refresh via `refreshApex`)", "Multi-Object Read Aggregations"],
          ["Imperative Apex", "Yes (`cacheable=false`)", "Yes (Full DML/Callout)", "Manual (`notifyRecordUpdateAvailable`)", "Button-Click DML & Callouts"]
        ]
      },
      curveball:
        "Interviewer Curveball: 'What if two separate LWCs placed on opposite columns of the same Lightning App Page need to react when the Credit Freeze button is clicked?' Answer: Because they are sibling components not in a direct parent-child DOM hierarchy, publish a message over **Lightning Message Service (LMS)** AND call `notifyRecordUpdateAvailable([{ recordId }])`."
    },
    {
      id: "arch-security-sharing-architecture",
      category: "Security & Data Model",
      difficulty: "Senior Architect",
      title: "Enterprise Record Visibility: OWD + Criteria Sharing vs. Apex Managed Sharing vs. Restriction Rules",
      relatedAssetId: "content-sfdc-interview-prep-admin-sfdc-security-model-png",
      constraints: [
        "Object: Deal_Pipeline__c (OWD: Private)",
        "Rule 1: Regional VPs see all deals in their hierarchy",
        "Rule 2: Cross-functional 'Deal Squad' members listed in a child `Deal_Team_Member__c` table need Read/Write access dynamically",
        "Rule 3: Competitors' M&A deals (`Is_Confidential_MA__c = true`) must be hidden even from users who normally have Account/Role access"
      ],
      prompt:
        "Your org has `Deal_Pipeline__c` set to `OWD = Private`. You must satisfy three visibility rules: (1) VPs see subordinates' deals, (2) users added dynamically to a custom child `Deal_Team_Member__c` junction object gain `Edit` access to the parent deal, and (3) any deal marked `Is_Confidential_MA__c = true` must be masked even from users who would otherwise inherit access via Role Hierarchy or Sharing Rules. How do you architect this?",
      choices: [
        {
          id: "choice-layered-sharing-restriction",
          title: "Grant Hierarchy on Custom Object + Apex Managed Sharing (`Deal_Pipeline__Share` with Custom RowCause) + Restriction Rule for `Is_Confidential_MA__c`",
          verdict: "optimal",
          verdictLabel: "Optimal 4–5 YoE Choice",
          rationale:
            "Combines all 3 platform layers correctly: `Grant Access Using Hierarchies` covers VPs, an `after insert/delete` trigger on `Deal_Team_Member__c` inserts/deletes `Deal_Pipeline__Share` rows with a custom `RowCause` (surviving owner changes), and a **Restriction Rule** filters out `Is_Confidential_MA__c = true` on top of existing grants."
        },
        {
          id: "choice-criteria-sharing-only",
          title: "Use Criteria-Based Sharing Rules for All Three Requirements",
          verdict: "anti-pattern",
          verdictLabel: "Violates Platform Capabilities",
          rationale:
            "Criteria-Based Sharing Rules cannot evaluate dynamic child records (`Deal_Team_Member__c`) to share with individual users, and Sharing Rules can ONLY open up access—never restrict access below what Role Hierarchy grants."
        },
        {
          id: "choice-owd-public-page-layout",
          title: "Set OWD to Public Read/Write and Hide Confidential Deals Using Record Types & Page Layouts",
          verdict: "anti-pattern",
          verdictLabel: "Critical Security Breach",
          rationale:
            "Page Layouts and Record Types are UI convenience tools, NOT security controls. Users with `Public Read/Write` OWD can still view and edit all records via Reports, List Views, SOQL, and API."
        },
        {
          id: "choice-manual-sharing",
          title: "Insert `Deal_Pipeline__Share` Rows Using `RowCause.Manual` from Apex",
          verdict: "acceptable",
          verdictLabel: "Fragile on Owner Change",
          rationale:
            "While inserting `__Share` rows with `RowCause.Manual` works initially, Salesforce automatically DELETES all `Manual` share rows whenever the record's `OwnerId` changes! Using a custom Apex Sharing Reason (`RowCause.Deal_Squad__c`) persists across owner transfers."
        }
      ],
      guardrails: [
        {
          id: "gr-1",
          isRequired: true,
          label: "Remember the Salesforce Security Golden Rule: OWD sets the baseline lock; Role Hierarchy, Sharing Rules, and Apex Sharing ONLY open access wider; **Restriction Rules** act as a top-level filter to hide records.",
          explanation:
            "Prior to Restriction Rules, the only way to hide a record from a Role Hierarchy manager was disabling `Grant Access Using Hierarchies` on the custom object."
        },
        {
          id: "gr-2",
          isRequired: true,
          label: "Define a Custom Apex Sharing Reason (`Schema.Deal_Pipeline__Share.RowCause.Deal_Squad__c`) so programmatic shares are NOT wiped out when `OwnerId` changes.",
          explanation:
            "Standard `RowCause.Manual` shares are purged by the platform on record ownership transfer; custom Apex Sharing Reasons survive."
        },
        {
          id: "gr-3",
          isRequired: true,
          label: "Run the `Deal_Team_Member__c` sharing trigger helper class as `without sharing` (or `inherited sharing` from trigger) because inserting `__Share` rows requires elevated privileges.",
          explanation:
            "Standard users modifying a team table often lack direct `Modify All Data` permission to manipulate `__Share` tables directly."
        },
        {
          id: "gr-4",
          isRequired: false,
          label: "`Grant Access Using Hierarchies` can be unchecked on standard objects like `Account`, `Opportunity`, and `Case`.",
          explanation:
            "False myth: `Grant Access Using Hierarchies` is permanently locked to `true` on standard objects and can only be disabled on custom objects."
        }
      ],
      decisionMatrix: {
        headers: ["Sharing Mechanism", "Dynamic per User?", "Survives Owner Change?", "Can Restrict Access?"],
        rows: [
          ["Criteria Sharing Rule", "No (Shares to Role/Group)", "Yes", "No (Additive only)"],
          ["Manual Sharing (`RowCause.Manual`)", "Yes", "No (Deleted on Owner change)", "No (Additive only)"],
          ["Apex Managed Sharing (Custom `RowCause`)", "Yes (Trigger-driven)", "Yes", "No (Additive only)"],
          ["Restriction Rules", "Filters by User/Record criteria", "Yes", "Yes (Filters out granted rows)"]
        ]
      },
      curveball:
        "Interviewer Curveball: 'What if `Deal_Pipeline__c` is on the Detail side of a Master-Detail relationship with `Account`?' Answer: Detail objects in a Master-Detail relationship do NOT have an `OwnerId` field or their own `__Share` table (`Controlled by Parent`). To use Apex Managed Sharing on `Deal_Pipeline__c`, you must either share the parent `Account` (`AccountShare`) or convert the relationship to a Lookup."
    },
    {
      id: "arch-omnistudio-agentforce",
      category: "OmniStudio & Agentforce",
      difficulty: "4-5 YoE Modern Stack",
      title: "OmniStudio Data Layer & Agentforce Grounding Architecture",
      relatedAssetId: "content-sfdc-interview-prep-omnistudio-6-omnistudio-selection-matrix-png",
      constraints: [
        "UI: FlexCard & OmniScript guided insurance claim intake",
        "Data Source: Combine 1 Salesforce SObject (`Policy__c`) + 1 external REST API (`FraudScoreAPI`) + conditional branching",
        "AI Assistant: Agentforce Service Agent must answer customer policy questions with zero PII leakage to external LLMs"
      ],
      prompt:
        "You are designing an insurance claim portal using OmniStudio and Agentforce: (1) A FlexCard must fetch fields from a single `Policy__c` record with minimal CPU overhead, (2) an OmniScript step must orchestrate a conditional REST callout to `FraudScoreAPI` and transform the response into `Claim__c`, and (3) an Agentforce Service Agent must ground answers in live policy data while masking SSNs/Credit Cards before hitting the external LLM. Which architecture blueprint do you choose?",
      choices: [
        {
          id: "choice-turbo-ip-trustlayer",
          title: "(1) DataRaptor Turbo Extract for single-object FlexCard • (2) Integration Procedure + DataRaptor Load for multi-source OmniScript • (3) Agentforce Prompt Template grounded via Flow/Apex + Einstein Trust Layer",
          verdict: "optimal",
          verdictLabel: "Optimal 4–5 YoE Choice",
          rationale:
            "Follows the OmniStudio Selection Matrix: **Turbo Extract** skips complex JSON mapping for fast single-object reads; **Integration Procedures** batch server-side REST + DataRaptor calls in a single network trip; and **Agentforce + Einstein Trust Layer** masks PII and enforces Zero-Data Retention with external LLM providers."
        },
        {
          id: "choice-omniscript-client-calls",
          title: "Call 3 Separate DataRaptors and an HTTP Action Directly from the OmniScript Client Step",
          verdict: "anti-pattern",
          verdictLabel: "Chattiness & Network Latency",
          rationale:
            "Making multiple separate server round-trips directly from an OmniScript step degrades browser performance; an **Integration Procedure** consolidates all server actions into 1 round-trip."
        },
        {
          id: "choice-custom-openai-callout",
          title: "Build a Custom LWC that Sends Raw `Policy__c` Records Directly to an External OpenAI Endpoint via Apex",
          verdict: "anti-pattern",
          verdictLabel: "Compliance & PII Leak Risk",
          rationale:
            "Bypassing the **Einstein Trust Layer** sends unmasked PII (SSNs, policy numbers) to an external LLM without automatic tokenization, toxicity scoring, or zero-data retention guarantees."
        },
        {
          id: "choice-standard-dr-everything",
          title: "Use Standard DataRaptor Extract (with complex formula mappings) for Simple Single-Object Reads",
          verdict: "acceptable",
          verdictLabel: "Higher CPU & Heap Overhead",
          rationale:
            "Standard DataRaptor Extract works, but **DataRaptor Turbo Extract** is specifically engineered for single-object queries (plus parent relationship fields) with significantly lower Apex CPU time and heap consumption."
        }
      ],
      guardrails: [
        {
          id: "gr-1",
          isRequired: true,
          label: "Always use an **Integration Procedure** as the data source for FlexCards and OmniScripts whenever combining multiple DataRaptors, Apex classes, or REST callouts.",
          explanation:
            "Integration Procedures execute server-side in a single transaction/request, support conditional execution blocks, and offer Org/Session Scale Cache."
        },
        {
          id: "gr-2",
          isRequired: true,
          label: "Understand the **Einstein Trust Layer** lifecycle: Prompt Grounding -> PII Data Masking (Tokenization) -> Zero-Data Retention LLM Gateway -> Demasking & Toxicity Check -> Audit Trail.",
          explanation:
            "In 4–5 YoE interviews covering Agentforce, explaining how PII is replaced with tokens BEFORE leaving the Salesforce trust boundary and demasked on return is a key differentiator."
        },
        {
          id: "gr-3",
          isRequired: true,
          label: "Use **DataRaptor Turbo Extract** whenever reading from a single SObject (and its direct parent lookups) without needing custom formula transformations.",
          explanation:
            "Turbo Extract avoids the heavy JSON transformation engine of standard DataRaptor Extract."
        },
        {
          id: "gr-4",
          isRequired: false,
          label: "Agentforce Autonomous Agents execute Apex actions in system mode without respecting the running user's permissions or Einstein Trust Layer guardrails.",
          explanation:
            "False myth: Agentforce Planner actions respect the assigned user/agent permissions, topic instructions, and Einstein Trust Layer guardrails."
        }
      ],
      decisionMatrix: {
        headers: ["Tool", "Single vs Multi-Source", "Supports REST / Apex?", "CPU Efficiency", "Ideal Role"],
        rows: [
          ["DataRaptor Turbo Extract", "1 SObject (+ Parent fields)", "No", "Highest (Fastest)", "Simple FlexCard / Lookup Reads"],
          ["DataRaptor Extract", "Multi-SObject", "Formulas only", "Moderate", "Complex JSON Restructuring"],
          ["DataRaptor Load", "1 or Linked SObjects", "No", "High", "DML Upsert / Insert from JSON"],
          ["Integration Procedure", "Multi-Source Orchestrator", "Yes (REST, Apex, DR)", "High (1 Network Hop)", "Primary Backend for OmniScript/FlexCard"]
        ]
      },
      curveball:
        "Interviewer Curveball: 'What if the external `FraudScoreAPI` inside the Integration Procedure times out after 15 seconds, and you don't want the customer's entire OmniScript intake to crash?' Answer: Wrap the HTTP Action inside a **Try-Catch Block** element in the Integration Procedure, return a fallback status (`Fraud_Check_Status__c = 'Pending Async Review'`), and enqueue an asynchronous retry."
    },
    {
      id: "arch-ldv-account-data-skew",
      category: "Async & LDV",
      difficulty: "Senior Architect",
      title: "Large Data Volumes (LDV): Solving Account Ownership & Lookup Data Skew at 5M Rows",
      relatedAssetId: "content-sfdc-interview-prep-admin-masterdetail-and-lookup-png",
      constraints: [
        "Volume: 4.5 Million `Case` and `Unassigned_Contact__c` records",
        "Symptom: `UNABLE_TO_LOCK_ROW` errors during concurrent bulk integrations and 45-second Role Hierarchy recalculations",
        "Root Cause: 85,000 child records parked under a single 'Generic Bucket Account' owned by 1 Integration User"
      ],
      prompt:
        "Your production org suffers from frequent `UNABLE_TO_LOCK_ROW` exceptions during concurrent API imports and slow sharing recalculations. Investigation reveals 85,000 child `Case` and `Contact` records pointing to a single 'Unassigned Bucket Account' owned by one Integration User. Which architectural remediation plan do you execute?",
      choices: [
        {
          id: "choice-skew-sharding",
          title: "Eliminate Account & Ownership Skew: Shard Bucket Accounts (< 10,000 children per parent), assign owners without a Role (or at top of hierarchy), and sort bulk loads by `AccountId`",
          verdict: "optimal",
          verdictLabel: "Optimal 4–5 YoE Choice",
          rationale:
            "Follows Salesforce LDV best practices: keeping child records strictly below the **10,000-child threshold** per parent prevents parent row-lock contention; removing the skewed owner from the Role Hierarchy prevents cascading upward sharing recalculations; and `ORDER BY AccountId` groups child updates into the same 200-record batch chunk."
        },
        {
          id: "choice-convert-master-detail",
          title: "Convert the `Case -> Account` Lookup Relationship into a Master-Detail Relationship",
          verdict: "anti-pattern",
          verdictLabel: "Worsens Parent Lock Contention",
          rationale:
            "Master-Detail relationships tightly couple child saves to parent roll-up summary locks, making `UNABLE_TO_LOCK_ROW` even worse when 85,000 children share a single parent."
        },
        {
          id: "choice-without-sharing-everything",
          title: "Mark All Apex Classes as `without sharing` to Bypass Record Locks",
          verdict: "anti-pattern",
          verdictLabel: "Misunderstanding of Database Locks",
          rationale:
            "`without sharing` only bypasses OWD/Sharing Rule visibility checks; it does NOT bypass PostgreSQL/Oracle database-level parent row locks (`UNABLE_TO_LOCK_ROW`) during DML."
        },
        {
          id: "choice-for-update-everywhere",
          title: "Add `FOR UPDATE` to Every SOQL Query in All Triggers",
          verdict: "acceptable",
          verdictLabel: "Partial Mitigation Only",
          rationale:
            "While `FOR UPDATE` serializes lock acquisition within a 10-second wait window, it does not fix the underlying 85,000-child skew or sharing table (`__Share`) recalculation bottleneck."
        }
      ],
      guardrails: [
        {
          id: "gr-1",
          isRequired: true,
          label: "Enforce the **10,000-record threshold** rule: no single parent record should have more than 10,000 child records, and no single user should own more than 10,000 records.",
          explanation:
            "10,000 is Salesforce's documented architecture threshold for Account Skew, Lookup Skew, and Ownership Skew."
        },
        {
          id: "gr-2",
          isRequired: true,
          label: "If an Integration User must own >10,000 records, place that user **outside the Role Hierarchy** (or at the very top) so ownership changes do not trigger cascading upward role-sharing recalculations.",
          explanation:
            "Every time an owner inside a deep Role Hierarchy changes, Salesforce recalculates access for every manager above them."
        },
        {
          id: "gr-3",
          isRequired: true,
          label: "Sort incoming bulk API / Data Loader batches by the parent foreign key (`ORDER BY AccountId`) so concurrent threads do not fight over the same parent Account lock simultaneously.",
          explanation:
            "Sorting by parent ID ensures all children for Account A are processed in one thread rather than across 10 parallel batch threads."
        },
        {
          id: "gr-4",
          isRequired: false,
          label: "`without sharing` disables database row locking on parent records during concurrent child inserts.",
          explanation:
            "False myth: Database row locking is enforced by the transactional storage engine regardless of Apex sharing keywords."
        }
      ],
      decisionMatrix: {
        headers: ["Skew Type", "Threshold Limit", "Primary Symptom", "Architectural Fix"],
        rows: [
          ["Account Data Skew", "> 10,000 children on 1 Account", "`UNABLE_TO_LOCK_ROW` on child DML", "Shard into Pool of Bucket Accounts + Sort by `AccountId`"],
          ["Ownership Skew", "> 10,000 records owned by 1 User", "Slow Role Hierarchy / Sharing Recalc", "Remove Owner's Role or Place at Top of Hierarchy"],
          ["Lookup Skew", "> 10,000 records pointing to 1 Lookup", "Save lock contention on Lookup target", "Use Picklist / Custom Metadata instead of Lookup Object"]
        ]
      },
      curveball:
        "Interviewer Curveball: 'What if a Lookup field only points to 25 static values like `Country__c` or `Currency_Code__c`, and 2 million Orders look up to the `USA` Country record?' Answer: That is classic **Lookup Skew**. Replace the custom `Country__c` Lookup object with a **Global Picklist Value Set** or validate against cached **Custom Metadata Types (`__mdt`)**, which require zero database foreign-key locks on save."
    },
    {
      id: "arch-lwc-communication-matrix",
      category: "LWC & UI Layer",
      difficulty: "4-5 YoE Core",
      title: "Component Communication Architecture: CustomEvent vs. @api Method vs. LMS vs. EMP API",
      relatedAssetId: "content-sfdc-interview-prep-lwc-communication-lwc-png",
      constraints: [
        "Path 1: Child Filter Bar LWC notifies its direct Parent Data Table LWC",
        "Path 2: Independent LWC on the Left Sidebar updates an Aura Component and an LWC on the Right Utility Bar",
        "Path 3: Server-side Batch Apex job notifies an open LWC dashboard when async processing finishes"
      ],
      prompt:
        "An enterprise console app requires three communication pathways: (1) a child LWC passing selected filter criteria up to its direct parent LWC, (2) two sibling components (one LWC, one legacy Aura component) in separate regions of a Lightning Record Page communicating without a shared parent, and (3) a background Batch Apex job pushing a live completion alert to the user's open LWC dashboard. How do you map each pathway?",
      choices: [
        {
          id: "choice-event-lms-emp",
          title: "Path 1: Standard DOM `CustomEvent` • Path 2: Lightning Message Service (`lightning/messageService`) • Path 3: Platform Event + `lightning/empApi`",
          verdict: "optimal",
          verdictLabel: "Optimal 4–5 YoE Choice",
          rationale:
            "Uses the lightest native mechanism for each boundary: standard DOM `CustomEvent` for Child-to-Parent, **Lightning Message Service (LMS)** for cross-DOM sibling communication bridging LWC/Aura/VF, and **Platform Events + `lightning/empApi`** for Server-to-Client push notifications."
        },
        {
          id: "choice-lms-for-everything",
          title: "Use Lightning Message Service (LMS) for All Three Pathways, Including Parent-Child and Server-to-Client",
          verdict: "anti-pattern",
          verdictLabel: "Over-Engineering & No Server Push",
          rationale:
            "Using LMS between a tightly coupled parent and child pollutes global page events, and LMS is strictly a client-side browser bus—Apex cannot publish directly to an LMS MessageChannel."
        },
        {
          id: "choice-bubbles-composed-true",
          title: "Dispatch `CustomEvent` with `bubbles: true, composed: true` for All Component Communication Across the Page",
          verdict: "anti-pattern",
          verdictLabel: "Shadow DOM Anti-Pattern",
          rationale:
            "Setting `bubbles: true, composed: true` forces a DOM event to pierce all Shadow DOM boundaries up to `window`, creating brittle name collisions, and still cannot reach sibling branches outside the ancestor tree."
        },
        {
          id: "choice-polling-apex",
          title: "Use `setInterval()` Every 2 Seconds Calling Imperative Apex to Check Batch Completion",
          verdict: "acceptable",
          verdictLabel: "Wastes API & Apex Limits",
          rationale:
            "Polling Apex every 2 seconds across 500 concurrent users generates 15,000 requests/minute; publishing a Platform Event in Batch `finish()` and subscribing via `lightning/empApi` uses CometD push with zero polling."
        }
      ],
      guardrails: [
        {
          id: "gr-1",
          isRequired: true,
          label: "Default `CustomEvent` to `bubbles: false, composed: false` for direct Child-to-Parent communication so events stay encapsulated within the immediate shadow boundary.",
          explanation:
            "Only use `bubbles: true, composed: false` for internal slot/template bubbling; avoid `composed: true` in application components."
        },
        {
          id: "gr-2",
          isRequired: true,
          label: "Pass `{ scope: APPLICATION_SCOPE }` to LMS `subscribe()` when components reside across different utility bars or console tabs, and always call `unsubscribe()` in `disconnectedCallback()`.",
          explanation:
            "Without `APPLICATION_SCOPE`, LMS only delivers messages to components in the currently active tab/region."
        },
        {
          id: "gr-3",
          isRequired: true,
          label: "Note that `lightning/empApi` is supported in Desktop Lightning Experience / Console, not in Experience Cloud guest/portal sites (where polling or custom WebSockets are needed).",
          explanation:
            "Mentioning `empApi` limits (CometD streaming allocations and Experience Cloud restrictions) signals real 4–5 YoE production experience."
        },
        {
          id: "gr-4",
          isRequired: false,
          label: "Parent LWCs pass data down to Child LWCs by firing a `CustomEvent` downward.",
          explanation:
            "False myth: Events go UP (Child -> Parent); data and imperative commands go DOWN (Parent -> Child) via `@api` public properties and `@api` public methods."
        }
      ],
      decisionMatrix: {
        headers: ["Direction / Scope", "Recommended Pattern", "Crosses Shadow DOM?", "Supports Aura / VF?"],
        rows: [
          ["Parent -> Child", "`@api` Property / `@api` Method", "Direct Binding", "Yes (LWC inside Aura)"],
          ["Child -> Direct Parent", "`this.dispatchEvent(new CustomEvent('select'))`", "Single Boundary", "Yes"],
          ["Unrelated Siblings on Page", "Lightning Message Service (LMS)", "Yes (Page/App Bus)", "Yes (LWC, Aura, VF)"],
          ["Server (Apex) -> Client LWC", "Platform Event (`__e`) + `lightning/empApi`", "Yes (CometD Push)", "Yes"]
        ]
      },
      curveball:
        "Interviewer Curveball: 'What if a Parent LWC calls `this.template.querySelector('c-child').resetForm()` inside the Parent's `connectedCallback()`, and it throws `Cannot read properties of null`?' Answer: In `connectedCallback()`, the Parent's template and Child LWCs have not rendered yet! You must either pass state down reactively via an `@api` property or call the child's `@api` method inside an event handler or `renderedCallback()`."
    },
    {
      id: "arch-integration-oauth-named-cred",
      category: "Integration Patterns",
      difficulty: "4-5 YoE Core",
      title: "Authentication & Security Architecture: Named Credentials vs. OAuth 2.0 JWT Bearer vs. Web Server Flow",
      relatedAssetId: "content-sfdc-interview-prep-integration-extvsnamedcredvsconnectedapp-png",
      constraints: [
        "Direction 1 (Inbound): Headless AWS Lambda middleware syncing nightly inventory into Salesforce REST API (no human browser)",
        "Direction 2 (Outbound): Salesforce Apex calling an external Snowflake / Mulesoft API using per-environment OAuth 2.0 credentials without secrets in code"
      ],
      prompt:
        "You are securing a bidirectional enterprise integration: (1) Inbound: an automated, headless AWS Lambda job must authenticate into Salesforce's REST API every night with no interactive user login or hardcoded password that expires on password reset; (2) Outbound: Salesforce Apex must call an external Mulesoft API with automatic OAuth token refresh and zero secrets stored in Apex or Custom Settings. Which authentication architecture do you specify?",
      choices: [
        {
          id: "choice-jwt-and-ext-named-cred",
          title: "Inbound: OAuth 2.0 JWT Bearer Flow (or Client Credentials Flow) via Connected App / External Client App • Outbound: Named Credential + External Credential",
          verdict: "optimal",
          verdictLabel: "Optimal 4–5 YoE Choice",
          rationale:
            "For headless server-to-server inbound auth, **OAuth 2.0 JWT Bearer Flow** uses an X.509 certificate signature (no user password or interactive browser needed). For outbound Apex callouts, **Named Credentials paired with External Credentials** handle OAuth token exchange, secret encryption, and endpoint URL rotation declaratively."
        },
        {
          id: "choice-webserver-and-custom-settings",
          title: "Inbound: OAuth 2.0 Web Server Flow (Authorization Code) • Outbound: Store Bearer Token in Protected Custom Metadata",
          verdict: "anti-pattern",
          verdictLabel: "Breaks Headless & Token Rotation",
          rationale:
            "OAuth 2.0 Web Server Flow requires an interactive browser redirect and human consent screen, which fails in a headless AWS Lambda cron job. Storing tokens in Custom Metadata requires manual metadata deployments whenever short-lived access tokens expire."
        },
        {
          id: "choice-username-password-flow",
          title: "Inbound: OAuth 2.0 Username-Password Flow with Security Token • Outbound: Hardcoded `Authorization` Header in `HttpRequest`",
          verdict: "anti-pattern",
          verdictLabel: "Security Audit Failure",
          rationale:
            "Username-Password flow is blocked by default in modern Salesforce orgs, exposes raw credentials, and breaks on password rotation."
        },
        {
          id: "choice-legacy-named-cred-only",
          title: "Use a Legacy Named Credential for Both Inbound and Outbound Authentication",
          verdict: "anti-pattern",
          verdictLabel: "Direction Confusion",
          rationale:
            "Named Credentials only authenticate **Outbound** callouts from Salesforce to an external system; **Inbound** calls into Salesforce require a Connected App / External Client App."
        }
      ],
      guardrails: [
        {
          id: "gr-1",
          isRequired: true,
          label: "Distinguish clearly in interviews: **Connected App / External Client App** = Inbound gatekeeper INTO Salesforce; **Named Credential + External Credential** = Outbound vault FROM Salesforce.",
          explanation:
            "Mixing up Named Credentials and Connected Apps is one of the most common 4–5 YoE integration interview traps."
        },
        {
          id: "gr-2",
          isRequired: true,
          label: "In OAuth 2.0 JWT Bearer Flow, pre-authorize the integration user's Profile or Permission Set on the Connected App (`Admin approved users are pre-authorized`) and upload the X.509 public certificate.",
          explanation:
            "JWT Bearer Flow never prompts for interactive consent, so the Connected App must pre-authorize the Permitted Users policy via Permission Set."
        },
        {
          id: "gr-3",
          isRequired: true,
          label: "Bind the External Credential Principal to users via a **Permission Set** (`External Credential Principal Access`) so only authorized users/processes can execute the outbound callout.",
          explanation:
            "Modern Named Credentials enforce least-privilege callout access by mapping External Credential Principals to Permission Sets."
        },
        {
          id: "gr-4",
          isRequired: false,
          label: "OAuth 2.0 JWT Bearer Flow returns a `refresh_token` alongside the `access_token`.",
          explanation:
            "False myth: JWT Bearer Flow does NOT issue a `refresh_token`; when the `access_token` expires, the headless client simply signs and submits a fresh JWT assertion."
        }
      ],
      decisionMatrix: {
        headers: ["OAuth Flow / Tool", "Direction", "Human Browser Needed?", "Credential Mechanism"],
        rows: [
          ["OAuth 2.0 Web Server Flow", "Inbound (User-driven)", "Yes (Redirect + Consent)", "Authorization Code + Refresh Token"],
          ["OAuth 2.0 JWT Bearer Flow", "Inbound (Server-to-Server)", "No (Headless)", "X.509 Digital Certificate Signature"],
          ["Named + External Credential", "Outbound (Apex/Flow Callout)", "Configured once by Admin", "Platform-Managed Token Vault + Permission Set"]
        ]
      },
      curveball:
        "Interviewer Curveball: 'What if the external API requires a custom `X-Correlation-ID` header and a custom HMAC header generated per request using a secret key?' Answer: Use a **Custom Header** on the External Credential / Named Credential with Salesforce Formula functions (`{!$Credential.ExternalCred.Secret}`), which injects the secret at the platform callout boundary without ever exposing the raw string to Apex debug logs."
    }
  ];

  function evaluateArchitectureScenario(scenario, selectedChoiceId, selectedGuardrailIds) {
    if (!scenario) {
      return {
        scorePercent: 0,
        passed: false,
        selectedChoice: null,
        optimalChoice: null,
        guardrailResults: []
      };
    }

    const choices = scenario.choices || [];
    const optimalChoice = choices.find((c) => c.verdict === "optimal") || choices[0];
    const selectedChoice = choices.find((c) => c.id === selectedChoiceId) || null;

    let choiceScoreRatio = 0;
    if (selectedChoice) {
      if (selectedChoice.verdict === "optimal") choiceScoreRatio = 1;
      else if (selectedChoice.verdict === "acceptable") choiceScoreRatio = 0.55;
      else choiceScoreRatio = 0;
    }

    const selectedGrSet = new Set(selectedGuardrailIds || []);
    let correctGrDecisions = 0;
    const guardrailResults = (scenario.guardrails || []).map((gr) => {
      const checked = selectedGrSet.has(gr.id);
      const isCorrect = checked === Boolean(gr.isRequired);
      if (isCorrect) correctGrDecisions += 1;

      let status = "correct-skip";
      if (gr.isRequired && checked) status = "hit";
      else if (gr.isRequired && !checked) status = "missed";
      else if (!gr.isRequired && checked) status = "trap-triggered";

      return {
        id: gr.id,
        label: gr.label,
        isRequired: Boolean(gr.isRequired),
        checked,
        status,
        explanation: gr.explanation
      };
    });

    const totalGr = (scenario.guardrails || []).length || 1;
    const grScoreRatio = correctGrDecisions / totalGr;

    // 55% weight on Primary Architecture Choice, 45% weight on Guardrails & Trade-Off Defense
    const scorePercent = Math.max(
      0,
      Math.min(100, Math.round((choiceScoreRatio * 0.55 + grScoreRatio * 0.45) * 100))
    );
    const passed =
      selectedChoice?.verdict === "optimal" &&
      guardrailResults.every((r) => r.status === "hit" || r.status === "correct-skip");

    return {
      scorePercent,
      passed,
      selectedChoice,
      optimalChoice,
      guardrailResults
    };
  }

  root.ARCHITECT_SCENARIOS = ARCHITECT_SCENARIOS;
  root.evaluateArchitectureScenario = evaluateArchitectureScenario;
})(typeof window !== "undefined" ? window : globalThis);
