// Curated 4-to-5 YoE Senior Salesforce Interview Talking Points for all 93 study assets.
// Each entry maps 1:1 to a study asset via `assetId` (and fallback `patterns`) with:
// - question: Senior/Lead interview prompt
// - answer30s: Crisp 30-second architectural pitch
// - example: Real-world enterprise scenario or STAR project story
// - followUp: Deep-dive follow-up probe for 4-5 YoE candidates
// - gotcha: Production trap, governor limit edge case, or common misconception

window.INTERVIEW_TALKING_POINTS = [
  // ============================================================================
  // 1. ADMIN & SECURITY (12 ASSETS)
  // ============================================================================
  {
    id: "admin-approval-process",
    assetId: "content-sfdc-interview-prep-admin-approvalprocess-png",
    patterns: [/approvalprocess/i],
    title: "Salesforce Approval Processes vs Custom Orchestration",
    question: "When do you use a standard Salesforce Approval Process versus Flow Orchestrator or Apex-driven approvals?",
    answer30s: "Use standard Approval Processes when you need built-in record locking, delegated approver hierarchies, email/Slack reply approvals, and audit trails in `ProcessInstance`. Choose Flow Orchestrator or Apex when approval routing requires dynamic multi-object queries, parallel group quorums, or mid-flight step recalculation.",
    example: "On enterprise Quote discounting: <15% auto-approves in a Before-Save Flow; 15–30% enters a standard Approval Process locking the Quote and routing to Regional Sales Manager; >30% chains a second step to VP Finance.",
    followUp: "How do you trigger and approve records programmatically from LWC or Apex? (`Approval.ProcessSubmitRequest`, `Approval.ProcessWorkitemRequest`, and `Approval.process()`).",
    gotcha: "Record locking in an Approval Process does NOT stop System Administrators or `without sharing` Apex from editing the record unless you explicitly check `Approval.isLocked(recordId)`."
  },
  {
    id: "admin-assign-vs-esc-rules",
    assetId: "content-sfdc-interview-prep-admin-assign-vs-esc-rules-png",
    patterns: [/assign_vs_esc_rules/i],
    title: "Assignment Rules vs Escalation Rules Architecture",
    question: "How do Case/Lead Assignment Rules and Case Escalation Rules differ in execution timing and evaluation order?",
    answer30s: "Assignment Rules run synchronously during record creation/update (step 9 of Order of Execution) to set a single Owner (User or Queue) using the first matching rule entry. Escalation Rules evaluate SLA breaches asynchronously using Business Hours to re-route Cases or notify management when response/resolution milestones are missed.",
    example: "Inbound P1 Telecom outage Case: Assignment Rule routes to 'Tier-2 Network Queue' immediately; Escalation Rule fires if `Status == 'New'` after 30 minutes of 24/7 Business Hours and reassigns to the Duty Manager.",
    followUp: "Why don't Assignment Rules fire automatically when a Case or Lead is inserted via Apex or REST API, and how do you force them to run? (`Database.DMLOptions.AssignmentRuleHeader.useDefaultRule = true`).",
    gotcha: "Only ONE Assignment Rule can be active per object at a time, and rule entries stop evaluating at the very first match—if your sort order puts a broad rule before a specific rule, the specific rule never fires."
  },
  {
    id: "admin-audit-trail-vs-field-tracking",
    assetId: "content-sfdc-interview-prep-admin-audit-trail-vs-field-tracking-png",
    patterns: [/audit trail vs field tracking/i],
    title: "Setup Audit Trail vs Field History Tracking & Shield",
    question: "Compare Setup Audit Trail and Field History Tracking, and explain how you scale auditing for regulated enterprise orgs.",
    answer30s: "Setup Audit Trail logs metadata and admin configuration changes (profiles, flows, Apex deployments) for 180 days. Field History Tracking logs data value changes (`OldValue` / `NewValue`) in `Object__History` for up to 20 fields per object (retained 18 months online, 24 via API). For >20 fields or 10-year retention, use Salesforce Shield Field Audit Trail.",
    example: "In an insurance claims org, Field History Tracking monitors `Claim_Amount__c` and `Status__c` on `Claim__c`, while Setup Audit Trail proves to SOX auditors who modified a Permission Set in production.",
    followUp: "Why do `Object__History` assertions often fail inside Apex unit tests? (Salesforce does not commit History records during test execution unless you mock the history wrapper or query via a DAO layer).",
    gotcha: "Long Text Area, Rich Text, Roll-Up Summary, and Formula fields CANNOT track old and new values in standard Field History Tracking—Long Text only logs that 'field was changed'."
  },
  {
    id: "admin-experience-cloud-concepts",
    assetId: "content-sfdc-interview-prep-admin-experience-cloud-concepts-png",
    patterns: [/experience cloud concepts/i],
    title: "Experience Cloud Licenses & Sharing Architecture",
    question: "How do you choose between Customer Community, Customer Community Plus, and Partner Community licenses, and how does sharing differ for each?",
    answer30s: "Customer Community (high-volume B2C, millions of users) does NOT have Roles or standard Sharing Rules—it uses lightweight Sharing Sets and Account Relationships. Customer Community Plus (B2B support/portals) adds Roles, Role Hierarchy, and Apex Managed Sharing. Partner Community adds full Sales CRM objects (Leads, Opportunities, Campaigns).",
    example: "For 500,000 insurance policyholders viewing their own policies and claims, use Customer Community with a Sharing Set matching `User:Contact.Account == Claim__c:Policyholder_Account__c`.",
    followUp: "What happens to org performance if you assign too many Account Roles per Partner Account? (Role explosion slows down sharing recalculation across the entire org; limit partner account roles to 1–3 roles and use Account Role Optimization).",
    gotcha: "Guest Users on Experience Cloud sites cannot own records, cannot be granted 'View All'/'Modify All', and require explicit Guest User Sharing Rules (which only grant Read-Only access)."
  },
  {
    id: "admin-master-detail-vs-lookup",
    assetId: "content-sfdc-interview-prep-admin-masterdetail-and-lookup-png",
    patterns: [/masterdetail and lookup/i],
    title: "Master-Detail vs Lookup Data Skew & Sharing",
    question: "Beyond cascade delete and Roll-Up Summaries, what are the architectural trade-offs between Master-Detail and Lookup relationships at scale?",
    answer30s: "Master-Detail tightly couples security (`Controlled by Parent`), removes the child's `OwnerId` field, enforces cascade delete, and enables native Roll-Up Summary fields (up to 40). Lookup keeps independent ownership/OWD, allows optional `Clear value` or `Don't allow deletion`, and avoids parent-record locking bottlenecks when paired with careful indexing.",
    example: "Invoice (Master) -> Invoice Line Item (Detail) uses Master-Detail because line items have no independent owner and roll up to `Invoice_Total__c`. Case -> Asset uses Lookup so deleting an Asset doesn't wipe historical support Cases.",
    followUp: "What is Ownership Data Skew and Lookup Skew when a single parent record has >10,000 child records? (Concurrent updates to child records lock the parent record, causing `UNABLE_TO_LOCK_ROW` errors).",
    gotcha: "You cannot convert a Lookup to Master-Detail if ANY existing record has a null lookup value, and custom objects are capped at 2 Master-Detail relationships."
  },
  {
    id: "admin-order-of-execution",
    assetId: "content-sfdc-interview-prep-admin-order-of-execution-png",
    patterns: [/order of execution/i],
    title: "Salesforce Save Order of Execution (20-Step Deep Dive)",
    question: "Walk me through the exact Order of Execution when a record is saved, highlighting where Before-Save Flows, Triggers, Validation Rules, and Roll-Ups sit.",
    answer30s: "1. Load original record -> 2. Override with new values -> 3. System validation -> 4. Record-Triggered Before-Save Flows -> 5. `before` Apex Triggers -> 6. Custom Validation Rules -> 7. Duplicate Rules -> 8. Save to DB (not committed) -> 9. `after` Apex Triggers -> 10. Assignment/Auto-Response/Workflow Rules (can re-trigger before/after once) -> 11. Record-Triggered After-Save Flows -> 12. Escalation/Entitlement -> 13. Parent Roll-Up Summaries (triggers parent save!) -> 14. Criteria-based Sharing -> 15. Commit DML -> 16. Post-commit (Async Apex, Platform Events, emails).",
    example: "If you set a required field inside a Before-Save Flow (Step 4) or Before Trigger (Step 5), Custom Validation Rules (Step 6) will pass. If you wait until an After-Save Flow, validation rules have already failed.",
    followUp: "Wait—do Before-Save Flows run BEFORE or AFTER `before` Apex Triggers? (Before-Save Flows execute at Step 4, immediately BEFORE `before` Apex Triggers at Step 5!).",
    gotcha: "System validation (required layout fields, field formats) runs twice when a Workflow field update occurs, whereas Custom Validation Rules are skipped on the workflow re-run."
  },
  {
    id: "admin-owd",
    assetId: "content-sfdc-interview-prep-admin-owd-png",
    patterns: [/\bowd\.png\b|\bowd\b/i],
    title: "Organization-Wide Defaults (OWD) & Implicit Sharing",
    question: "How do Organization-Wide Defaults interact with Implicit Sharing on Account, Contact, Case, and Opportunity?",
    answer30s: "OWD defines the most restrictive baseline record access (`Private`, `Public Read Only`, `Public Read/Write`, `Controlled by Parent`). Even when OWD is `Private`, Salesforce enforces built-in Implicit Sharing: `Parent Implicit` gives an Account owner Read access to child Opportunities/Cases/Contacts, and `Child Implicit` gives a child Opportunity/Case owner Read-Only access to the parent Account.",
    example: "Set `Account` OWD to `Private` and `Contact` to `Controlled by Parent`. When a rep is assigned an Opportunity on someone else's Account, Child Implicit Sharing automatically lets the rep view the parent Account.",
    followUp: "When a change to OWD from `Public` to `Private` is deployed in an org with 15 million records, what happens behind the scenes? (Salesforce runs an asynchronous background Sharing Recalculation job that rebuilds `Object__Share` tables).",
    gotcha: "No sharing mechanism (Role Hierarchy, Sharing Rules, Teams) can ever restrict access below OWD—only Restriction Rules can filter down records that a user would otherwise see."
  },
  {
    id: "admin-profile-vs-permissionset",
    assetId: "content-sfdc-interview-prep-admin-profile-vs-permissionset-jpg",
    patterns: [/profile_vs_permissionset/i],
    title: "Profiles vs Permission Sets & Permission Set Groups",
    question: "Why is Salesforce moving away from Profile-based permissions toward Permission Sets and Muting Permission Sets?",
    answer30s: "A User has exactly ONE Profile (which controls baseline defaults: Login IP/Hours, Default Record Type, Page Layout assignments) and MANY Permission Sets (which grant additive functional CRUD, FLS, and system permissions). Permission Set Groups bundle Permission Sets by job persona, and Muting Permission Sets selectively revoke specific permissions within a group without cloning.",
    example: "Instead of maintaining 45 regional Sales Profiles, create 1 'Minimum Access - Salesforce' Profile, 1 'Sales Rep' Permission Set Group, and use a Muting Permission Set to mute 'Delete Opportunity' for Junior Reps.",
    followUp: "Can a Muting Permission Set mute a permission that was granted directly on the User's Profile? (No—muting only applies to permissions inside the Permission Set Group where the Muting Permission Set resides).",
    gotcha: "Profiles still exclusively control Login Hours, Login IP Ranges, and Page Layout assignments—those cannot be moved to Permission Sets."
  },
  {
    id: "admin-record-types-vs-page-layout",
    assetId: "content-sfdc-interview-prep-admin-record-types-vs-page-layout-png",
    patterns: [/record types vs page layout/i],
    title: "Record Types vs Page Layouts vs Dynamic Forms",
    question: "How do Record Types, Business Processes, Page Layouts, and Lightning Dynamic Forms work together—and when do you avoid creating a new Record Type?",
    answer30s: "Record Types segment distinct business processes (e.g., B2B vs B2C Opportunities), control picklist value subsets, and map `[Profile + Record Type] -> Page Layout`. Business Processes (`Sales Process`, `Support Process`, `Lead Process`) specifically control the lifecycle stage picklist (`StageName` / `Status`). Dynamic Forms replace multi-layout bloat by rendering fields/sections conditionally on a single Lightning Record Page.",
    example: "Avoid creating a new Record Type just to hide 4 fields when `Status == 'Closed'`. Keep 1 Record Type and use Lightning Dynamic Forms visibility rules (`Status Equals Closed`).",
    followUp: "What happens if you assign a Record Type to a Permission Set, or query `RecordTypeId` in Apex without hardcoding IDs? (Use `Schema.SObjectType.Opportunity.getRecordTypeInfosByDeveloperName().get('Enterprise').getRecordTypeId()`—never SOQL `RecordType`).",
    gotcha: "To create a Record Type on Opportunity, Case, Lead, or Solution, you MUST create the corresponding Sales/Support/Lead/Solution Process first—otherwise Salesforce blocks Record Type creation."
  },
  {
    id: "admin-sales-cloud-concepts",
    assetId: "content-sfdc-interview-prep-admin-sales-cloud-admin-concepts-png",
    patterns: [/sales cloud admin concepts/i],
    title: "Sales Cloud Data Model: Lead Conversion & Price Books",
    question: "Explain the Sales Cloud object architecture around Lead Conversion and the `Opportunity -> OpportunityLineItem -> PricebookEntry -> Product2` relationship.",
    answer30s: "Lead Conversion atomically creates or merges an Account, Contact, and optional Opportunity while mapping custom Lead fields via Lead Field Mapping. On Opportunities, products are NOT linked directly to `Product2`—an `OpportunityLineItem` junctions through `PricebookEntry` (which pairs `Product2Id` + `Pricebook2Id` + `CurrencyIsoCode` + `UnitPrice`), enforcing that all line items on an Opportunity share one `Pricebook2Id`.",
    example: "In a multi-currency B2B org, adding a product to a EUR Opportunity requires an active Standard PricebookEntry in EUR AND an active Custom PricebookEntry in EUR.",
    followUp: "In what exact order do triggers fire during `Database.convertLead()`? (Account insert/update -> Contact insert/update -> Opportunity insert -> Lead update with `IsConverted = true`).",
    gotcha: "You cannot insert a custom `PricebookEntry` in an Apex test class until you first insert a standard `PricebookEntry` using `Test.getStandardPricebookId()`."
  },
  {
    id: "admin-service-cloud-concepts",
    assetId: "content-sfdc-interview-prep-admin-service-cloud-admin-concepts-png",
    patterns: [/service cloud admin concepts/i],
    title: "Service Cloud Architecture: Omni-Channel, Entitlements & Milestones",
    question: "How do Omni-Channel Routing, Entitlements, and Case Milestones work together in an enterprise Service Cloud implementation?",
    answer30s: "Entitlements define a customer's support SLA tier (e.g., Gold 24/7 Support), Entitlement Processes attach time-tracked Case Milestones (First Response, Resolution) with warning/violation actions, and Omni-Channel routes work items (`PendingServiceRouting` -> `AgentWork`) via Queue-Based, Skill-Based, or External Routing based on agent capacity and presence.",
    example: "When a VIP customer submits an Email-to-Case, a before-save trigger attaches their active Entitlement, kicking off a 15-minute 'First Response' Milestone while Omni-Channel Skill-Based Routing matches `Skill = 'Billing_German'`.",
    followUp: "When do you choose Skill-Based Omni-Channel Routing over Queue-Based Routing? (When work requires combinations of dynamic attributes—like `Product + Language + Tier`—that would otherwise cause a combinatorial explosion of hundreds of queues).",
    gotcha: "Case Milestones do NOT automatically complete when an agent sends an email or closes a Case—you must explicitly set `CaseMilestone.CompletionDate = System.now()` in an After-Save Flow or Trigger."
  },
  {
    id: "admin-sfdc-security-model",
    assetId: "content-sfdc-interview-prep-admin-sfdc-security-model-png",
    patterns: [/sfdc_security_model/i],
    title: "End-to-End Salesforce Layered Security Architecture",
    question: "Walk through all 4 layers of the Salesforce Security Model and how you systematically troubleshoot a user who gets 'Insufficient Privileges'.",
    answer30s: "1. Org Level (SSO, MFA, IP Ranges, Login Hours) -> 2. Object Level (CRUD on Profile/Permission Sets) -> 3. Field Level (FLS Read/Edit) -> 4. Record Level (OWD baseline, opened up by Role Hierarchy, Sharing Rules, Teams, Manual Sharing, and Apex Managed Sharing; filtered down by Restriction Rules). Troubleshooting always checks Object CRUD first, then Record access (`UserRecordAccess`), then FLS.",
    example: "A user can view an Account via a Sharing Rule (`AccountShare.RowCause = 'Rule'`), but cannot edit `Credit_Limit__c` because they lack Edit FLS on that field, or cannot edit the record because the Sharing Rule only granted `Read` access.",
    followUp: "How do Restriction Rules and Scoping Rules differ? (Restriction Rules are a hard security boundary hiding records even if OWD/Sharing grants access; Scoping Rules are a soft UI default filter that does not revoke underlying record access).",
    gotcha: "Granting `View All` or `Modify All` on an Object at the Profile/Permission Set level completely bypasses OWD, Sharing Rules, and Restriction Rules for that object."
  },

  // ============================================================================
  // 2. AGENTFORCE (4 ASSETS)
  // ============================================================================
  {
    id: "agentforce-agents-overview",
    assetId: "content-sfdc-interview-prep-agentforce-agents-jpg",
    patterns: [/agentforce\/agents\.jpg|\bagents\b.*agentforce/i],
    title: "Agentforce Autonomous Architecture & Atlas Reasoning Engine",
    question: "How does an Agentforce autonomous agent differ from legacy Einstein Bots, and how does the Atlas Reasoning Engine execute actions?",
    answer30s: "Legacy Einstein Bots rely on rigid, pre-scripted decision trees and exact intent matching. Agentforce uses the Atlas Reasoning Engine: given Topics (natural-language instructions + scope guardrails) and Actions (Flows, Invocable Apex, Prompt Templates, Mulesoft APIs), the engine dynamically evaluates context, plans a multi-step action chain, grounds data through the Trust Layer, and executes within the running user's permissions.",
    example: "When a customer asks 'Cancel my delayed order and credit my wallet', the Atlas Reasoning Engine classifies the `Order_Management` topic, calls an Invocable Apex action to check carrier status, executes an Autolaunched Flow to issue store credit, and returns a grounded summary.",
    followUp: "How do you prevent an Agentforce agent from executing an action outside business policy? (Define deterministic Topic Instructions, set strict input/output descriptions on Invocable Actions, and enforce hard validation inside the underlying Flow/Apex).",
    gotcha: "The Atlas Reasoning Engine selects Topics and Actions based entirely on their natural-language `Classification Description`—vague descriptions cause the agent to hallucinate tool selection or pick the wrong action."
  },
  {
    id: "agentforce-einstein-trust-layer",
    assetId: "content-sfdc-interview-prep-agentforce-einstein-trust-layer-png",
    patterns: [/einstein_trust_layer/i],
    title: "Einstein Trust Layer & Zero Data Retention Pipeline",
    question: "Trace the exact lifecycle of a prompt through the Einstein Trust Layer from Salesforce to an external LLM and back.",
    answer30s: "Outbound: 1. Secure Data Retrieval (enforces running user's CRUD/FLS/Sharing) -> 2. Dynamic Grounding -> 3. Prompt Defense (system guardrails against prompt injection) -> 4. Data Masking (replaces PII/PCI with tokens like `<PERSON_1>`). LLM Boundary: Zero Data Retention gateway ensures the LLM provider never stores or trains on the payload. Inbound: 5. Toxicity & Bias Scoring -> 6. Data Demasking -> 7. Audit Trail logging in Data Cloud.",
    example: "When generating a Case summary with SSNs and credit card numbers, the Trust Layer masks `4111-XXXX` into `<CREDIT_CARD_0>` before sending to OpenAI, and demasks it upon return while logging toxicity scores in Data Cloud.",
    followUp: "Where are Einstein Trust Layer audit logs and feedback stored, and how are they queried? (They are written as Data Cloud DLOs/DMOs so compliance teams can audit prompt, masked prompt, response, and toxicity ratings).",
    gotcha: "If you make a direct HTTP callout from Apex to `api.openai.com` using your own API key instead of using the Salesforce Models API / Prompt Builder, you completely bypass the Einstein Trust Layer."
  },
  {
    id: "agentforce-grounding-technique",
    assetId: "content-sfdc-interview-prep-agentforce-grounding-technique-png",
    patterns: [/grounding_technique/i],
    title: "Agentforce Grounding Techniques: Structured vs RAG",
    question: "Compare structured CRM grounding (Merge Fields, Flow, Apex) with unstructured RAG (Retrieval-Augmented Generation via Data Cloud Vector DB) in Prompt Builder.",
    answer30s: "Structured grounding injects deterministic CRM record data into Prompt Templates using Record Merge Fields, Related Lists, Flow Prompt Elements, or `@InvocableMethod` Apex. Unstructured grounding uses Data Cloud Vector Search (RAG): documents/Knowledge articles are chunked, embedded into vector indexes, and queried via hybrid keyword + semantic similarity at runtime.",
    example: "For a Service Agent troubleshooting a hardware fault: Structured Flow grounding pulls the customer's exact `Asset` warranty status and recent `Case` history, while Data Cloud RAG retrieves the 3 most relevant paragraphs from a 400-page PDF technical manual.",
    followUp: "When should you use a Prompt-Triggered Flow versus an Apex class in a Prompt Template? (Use Prompt-Triggered Flow for declarative filtering/aggregations across related records; use Apex when you need complex Map joins, external callouts, or custom JSON formatting).",
    gotcha: "Dumping raw, unfiltered related lists into a Prompt Template wastes context-window tokens, increases latency, and degrades LLM accuracy ('lost in the middle' effect)—always pre-filter in Flow or Apex."
  },
  {
    id: "agentforce-types-of-agent",
    assetId: "content-sfdc-interview-prep-agentforce-types-of-agent-png",
    patterns: [/types_of_agent/i],
    title: "Agentforce Agent Types & Security Contexts",
    question: "How do Employee Agents (Copilot) and Customer-Facing Service/SDR Agents differ in execution security context and action design?",
    answer30s: "Employee-facing Agents run in the authenticated internal User's security context, inheriting their exact Profile, Permission Sets, and OWD/Sharing visibility. Autonomous Customer/Guest Agents (Service Agent, SDR Agent) run under a dedicated `Einstein Agent User` license with tightly scoped Permission Sets, requiring explicit record-verification actions (e.g., verifying Email + Order Number) before exposing private customer data.",
    example: "An internal Sales Coach Agent can summarize any Opportunity the rep owns via `WITH USER_MODE`; an external Service Agent on Experience Cloud must first run a `Verify_Customer_Identity` action and filter queries strictly by the verified `ContactId`.",
    followUp: "How does an autonomous Service Agent hand off a conversation to a human rep when confidence is low or sentiment turns negative? (Via the standard `Escalation` topic which routes the messaging session through Omni-Channel to an agent queue with a generated summary).",
    gotcha: "Never grant 'View All Data' to the `Einstein Agent User` profile for an external Service Agent—if a user crafts an indirect prompt injection, an over-privileged agent user could leak records belonging to other customers."
  },

  // ============================================================================
  // 3. AGILE METHODOLOGY & OVERVIEW (10 ASSETS)
  // ============================================================================
  {
    id: "agile-artifacts",
    assetId: "content-sfdc-interview-prep-agile-methodology-agile-artifacts-png",
    patterns: [/agile artifacts/i],
    title: "Agile Artifacts in Enterprise Salesforce Delivery",
    question: "How do you structure Product Backlog, Sprint Backlog, and the Increment (Definition of Done) specifically for a Salesforce engineering team?",
    answer30s: "The Product Backlog holds prioritized User Stories with acceptance criteria. The Sprint Backlog holds the stories committed for the sprint plus technical tasks (metadata config, Apex/LWC, test classes). The Increment is governed by a Salesforce-specific Definition of Done (DoD): >=85% meaningful Apex test coverage, zero SOQL/DML in loops, FLS/CRUD enforced, peer PR approved, and validated via CI/CD against the integration sandbox.",
    example: "A story 'Automate Claim Assignment' isn't 'Done' when code works in a Developer Sandbox—it requires positive/negative bulk test classes (200+ records), Permission Set metadata committed to Git, and passing a Gearset/Copado validation check.",
    followUp: "How do you prevent technical debt (like refactoring a bloated Account Trigger) from being ignored in the Product Backlog? (Allocate 15–20% sprint capacity to technical enabler stories and tie them to measurable metrics like CPU timeout reduction).",
    gotcha: "Omitting Permission Sets, Custom Metadata records, or Profile FLS from the story's Definition of Done is the #1 cause of post-deployment production bugs where features work for Admins but fail for end users."
  },
  {
    id: "agile-ceremonies",
    assetId: "content-sfdc-interview-prep-agile-methodology-agile-ceremonies-png",
    patterns: [/agile ceremonies/i],
    title: "Agile Ceremonies & Senior Developer Leadership",
    question: "As a 4–5 YoE Salesforce developer, what is your specific contribution during Backlog Grooming, Sprint Planning, Daily Standup, Review, and Retrospective?",
    answer30s: "In Backlog Grooming, challenge requirements with declarative-first alternatives and identify governor limit or data model impacts early. In Sprint Planning, break stories into metadata/code/test tasks and flag cross-team metadata lock conflicts (e.g., two devs editing the same Flow or Object). In Review, demo working functionality under a real business persona profile (not System Admin). In Retro, drive CI/CD and code-quality improvements.",
    example: "During Grooming, the BA asks for a custom LWC table with 15 filters; as a senior dev, you propose standard Dynamic Related Lists or a configurable FlexCard first, saving 5 story points of custom maintenance.",
    followUp: "Why should you always demo your Sprint Review features logged in as the target end-user persona rather than System Administrator? (Admin bypasses FLS, Sharing Rules, and Record Type assignments, masking security defects until UAT).",
    gotcha: "Treating Backlog Grooming passively leads to mid-sprint blockers when you discover an external API has no sandbox endpoint or a Master-Detail relationship cannot be created on populated records."
  },
  {
    id: "agile-roles",
    assetId: "content-sfdc-interview-prep-agile-methodology-agile-roles-png",
    patterns: [/agile roles/i],
    title: "Agile Roles & Cross-Functional Salesforce Collaboration",
    question: "How do you collaborate across Product Owner, Scrum Master, Solution Architect, and Admin/QA roles when delivering complex Salesforce features?",
    answer30s: "Partner with the Product Owner to translate business outcomes into scalable Salesforce patterns (preventing anti-patterns like hardcoding user IDs). Align with the Solution Architect on trigger frameworks, integration patterns, and OWD impacts. Coordinate with Admins so declarative Flows and Apex Triggers on the same object have clear execution boundaries, and provide QA with bulk and persona test data scripts.",
    example: "When an Admin and Developer both work on `Opportunity` automation in the same sprint, we agree on a single orchestration pattern (Before-Save Flow for field defaults; Apex Trigger Handler for cross-object async rollups) to avoid merge conflicts and double DML.",
    followUp: "How do you handle a situation where the Product Owner pushes for a quick declarative workaround that you know will hit governor limits in 6 months? (Quantify the limit risk—e.g., 'Get Records inside a Flow loop fails at >100 line items'—and propose a bulkified Invocable Apex action that takes only 1 extra day).",
    gotcha: "Siloing Admins and Developers in separate sandboxes without a shared Git source-of-truth causes Admins' declarative changes to be overwritten during CI/CD metadata deployments."
  },
  {
    id: "agile-context",
    assetId: "content-sfdc-interview-prep-agile-methodology-agile-context-png",
    patterns: [/agile_context/i],
    title: "Agile Context & Multi-Sandbox Environment Strategy",
    question: "How does Agile iterative delivery map to a Salesforce multi-sandbox branching and release pipeline?",
    answer30s: "Each developer works in an isolated Developer/Scratch Org branched off `main`/`develop`. Completed stories merge via Pull Request into a shared Integration (DEV-INT / QA) sandbox for automated testing, promote to a Partial/Full Copy UAT sandbox for business sign-off, and deploy to Production via automated CI/CD (GitHub Actions / Copado / Gearset) using delta packages (`sfdx-git-delta`).",
    example: "In a 2-week sprint with 6 developers, every PR triggers PMD static code analysis and runs local Apex tests (`RunSpecifiedTests`) via GitHub Actions before merging to QA.",
    followUp: "How do you handle dependent metadata (like a new field used by both an LWC and a Flow) when one story passes UAT and another story in the same sprint is rejected? (Use feature flags via Custom Permissions / Custom Metadata and delta deployments from release branches rather than org-to-org Change Sets).",
    gotcha: "Using traditional Change Sets in a multi-developer Agile team offers zero version control, no conflict detection, and no automated rollback path."
  },
  {
    id: "agile-lifecycle",
    assetId: "content-sfdc-interview-prep-agile-methodology-agile-lifecycle-png",
    patterns: [/agile_lifecycle/i],
    title: "Agile SDLC Lifecycle for Salesforce Enterprise Projects",
    question: "Walk through the end-to-end Agile lifecycle of a complex Salesforce feature from Discovery to Post-Production Hypercare.",
    answer30s: "1. Discovery & Architecture Spike (ERD, OWD, license check, API contracts) -> 2. Iterative Sprint Build (declarative + programmatic + unit tests) -> 3. Continuous Integration & Static Analysis (PMD/ESLint) -> 4. UAT & Performance/Bulk Testing (testing with 10k+ records in Full Copy sandbox) -> 5. Cutover & Deployment (pre-deployment manual steps, metadata deploy, post-deployment data migration/scripts) -> 6. Hypercare monitoring (Event Monitoring, Apex Exception emails, Debug Logs).",
    example: "For an ERP Order sync project, we ran a 2-day Technical Spike in Sprint 0 to verify OAuth 2.0 JWT Bearer auth and payload sizes before committing story points for the LWC and Queueable callout build.",
    followUp: "What goes into your Pre-Deployment and Post-Deployment checklist for a production release? (Pre: enable system toggles, pause scheduled batch jobs; Deploy: run metadata validation with `RunLocalTests`; Post: assign Permission Sets, load Custom Metadata/reference data, re-schedule batch jobs).",
    gotcha: "Attempting to deploy metadata while Scheduled Apex or Batch jobs are actively running on those classes will cause the production deployment to fail with a lock error."
  },
  {
    id: "agile-metrics",
    assetId: "content-sfdc-interview-prep-agile-methodology-agile-metrics-png",
    patterns: [/agile_metrics/i],
    title: "Agile Engineering Metrics: Velocity, Cycle Time & Escaped Defects",
    question: "Which Agile and engineering metrics do you track on a Salesforce team, and how can Velocity be misused?",
    answer30s: "Track Sprint Velocity (for capacity forecasting, never cross-team comparison), Burndown/Burnup (to spot scope creep or late-sprint QA bottlenecks), Cycle Time (PR open to UAT ready), Deployment Failure Rate (percentage of validations failing due to missing dependencies or test failures), and Escaped Defects (bugs found in UAT/Prod). Story points measure relative complexity, volume, and uncertainty—not hours.",
    example: "When our team noticed a flat Burndown until Day 8 of a 10-day sprint, we traced it to slow manual deployments; introducing `sfdx-git-delta` PR validations cut PR cycle time from 2 days to 25 minutes.",
    followUp: "How do you estimate a story that touches a legacy 3,000-line trigger with 74% test coverage? (Account for the regression risk and test refactoring overhead in the story points, or split out a prerequisite test-stabilization task).",
    gotcha: "Using Apex Code Coverage % as your sole quality metric is dangerous—a test class with `System.assert(true)` can hit 90% line coverage while testing zero business logic or bulk edge cases."
  },
  {
    id: "agile-overview-image",
    assetId: "content-sfdc-interview-prep-agile-methodology-agile-overview-png",
    patterns: [/agile methodology\/agile_overview\.png|agile_overview\.png/i],
    title: "Scrum vs Kanban in Salesforce Delivery & Support",
    question: "When is Scrum preferable to Kanban in a Salesforce organization, and how do you blend them for hybrid build + production support teams?",
    answer30s: "Use Scrum (fixed 2-week sprints, planned velocity, sprint goals) for project feature development like launching OmniStudio claims workflows or LWC portals. Use Kanban (continuous flow, WIP limits, priority queue) for L2/L3 production support and minor admin enhancements. On hybrid teams, reserve a fixed capacity buffer (e.g., 20% of sprint points or a rotating support dev) for urgent production tickets.",
    example: "During a major Sales Cloud rollout, 4 developers ran 2-week Scrum sprints for new features while 1 rotating developer managed the Kanban incident board with strict WIP limits.",
    followUp: "How do you handle a P1 production bug that drops mid-sprint? (The on-call dev triages immediately; if it exceeds the sprint support buffer, the Product Owner swaps out an equivalent-sized unstarted story from the Sprint Backlog).",
    gotcha: "Letting stakeholders inject unplanned 'quick admin changes' directly into a sprint without removing equivalent scope destroys sprint predictability and leads to rushed, un-tested hotfixes."
  },
  {
    id: "agile-basics",
    assetId: "content-sfdc-interview-prep-agile-methodology-basics-png",
    patterns: [/agile methodology\/basics\.png|\bbasics\.png\b/i],
    title: "Agile Manifesto Principles Applied to Salesforce Architecture",
    question: "How do Agile principles like 'Working software over comprehensive documentation' and 'Responding to change' apply to Salesforce's declarative + programmatic platform?",
    answer30s: "Salesforce excels at rapid prototyping: we can spin up a working data model, Dynamic Forms, and a Screen Flow prototype in a sandbox in days to validate with business users before writing heavy custom LWC or Apex. However, 'working software' in Salesforce still demands lightweight architectural guardrails—an updated ERD, an integration sequence diagram, and an object automation inventory.",
    example: "Instead of spending 4 weeks writing a 60-page BRD for a field-service dispatch screen, we built a clickable Screen Flow + LWC prototype in 3 days, uncovered that technicians work offline, and pivoted early to Field Service Mobile.",
    followUp: "How do you keep your architecture adaptable when business rules change every quarter? (Externalize volatile thresholds, routing mappings, and feature toggles into Custom Metadata Types (`__mdt`) so changes deploy cleanly without modifying Apex code).",
    gotcha: "'Responding to change quickly' must never mean making direct edits in Production—even a 1-line validation rule or picklist change in Prod can break Apex test classes and block your next release."
  },
  {
    id: "overview-agile-pdf",
    assetId: "content-sfdc-interview-prep-agile-overview-pdf",
    patterns: [/agile_overview\.pdf/i],
    title: "Enterprise Agile Delivery Playbook (PDF Reference)",
    question: "How do you articulate your end-to-end Agile delivery experience when an interviewer asks: 'Walk me through how your team delivers a story from Jira to Production'?",
    answer30s: "Frame your answer in 4 crisp phases: 1. Refinement & Design (reviewing acceptance criteria, declarative vs code trade-offs, ERD/security check), 2. Build & Unit Test (feature branch, Trigger Handler / Service Layer pattern, LWC Jest & Apex bulk tests with `TestFactory`), 3. PR & QA (PMD static scan, delta CI validation, demoing under persona profile in QA/UAT), 4. Release & Monitor (automated pipeline deployment, Permission Set assignment, and post-go-live monitoring).",
    example: "On my Unum/Telstra engagements, every Jira story required a linked Git PR passing automated PMD rules and >=85% bulk test coverage before moving to UAT.",
    followUp: "What was a real process bottleneck on your team that you helped solve? (Be ready to cite a concrete win: introducing a shared `TestDataFactory` that cut test execution time by 40%, or standardizing a Trigger Handler framework).",
    gotcha: "Speaking only in abstract Agile textbook buzzwords instead of concrete Salesforce artifacts (Sandboxes, `package.xml`, Permission Sets, Governor Limits, PMD) signals lack of hands-on senior experience."
  },
  {
    id: "overview-salesforce-interview-prep-pdf",
    assetId: "content-sfdc-interview-prep-salesforce-interview-prep-pdf",
    patterns: [/salesforce interview prep\.pdf/i],
    title: "4–5 YoE Senior Salesforce Master Interview Blueprint (PDF Reference)",
    question: "What differentiates a 4–5 year Senior Salesforce Engineer interview answer from a 1–2 year Junior Developer answer?",
    answer30s: "A junior developer answers *what* a feature is ('Batch Apex processes 50M records in chunks of 200'). A 4–5 YoE senior engineer answers *when and why* to choose it, its *architectural trade-offs*, *governor limit & locking boundaries*, *security context* (`WITH USER_MODE`), and *how it behaved in production* ('We chose Queueable over Batch for <10k records to avoid Flex Queue contention, and added a Transaction Finalizer for dead-letter error logging').",
    example: "Always structure your answers using the 4-Pillar Senior Framework: 1. Core Mechanism -> 2. Trade-off / Why Not X -> 3. Scale & Security Guardrails -> 4. Real Production Scenario.",
    followUp: "How should you structure your 'Tell me about yourself' 90-second opening pitch? (Summarize your 4–5 years across clouds/domains, highlight your core stack—Apex, LWC, Flows, OmniStudio, REST Integrations—and spotlight 1–2 measurable architecture wins).",
    gotcha: "Never claim a technology is 'always best'—in senior Salesforce interviews, every architectural choice (Flow vs Apex, LDS vs `@wire`, Master-Detail vs Lookup) is a trade-off based on data volume, complexity, and maintainability."
  },

  // ============================================================================
  // 4. APEX (14 ASSETS)
  // ============================================================================
  {
    id: "apex-cheatsheet",
    assetId: "content-sfdc-interview-prep-apex-apex-cheatsheet-jpg",
    patterns: [/apex_cheatsheet/i],
    title: "Enterprise Apex Enterprise Patterns (Selector, Domain, Service)",
    question: "How do you structure enterprise Apex code beyond basic Trigger Handlers using Separation of Concerns (Service, Domain, Selector layers)?",
    answer30s: "Follow FFLIB / Enterprise Patterns: 1. **Trigger Handler / Domain Layer** validates and reacts to SObject lifecycle events (`onBeforeInsert`, `onAfterUpdate`), 2. **Service Layer** encapsulates reusable, caller-agnostic business transactions (invocable from Triggers, LWC, Flows, REST, or Batch), 3. **Selector Layer** centralizes all SOQL queries, enforcing `WITH USER_MODE`, consistent field lists, and query bulkification.",
    example: "When claim approval logic is needed from both an LWC button and a nightly Batch job, both call `ClaimApprovalService.approveClaims(Set<Id> claimIds)` instead of duplicating logic inside a Trigger and an `@AuraEnabled` controller.",
    followUp: "How do collections (`List`, `Set`, `Map`) underpin bulkified Apex design? (Use `Set<Id>` to deduplicate foreign keys for `WHERE Id IN :idSet`, and `Map<Id, SObject>` via `new Map<Id, Account>([SELECT ...])` for `O(1)` in-memory lookups without nested loops).",
    gotcha: "Modifying the fields of a custom object while it is already used as a key in a `Set<CustomObj>` or `Map<CustomObj, Object>` corrupts its hash code—resulting in `map.get(key)` returning `null`!"
  },
  {
    id: "apex-async-master-comparison",
    assetId: "content-sfdc-interview-prep-apex-async-apex-master-comparison-png",
    patterns: [/async_apex_master_comparison/i],
    title: "Async Apex Master Architecture Comparison (Future, Queueable, Batch, Scheduled)",
    question: "Compare all 4 Asynchronous Apex mechanisms across parameter support, monitoring, chaining, and governor limits.",
    answer30s: "**Future** (`@future`): primitive collections only, no job ID returned, cannot chain. **Queueable**: accepts SObjects/custom types, returns `AsyncApexJob` ID, supports unlimited chaining (1 child per execution) and `Finalizer` error recovery. **Batch** (`Database.Batchable`): processes up to 50M records via `QueryLocator` in 1–2000 record chunks, max 100 jobs in Flex Queue. **Scheduled** (`Schedulable`): CRON-triggered entry point (max 100 scheduled jobs per org) that delegates heavy work to a Batch or Queueable.",
    example: "Use Scheduled Apex at 2 AM to kick off a Batch Apex job that processes 500,000 expiring insurance policies in chunks of 200, and have `finish()` enqueue a Queueable summary callout.",
    followUp: "Why shouldn't you execute heavy DML directly inside a `Schedulable.execute()` method? (If the data volume grows past 10,000 rows, `Schedulable` hits the single-transaction DML limit; always delegate from `Schedulable.execute()` to `Database.executeBatch()`).",
    gotcha: "All asynchronous Apex shares a daily 24-hour org-wide execution limit (250,000 async executions or 200x user licenses, whichever is greater)—runaway Queueable chains or 1-record batches can exhaust the entire org's async quota."
  },
  {
    id: "apex-async-callable-matrix",
    assetId: "content-sfdc-interview-prep-apex-async-callable-matrix-png",
    patterns: [/async_callable_matrix/i],
    title: "Async Apex Invocation & Chaining Matrix (What Can Call What?)",
    question: "Which Asynchronous Apex contexts are allowed to call other Asynchronous Apex contexts, and which combinations throw a runtime `AsyncException`?",
    answer30s: "1. **Future -> Future / Batch**: FORBIDDEN (`@future` cannot be called from `@future` or Batch; throws `AsyncException`). **Future -> Queueable**: Allowed (max 1). 2. **Queueable -> Queueable**: Allowed (1 child job per `execute`). **Queueable -> Batch / Future**: Allowed (1 Future/Batch). 3. **Batch `execute()` -> Queueable**: Allowed (max 1 `System.enqueueJob` per async execution!). **Batch `finish()` -> Batch / Queueable**: Allowed (standard pattern for chaining batches).",
    example: "When an existing synchronous Service method calls a `@future` method, and a new Batch job invokes that same Service method, it crashes in production with `Future method cannot be called from a future or batch method`. Guard it with `if (System.isBatch() || System.isFuture())` or refactor `@future` to Queueable.",
    followUp: "How many `System.enqueueJob()` calls are allowed in a synchronous transaction vs an asynchronous transaction? (50 in synchronous Apex, but ONLY 1 in asynchronous Apex such as inside Batch `execute()` or Queueable `execute()`!).",
    gotcha: "Calling `System.enqueueJob()` inside a Trigger is dangerous if a Batch job later updates that object: the Trigger works fine in synchronous UI saves (limit 50), but fails on the 2nd invocation inside a Batch chunk where the async limit drops to 1."
  },
  {
    id: "apex-batch-apex",
    assetId: "content-sfdc-interview-prep-apex-batch-apex-png",
    patterns: [/\/batch apex\.png$/i],
    title: "Batch Apex Lifecycle, QueryLocator vs Iterable & Stateful",
    question: "Explain the architectural lifecycle of `Database.Batchable<SObject>`, comparing `QueryLocator` vs `Iterable`, `Database.Stateful`, and `Database.AllowsCallouts`.",
    answer30s: "`start()` collects records (up to 50M via `Database.QueryLocator` bypassing the 50k SOQL limit, or up to 50k via a custom `Iterable` when querying external APIs/complex in-memory lists). `execute()` runs each chunk (default 200, max 2000) in an isolated transaction with fresh governor limits. `finish()` runs once for post-processing/chaining. Implement `Database.Stateful` to retain instance member variables across chunks, and `Database.AllowsCallouts` to allow up to 100 callouts per `start`/`execute`/`finish`.",
    example: "In a nightly Policy Renewal Batch: `start()` queries 1.2M policies expiring in 30 days; `execute()` generates renewal quotes in chunks of 200 using `Database.insert(records, false)` and tracks failed IDs in a `Database.Stateful` `Set<Id>`; `finish()` emails an error digest to Ops.",
    followUp: "Why does `Database.Stateful` degrade Batch Apex performance if you store large SObject lists in instance variables? (Salesforce serializes and deserializes all non-`transient` instance variables to the database at the end of every single `execute()` chunk; store only lightweight primitives or `Set<Id>`).",
    gotcha: "If one record in a 200-record `execute()` chunk fails an all-or-none `update list;` statement, the ENTIRE chunk of 200 records rolls back while other chunks succeed—always use `Database.update(scope, false)` and iterate `Database.SaveResult` for partial success."
  },
  {
    id: "apex-batch-apex-testing",
    assetId: "content-sfdc-interview-prep-apex-batch-apex-testing-png",
    patterns: [/batch_apex_testing/i],
    title: "Batch Apex Testing Boundaries & Error Handling",
    question: "Why does a Batch Apex unit test fail if you insert 400 test records and call `Database.executeBatch(new MyBatch(), 200)` inside `Test.startTest()` / `Test.stopTest()`?",
    answer30s: "In Apex test context, Salesforce allows `Database.executeBatch()` to execute at most **ONE** `execute()` chunk between `Test.startTest()` and `Test.stopTest()`. If you insert 400 records with a batch size of 200, Salesforce throws `System.UnexpectedException: No more than one executeBatch can be called from within a testmethod`. Always ensure the test dataset size is `<= scopeSize` (e.g., insert 200 records with scope 200).",
    example: "To test bulk behavior AND error recovery in `ClaimBatchTest`, insert 200 Claims (195 valid, 5 invalid), run `Database.executeBatch(batch, 200)` inside `Test.startTest()`/`Test.stopTest()`, and assert that 195 succeeded and 5 logged to `Error_Log__c`.",
    followUp: "How do you capture unhandled limit exceptions (like CPU Timeout or Heap Limit) that cannot be caught by `try/catch` inside Batch Apex? (Implement `Database.RaisesPlatformEvents` on the Batch class and subscribe a trigger or Flow to `BatchApexErrorEvent`).",
    gotcha: "`Test.stopTest()` executes the Batch synchronously, so any `System.assertEquals()` placed BEFORE `Test.stopTest()` will evaluate before `start()`, `execute()`, or `finish()` have run."
  },
  {
    id: "apex-calling-from-flow",
    assetId: "content-sfdc-interview-prep-apex-callingapexfromflow-png",
    patterns: [/callingapexfromflow/i],
    title: "Calling Apex from Flow (`@InvocableMethod` & Bulkification)",
    question: "How does Salesforce bulkify `@InvocableMethod` calls when 200 records trigger a Record-Triggered Flow at once?",
    answer30s: "An `@InvocableMethod` MUST accept a `List<InputType>` and return a `List<OutputType>` of the exact same size and order. When 200 records enter an After-Save Flow in a single DML transaction, Salesforce batches the Flow interviews at the Action element and invokes your `@InvocableMethod` ONCE, passing a `List<Request>` of 200 items—NOT 200 separate method calls.",
    example: "A Flow needs to calculate complex multi-tier tax across 200 Order items. The Flow passes each item's `Request` wrapper (`@InvocableVariable`) to `@InvocableMethod public static List<Response> calculateTax(List<Request> requests)`, which runs 1 SOQL query and returns 200 `Response` wrappers in matching index order.",
    followUp: "What happens if your `@InvocableMethod` returns a `List<OutputType>` with 199 elements when the input `List<InputType>` had 200 elements? (The entire Flow transaction crashes with an index mismatch exception because Salesforce maps outputs back to Flow interviews by list index `0..N-1`).",
    gotcha: "A class can contain at most ONE `@InvocableMethod`, and many junior developers write `requests[0]` inside their `@InvocableMethod`—which silently drops records 2 through 200 during bulk Data Loader updates!"
  },
  {
    id: "apex-dynamic-soql",
    assetId: "content-sfdc-interview-prep-apex-dynamic-soql-png",
    patterns: [/dynamic soql/i],
    title: "Dynamic SOQL, `queryWithBinds` & SOQL Injection Prevention",
    question: "When is Dynamic SOQL required, how does `Database.queryWithBinds()` improve upon `Database.query()`, and how do you prevent SOQL injection across all clause types?",
    answer30s: "Use Dynamic SOQL when SObject names, field lists (e.g., from Field Sets), or dynamic `WHERE`/`ORDER BY` clauses are constructed at runtime. Prevent SOQL injection by: 1. Using bind variables (`:var` or `Database.queryWithBinds(query, bindMap, AccessLevel.USER_MODE)` so variables don't need to be in local scope), 2. Applying `String.escapeSingleQuotes()` for dynamic string literals, and 3. Validating dynamic SObject/Field names against `Schema.getGlobalDescribe()` allowlists.",
    example: "Building a reusable LWC datatable controller driven by a Field Set: verify every field name against `SObjectType.fields.getMap()`, build the `SELECT` list, and execute `Database.queryWithBinds(soql, new Map<String, Object>{'status' => statusFilter}, AccessLevel.USER_MODE)`.",
    followUp: "Why doesn't `String.escapeSingleQuotes()` prevent SOQL injection when the dynamic parameter is an unquoted integer, boolean, or `ORDER BY` field name? (Because the attacker doesn't need a single quote to inject `1 OR AnnualRevenue > 0` into `WHERE Priority = ` + userInput; validate types via `Integer.valueOf()` or Schema allowlists).",
    gotcha: "Standard `Database.query('SELECT Id FROM Account WHERE Name = :myMap.get(\\'key\\')')` fails because Dynamic SOQL only resolves simple variable binds (`:myVar`), not method calls or dot-expressions—use `Database.queryWithBinds()` instead."
  },
  {
    id: "apex-future-methods",
    assetId: "content-sfdc-interview-prep-apex-future-methods-png",
    patterns: [/future_methods/i],
    title: "Future Methods (`@future`), Mixed DML & Legacy Constraints",
    question: "Why do `@future` methods only accept primitive data types, how do they solve Mixed DML errors, and when would you still use them over Queueable?",
    answer30s: "`@future` methods accept only primitives or collections of primitives (`Set<Id>`, `List<String>`) because an SObject's field values could change in the database between the time the future method is queued and when it actually executes—passing `Set<Id>` forces the method to query fresh state. They run in an isolated async transaction, solving the `MIXED_DML_OPERATION` error when updating Setup objects (`User`, `GroupMember`, `PermissionSetAssignment`) alongside non-Setup objects (`Account`, `Contact`).",
    example: "When a Partner Contact is promoted to Portal Manager (updating `Contact`), a trigger passes `Set<Id> userIds` to an `@future` method that inserts `PermissionSetAssignment` records in a separate transaction.",
    followUp: "If you need to pass a complex wrapper object to a `@future` method in legacy code, how is it done, and why is Queueable better? (You can serialize to JSON `String` via `JSON.serialize()`, though refactoring to `Queueable` is cleaner and supports native objects + job tracking).",
    gotcha: "Never call a `@future(callout=true)` method inside a `for` loop—you will instantly hit the 50 `@future` calls per synchronous transaction limit; always pass a bulk `Set<Id>` to a single `@future` invocation."
  },
  {
    id: "apex-future-vs-queueable-vs-batch",
    assetId: "content-sfdc-interview-prep-apex-futurevsqueueablevsbatchapex-png",
    patterns: [/futurevsqueueablevsbatchapex/i],
    title: "Decision Framework: Future vs Queueable vs Batch Apex",
    question: "Given a real architecture requirement, how do you decide between `@future`, `Queueable`, and `Batch Apex`?",
    answer30s: "Choose **Queueable** as your default modern async tool for <10,000 records when you need complex parameters, `AsyncApexJob` ID tracking, sequential callout chaining, or `Transaction Finalizers`. Choose **Batch Apex** when record volume can exceed 10,000 rows (up to 50M), when you need automated chunking (`scopeSize`), or when each chunk needs its own 100-callout / 10k-DML budget. Choose **`@future`** only for trivial fire-and-forget Mixed DML isolation with no chaining.",
    example: "Syncing 50 newly closed Orders to SAP on save -> Queueable (fast, tracks job ID, attaches Finalizer for retry). Reconciling 400,000 historical Orders overnight against SAP -> Batch Apex with `Database.AllowsCallouts`.",
    followUp: "How does Queueable Depth Limitation work in recent Salesforce releases? (You can now specify `AsyncOptions` with `MaximumQueueableStackDepth` and `MinimumQueueableDelayInMinutes` to prevent infinite recursive Queueable chains in production!).",
    gotcha: "Using Batch Apex for small frequent jobs (e.g., kicking off a 5-record Batch inside a trigger) clogs the 100-job Batch Flex Queue and causes `System.AsyncException: You've exceeded the limit of 100 jobs in the flex queue`."
  },
  {
    id: "apex-governor-limits",
    assetId: "content-sfdc-interview-prep-apex-governor-limits-png",
    patterns: [/governor_limits/i],
    title: "Apex Governor Limits & Multi-Tenant Performance Engineering",
    question: "What are the exact synchronous vs asynchronous Governor Limits for SOQL, DML, CPU time, Heap, and Callouts—and how do you architect around them?",
    answer30s: "SOQL queries: **100 sync / 200 async** (max 50,000 total rows retrieved). DML statements: **150** (max 10,000 total rows processed). Heap size: **6 MB sync / 12 MB async**. CPU time: **10,000 ms sync / 60,000 ms async**. Callouts: **100 per transaction** (max 120s cumulative timeout). Architect around them via Set/Map bulkification, SOQL `for (List<Account> chunk : [SELECT ...])` loops for heap control, Platform Cache, and offloading heavy work to Queueable/Batch.",
    example: "When processing a 5MB JSON response or 40,000 child records, a standard `List<SObject> rows = [SELECT ...];` blows the 6MB Heap limit; switching to a chunked SOQL `for (List<SObject> batch : [SELECT ...])` processes 200 records in memory at a time.",
    followUp: "How do you proactively guard against hitting limits mid-transaction in Apex? (Use the `Limits` class—e.g., `Limits.getQueries() < Limits.getLimitQueries()` or `Limits.getCpuTime() > 8000`—to gracefully defer remaining records to a Queueable before an uncatchable `LimitException` aborts the transaction).",
    gotcha: "`System.LimitException` CANNOT be caught by a `try / catch (Exception e)` block—once a governor limit is breached, the entire transaction rolls back immediately with zero recovery unless you use a Queueable `Finalizer` or `BatchApexErrorEvent`."
  },
  {
    id: "apex-ols-fls",
    assetId: "content-sfdc-interview-prep-apex-ols-fls-in-apex-png",
    patterns: [/ols_fls_in_apex/i],
    title: "Enforcing Object & Field-Level Security (CRUD / FLS) in Modern Apex",
    question: "Compare `WITH USER_MODE`, `WITH SECURITY_ENFORCED`, `Security.stripInaccessible()`, and `Schema.Describe` checks for enforcing CRUD and FLS in Apex.",
    answer30s: "Apex runs in System Mode by default (ignoring CRUD/FLS). Modern best practice is **`WITH USER_MODE`** in SOQL and **`as user`** in DML (`Database.insert(recs, AccessLevel.USER_MODE)`), which enforces CRUD, FLS, and sharing in one place—including polymorphic fields and `WHERE` clauses—and reports all violations via `SecurityException.getInaccessibleFields()`. Use **`Security.stripInaccessible()`** when you want to silently strip unauthorized fields from an LWC or REST payload rather than throwing an exception.",
    example: "In an LWC controller saving a Contact: `SObjectAccessDecision decision = Security.stripInaccessible(AccessType.UPDATABLE, contacts); Database.update(decision.getRecords(), AccessLevel.USER_MODE);`.",
    followUp: "Why does Salesforce recommend `WITH USER_MODE` over the older `WITH SECURITY_ENFORCED` clause? (`WITH SECURITY_ENFORCED` only checks fields in `SELECT`—it ignores fields in `WHERE`/`ORDER BY` unless traversed, doesn't enforce sharing, and stops at the first error instead of listing all inaccessible fields).",
    gotcha: "Declaring a class `with sharing` ONLY enforces record-level sharing (OWD/Sharing Rules)—it does NOT enforce Object CRUD or Field-Level Security (FLS)!"
  },
  {
    id: "apex-queueable-apex",
    assetId: "content-sfdc-interview-prep-apex-queueable-apex-png",
    patterns: [/queueable_apex/i],
    title: "Queueable Apex & Transaction Finalizers Architecture",
    question: "How do Transaction Finalizers (`System.Finalizer`) transform error handling and retry logic in Queueable Apex?",
    answer30s: "When a Queueable fails due to an unhandled exception—including uncatchable `System.LimitException` (like CPU timeout or 101 SOQL queries)—any DML inside the Queueable rolls back. By attaching a class implementing `System.Finalizer` via `System.attachFinalizer(finalizer)` inside `execute()`, Salesforce guarantees the Finalizer's `execute(FinalizerContext ctx)` runs in a brand-new post-transaction context where you can inspect `ctx.getResult()` (`SUCCESS` vs `UNHANDLED_EXCEPTION`), log `ctx.getException()` to a custom object, and re-enqueue the job.",
    example: "In an external Policy Sync Queueable, if an unexpected payload blows the 12MB heap limit, the attached Finalizer catches `ParentJobResult.UNHANDLED_EXCEPTION`, persists an `Integration_Error__c` record (which won't roll back!), and schedules a retry with `AsyncOptions`.",
    followUp: "How do you prevent duplicate Queueable jobs from being enqueued in the same transaction or across rapid triggers? (Use `AsyncOptions.DuplicateSignature = QueueableDuplicateSignature.Builder().addId(recordId).addString('PolicySync').build()`).",
    gotcha: "Without a Transaction Finalizer, an `insert new Error_Log__c(...)` inside a `catch` block only works for catchable exceptions—and if the Queueable hits a Governor Limit, that error log is rolled back and lost forever."
  },
  {
    id: "apex-sharing-records",
    assetId: "content-sfdc-interview-prep-apex-sharing-records-via-apex-png",
    patterns: [/sharing_records_via_apex/i],
    title: "Programmatic Sharing (`__Share`, RowCause & Sharing Keywords)",
    question: "Compare `with sharing`, `without sharing`, and `inherited sharing`, and explain how Apex Managed Sharing survives record ownership changes.",
    answer30s: "`with sharing` enforces the running user's OWD/Sharing rules; `without sharing` runs in system context (used for background rollups or guest verification); `inherited sharing` (best practice for Service/Utility classes) inherits the caller's sharing mode and defaults to `with sharing` when called directly from LWC/Flow/Aura. For programmatic record sharing, insert `Object__Share` records (`ParentId`, `UserOrGroupId`, `AccessLevel`, `RowCause`).",
    example: "When an insurance adjuster is assigned to a `Claim_Team_Member__c` junction object, a trigger inserts `Claim__Share` with a custom Apex Sharing Reason `Schema.Claim__Share.RowCause.Assigned_Adjuster__c`.",
    followUp: "What happens to a share record when the record's `OwnerId` changes if `RowCause` is `'Manual'` versus a custom Apex Sharing Reason (`My_Reason__c`)? (`Manual` shares are automatically deleted by Salesforce when the record owner changes, whereas custom Apex Managed Sharing reasons persist across owner changes!).",
    gotcha: "Objects on the detail side of a Master-Detail relationship do NOT have a `__Share` table at all—attempting to reference `Child__Share` causes a compile error because sharing is controlled exclusively by the Master record."
  },
  {
    id: "apex-test-start-vs-execute",
    assetId: "content-sfdc-interview-prep-apex-test-startvstest-execute-png",
    patterns: [/test\.startvstest\.execute/i],
    title: "Apex Testing Architecture: `@TestSetup`, `Test.startTest()` & Mocking",
    question: "How do `@TestSetup`, `Test.startTest()`, `Test.stopTest()`, and the `Assert` class work together in high-performance enterprise test suites?",
    answer30s: "`@TestSetup` runs once per test class to insert shared baseline data and creates a database savepoint that rolls back after each `@IsTest` method—drastically cutting test execution time. `Test.startTest()` grants a fresh governor limit budget so setup DML/SOQL doesn't pollute the code under test. `Test.stopTest()` forces all async operations (`@future`, Queueable, Batch, Scheduled) queued inside the block to finish synchronously before your `Assert.areEqual()` checks run.",
    example: "In `OrderTriggerTest`, `@TestSetup` inserts 1 Account, 1 Pricebook, and 5 Products once. Each of the 6 `@IsTest` methods queries those records, wraps the specific bulk DML test inside `Test.startTest()` / `Test.stopTest()`, and uses `System.runAs(salesRepUser)` to verify persona security.",
    followUp: "When can you use `@IsTest(IsParallel=true)` to speed up deployments, and what causes `UNABLE_TO_LOCK_ROW` in parallel tests? (Parallel testing runs test classes concurrently, but fails if tests insert records tied to shared singleton parents like the Standard Pricebook or User Role updates).",
    gotcha: "Using `@IsTest(SeeAllData=true)` makes tests brittle across sandboxes, violates org isolation, and is strictly rejected in enterprise code reviews (except for legacy `Pricebook` edge cases replaced by `Test.getStandardPricebookId()`)."
  },

  // ============================================================================
  // 5. FLOWS (5 ASSETS)
  // ============================================================================
  {
    id: "flows-autolaunched-vs-platform-event",
    assetId: "content-sfdc-interview-prep-flows-autolaunchedvsplatformeventtriggeredflow-png",
    patterns: [/autolaunchedvsplatformeventtriggeredflow/i],
    title: "Autolaunched Flow vs Platform Event-Triggered Flow",
    question: "How do Autolaunched Flows (No Trigger) and Platform Event-Triggered Flows differ in invocation, transaction boundaries, and running user context?",
    answer30s: "An **Autolaunched Flow** has no built-in trigger; it is invoked on-demand from Subflows, Apex (`Flow.Interview.createInterview()`), REST API, or Agentforce actions, and shares the caller's transaction (unless paused) and user/system context setting. A **Platform Event-Triggered Flow** subscribes to an Event Bus channel (`__e`), runs asynchronously in a separate transaction after event publication (` PublishAfterCommit`), and executes under the default `Automated Process` user (or configured workflow user).",
    example: "When an external warehouse publishes an `Inventory_Low__e` Platform Event, a Platform Event-Triggered Flow subscribes asynchronously and delegates reusable reorder logic to a modular Autolaunched Subflow.",
    followUp: "How does a Platform Event-Triggered Flow handle batches of events when 1,000 events are published simultaneously? (Salesforce batches up to 2,000 events into a single transaction and runs the Flow interviews in bulk at DML/SOQL elements).",
    gotcha: "Platform Event-Triggered Flows CANNOT call Subflows directly in older API versions or handle custom batch recovery retries (`EventBus.RetryableException`)—if you need granular `EventBus.TriggerContext.currentContext().setResumeCheckpoint()` control, use an Apex Platform Event Trigger instead."
  },
  {
    id: "flows-elements",
    assetId: "content-sfdc-interview-prep-flows-flow-elements-jpg",
    patterns: [/flow_elements/i],
    title: "Flow Elements, Fault Paths & Bulkification Mechanics",
    question: "How does the Flow engine bulkify pink Data elements (`Get`, `Create`, `Update`, `Delete`) behind the scenes, and what breaks that bulkification?",
    answer30s: "When 200 records trigger a Flow simultaneously, 200 Flow interviews start in parallel. Whenever an interview reaches a bulkifiable element (`Create/Update/Delete Records`, `Action`, `Send Email`), the engine pauses that interview until all 200 interviews arrive at that element, then executes ONE bulk DML/Action across all 200. However, placing pink Data elements inside a `Loop` element forces sequential per-iteration execution and blows the 100 SOQL / 150 DML limit.",
    example: "Instead of putting `Update Records` inside a Flow Loop, use an `Assignment` element inside the loop to populate a single record variable and `Add` it to a Record Collection variable, then run ONE `Update Records` element after the `After Last` loop connector.",
    followUp: "Howdoes the `Transform` element improve Flow performance compared to a `Loop` + `Assignment`? (The `Transform` element maps and aggregates collections natively in compiled backend code without burning against the 2,000 executed Flow elements per transaction limit!).",
    gotcha: "Flow enforces a hard limit of **2,000 executed elements** at runtime—a Loop iterating over 400 child records with 5 elements inside the loop (400 x 5 = 2,000) will crash with `LIMIT_EXCEEDED: The number of results does not match` or `Too many flow elements executed`."
  },
  {
    id: "flows-cheatsheet",
    assetId: "content-sfdc-interview-prep-flows-flows-cheatsheet-jpg",
    patterns: [/flows_cheatsheet/i],
    title: "Enterprise Flow Governance, Trigger Order & Fault Handling",
    question: "What enterprise governance standards do you enforce when designing Flows in a large org with multiple developers and admins?",
    answer30s: "1. Enforce deterministic **Trigger Order** (`1 to 2000`) on Record-Triggered Flows per object, 2. Use strict **Entry Conditions** (or Formula Entry Conditions with `ISCHANGED`/`ISNEW`) so Flows don't instantiate interviews on irrelevant updates, 3. Connect **Fault Paths** on every Data/Action element to a reusable Subflow that logs errors (via Platform Event so the log survives rollback!), and 4. Build a Custom Permission bypass (`!$Permission.Bypass_Flows`) in every entry formula.",
    example: "During a 500,000-record data migration, our Data Loader user is assigned the `Bypass_Flows` Custom Permission, allowing all Record-Triggered Flows to skip evaluation cleanly without deactivating 30 Flows in production.",
    followUp: "Why does a normal `Create Records` on `Error_Log__c` inside a Flow Fault Path sometimes fail to save when an unhandled error occurs later, and how do you fix it? (Because a transaction rollback undoes uncompressed DML; publish a `Flow_Error__e` Platform Event configured with `Publish Immediately` so the error log commits even if the parent transaction rolls back).",
    gotcha: "Using `$Record__Prior` in a Flow triggered only on `A record is created` evaluates to `null`—always test both `Insert` and `Update` paths when referencing prior values."
  },
  {
    id: "flows-vs-triggers",
    assetId: "content-sfdc-interview-prep-flows-flows-vs-triggers-png",
    patterns: [/flows_vs_?\s*triggers/i],
    title: "Architectural Decision Matrix: Record-Triggered Flow vs Apex Trigger",
    question: "As a 4–5 YoE Technical Lead, how do you decide whether a business requirement belongs in a Record-Triggered Flow or an Apex Trigger?",
    answer30s: "Choose **Before-Save Flow** for same-record field defaults and simple conditional updates (runs faster than `after` logic, no extra DML). Choose **After-Save Flow** for declarative cross-object updates, notifications, and approvals maintained by Admins. Choose **Apex Trigger** when you need: 1. Complex Map/Set joins across 3+ objects, 2. High-volume collection processing (>400 child items that would hit Flow's 2,000-element limit), 3. `before delete` validation across complex aggregates, or 4. Granular `Savepoint` / partial-DML recovery.",
    example: "On `Opportunity`: Setting `Discount_Tier__c` on the same record -> Before-Save Flow. Recalculating weighted revenue splits across 600 Opportunity Splits and syncing with custom `Account__Share` rules -> Apex Trigger Handler.",
    followUp: "If an object has BOTH a Record-Triggered Flow and an Apex Trigger, how do you prevent conflicts and race conditions? (Keep same-record simple defaults in Before-Save Flow, put all complex cross-object DML in Apex—or expose complex logic as an `@InvocableMethod` called from Flow so there is a single orchestrator).",
    gotcha: "Flows have NO `after undelete` trigger context! If a business requirement must execute when a record is restored from the Recycle Bin, you MUST use an Apex Trigger (`after undelete`)."
  },
  {
    id: "flows-screen-vs-record-triggered",
    assetId: "content-sfdc-interview-prep-flows-screenvsrecordtriggeredflow-png",
    patterns: [/screenvsrecordtriggeredflow/i],
    title: "Screen Flow vs Record-Triggered Flow Transaction & UX Design",
    question: "How do Screen Flows and Record-Triggered Flows differ in transaction lifecycle, callout rules, and rollback behavior?",
    answer30s: "A **Record-Triggered Flow** runs headless inside the database save transaction (Before-Save or After-Save); all elements share one synchronous transaction unless an Asynchronous Path (`Run Asynchronously`) or Scheduled Path is used. A **Screen Flow** is interactive UI: **every Screen element commits the current database transaction** and starts a new transaction when the user clicks 'Next' (unless you use the `Roll Back Records` element to defer uncommitted changes).",
    example: "In a multi-step Claim Intake Screen Flow, Step 1 inserts a draft `Claim__c`, and Step 2 makes an external HTTP Callout to verify fraud score. Because the Screen between Step 1 and Step 2 committed the DML transaction, Step 2 does NOT throw `You have uncommitted work pending`!",
    followUp: "How do you embed a custom LWC inside a Screen Flow and react to its output in real time on the same screen? (Configure `<target>lightning__FlowScreen</target>` in `.js-meta.xml`, dispatch `FlowAttributeChangeEvent` from the LWC, and use Reactive Screen Components in the Flow).",
    gotcha: "Calling an external HTTP Callout directly inside an After-Save Record-Triggered Flow's `Run Immediately` path throws `CalloutException: You have uncommitted work pending`—callouts in Record-Triggered Flows MUST be placed on a `Run Asynchronously` path!"
  },

  // ============================================================================
  // 6. INTEGRATION (10 ASSETS)
  // ============================================================================
  {
    id: "integration-ext-vs-named-cred-vs-connected-app",
    assetId: "content-sfdc-interview-prep-integration-extvsnamedcredvsconnectedapp-png",
    patterns: [/extvsnamedcredvsconnectedapp/i],
    title: "External Credentials vs Named Credentials vs Connected Apps",
    question: "Clearly distinguish Named Credentials, External Credentials, and Connected Apps (External Client Apps)—which are for Inbound vs Outbound?",
    answer30s: "**Connected App / External Client App** is for **INBOUND** integration: an external system authenticates *into* Salesforce APIs using OAuth 2.0 (Client ID/Secret, scopes, IP restrictions). **Named Credential + External Credential** is for **OUTBOUND** integration: Salesforce calls an external API (`callout:My_Endpoint/v1/orders`). The Named Credential holds the base URL and headers; the External Credential holds the authentication protocol (OAuth 2.0, JWT, AWS SigV4, Custom) and maps Permission Sets to Principals.",
    example: "MuleSoft calling Salesforce `/services/data/v60.0/sobjects/Order` uses an Inbound Connected App with OAuth 2.0 JWT Bearer. Salesforce Apex calling Stripe's `/v1/refunds` uses an Outbound Named Credential linked to an External Credential.",
    followUp: "Why did Salesforce replace legacy Named Credentials with the decoupled Named Credential + External Credential architecture? (One External Credential can now be shared across multiple Named Credential endpoints, and different Permission Sets can map to different external Principals/API keys cleanly).",
    gotcha: "Storing API secrets in Custom Metadata or Custom Labels is a critical security anti-pattern because any user or developer with metadata read access can view the plaintext secret—always store secrets in External Credential Principals."
  },
  {
    id: "integration-http-status-codes",
    assetId: "content-sfdc-interview-prep-integration-http-status-codes-png",
    patterns: [/http status codes/i],
    title: "HTTP Status Codes & Resilient Retry Strategy in Apex",
    question: "How does your Apex integration error-handling logic differentiate between `2xx`, `4xx`, and `5xx` HTTP status codes when deciding whether to retry?",
    answer30s: "**`2xx` (`200 OK`, `201 Created`, `202 Accepted`, `204 No Content`)**: Success—parse payload and update sync status. **`4xx` (`400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `422 Unprocessable`)**: Client/payload error—do NOT blindly retry (except `401` handled by Named Credential token refresh, or `429 Too Many Requests` which retries after `Retry-After` backoff); log to Dead-Letter Queue for data fix. **`5xx` (`500`, `502`, `503`, `504`)**: Transient server/gateway failure—schedule automated exponential-backoff retry via Queueable + Finalizer.",
    example: "When an outbound policy sync receives `503 Service Unavailable`, our Queueable Finalizer re-enqueues with a 5-minute delay up to 3 attempts; if it receives `400 Invalid Policy Format`, it immediately marks `Sync_Status__c = 'Data Error'` and alerts support.",
    followUp: "How do you prevent duplicate records in the external ERP when retrying after a `504 Gateway Timeout`? (Include a deterministic `Idempotency-Key` header—such as `Order.Id + '_' + Transaction_UUID`—so the external system safely deduplicates retries).",
    gotcha: "`Http.send()` in Apex does NOT throw an exception on `4xx` or `5xx` responses! It only throws `System.CalloutException` on network timeouts, DNS failures, or SSL errors—you MUST check `res.getStatusCode()` explicitly."
  },
  {
    id: "integration-http-callout-explanation",
    assetId: "content-sfdc-interview-prep-integration-http-callout-explanation-png",
    patterns: [/http_callout_explanation/i],
    title: "Apex HTTP Callout Lifecycle, Timeouts & `HttpCalloutMock`",
    question: "Walk through building, executing, and unit-testing an outbound Apex HTTP callout (`HttpRequest`, `HttpResponse`, `HttpCalloutMock`), including timeout limits.",
    answer30s: "Construct `HttpRequest`, set endpoint via Named Credential (`req.setEndpoint('callout:ERP_API/orders')`), set method/headers/timeout (`req.setTimeout(30000)`), and invoke `new Http().send(req)`. Salesforce allows up to **100 callouts per transaction** with a **maximum 120-second cumulative timeout** across all callouts in that transaction (default single callout timeout is 10s, max is 120s). In unit tests, real callouts are blocked; register `Test.setMock(HttpCalloutMock.class, new MyMock())`.",
    example: "When testing a credit-check service, we implement `HttpCalloutMock` (or `MultiStaticResourceCalloutMock`) to test 3 scenarios: `200 OK` approved, `422` validation error, and simulated `CalloutException` timeout.",
    followUp: "What happens if an external API takes 15 seconds to respond while 15 concurrent users click a synchronous LWC button that makes that callout? (You hit the **Concurrent Long-Running Apex Limit**: an org only allows 10 synchronous requests running >5 seconds simultaneously! Use `Continuation` or async Queueable/Platform Events instead).",
    gotcha: "Executing ANY DML statement (`insert`, `update`, `delete`) before `http.send(req)` in the same transaction immediately throws `System.CalloutException: You have uncommitted work pending. Please commit or rollback before calling out`."
  },
  {
    id: "integration-decision-making",
    assetId: "content-sfdc-interview-prep-integration-integration-decision-making-jpg",
    patterns: [/integration decision making/i],
    title: "Enterprise Integration Architecture Decision Matrix",
    question: "How do you choose between REST API, Bulk API 2.0, Platform Events / Pub-Sub API, Change Data Capture (CDC), and Salesforce Connect (`__x`)?",
    answer30s: "- **Real-time transactional sync (<200 records):** REST API / Composite API.\n- **High-volume data loads (>50,000 to millions of records):** Bulk API 2.0 (asynchronous CSV ingestion).\n- **Event-driven custom business events (pub/sub):** Platform Events (`__e`) over gRPC Pub/Sub API.\n- **Zero-code database replication on record changes:** Change Data Capture (`ChangeEvent`).\n- **Virtualizing high-volume external data on demand without consuming Salesforce storage:** Salesforce Connect External Objects (`__x` via OData 4.0 / Custom Adapter).",
    example: "When a telecom customer views 24 months of detailed call billing records (50M rows in Snowflake), we use Salesforce Connect External Objects (`__x`) instead of replicating 50M rows into Salesforce custom objects.",
    followUp: "When would you choose Platform Events over Change Data Capture (CDC)? (CDC automatically emits raw field-level diffs for every DML on a standard/custom object; choose Platform Events when you want a custom business payload schema decoupled from the internal database schema or emitted at a specific process step).",
    gotcha: "External Objects (`__x`) do NOT support Apex Triggers, Roll-Up Summary fields, or standard Sharing Rules—and heavy reports joining External Objects with standard objects can suffer slow cross-network query latency."
  },
  {
    id: "integration-inbound-vs-outbound",
    assetId: "content-sfdc-interview-prep-integration-integration-inbound-vs-outbound-png",
    patterns: [/integration_inbound_vs_outbound/i],
    title: "Inbound vs Outbound Integration & OAuth 2.0 Flows",
    question: "Compare Inbound and Outbound integrations in Salesforce, and explain when to use OAuth 2.0 JWT Bearer Flow versus Web Server (Authorization Code) Flow.",
    answer30s: "For **Inbound** (External -> Salesforce), choose the OAuth 2.0 flow based on whether a human is present: use **JWT Bearer Flow** (or **Client Credentials Flow**) for headless server-to-server middleware (MuleSoft, AWS Lambda) using an X.509 digital certificate with zero interactive login or password expiration issues; use **Web Server (Authorization Code) Flow** when an end user interactively authorizes an app via browser redirect. For **Outbound** (Salesforce -> External), use Named Credentials + Queueable/Platform Events.",
    example: "Our nightly SAP middleware sync authenticates Inbound via a Connected App configured with an X.509 certificate using OAuth 2.0 JWT Bearer Flow under a dedicated `API Only` Integration User license.",
    followUp: "Why should you use the dedicated `Salesforce Integration` user license with a `Minimum Access - API Only` profile for inbound middleware? (It restricts interactive UI login, isolates API audit logs, and saves full CRM license costs while enforcing least-privilege via Permission Sets).",
    gotcha: "Using the legacy OAuth 2.0 Username-Password flow in production is blocked by modern security standards and breaks whenever password rotation policies or MFA are enforced."
  },
  {
    id: "integration-patterns-1",
    assetId: "content-sfdc-interview-prep-integration-integration-paterns-1-png",
    patterns: [/integration_paterns_1/i],
    title: "Salesforce Integration Patterns Part 1: Request & Reply vs Fire & Forget",
    question: "Compare the Remote Process Invocation — Request and Reply pattern with the Fire and Forget pattern in Salesforce.",
    answer30s: "**Request and Reply** is synchronous: the user waits while Salesforce calls an external service and immediately uses the response (implemented via LWC -> `@AuraEnabled(continuation=true)` or synchronous `Http.send` / External Services). **Fire and Forget** is asynchronous: Salesforce commits the local transaction and hands off the integration event (via Platform Events, Outbound Messaging, or Queueable Apex), returning control to the user immediately while delivery and retries happen in the background.",
    example: "Verifying a customer's real-time credit card CVV during checkout MUST be Request and Reply (`Continuation`). Syncing the completed Order to a data warehouse and shipping ERP SHOULD be Fire and Forget (Platform Event or Queueable).",
    followUp: "How does Apex `Continuation` solve the 10-request Concurrent Long-Running Apex limit for Request and Reply callouts? (`Continuation` suspends the request on an asynchronous thread waiting for the HTTP response without holding an active Apex application server worker thread).",
    gotcha: "Using synchronous Request and Reply inside a database Trigger is completely forbidden by Salesforce (`Callout from triggers are currently not supported`) because holding a DB lock open during a network callout would freeze the database."
  },
  {
    id: "integration-overview",
    assetId: "content-sfdc-interview-prep-integration-integration-png",
    patterns: [/integration\/integration\.png$/i],
    title: "Enterprise Integration Architecture: Point-to-Point vs Middleware (ESB/iPaaS)",
    question: "When should Salesforce integrate directly (Point-to-Point via Apex Callouts) versus routing through an enterprise middleware layer like MuleSoft?",
    answer30s: "Point-to-Point (direct Apex HTTP callout / REST API) works well for simple 1-to-1 integrations with modern REST APIs where payload transformation is minimal. Use Middleware (MuleSoft / Boomi / Kafka) when: 1. Orchestrating 1-to-Many fan-out across multiple legacy systems (SAP, Mainframe, Billing), 2. Performing heavy XML/EDI/CSV protocol translation that would blow Apex's 6MB Heap / 10s CPU limits, or 3. Requiring guaranteed message queuing, throttling, and dead-letter replay.",
    example: "When a Telecom Order is submitted in Salesforce, Salesforce publishes ONE `Order_Submitted__e` Platform Event; MuleSoft consumes it, transforms the payload, and orchestrates calls to Billing, Provisioning, and Logistics with zero Apex CPU overhead.",
    followUp: "How does the Salesforce Composite API (`/services/data/vXX.0/composite`) reduce network round-trips for inbound integrations? (It bundles up to 25 sub-requests—such as upserting an Account, Contact, and Opportunity using `@{refAccount.id}`—into a single HTTP round-trip with `allOrNone` transactional rollback).",
    gotcha: "Writing heavy JSON/XML transformation and multi-system orchestration loops directly inside Apex consumes precious 10-second CPU time and couples Salesforce deployments to every external system's API changes."
  },
  {
    id: "integration-patterns-2",
    assetId: "content-sfdc-interview-prep-integration-integrations-patterns-2-png",
    patterns: [/integrations_patterns_2/i],
    title: "Salesforce Integration Patterns Part 2: Batch Data Sync, Remote Call-In & UI Update",
    question: "Explain Batch Data Synchronization, Remote Call-In, and UI Update Based on Data Changes in Salesforce integration architecture.",
    answer30s: "**Batch Data Sync** moves large volumes on a schedule using ETL + Bulk API 2.0 with `External ID` upserts (`upsert External_Id__c`) to prevent duplicates. **Remote Call-In** allows external systems to query/mutate Salesforce via Standard REST/SOAP APIs, Composite Graph API (up to 500 nodes), or custom `@RestResource` Apex. **UI Update Based on Data Changes** pushes server-side updates to open LWC screens in real time using `lightning/empApi` subscribing to Platform Events or Change Data Capture.",
    example: "While an agent views a Claim record in LWC, an external fraud engine finishes scoring and calls Inbound REST API to update `Claim__c`; `lightning/empApi` receives the CDC event and refreshes the LWC via `notifyRecordUpdateAvailable()` without a page reload.",
    followUp: "Why are External ID fields (`External ID` + `Unique` checkbox) critical for Batch Data Synchronization? (They enable atomic `UPSERT` operations via Bulk API 2.0 without first querying Salesforce IDs, and they are automatically indexed by Salesforce for fast SOQL selectivity).",
    gotcha: "Using `lightning/empApi` in LWC shares the org's CometD streaming event delivery allocation—never subscribe to high-frequency events on pages opened by thousands of concurrent Experience Cloud users!"
  },
  {
    id: "integration-release-management",
    assetId: "content-sfdc-interview-prep-integration-release-management-png",
    patterns: [/release management/i],
    title: "Salesforce Release Management, CI/CD & Source-Driven Deployment",
    question: "Walk through your enterprise Salesforce Release Management and CI/CD architecture using Git, SFDX CLI (`sf`), and delta deployments.",
    answer30s: "Metadata lives in Git in SFDX source format (`force-app/main/default`). Feature branches merge via Pull Request where automated pipelines run: 1. Static code analysis (PMD for Apex, ESLint + Jest for LWC), 2. `sfdx-git-delta` (`sgd`) to generate a minimal delta `package.xml` and `destructiveChanges.xml`, 3. Check-only validation (`sf project deploy start --dry-run --test-level RunLocalTests`), and 4. Quick Deploy (`sf project deploy quick`) during the release window.",
    example: "By switching from full-org metadata deployments (which took 55 minutes) to `sfdx-git-delta` + `RunSpecifiedTests` in lower environments and `Quick Deploy` in Production, our release window dropped under 8 minutes.",
    followUp: "How do you manage environment-specific URLs, integration endpoints, and feature flags across Dev, QA, UAT, and Prod without modifying Apex code during deployment? (Use Named Credentials for endpoints and Custom Metadata Types / Custom Permissions for environment flags).",
    gotcha: "If you delete an Apex class or field in Git without including it in `destructiveChangesPost.xml` (or `destructiveChangesPre.xml`), deploying `package.xml` leaves the deleted metadata orphaned in Production."
  },
  {
    id: "integration-rest-api",
    assetId: "content-sfdc-interview-prep-integration-rest-api-integration-png",
    patterns: [/rest_api_integration/i],
    title: "Custom Apex REST Web Services (`@RestResource`) vs Standard REST API",
    question: "When should you expose a custom `@RestResource` Apex class instead of using Salesforce's Standard REST or Composite APIs?",
    answer30s: "Always prefer Standard REST API (`/services/data/v60.0/sobjects/...` or `/composite`) first because it requires zero custom Apex maintenance or test coverage. Build a custom **`@RestResource(urlMapping='/v1/claims/*')`** only when: 1. The external caller cannot change its bespoke JSON payload structure, 2. You need complex multi-object business validation/deduplication before DML, or 3. You want to return a custom aggregated response DTO in a single call.",
    example: "A legacy partner portal sends a deeply nested insurance claim JSON that maps across `Account`, `Policy__c`, `Claim__c`, and `ContentVersion`. We expose `@RestResource(urlMapping='/v1/partner-claims')` with `@HttpPost`, wrap the multi-object DML in `Database.setSavepoint()`, and roll back on any failure.",
    followUp: "How do you unit-test a custom `@RestResource` method that reads headers and body from `RestContext.request`? (Instantiate `RestRequest` and `RestResponse`, populate `req.requestURI`, `req.httpMethod`, and `req.requestBody = Blob.valueOf(jsonPayload)`, assign them to `RestContext.request` / `RestContext.response`, and invoke the method directly).",
    gotcha: "Custom `@RestResource` classes must be declared `global`, and forgetting `with sharing` + `AccessLevel.USER_MODE` inside the handler can accidentally expose all org records to an external integration user."
  },

  // ============================================================================
  // 7. LIGHTNING WEB COMPONENTS - LWC (10 ASSETS)
  // ============================================================================
  {
    id: "lwc-wire-vs-implicit",
    assetId: "content-sfdc-interview-prep-lwc-wirevsimplicit-png",
    patterns: [/@wirevsimplicit/i],
    title: "LWC Data Binding: `@wire` to a Property vs `@wire` to a Function",
    question: "In LWC, when do you bind `@wire` directly to a property versus binding `@wire` to a JavaScript function (`wiredHandler({ error, data })`)?",
    answer30s: "Wiring to a **property** (`@wire(getAccounts) accounts;`) is concise boilerplate for simple templates that read `accounts.data` and `accounts.error` directly. Wiring to a **function** (`@wire(getAccounts) wiredAccounts(result)`) is required whenever you need to transform/flatten returned records in JavaScript (e.g., for `lightning-datatable`), trigger side-effects on load, handle errors with toast notifications, or store the raw `result` reference to pass to `refreshApex(this.wiredResult)`.",
    example: "Because `lightning-datatable` cannot read nested relationship fields like `Account.Name`, we wire to a function, store `this.wiredOppsResult = result`, and map `{ ...row, AccountName: row.Account?.Name }`.",
    followUp: "Why does `refreshApex(this.accounts)` fail if you wired to a function and only stored `this.accounts = result.data` instead of the full provisioned `result` object? (`refreshApex()` requires the exact wrapper object `{ data, error }` provisioned by the wire service, not the unwrapped `data` property!).",
    gotcha: "A wired function executes at least TWICE during component initialization: first with `{ data: undefined, error: undefined }` before the wire configuration resolves, and second with the actual `{ data }` or `{ error }`."
  },
  {
    id: "lwc-communication",
    assetId: "content-sfdc-interview-prep-lwc-communication-lwc-png",
    patterns: [/communication_lwc/i],
    title: "LWC Component Communication Architecture (All 4 Patterns)",
    question: "Walk through all four LWC communication patterns: Parent-to-Child, Child-to-Parent, Unrelated Sibling on the same page, and Cross-DOM/VF/Aura.",
    answer30s: "1. **Parent-to-Child:** Pass reactive `@api` public properties or call `@api` public methods via `this.template.querySelector('c-child').refresh()`.\n2. **Child-to-Parent:** Dispatch a standard `CustomEvent` (`this.dispatchEvent(new CustomEvent('select', { detail: id, bubbles: false, composed: false }))`).\n3. **Unrelated Components (Same Lightning Page):** Use **Lightning Message Service (LMS)** over a `@salesforce/messageChannel/MyChannel__c`.\n4. **LWC <-> Aura / Visualforce / Utility Bar:** LMS bridges all three DOM technologies cleanly.",
    example: "In a Claims Console page, clicking a row in `c-claim-list` (left region) publishes `{ claimId }` over LMS so `c-policy-coverage-card` (right region) and an Aura CTI utility bar widget update simultaneously.",
    followUp: "What is the security and maintenance danger of setting `bubbles: true, composed: true` on every `CustomEvent`? (`composed: true` pierces the Shadow DOM boundary all the way up to `document`, risking event name collisions and unexpected parent handlers firing; default to `bubbles: false, composed: false`).",
    gotcha: "Objects passed in `CustomEvent.detail` or `@api` properties are read-only proxies—if the receiving component tries to mutate `event.detail.status = 'Open'` directly without shallow-cloning (`{ ...event.detail }`), LWC throws a runtime proxy mutation error."
  },
  {
    id: "lwc-fetch-data",
    assetId: "content-sfdc-interview-prep-lwc-fetch-data-lwc-png",
    patterns: [/fetch_data_lwc/i],
    title: "LWC Data Access Hierarchy: Base Forms -> LDS Wire -> GraphQL -> Apex",
    question: "What is the recommended architectural hierarchy for fetching and mutating Salesforce data in LWC, and when do you step down to custom Apex?",
    answer30s: "Always choose the highest-level declarative layer that fits:\n1. **Base Lightning Record Forms** (`lightning-record-form`, `record-view-form`, `record-edit-form`): zero Apex, auto-layout/FLS.\n2. **LDS Wire Adapters** (`getRecord`, `getRecords`, `createRecord`, `updateRecord`): custom UI for single records with shared client cache.\n3. **GraphQL Wire Adapter** (`lightning/uiGraphApi`): multi-object filtered list queries without writing Apex.\n4. **Custom `@AuraEnabled` Apex**: only for complex multi-object DML transactions, aggregate queries, or external callouts.",
    example: "To display a filtered list of active Cases with child Tasks on an Account page without writing an Apex controller + test class, use the `@wire(graphql)` adapter with automatic FLS/sharing enforcement.",
    followUp: "When you update a record using Imperative Apex instead of LDS `updateRecord()`, how do you tell Lightning Data Service on the page that its cache is stale? (Call `await notifyRecordUpdateAvailable([{ recordId: this.recordId }])` from `lightning/uiRecordApi`).",
    gotcha: "`getRecordNotifyChange()` is deprecated—in modern LWC interviews, always cite `notifyRecordUpdateAvailable([{ recordId }])` for refreshing LDS cache after imperative Apex DML."
  },
  {
    id: "lwc-lds",
    assetId: "content-sfdc-interview-prep-lwc-lds-png",
    patterns: [/\/lds\.png$/i],
    title: "Lightning Data Service (LDS) Shared Client Cache & Security",
    question: "How does Lightning Data Service (LDS) work under the hood, and what happens across a Lightning Page when one component updates a record via LDS?",
    answer30s: "LDS is a centralized client-side data cache and record proxy built on top of the Salesforce UI API. It automatically enforces Object CRUD, Field-Level Security (FLS), and Record Sharing, deduplicates identical network requests from multiple components on the same page, and pushes reactive updates: if Component A calls `updateRecord()`, LDS updates its local normalized store and immediately re-renders Component B and standard Highlights Panels with zero extra network calls.",
    example: "Using `getRecord` with imported schema references (`import AMOUNT_FIELD from '@salesforce/schema/Opportunity.Amount'`) guarantees compile-time referential integrity—if an admin tries to delete `Amount`, Salesforce blocks the deletion.",
    followUp: "Why should you always import field references from `@salesforce/schema/Object.Field` instead of passing string literals like `'Opportunity.Amount'` to `getRecord`? (Imported schema references enforce metadata dependency tracking and prevent broken strings during field renames).",
    gotcha: "LDS operates on single records (`getRecord`, `updateRecord`) or specific record IDs (`getRecords`); it cannot execute bulk DML (`update 200 records` in one transaction) or `GROUP BY` aggregate queries."
  },
  {
    id: "lwc-lms",
    assetId: "content-sfdc-interview-prep-lwc-lms-png",
    patterns: [/\/lms\.png$/i],
    title: "Lightning Message Service (LMS) & `MessageContext` Lifecycle",
    question: "Walk through implementing Lightning Message Service (LMS) across unrelated LWC components, including `APPLICATION_SCOPE` and memory-leak prevention.",
    answer30s: "1. Define a `LightningMessageChannel` XML metadata file (`isExposed=true`, `lightningMessageFields`).\n2. Import `publish`, `subscribe`, `unsubscribe`, `APPLICATION_SCOPE`, and `MessageContext` from `lightning/messageService` plus the channel from `@salesforce/messageChannel/MyChannel__c`.\n3. Wire `@wire(MessageContext) messageContext;`.\n4. Call `this.subscription = subscribe(this.messageContext, MY_CHANNEL, (msg) => this.handleMsg(msg), { scope: APPLICATION_SCOPE })` in `connectedCallback()` and `unsubscribe(this.subscription)` in `disconnectedCallback()`.",
    example: "In a multi-tab Service Console app (`lightning__UtilityBar`), passing `{ scope: APPLICATION_SCOPE }` allows a background utility bar timer to receive LMS events even from inactive workspace tabs.",
    followUp: "What happens if you use `@wire(MessageContext)` and forget to call `unsubscribe()` in `disconnectedCallback()`? (`@wire(MessageContext)` actually cleans up subscriptions automatically when the component is destroyed, whereas `createMessageContext()` requires manual `releaseMessageContext()`—however, explicit `unsubscribe()` in `disconnectedCallback()` remains enterprise best practice).",
    gotcha: "LMS does NOT work across different browser tabs or from server-side Apex! LMS is strictly a client-side browser tab pub/sub bus; if you need server-to-client push notifications, use Platform Events + `lightning/empApi`."
  },
  {
    id: "lwc-cheatsheet",
    assetId: "content-sfdc-interview-prep-lwc-lwc-cheatsheet-png",
    patterns: [/lwc_cheatsheet/i],
    title: "LWC Decorators (`@api`, `@track`, `@wire`), Shadow DOM & Security",
    question: "Explain the modern reactivity rules for `@api`, `@track`, and `@wire`, and how Shadow DOM and Lightning Web Security (LWS) affect DOM access.",
    answer30s: "All primitive properties in LWC are reactive by default. **`@api`** exposes a public, read-only property/method from parent to child. **`@track`** is ONLY needed today to observe deep in-place mutations inside an Object or Array (`this.filters.status = 'New'` or `this.items.push(x)`) when you don't reassign the top-level reference. **Shadow DOM** encapsulates CSS and DOM so `document.querySelector()` cannot reach inside `<c-child>`—you must query `this.template.querySelector()`.",
    example: "Instead of decorating every property with `@track`, we use immutable reassignment (`this.items = [...this.items, newItem]`), which triggers LWC re-rendering cleanly without `@track` overhead.",
    followUp: "How does Lightning Web Security (LWS) improve upon legacy Lightning Locker? (LWS uses browser-native JavaScript realms/sandboxes instead of heavy Locker proxy wrappers, enabling cross-namespace component imports, better third-party JS library compatibility, and faster array iteration).",
    gotcha: "A child component must NEVER mutate an `@api` property passed down from its parent—doing so throws a runtime violation; instead, clone the value into a private property or dispatch a `CustomEvent` asking the parent to update its state."
  },
  {
    id: "lwc-lifecycle-flow",
    assetId: "content-sfdc-interview-prep-lwc-lwc-lifecycle-flow-png",
    patterns: [/lwc_lifecycle_flow/i],
    title: "Parent-Child LWC Lifecycle Execution Order (Mount, Render & Unmount)",
    question: "In what exact sequence do `constructor()`, `connectedCallback()`, `renderedCallback()`, and `@wire` fire when a Parent LWC mounts a Child LWC?",
    answer30s: "Construction & Insertion flow **Top-Down** (Parent to Child), while Rendering completes **Bottom-Up** (Child to Parent):\n1. `Parent constructor()` -> 2. `@api` properties set on Parent -> 3. `Parent connectedCallback()` -> 4.Parent template evaluated -> 5. `Child constructor()` -> 6. `@api` properties passed to Child -> 7. `Child connectedCallback()` -> 8. `Child renderedCallback()` -> 9. `Parent renderedCallback()`. On removal, `disconnectedCallback()` fires Parent then Child.",
    example: "Because `Child renderedCallback()` finishes before `Parent renderedCallback()`, a Parent can safely call `this.template.querySelector('c-child')` inside `Parent renderedCallback()`, whereas calling it inside `Parent connectedCallback()` returns `null`!",
    followUp: "When does `@wire` provision its initial value relative to `connectedCallback()`? (`@wire` provisions its initial `{ data: undefined, error: undefined }` after `constructor()`, and provisions resolved data asynchronously after `connectedCallback()`—never assume wired data is populated inside `connectedCallback()`!).",
    gotcha: "Inside `constructor()`, the first statement MUST be `super()` with no arguments, and you cannot access `this.template` or any `@api` public properties inside `constructor()` because they have not been assigned by the parent yet."
  },
  {
    id: "lwc-lifecycle-hooks",
    assetId: "content-sfdc-interview-prep-lwc-lwc-lifecycle-hooks-png",
    patterns: [/lwc_lifecycle_hooks/i],
    title: "LWC Lifecycle Hooks Deep Dive & `renderedCallback` Guard Pattern",
    question: "What specific logic belongs in each of the 5 LWC lifecycle hooks (`constructor`, `connectedCallback`, `renderedCallback`, `disconnectedCallback`, `errorCallback`), and how do you prevent infinite render loops?",
    answer30s: "- **`constructor()`**: Call `super()`; initialize non-DOM internal defaults.\n- **`connectedCallback()`**: Component inserted into DOM; subscribe to LMS/empApi, read `@api` props, fire imperative initial fetch.\n- **`renderedCallback()`**: Fires after EVERY render; load third-party JS (`loadScript`) or focus DOM elements—MUST be guarded by a boolean flag (`if (this._hasRendered) return;`).\n- **`disconnectedCallback()`**: Unsubscribe LMS, clear `setInterval`/event listeners.\n- **`errorCallback(error, stack)`**: UI error boundary catching uncaught errors from descendant child components.",
    example: "When loading Chart.js via `platformResourceLoader` in `renderedCallback()`, we guard with `if (this.chartInitialized) return; this.chartInitialized = true;` so reactive updates don't reload the script 50 times.",
    followUp: "Does `errorCallback(error, stack)` catch errors thrown inside the component itself, or only errors thrown by its child components? (It acts as an Error Boundary for **descendant child components only**—it does not catch errors thrown in the parent component's own methods).",
    gotcha: "Mutating a reactive property inside `renderedCallback()` without an exit guard triggers a re-render, which fires `renderedCallback()` again in an infinite browser freeze."
  },
  {
    id: "lwc-record-form-vs-edit-form",
    assetId: "content-sfdc-interview-prep-lwc-lwc-record-form-vs-record-edit-form-png",
    patterns: [/lwc_record_form_vs_record_edit_form/i],
    title: "`lightning-record-form` vs `lightning-record-edit-form` vs `lightning-record-view-form`",
    question: "When do you use `lightning-record-form` versus `lightning-record-edit-form` in LWC, and how do you intercept form submission for custom validation?",
    answer30s: "Use **`lightning-record-form`** when you want an instant 1-tag CRUD form driven by a Page Layout (`layout-type=\"Full\"`) or field array (`fields={fields}`) with automatic view/edit mode toggling. Use **`lightning-record-edit-form`** with child `lightning-input-field` tags when you need custom multi-column CSS grid layouts, conditional field visibility, pre-populating hidden fields, or intercepting `onsubmit` before save.",
    example: "In a custom Quote wizard using `lightning-record-edit-form`, we handle `onsubmit={handleSubmit}`, call `event.preventDefault()`, validate that `Discount__c <= 20`, inject a default `Source__c = 'Portal'` on `event.detail.fields`, and call `this.template.querySelector('lightning-record-edit-form').submit(fields)`.",
    followUp: "How do you reset all `lightning-input-field` values inside a `lightning-record-edit-form` when the user clicks a custom 'Cancel' button? (`this.template.querySelectorAll('lightning-input-field').forEach(field => field.reset());`).",
    gotcha: "`lightning-record-form` forces you to choose between `layout-type` OR `fields`—and because its internal inputs are encapsulated, you cannot insert custom HTML or custom LWC widgets between individual fields like you can in `lightning-record-edit-form`."
  },
  {
    id: "lwc-wire-vs-imperative-qns",
    assetId: "content-sfdc-interview-prep-lwc-wirevsimperativeqns-png",
    patterns: [/wirevsimperativeqns/i],
    title: "`@wire` vs Imperative Apex: Caching, DML & Reactivity Trade-offs",
    question: "Compare `@wire` and Imperative Apex calls across `@AuraEnabled(cacheable=true)`, DML support, event-driven invocation, and cache invalidation.",
    answer30s: "**`@wire`** is reactive and declarative: it requires `@AuraEnabled(cacheable=true)` on the Apex method (which prohibits DML!), automatically re-fetches whenever a `$reactiveParam` changes, and caches responses in the Lightning client cache. **Imperative Apex** (`await myApexMethod({ param })`) is procedural: it works with both `cacheable=true` and non-cacheable DML methods, runs only when explicitly called (e.g., button `onclick`, pagination, `connectedCallback`), and returns a JavaScript `Promise`.",
    example: "Use `@wire(getClaimSummary, { claimId: '$recordId' })` to render the read-only header card on page load; use Imperative `await escalateClaim({ claimId: this.recordId })` inside the 'Escalate' button click handler, followed by `await refreshApex(this.wiredSummaryResult)`.",
    followUp: "Why should an `@AuraEnabled` Apex method always catch exceptions and throw an `AuraHandledException` (or custom wrapper) securely? (Unhandled Apex exceptions return generic or stack-trace errors to the browser; `new AuraHandledException('Friendly message')` surfaces a clean message in `error.body.message` for `ShowToastEvent`).",
    gotcha: "In Apex unit tests, if you test an `@AuraEnabled` method that throws `new AuraHandledException('Custom msg')`, calling `e.getMessage()` in Apex returns `'Script-thrown exception'` unless you first call `e.setMessage('Custom msg')` before throwing!"
  },

  // ============================================================================
  // 8. OMNISTUDIO (9 ASSETS)
  // ============================================================================
  {
    id: "omnistudio-architecture",
    assetId: "content-sfdc-interview-prep-omnistudio-1-omnistudio-architechture-png",
    patterns: [/1\.\s*omnistudio architechture/i],
    title: "OmniStudio 3-Layer Architecture (Digital Experience, Service Management, Developer Experience)",
    question: "Walk through the 3-tier OmniStudio architecture and how FlexCards, OmniScripts, Integration Procedures, and Data Mappers interact.",
    answer30s: "1. **Digital Experience Layer (UI):** **FlexCards** display contextual 360-degree summaries and launch actions; **OmniScripts** guide users through multi-step transactional wizards (both compile to standard LWC).\n2. **Service Management Layer (Backend Orchestration):** **Integration Procedures (IPs)** execute declarative server-side logic, batching multiple Data Mappers, HTTP callouts, and Apex calls into a single network round-trip.\n3. **Data Layer:** **Data Mappers (DataRaptors)** handle Extract, Turbo Extract, Transform, and Load operations against Salesforce SObjects.\n4. **Developer Experience Layer:** IDX Workbench / CLI moves OmniStudio DataPacks across orgs.",
    example: "On an Insurance Policy Console: a **FlexCard** calls an **Integration Procedure** (which runs a **Data Mapper Turbo Extract**) to show policy coverage; clicking 'File Claim' launches an **OmniScript** that saves data via an IP + **Data Mapper Load**.",
    followUp: "Why should a FlexCard or OmniScript always call an Integration Procedure instead of calling a Data Mapper directly? (Integration Procedures decouple the UI from the data source, allow server-side conditional branching/caching/error handling, and combine multiple reads/callouts into 1 round-trip).",
    gotcha: "Never activate an OmniScript or FlexCard in production without activating its dependent Integration Procedures and Data Mappers first—an inactive child IP causes silent blank screens or runtime activation errors."
  },
  {
    id: "omnistudio-flexcards",
    assetId: "content-sfdc-interview-prep-omnistudio-2-flexcards-png",
    patterns: [/2\.\s*flexcards/i],
    title: "OmniStudio FlexCards: Data Sources, States, Flyouts & Pub/Sub Events",
    question: "How do you architect high-performance OmniStudio FlexCards using States, Flyouts, Child FlexCards, and Custom/PubSub events?",
    answer30s: "FlexCards display contextual data and actions at the beginning and end of customer transactions. Use **Card States** with conditions (e.g., `Status == 'Overdue'` vs `Active` vs `Empty State`) to render distinct layouts within one FlexCard. Use **Flyouts** (Modal/Popover) to lazy-load secondary detail child FlexCards or OmniScripts only when clicked. Fetch data once in the **Parent FlexCard** via an Integration Procedure and pass slices of the JSON node (`{record.Claims}`) down to **Child FlexCards** instead of letting each child make its own server call.",
    example: "A Policyholder 360 Parent FlexCard fetches Account, Policies, and Open Claims in 1 IP call, then passes `{record.Policies}` as the data source to an embedded Child FlexCard with zero additional SOQL queries.",
    followUp: "How does a child FlexCard or action trigger a refresh on its parent FlexCard? (Fire a `Custom Event` or `PubSub Event` from the action, and configure an Event Listener on the parent FlexCard with the `Card` -> `Reload` or `Update Datasource` action).",
    gotcha: "Configuring a Child FlexCard with its own separate Integration Procedure data source inside a repeating datatable/list causes an `N+1` server callout storm that freezes the console page."
  },
  {
    id: "omnistudio-omniscripts",
    assetId: "content-sfdc-interview-prep-omnistudio-3-omniscipts-png",
    patterns: [/3\.\s*omniscipts/i],
    title: "OmniStudio OmniScripts: JSON Data JSON, Steps, Type Ahead & Save for Later",
    question: "How does an OmniScript manage its internal Data JSON across Steps, and how do you optimize performance and reusability in complex guided flows?",
    answer30s: "Every OmniScript maintains a client-side **Data JSON** tree. Input elements inside **Step** blocks automatically bind their Element Name as a JSON key under their Step node. Use **Set Values** before a Step to pre-initialize defaults, **Send/Response Transformations** (`Send JSON Path` / `Send JSON Node`) on Integration Procedure Actions to transmit only the required JSON subset over the wire, **Type Ahead Blocks** for debounced autocomplete lookups, and **Reusable OmniScripts** embedded as child blocks for shared flows like Address Verification.",
    example: "In a 6-step Insurance Claim OmniScript, the Data JSON grows to 200KB; by setting `Send JSON Path = StepClaimDetails` on the Step 3 validation IP Action, we send only 2KB instead of the entire 200KB payload.",
    followUp: "How does OmniScript 'Save for Later' work architecturally? (It serializes the current Data JSON state and active Step index into an `OmniScriptSavedSession` record and generates a resume URL link so the user or agent can continue later).",
    gotcha: "If two input elements in different Steps share the exact same Element Name and you use `Merge Fields` without scoping or flatten the response at root, the second element overwrites the first element's value in the Data JSON!"
  },
  {
    id: "omnistudio-data-mappers",
    assetId: "content-sfdc-interview-prep-omnistudio-4-data-mappers-png",
    patterns: [/4\.\s*data mappers/i],
    title: "OmniStudio Data Mappers (DataRaptors): Turbo Extract vs Extract vs Transform vs Load",
    question: "Compare all 4 types of OmniStudio Data Mappers (DataRaptors) and explain when you must choose Turbo Extract over Standard Extract.",
    answer30s: "- **Turbo Extract:** Reads from a **single SObject** (plus parent lookup fields) with NO formulas or complex output nesting—skips the custom JSON mapping engine for dramatically lower CPU time and heap usage.\n- **Extract:** Reads from **multiple related SObjects**, supports complex output JSON hierarchies and formula transformations.\n- **Transform:** Pure JSON-to-JSON / XML / PDF/DocGen restructuring with **zero database queries**.\n- **Load:** Writes (`Insert` / `Upsert` / `Update`) JSON nodes into one or more SObjects using linked Interface Objects and `Upsert Key` checkboxes.",
    example: "To populate a simple Policy dropdown list on a FlexCard, always use a **Data Mapper Turbo Extract** on `Policy__c`. To save an Account + Contact + Claim from an OmniScript in one sequence, use a **Data Mapper Load** with an Object Link passing the created `Account:Id` to `Contact:AccountId`.",
    followUp: "How do you prevent a Data Mapper Load from overwriting an existing Salesforce field with `null` when that JSON node is missing from the input payload? (Check `Ignore Null Values` or configure a Default Value on the field mapping).",
    gotcha: "Using a Standard **Data Mapper Extract** with heavy formulas across 5 objects when you only needed 6 fields from 1 object is the #1 cause of Apex CPU Time Limit Exceeded errors in OmniStudio orgs."
  },
  {
    id: "omnistudio-integration-procedures",
    assetId: "content-sfdc-interview-prep-omnistudio-5-omnistudio-integration-procedures-png",
    patterns: [/5\.\s*omnistudio integration procedures/i],
    title: "OmniStudio Integration Procedures: Server-Side Orchestration & Blocks",
    question: "How do Integration Procedures orchestrate complex backend logic using Conditional, Loop, Cache, and Remote Action blocks?",
    answer30s: "Integration Procedures (IPs) are declarative, headless server-side microservices identified by `Type_SubType`. They execute actions sequentially in a single server transaction (or chained transactions via `Chain On Step`), using **Conditional Blocks** (`Execution Conditional Formula`), **Loop Blocks** (iterating over JSON arrays), **Cache Blocks** (Platform Cache), **Data Mapper Actions**, **HTTP Actions** (via Named Credentials), and **Remote Actions** (calling Apex classes implementing `omnistudio.VlocityOpenInterface2` or `System.Callable`).",
    example: "In our `Claim_Submit` IP: 1. Data Mapper Extract checks policy status -> 2. Conditional Block calls external Fraud HTTP Action only if `ClaimAmount > 5000` -> 3. Data Mapper Load upserts the Claim -> 4. Response Action returns `{ claimNumber, status }` using `Return Only Additional Output`.",
    followUp: "Why should your Apex class implement `System.Callable` when invoked from an Integration Procedure Remote Action? (`System.Callable` is the standard Salesforce interface—`call(String action, Map<String, Object> args)` unpacking `input`, `output`, `options`—that works seamlessly across both managed-package and standard-runtime OmniStudio).",
    gotcha: "Placing a Data Mapper Extract or Load Action inside an Integration Procedure **Loop Block** executes SOQL or DML inside a loop—always pass the full JSON array directly to a single Data Mapper outside the Loop Block!"
  },
  {
    id: "omnistudio-selection-matrix",
    assetId: "content-sfdc-interview-prep-omnistudio-6-omnistudio-selection-matrix-png",
    patterns: [/6\.\s*omnistudio selection matrix/i],
    title: "OmniStudio vs Core Salesforce (Flows / LWC / Apex) Selection Matrix",
    question: "In an org with OmniStudio licenses, how do you decide between OmniStudio tools (FlexCards, OmniScripts, IPs, Data Mappers) and Core Salesforce tools (LWC, Screen Flows, Record-Triggered Flows, Apex)?",
    answer30s: "- **Guided customer/agent multi-step wizards with external JSON APIs & pixel-branded UI:** **OmniScript** over Screen Flow.\n- **360-degree industry console summary cards with flyouts/states:** **FlexCards** over custom LWC.\n- **Multi-source JSON orchestration & REST callout aggregation:** **Integration Procedure + Data Mapper**.\n- **Database save triggers (`before`/`after` insert/update/delete):** Always **Record-Triggered Flow or Apex Trigger** (OmniStudio has no database trigger engine!).\n- **Bespoke high-frequency interactive canvas/UI widgets:** Custom **LWC**.",
    example: "Use an **OmniScript + Integration Procedure** for the agent-facing 'First Notice of Loss' claim intake wizard; use a **Record-Triggered Flow + Apex Trigger** to handle database-level SLA recalculations whenever a `Claim__c` record is updated via any channel (API, Data Loader, or UI).",
    followUp: "Can you embed a custom LWC inside an OmniScript or FlexCard when declarative elements aren't enough? (Yes—use the `Custom LWC` element inside an OmniScript Step extending `OmniscriptBaseMixin` to read/write `omniJsonData` and call `omniApplyCallResp()`).",
    gotcha: "Never build core database integrity rules ONLY inside an OmniScript or Integration Procedure—if records are inserted via Data Loader or Bulk API, the OmniScript is bypassed completely."
  },
  {
    id: "omnistudio-ip-error-handling",
    assetId: "content-sfdc-interview-prep-omnistudio-7-integration-procedures-error-handling-architechture-png",
    patterns: [/7\.\s*integration procedures error handling/i],
    title: "Integration Procedures Error Handling: Try-Catch Blocks & `Fail On Step Error`",
    question: "How do you architect fault-tolerant error handling, rollbacks, and structured error responses inside an OmniStudio Integration Procedure?",
    answer30s: "Wrap risky Data Mapper, HTTP, or Remote Actions inside a **Try-Catch Block** element. On critical steps inside the Try block, check **`Fail on Step Error`**. If any step fails (or its `Failure Conditional Formula` evaluates to `true`, e.g., `HTTPAction:StatusCode != 200`), execution immediately jumps to the Catch block, where you can invoke an error-logging Data Mapper/Platform Event and return a standardized error JSON via a **Response Action**—and optionally check **`Rollback on Error`** at the IP or Action level to undo prior DML.",
    example: "In an IP that creates a Policy and then calls a Payment Gateway HTTP Action: if the HTTP Action returns `StatusCode == 502`, `Failure Conditional Formula` triggers the Try-Catch Block, `Rollback on Error` rolls back the uncommitted Policy DML (or we sequence the HTTP callout BEFORE the DML!), and the Catch block returns `{ hasError: true, errorCode: 'PAYMENT_GATEWAY_DOWN' }`.",
    followUp: "Why doesn't an HTTP Action inside a Try-Catch Block automatically trigger the Catch block when the external API returns `400 Bad Request`? (By default, HTTP Actions only fail on network exceptions; to catch HTTP 4xx/5xx status codes, you must write a `Failure Conditional Formula` like `HTTPActionStatus != 200` on the action!).",
    gotcha: "If you execute a Data Mapper Load (DML) in Step 1 and an HTTP Callout in Step 2 inside the same IP transaction without checking `Chain On Step`, Salesforce throws `System.CalloutException: You have uncommitted work pending`!"
  },
  {
    id: "omnistudio-ip-e2e-lifecycle",
    assetId: "content-sfdc-interview-prep-omnistudio-8-integration-procedure-e2e-lifecycle-png",
    patterns: [/8\.\s*integration procedure e2e lifecycle/i],
    title: "Integration Procedure End-to-End Execution Lifecycle & Payload Trimming",
    question: "Trace the end-to-end execution lifecycle of an Integration Procedure from input JSON receipt to Response Action, and explain how to prevent payload bloat.",
    answer30s: "1. **Input Initialization:** Caller (FlexCard, OmniScript, Apex, REST) passes `Input JSON` + `Options` (`chainable`, `queueableChainable`, `useFuture`).\n2. **Sequential Step Execution:** Each step reads from the cumulative IP execution JSON tree, applies **`Send JSON Path` / `Send JSON Node`** before executing, runs the action, and filters its output via **`Response JSON Path` / `Response JSON Node`** before merging back into the tree.\n3. **Chaining / Async Boundary:** If `Chain On Step` or governor limit thresholds (`Chainable CPU Limit`) are reached, state is checkpointed to a new transaction.\n4. **Response Action:** Checks **`Return Only Additional Output`** (or `Send JSON Path`) to return a lean, sanitized DTO to the client.",
    example: "Without payload trimming, a 6-step IP returns the raw output of all 6 steps (1.5 MB JSON) to the browser. By enabling `Return Only Additional Output` on the final Response Action, the browser receives only the 3KB fields needed by the FlexCard.",
    followUp: "How does `Chainable` mode (`chainable: true` option + `Chainable CPU Limit` / `Chainable Queries Limit`) prevent Governor Limit crashes in complex IPs? (Before executing the next step, the IP checks current `Limits.getCpuTime()` / `Limits.getQueries()`; if it exceeds your configured threshold—e.g., 7000ms—it automatically pauses and resumes at the next step in a fresh transaction).",
    gotcha: "Forgetting to check `Return Only Additional Output` on the Response Action leaks internal API responses, intermediate SOQL records, and debug keys directly into the browser's network tab."
  },
  {
    id: "omnistudio-ip-caching-mechanics",
    assetId: "content-sfdc-interview-prep-omnistudio-9-integration-procuders-caching-mechanics-png",
    patterns: [/9\.\s*integration procuders caching mechanics/i],
    title: "Integration Procedure Caching Mechanics: Org Cache vs Session Cache & Cache Blocks",
    question: "How does Platform Cache work inside OmniStudio Integration Procedures and Data Mappers, and when do you use Org Cache versus Session Cache?",
    answer30s: "OmniStudio leverages Salesforce **Platform Cache** ( default partition `VlocityMetadata` / `OmniStudio`). You can cache either the entire IP response (under Procedure Configuration) or wrap specific expensive steps inside a **Cache Block** using deterministic **Cache Keys** (e.g., `{ProductCode}_{Region}`) and a **TTL (Time-To-Live in minutes)**. Use **Org Cache** (`local.Partition`) for shared, user-agnostic reference data (product catalogs, tax tables, exchange rates); use **Session Cache** (`session.Partition`) for user-specific data that depends on the logged-in user's permissions or profile.",
    example: "An Insurance Product Catalog IP queries 15 price matrices and calls an external rating table; wrapping those steps in an **Org Cache Block** with a 60-minute TTL drops response time from 1,400ms to 35ms and eliminates 8 SOQL queries per user session.",
    followUp: "How do you force-invalidate a cached Integration Procedure response or test fresh data during debugging? (Pass the option `ignoreCache: true` in the Preview/Caller options, or configure a Cache Block's `Refresh Cache` conditional formula).",
    gotcha: "Storing user-specific or record-sharing-sensitive data inside **Org Cache** instead of **Session Cache** is a severe data-leak bug—User B will receive User A's cached private records!"
  },

  // ============================================================================
  // 9. OOP IN APEX (3 ASSETS)
  // ============================================================================
  {
    id: "oop-interface-vs-abstract-class",
    assetId: "content-sfdc-interview-prep-oop-interface-vs-abstract-class-png",
    patterns: [/interface vs abstract class/i],
    title: "Apex OOP: Interface vs Abstract Class & Enterprise Design Patterns",
    question: "Compare an `interface` and an `abstract class` in Apex, and give concrete Salesforce examples where you use each in production.",
    answer30s: "An **`interface`** is a 100% contract with zero method bodies or state—a class can implement **multiple interfaces** (`implements Database.Batchable<SObject>, Database.Stateful, Schedulable`). An **`abstract class`** provides partial implementation, shared state variables, constructors, and `virtual`/`abstract` methods—a class can extend **only ONE** parent class (`extends TriggerHandler`). Use interfaces for pluggable strategies (e.g., `IPaymentGateway`, `System.Callable`); use abstract classes for shared template lifecycles (e.g., `TriggerHandler` base class).",
    example: "Our enterprise Trigger Framework defines `public abstract class TriggerHandler` with shared recursion-set tracking and virtual hook methods (`beforeInsert()`, `afterUpdate()`), while our payment integration defines `public interface IPaymentProvider` implemented by `StripeProvider` and `AdyenProvider` loaded dynamically via `Type.forName()`.",
    followUp: "How do you combine an `interface`, Custom Metadata Types (`__mdt`), and `Type.forName()` to build an Open-Closed Strategy Pattern in Apex? (Store the implementing class name in `Payment_Config__mdt.Class_Name__c`, then call `(IPaymentProvider) Type.forName(config.Class_Name__c).newInstance()` so adding a new country's gateway requires zero modifications to existing code).",
    gotcha: "In Apex, all methods in an `interface` are implicitly `public` (or `global` if the interface is `global`)—writing an explicit access modifier like `public void execute();` inside an `interface` definition causes a compiler error!"
  },
  {
    id: "oop-overloading-vs-overriding",
    assetId: "content-sfdc-interview-prep-oop-overloading-vs-overriding-a-method-png",
    patterns: [/overloading vs overriding/i],
    title: "Apex Polymorphism: Method Overloading vs Method Overriding (`virtual` / `override`)",
    question: "Contrast Method Overloading and Method Overriding in Apex, paying special attention to Apex's strict `virtual` and `override` keywords.",
    answer30s: "**Method Overloading** (Compile-Time Polymorphism) defines multiple methods with the **same name** in the **same class** differentiated by parameter count or parameter types (return type alone cannot overload). **Method Overriding** (Runtime Polymorphism) redefines an inherited parent method with the **exact same signature** in a child class. Unlike Java, Apex classes and methods are **final (non-inheritable) by default**—the parent class and method MUST explicitly declare `virtual` (or `abstract`), and the child method MUST declare `override`.",
    example: "In our `ClaimService` class, we overload `approveClaims(Id claimId)` (which wraps the single ID into `new Set<Id>{claimId}` and delegates to `approveClaims(Set<Id> claimIds)`). In `AccountTriggerHandler extends TriggerHandler`, we write `public override void beforeInsert()` to override the parent's `public virtual void beforeInsert()`.",
    followUp: "How can a child class invoke the parent class's original implementation inside an overridden method? (Call `super.methodName()`).",
    gotcha: "If you try to `extends` a normal Apex class or `override` a normal Apex method without adding `virtual` to the parent class AND parent method first, Apex fails to compile with `Non-virtual, non-abstract type cannot be extended`."
  },
  {
    id: "oop-wrapper-class",
    assetId: "content-sfdc-interview-prep-oop-wrapper-class-png",
    patterns: [/wrapper class/i],
    title: "Apex Wrapper Classes (DTOs), `@AuraEnabled` Serialization & `Comparable`",
    question: "Why and how do you design Wrapper Classes (DTOs) in Apex for LWC data binding, JSON REST APIs, and custom multi-field sorting?",
    answer30s: "A Wrapper Class (Data Transfer Object) combines disparate SObjects, calculated metrics, UI state flags (e.g., `isSelected`, `badgeColor`), or external JSON structures into a single typed Apex class. To expose wrapper properties to LWC/Aura, every property MUST be annotated with **`@AuraEnabled public Type prop { get; set; }`**. For custom sorting (e.g., sorting combined Claims and Policies by severity then date), implement **`Comparable`** and define `public Integer compareTo(Object compareTo)`.",
    example: "For an LWC Policy Renewal dashboard, `PolicyRenewalDTO` combines `Policy__c` fields, aggregated `Claim__c` loss ratios, and external credit bureau scores into a flat `@AuraEnabled` wrapper, while `JSON.deserialize(responseBody, PolicyExternalWrapper.class)` parses typed REST payloads safely.",
    followUp: "What happens if an external REST JSON payload contains an Apex reserved keyword like `currency`, `type`, or `case` when deserializing into a Wrapper Class? (Either replace the reserved key before deserializing, or use `System.JSONParser` / untyped `JSON.deserializeUntyped()` inside the wrapper's factory method).",
    gotcha: "If you forget `{ get; set; }` or `@AuraEnabled` on a Wrapper Class property, the Apex code compiles with zero warnings, but that property is silently omitted (`undefined`) when the wrapper arrives in your LWC JavaScript!"
  },

  // ============================================================================
  // 10. PROJECT DELIVERABLE - STAR INTERVIEW STORIES (11 ASSETS)
  // ============================================================================
  {
    id: "project-claim-approval-flow",
    assetId: "content-sfdc-interview-prep-project-deliverable-1-claim-approval-flow-png",
    patterns: [/1\.\s*claim approval flow/i],
    title: "Project Deliverable 1: Automated Insurance Claim Approval Flow (STAR Story)",
    question: "Walk me through the Claim Approval Flow you built on your insurance project—what was the business problem, how did you design the architecture, and how did you handle edge cases?",
    answer30s: "**Situation/Task:** Manual claim triage caused 48-hour SLA delays and inconsistent authority sign-offs. **Architecture/Action:** Built a Record-Triggered After-Save Flow on `Claim__c` with strict entry criteria (`Status__c == 'Submitted'` & `ISCHANGED(Status__c)`). Claims under $2,500 with low fraud scores auto-approve and queue payout; claims $2,500–$25,000 route to a Senior Adjuster Queue; claims >$25,000 invoke a standard Multi-Step Approval Process with record locking and custom Slack/Email alerts. **Result:** Cut average claim decision turnaround by 65% and achieved 100% audit compliance.",
    example: "To prevent Admins from hardcoding threshold amounts inside Flow Decision elements, I stored the approval tier thresholds ($2,500 / $25,000) in a `Claim_Approval_Matrix__mdt` Custom Metadata Type queried via `Get Records`.",
    followUp: "What happens if an adjuster rejects a claim or requests missing documents mid-flow? (The rejection action unlocks the record, updates `Status__c = 'Pending Info'`, creates a tracked `Task`, and triggers an Experience Cloud notification to the policyholder).",
    gotcha: "Never allow an After-Save Flow to update the same `Claim__c` record without checking whether the field already has the target value—otherwise you trigger unnecessary re-evaluations and eat into governor limits."
  },
  {
    id: "project-policy-renewal-reminder-flow",
    assetId: "content-sfdc-interview-prep-project-deliverable-2-policy-renewal-reminder-flow-png",
    patterns: [/2\.\s*policy renewal reminder flow/i],
    title: "Project Deliverable 2: Automated Policy Renewal Reminder Flow (STAR Story)",
    question: "Explain how you architected the Policy Renewal Reminder automation—how did you handle scheduling, volume limits, and customers who renewed early?",
    answer30s: "**Situation/Task:** High policy lapse rates occurred because renewal outreach was manual and inconsistent at 30, 15, and 3 days before expiration. **Architecture/Action:** Designed a Schedule-Triggered Flow (and Scheduled Paths on `Policy__c` for near-term policies) filtering active policies where `Days_To_Expiry__c IN (30, 15, 3)` and `Renewal_Status__c != 'Renewed'`. The Flow generates personalized renewal tasks for brokers, sends multi-channel renewal reminders, and logs communication history in bulk without DML inside loops. **Result:** Increased on-time policy renewal retention by 18% while eliminating manual broker tracking spreadsheets.",
    example: "Before sending any reminder on a Scheduled Path (e.g., 15 days before `Expiration_Date__c`), the Flow re-verifies that `Policy__c.Status__c == 'Active'` and `Is_Renewed__c == false` so customers who already paid don't get spammed.",
    followUp: "At what daily volume does a Schedule-Triggered Flow hit org limits, and when would you migrate it to Scheduled Batch Apex? (Schedule-Triggered Flows have a 24-hour org limit of **250,000 interviews** across all scheduled flows; once active policies exceed ~100k/day, we migrate to `Schedulable` + `Database.Batchable<SObject>`).",
    gotcha: "Sending outbound emails via the standard Flow `Send Email` action against external email addresses is subject to the 5,000 daily external email governor limit per org—for high-volume B2C reminders, trigger Marketing Cloud / Data Cloud journeys instead."
  },
  {
    id: "project-auto-generate-claim-document",
    assetId: "content-sfdc-interview-prep-project-deliverable-3-auto-generate-claim-document-png",
    patterns: [/3\.\s*auto generate claim document/i],
    title: "Project Deliverable 3: Auto-Generate Claim Document Pipeline (STAR Story)",
    question: "How did you build the Auto-Generate Claim Document workflow, and how did you handle PDF generation, `ContentVersion` linking, and async governor limits?",
    answer30s: "**Situation/Task:** Adjusters spent 15 minutes per claim manually drafting settlement PDF letters and attaching them to the Claim record. **Architecture/Action:** When a Claim moves to `Approved`, an After-Save Flow invokes an asynchronous path / Queueable Apex (or OmniStudio Document Generation IP) that merges Claim, Policyholder, and Line Item data into a template, creates a `ContentVersion` PDF record, queries its generated `ContentDocumentId`, and inserts a `ContentDocumentLink` (`LinkedEntityId = claim.Id`, `ShareType = 'V'`, `Visibility = 'AllUsers'`). **Result:** Eliminated 15 minutes of manual work per claim and standardized legal compliance.",
    example: "Because PDF rendering (`PageReference.getContentAsPDF()` or external DocGen API callout) counts as a callout and is CPU/Heap intensive, we decoupled it into a bulkified `Queueable` with `Database.AllowsCallouts`.",
    followUp: "Why did you set `ContentDocumentLink.Visibility = 'AllUsers'` instead of leaving the default `'InternalUsers'`? (With `'InternalUsers'`, policyholders logging into the Experience Cloud portal cannot see or download their generated claim settlement PDF!).",
    gotcha: "`PageReference.getContentAsPDF()` ALWAYS throws an exception if executed inside a unit test! You MUST guard it in Apex with `Blob pdfBlob = Test.isRunningTest() ? Blob.valueOf('Mock PDF') : pageRef.getContentAsPDF();`."
  },
  {
    id: "project-claim-validation-flow",
    assetId: "content-sfdc-interview-prep-project-deliverable-4-claim-validation-flow-png",
    patterns: [/4\.\s*claim validation flow/i],
    title: "Project Deliverable 4: Multi-Rule Claim Validation Flow with Custom Error (STAR Story)",
    question: "Why did you build a Before-Save Claim Validation Flow instead of standard Validation Rules, and how does the Flow `Custom Error` element work?",
    answer30s: "**Situation/Task:** Claim validation required cross-object checks that standard Validation Rules cannot perform—such as verifying that the parent `Policy__c` was active on the `Date_of_Loss__c`, that cumulative claims hadn't exhausted the annual policy coverage limit, and that no duplicate claim existed for the same incident date. **Architecture/Action:** Built a **Before-Save (Fast Field Updates) Record-Triggered Flow** that queries parent Policy coverage and existing sibling Claims, then uses the Flow **`Custom Error`** element to surface targeted inline field errors before save. **Result:** Blocked 100% of out-of-coverage and duplicate claims at intake without custom Apex triggers.",
    example: "If `Claim_Amount__c > Policy__r.Remaining_Coverage__c`, the `Custom Error` element attaches the error message directly to the `Claim_Amount__c` field on the Lightning page and aborts the save transaction cleanly.",
    followUp: "Where in the Salesforce Order of Execution does a Before-Save Flow `Custom Error` execute relative to `before` Apex Triggers and standard Validation Rules? (Before-Save Flows execute at **Step 4**, before `before` Apex Triggers at Step 5 and standard Validation Rules at Step 6!).",
    gotcha: "Before-Save Flows can run `Get Records` to inspect related objects, but they CANNOT perform DML on other records or call external actions—keep them strictly focused on validation (`Custom Error`) and same-record field assignments."
  },
  {
    id: "project-auto-assign-policy",
    assetId: "content-sfdc-interview-prep-project-deliverable-5-auto-assign-policy-png",
    patterns: [/5\.\s*auto assign policy/i],
    title: "Project Deliverable 5: Dynamic Policy Auto-Assignment Engine (STAR Story)",
    question: "Walk me through the Auto-Assign Policy deliverable—how did you route policies dynamically by product line, region, and specialist workload?",
    answer30s: "**Situation/Task:** Newly bound insurance policies sat unassigned in a generic queue, delaying onboarding and underwriting review. **Architecture/Action:** Built an automated routing engine triggered on `Policy__c` creation (`Status__c == 'Bound'`). The flow looks up routing rules in Custom Metadata (`Policy_Routing_Rule__mdt` by `Product_Line__c`, `State__c`, and `Premium_Tier__c`), checks active specialist capacity/availability, assigns `OwnerId`, and creates an onboarding checklist. If no specialist matches, it falls back to a regional Escalation Queue. **Result:** Reduced policy assignment latency from 6 hours to <2 seconds with balanced specialist distribution.",
    example: "By driving the routing matrix from `Policy_Routing_Rule__mdt` instead of hardcoded Flow Decision branches, business operations can update territory/product routing in 2 minutes without touching the Flow.",
    followUp: "How did you handle sharing visibility when `Policy__c` OWD is `Private` and a backup specialist needs temporary read/write access during PTO? (The routing engine inserts a `Policy__Share` record for the backup specialist or assigns the policy to a Queue backed by Omni-Channel presence).",
    gotcha: "Never hardcode 15/18-character `User.Id` or `Group.Id` values inside a Flow or Custom Metadata—IDs change between Sandboxes and Production; always query Queues by `DeveloperName` (`Type = 'Queue'`)."
  },
  {
    id: "project-auto-assign-technician-code",
    assetId: "content-sfdc-interview-prep-project-deliverable-auto-assign-technician-trigger-code-png",
    patterns: [/auto assign technician trigger code/i],
    title: "Project Deliverable 6: Auto-Assign Technician Apex Trigger Code Deep Dive",
    question: "Walk me line-by-line through the Apex Trigger and Handler code you wrote to auto-assign a Technician to a Work Order / Service Request in bulk.",
    answer30s: "**Trigger Context:** `before insert` (and `before update` when skill/territory changes and `Technician__c == null`) so setting `wo.Technician__c = techId` requires **zero extra DML**! **Bulkification Code Pattern:** 1. Iterate `Trigger.new` to collect required `Set<String> territories` and `Set<String> skills`, 2. Execute **1 SOQL query** outside the loop fetching active `Technician__c` records ordered by current active workload (`Active_Orders__c ASC`), 3. Index technicians into a `Map<String, List<Technician__c>>` keyed by `Territory + '|' + Skill`, 4. Assign the least-loaded technician in memory and increment their in-memory counter so 200 incoming Work Orders distribute evenly across technicians instead of dumping all 200 onto the first technician!",
    example: "Incrementing the technician's load counter in memory inside the assignment loop (`tech.Active_Orders__c++`) and re-sorting/rotating ensures a 200-record bulk import distributes round-robin across all eligible technicians in that territory.",
    followUp: "Why did you put the assignment logic in `before insert` instead of `after insert`? (In `before insert`, `Trigger.new` records are mutable before database save, saving 1 DML statement and avoiding recursive trigger re-entry; if we also need to update the `Technician__c` record's workload count in the DB, that cross-object DML goes in `after insert`).",
    gotcha: "If you don't update the in-memory workload counter while iterating over the 200 records in `Trigger.new`, all 200 Work Orders in that batch will be assigned to the exact same technician who had the lowest count when the single SOQL query ran!"
  },
  {
    id: "project-auto-assign-technician-arch",
    assetId: "content-sfdc-interview-prep-project-deliverable-auto-assign-technician-png",
    patterns: [/auto assign technician\.png$/i],
    title: "Project Deliverable 7: Auto-Assign Technician Architecture & Edge-Case Design",
    question: "In the Auto-Assign Technician architecture, why did you choose an Apex Trigger over a Record-Triggered Flow, and how did you handle fallback and concurrency?",
    answer30s: "**Why Apex over Flow:** Matching 200 incoming Work Orders against composite keys (`Skill + Territory + Availability + Max Capacity`) while dynamically balancing workload in-memory requires nested collection indexing (`Map<String, List<Technician__c>>`) that would easily breach Flow's 2,000 executed elements limit on bulk imports. **Concurrency & Fallback:** Used `FOR UPDATE` on technician capacity updates to prevent race conditions when two dispatchers save simultaneously, and implemented a graceful fallback that assigns the Work Order to an 'Unassigned Dispatch Queue' and flags `Needs_Manual_Dispatch__c = true` if all technicians in that territory are at max capacity.",
    example: "In our Apex test class, we tested 3 distinct bulk scenarios: 1. Normal balanced distribution across 5 technicians for 200 Work Orders, 2. Skill mismatch fallback to Dispatch Queue, and 3. Technician at max capacity (`Active_Orders__c == Max_Capacity__c`) skipped.",
    followUp: "What happens if two concurrent transactions lock the same `Technician__c` rows in different orders? (`UNABLE_TO_LOCK_ROW` deadlock—prevent it by always sorting `Technician__c` IDs in ascending `ORDER BY Id ASC` before executing `SELECT ... FOR UPDATE`).",
    gotcha: "Never throw `addError()` when no available technician is found if the Work Order comes from an automated IoT/customer portal API—failing the insert drops the customer's outage ticket; instead, save the record to a Fallback Queue and alert dispatch."
  },
  {
    id: "project-auto-generate-service-orders-code",
    assetId: "content-sfdc-interview-prep-project-deliverable-auto-generate-service-orders-trigger-explanation-trigger-code-png",
    patterns: [/auto generate service orders trigger explanation trigger code/i],
    title: "Project Deliverable 8: Auto-Generate Service Orders Trigger Code Walkthrough",
    question: "Walk through the exact Apex code for the Auto-Generate Service Orders Trigger—how do you detect state transitions, prevent duplicates, and bulk-insert child records?",
    answer30s: "**Trigger Context:** `after update` (and `after insert`) because creating child `Service_Order__c` records requires the parent record's committed `Id` (`Parent_Id__c = parent.Id`). **State-Transition Filter:** Check `parent.Status__c == 'Approved' && Trigger.oldMap.get(parent.Id).Status__c != 'Approved'` AND check a static `Set<Id> processedParentIds` recursion guard. **Idempotency Check:** Query existing child `Service_Order__c` records (`WHERE Parent__c IN :approvedIds`) into a `Set<Id> parentsWithOrders` so re-opening and re-approving a record never creates duplicate Service Orders. **Bulk DML:** Collect all `List<Service_Order__c> ordersToInsert` and execute ONE `Database.insert(ordersToInsert, false)` with partial-error logging.",
    example: "Inside `ServiceOrderTriggerHandler.onAfterUpdate(List<Case> newList, Map<Id, Case> oldMap)`, filtering with `oldMap.get(c.Id).Status != c.Status` ensures the SOQL idempotency check only runs when `Status` actually transitions to `'Approved'`—zero SOQL consumed on unrelated Case edits!",
    followUp: "How do you handle a partial failure in `Database.insert(ordersToInsert, false)` when 1 of the 200 generated Service Orders fails a validation rule? (Iterate the returned `Database.SaveResult[]` array by index `i`, match any failed `sr.getErrors()` back to `ordersToInsert[i].Parent__c`, and call `Trigger.newMap.get(parentId).addError(...)` or log to `Error_Log__c`).",
    gotcha: "Executing the existing-child SOQL query unconditionally at the top of the trigger before checking if `Status` actually changed to `'Approved'` wastes 1 SOQL query on every single edit to the parent object across the entire org."
  },
  {
    id: "project-auto-generate-service-orders-explanation",
    assetId: "content-sfdc-interview-prep-project-deliverable-auto-generate-service-orders-trigger-explanation-png",
    patterns: [/auto generate service orders trigger explanation\.png$/i],
    title: "Project Deliverable 9: Auto-Generate Service Orders Architecture & Lifecycle",
    question: "Explain the end-to-end business and technical architecture of the Auto-Generate Service Orders feature and how it integrates with downstream fulfillment.",
    answer30s: "**Business Goal:** When a commercial Contract/Case/Order is approved, automatically provision the required field `Service_Order__c` records (Installation, Configuration, Testing) based on the purchased product line items without manual back-office entry. **Technical Architecture:** The `after update` Trigger Handler delegates to `ServiceOrderProvisioningService`, which queries the parent's line items in 1 SOQL query, maps product templates to child `Service_Order__c` records, bulk-inserts them in `USER_MODE`, and triggers the downstream Auto-Assign Technician logic cleanly in a single transaction.",
    example: "When an Enterprise Fiber Order with 3 site locations is approved, the service automatically generates 3 site-specific `Service_Order__c` records, copies site address/contact details, and calculates target SLA dates using `BusinessHours.add()`.",
    followUp: "How do the Auto-Generate Service Orders trigger (`after update` on Parent) and the Auto-Assign Technician trigger (`before insert` on `Service_Order__c`) chain together within the same governor limit budget? (Because `Service_Order__c` is inserted inside the Parent's `after update`, the `Service_Order__c` `before insert` trigger runs in the SAME transaction, sharing the 100 SOQL / 150 DML budget—which is why strict bulkification of both triggers was critical).",
    gotcha: "Always test the chained transaction (`Parent Approval -> Service Order Creation -> Technician Assignment`) in a single bulk test method of 200 records to verify that combined SOQL queries stay well below 100."
  },
  {
    id: "project-telstra-workflow-pdf",
    assetId: "content-sfdc-interview-prep-project-deliverable-telstra-workflow-pdf",
    patterns: [/telstra workflow\.pdf/i],
    title: "Project Deliverable 10: Telstra Telecom Order-to-Activation Workflow (STAR Deep Dive)",
    question: "Walk me through your Telstra Telecom engagement—how was the end-to-end Order-to-Activation / Field Service workflow architected in Salesforce?",
    answer30s: "**Domain & Problem:** Telecom enterprise order fulfillment & service provisioning (Telstra workflow), where complex B2B/B2C connectivity orders required coordinated feasibility checks, service order generation, technician dispatch, and external network provisioning. **Architecture:** Guided order capture & decomposition (OmniStudio / LWC), automated `Service_Order__c` generation via bulkified Apex Trigger Handlers on Order approval, intelligent technician assignment based on territory/skill/capacity, and event-driven outbound integration (Integration Procedures / Platform Events / Named Credentials) with external network inventory & billing systems. **Impact:** Eliminated manual order handoffs, prevented duplicate provisioning, and reduced order-to-activation cycle time.",
    example: "When an interviewer asks 'Tell me about your Telstra project', walk through: 1. Intake & Validation -> 2. Automated Service Order Generation (`after update` trigger) -> 3. Technician Auto-Assignment (`before insert` trigger) -> 4. Async Network Provisioning Callout with retry.",
    followUp: "What was the hardest production challenge you solved on the Telstra workflow? (Handling bulk order updates from upstream middleware without hitting `UNABLE_TO_LOCK_ROW` on shared technician records or breaching CPU limits during chained Parent -> Service Order -> Technician triggers).",
    gotcha: "When presenting a telecom workflow in an interview, always emphasize **idempotency** and **partial-failure recovery**—in telecom provisioning, sending duplicate activation requests or rolling back 199 valid orders because 1 order had a bad postcode is unacceptable."
  },
  {
    id: "project-unum-os-workflow-pdf",
    assetId: "content-sfdc-interview-prep-project-deliverable-unum-os-workflow-pdf",
    patterns: [/unum os workflow\.pdf/i],
    title: "Project Deliverable 11: Unum Insurance OmniStudio Claims & Policy Workflow (STAR Deep Dive)",
    question: "Walk me through your Unum Insurance OmniStudio project—how did you combine FlexCards, OmniScripts, Integration Procedures, Data Mappers, and Flows?",
    answer30s: "**Domain & Problem:** Group & supplemental insurance policy administration and claims processing (Unum workflow), replacing fragmented legacy screens with a unified 360-degree policyholder/adjuster experience. **Architecture:** Built **FlexCards** for the Policyholder & Claim 360 console (using Turbo Extract Data Mappers and Flyouts); built guided **OmniScripts** for Claim Intake & Validation orchestrated by server-side **Integration Procedures** (with Try-Catch Blocks, Platform Cache for product/benefit tables, and external fraud/eligibility HTTP Actions); and wired core **Record-Triggered Flows** for Claim Validation, Multi-Step Claim Approval, Auto-Document Generation, and Policy Renewal Reminders. **Impact:** Streamlined claim intake to minutes, cut server round-trips via IPs, and automated end-to-end claim lifecycle.",
    example: "Connect your Unum story directly to the 5 insurance deliverables in this deck: 1. OmniScript + Before-Save Claim Validation Flow -> 2. Claim Approval Flow -> 3. Auto-Generate Claim Settlement Document -> 4. Auto-Assign Policy -> 5. Policy Renewal Reminder Flow.",
    followUp: "How did you optimize OmniStudio performance on the Unum console when loading complex policy and claim hierarchies? (Replaced standard multi-object Data Mapper Extracts with Turbo Extracts where possible, added Org Cache Blocks in Integration Procedures for static benefit plans, and trimmed IP responses using `Return Only Additional Output`).",
    gotcha: "Be ready to explain *why* you used OmniStudio for the guided UI and API orchestration (OmniScripts/FlexCards/IPs) alongside Core Flows for database-triggered automation (Approval, Renewal Reminders, Before-Save Validation)—showing you understand how both toolsets complement each other."
  },

  // ============================================================================
  // 11. TRIGGERS (5 ASSETS)
  // ============================================================================
  {
    id: "triggers-avoid-recursion",
    assetId: "content-sfdc-interview-prep-triggers-avoid-recursion-triggers-png",
    patterns: [/avoid_recursion_triggers/i],
    title: "Preventing Trigger Recursion in Bulk Transactions (`Set<Id>` vs `Boolean`)",
    question: "Why is a static `Boolean isFirstRun = true;` flag an enterprise anti-pattern for preventing trigger recursion, and how do you implement a bulk-safe recursion guard?",
    answer30s: "When 500 records are updated via Data Loader or Batch Apex, Salesforce splits the transaction into **3 chunks of 200, 200, and 100 records**, but **static variables are NOT reset between chunks in the same transaction**! If Chunk 1 (records 1–200) sets `TriggerHelper.isFirstRun = false`, Chunk 2 (records 201–400) and Chunk 3 (records 401–500) are completely skipped! Instead, track a **`public static Set<Id> processedRecordIds = new Set<Id>();`** per operation/context—or better yet, only execute logic when the specific tracked field changes (`newRec.Status__c != oldRec.Status__c`).",
    example: "In `ClaimTriggerHandler`, we check `if (processedClaimIds.contains(claim.Id)) continue;` and only add `claim.Id` to `processedClaimIds` when we actually process that record—so records 201–500 still execute normally.",
    followUp: "What happens if an integration or unit test legitimately updates a record to `Status = 'Pending'` and then updates it to `Status = 'Approved'` inside the same transaction when using a simple `Set<Id>` guard? (A flat `Set<Id>` blocks the second update! Track a `Map<Id, Set<String>>` of processed operation states or rely primarily on state-transition checks `oldRec.Status__c != newRec.Status__c`).",
    gotcha: "Interviewers love showing a 10-line trigger with `if (TriggerHelper.hasRun) return; TriggerHelper.hasRun = true;` and asking 'What breaks when I load 250 records?'—always immediately call out the 200-record chunking behavior!"
  },
  {
    id: "triggers-before-vs-after",
    assetId: "content-sfdc-interview-prep-triggers-beforevsaftertriggers-png",
    patterns: [/beforevsaftertriggers/i],
    title: "Before Triggers vs After Triggers: Context Variables & Mutability Matrix",
    question: "Compare `before` and `after` triggers across record mutability, `Id` availability, context maps (`Trigger.new`, `Trigger.oldMap`), and use cases.",
    answer30s: "**`before` Triggers (`before insert`, `before update`, `before delete`):** Execute BEFORE records are saved to the database. In `before insert`, records do NOT have an `Id` yet (`Trigger.newMap` is `null`!). You can mutate fields on `Trigger.new` directly in memory with **zero DML statements**, and call `addError()` to block saves. **`after` Triggers (`after insert`, `after update`, `after delete`, `after undelete`):** Execute AFTER records are saved (but not committed). Records in `Trigger.new` have their generated `Id`, making them **read-only** (`System.FinalException: Record is read-only`). Use `after` triggers to insert/update related child/parent records, create `__Share` rows, or enqueue Async Apex.",
    example: "Normalizing phone format and calculating `Risk_Score__c` on `Claim__c` belongs in `before insert, before update` (0 DML). Creating 3 child `Service_Order__c` records with `Claim__c = claim.Id` belongs in `after insert, after update`.",
    followUp: "In which trigger events is `Trigger.new` null, and in which events is `Trigger.oldMap` null? (`Trigger.new` and `Trigger.newMap` are `null` in `before delete` and `after delete`; `Trigger.old` and `Trigger.oldMap` are `null` in `before insert`, `after insert`, and `after undelete`).",
    gotcha: "Attempting to access `Trigger.newMap` inside a `before insert` trigger throws a `NullPointerException` because new records haven't been assigned database IDs to serve as Map keys yet!"
  },
  {
    id: "triggers-recursion-scenarios",
    assetId: "content-sfdc-interview-prep-triggers-recursiontriggers-png",
    patterns: [/\/recursiontriggers\.png$/i],
    title: "Cross-Object Mutual Recursion (`Account <-> Contact`) & Trigger Framework Bypass",
    question: "How does mutual cross-object recursion happen (`Maximum trigger depth exceeded`), and how does an enterprise Trigger Handler framework prevent it?",
    answer30s: "Mutual recursion occurs when an `after update` trigger on **Object A** (e.g., `Account` BillingAddress change) updates related **Object B** (`Contact` MailingAddress), and an `after update` trigger on **Object B** updates parent **Object A** (`Account.Last_Contact_Update__c`), looping back and forth until Salesforce aborts the transaction at stack depth 16 (`System.DmlException: Maximum trigger depth exceeded`). Prevent it in two ways: 1. Strict **field-change guards** (Account only updates Contact when `BillingStreet` changes; Contact only updates Account when `Status__c` changes), and 2. **Dynamic Handler Bypass API** (`TriggerHandler.bypass('AccountTriggerHandler')` before updating parent Accounts, followed by `TriggerHandler.clearBypass('AccountTriggerHandler')`).",
    example: "Inside `ContactTriggerHandler.onAfterUpdate()`, before executing `update accountsToUpdate;`, we call `TriggerHandler.bypass('AccountTriggerHandler');` in a `try` block and `TriggerHandler.clearBypass('AccountTriggerHandler');` in a `finally` block.",
    followUp: "Why should `TriggerHandler.clearBypass()` always be placed inside a `finally` block? (If the DML statement inside the `try` block throws a caught exception, failing to clear the bypass leaves `AccountTriggerHandler` disabled for the remainder of the transaction!).",
    gotcha: "Even without a second trigger, a Workflow Rule field update or After-Save Flow updating the same object causes `before` and `after` triggers to fire a second time in the same transaction."
  },
  {
    id: "triggers-rollup-summary",
    assetId: "content-sfdc-interview-prep-triggers-rollupsummary-png",
    patterns: [/rollupsummary/i],
    title: "Custom Lookup Roll-Up Summary Trigger (All 4 Events + Reparenting)",
    question: "How do you write a bulkified Apex Trigger to maintain a Roll-Up Summary (`COUNT` / `SUM`) across a **Lookup** relationship—and which 4 trigger events and edge cases must you handle?",
    answer30s: "Because native Roll-Up Summary fields only work on Master-Detail relationships, a Lookup roll-up trigger on the Child object MUST handle all 4 data-changing events: **`after insert`, `after update`, `after delete`, and `after undelete`**. Collect affected `Set<Id> parentIds` (including **BOTH the old parent ID and new parent ID** when a child record is reparented on `after update`: `oldChild.Parent__c != newChild.Parent__c`), run **1 Aggregate SOQL query** (`SELECT Parent__c, SUM(Amount__c) total, COUNT(Id) cnt FROM Child__c WHERE Parent__c IN :parentIds GROUP BY Parent__c`), and initialize all `parentIds` to `0` in a Map first so parents whose last child was deleted properly reset to `0`!",
    example: "When rolling up active `Claim__c.Claim_Amount__c` to a Lookup parent `Account.Total_Claims_Amount__c`: pre-populate `Map<Id, Account>` with `Total_Claims_Amount__c = 0` for every `accountId` in `parentIds`, overwrite with the `AggregateResult` totals, and run 1 `Database.update`.",
    followUp: "What happens if you don't pre-populate the parent map with `0` before looping over `AggregateResult` when the very last child record under an Account is deleted? (The `GROUP BY` query returns zero rows for that Account, so the Account's `Total_Claims_Amount__c` stays stuck at the old non-zero value instead of resetting to `0`!).",
    gotcha: "Forgetting to add `oldChild.AccountId` to `parentIds` when a child record's Lookup field is changed from Account A to Account B leaves Account A's roll-up total permanently inflated!"
  },
  {
    id: "triggers-best-practices",
    assetId: "content-sfdc-interview-prep-triggers-triggers-best-practices-png",
    patterns: [/triggers_best_practices/i],
    title: "The 7 Golden Rules of Enterprise Apex Trigger Architecture",
    question: "What are the non-negotiable best practices you enforce when writing or reviewing Apex Triggers in a 4–5 YoE code review?",
    answer30s: "1. **One Trigger Per Object** (guarantees deterministic execution order; never create 2 triggers on `Account`).\n2. **Logic-less Triggers** (the `.trigger` file is 3 lines delegating to a `TriggerHandler` class).\n3. **Strict Context & State-Transition Filtering** (only run SOQL/DML when relevant fields actually changed via `Trigger.oldMap`).\n4. **100% Bulkification** (zero SOQL or DML inside loops; use `Set<Id>` and `Map<Id, SObject>`).\n5. **Bulk-Safe Recursion Guard + Metadata Bypass Switch** (`Trigger_Setting__mdt.Is_Active__c`).\n6. **No Hardcoded IDs** (query RecordTypes via `Schema` and config via `__mdt`).\n7. **Enforce `USER_MODE` / Sharing** and test with 200+ record bulk assertions.",
    example: "Our `CaseTrigger.trigger` simply calls `new CaseTriggerHandler().run();`, where the base `TriggerHandler` checks `Trigger_Config__mdt.getInstance('Case').Is_Disabled__c` and `FeatureManagement.checkPermission('Bypass_Triggers')` before dispatching to `beforeInsert()` / `afterUpdate()`.",
    followUp: "Why is having two separate Apex Triggers on the same object a critical defect? (Salesforce explicitly states that the execution order of multiple triggers on the same object is non-deterministic—Trigger A might run first today and Trigger B might run first tomorrow, causing intermittent production race conditions).",
    gotcha: "Using `Trigger.new[0]` anywhere inside a trigger or handler is an instant fail in a senior technical interview—always iterate the full `Trigger.new` collection."
  }
];
