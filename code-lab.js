(function (root) {
  const CODE_LAB_CHALLENGES = [
    {
      id: "trig-bulk-recursion-npe",
      category: "Triggers",
      difficulty: "4-5 YoE Core",
      title: "Opportunity Trigger: Bulkification, Boolean Recursion Trap & before insert NPE",
      fileName: "OpportunityTriggerHandler.cls",
      language: "Apex",
      relatedAssetId: "content-sfdc-interview-prep-triggers-avoid-recursion-triggers-png",
      scenario:
        "A junior developer wrote this Opportunity trigger handler to auto-set an Executive Review description and update the parent Account rating whenever an Opportunity is inserted or updated above $100k. It passed a single-record unit test, but failed in UAT during a 450-record Data Loader import.",
      instructions:
        "Click the defective line numbers in the code editor AND select all real production defects in the checklist on the right.",
      buggyCode: [
        "public with sharing class OpportunityTriggerHandler {",
        "    private static Boolean isFirstRun = true;",
        "",
        "    public static void handleBeforeInsertAndAfterUpdate(List<Opportunity> newList, Boolean isBefore) {",
        "        if (!isFirstRun) return;",
        "        isFirstRun = false;",
        "",
        "        for (Opportunity opp : newList) {",
        "            if (isBefore && opp.Amount > 100000) {",
        "                Opportunity currentOpp = (Opportunity) Trigger.newMap.get(opp.Id);",
        "                currentOpp.Description = 'High-Value Deal - Executive Review Required';",
        "            }",
        "            if (!isBefore && opp.Amount > 100000 && opp.AccountId != null) {",
        "                Account parentAcc = [SELECT Id, Rating FROM Account WHERE Id = :opp.AccountId];",
        "                parentAcc.Rating = 'Hot';",
        "                update parentAcc;",
        "            }",
        "        }",
        "    }",
        "}"
      ],
      defectiveLines: [2, 5, 6, 10, 14, 16],
      options: [
        {
          id: "opt-1",
          isDefect: true,
          lineRef: "Lines 2, 5–6",
          label: "Static Boolean `isFirstRun` silently skips chunks 2 & 3 (records 201–450) in bulk loads and blocks `after` triggers after `before` runs.",
          explanation:
            "Salesforce splits a 450-record DML into three 200-record trigger chunks within the SAME transaction. Setting `isFirstRun = false` on chunk 1 causes chunks 2 and 3—and any subsequent `after` context in the same save order—to exit immediately without processing."
        },
        {
          id: "opt-2",
          isDefect: true,
          lineRef: "Line 10",
          label: "NullPointerException in `before insert`: `Trigger.newMap` is null and `opp.Id` does not exist before database commit.",
          explanation:
            "In `before insert`, record IDs have not been generated yet, so `Trigger.newMap` is `null`. Furthermore, mutating `opp.Description` directly on the `Trigger.new` loop variable works without querying `Trigger.newMap`."
        },
        {
          id: "opt-3",
          isDefect: true,
          lineRef: "Lines 14 & 16",
          label: "SOQL query and DML `update` inside a `for` loop breach the 100 SOQL / 150 DML synchronous governor limits.",
          explanation:
            "Querying `Account` and calling `update parentAcc` inside the `for (Opportunity opp : newList)` loop fails at record 101 with uncatchable `System.LimitException: Too many SOQL queries: 101`."
        },
        {
          id: "opt-4",
          isDefect: false,
          lineRef: "Distractor",
          label: "Modifying fields on `Trigger.new` inside a `before` trigger throws `System.FinalException: Record is read-only`.",
          explanation:
            "False trap: `Trigger.new` is editable in `before` triggers (that is the primary purpose of `before` triggers). It is only read-only in `after` triggers."
        },
        {
          id: "opt-5",
          isDefect: false,
          lineRef: "Distractor",
          label: "`with sharing` cannot be used on Trigger Handler classes because triggers run in system mode.",
          explanation:
            "False trap: `with sharing` is a best practice on Trigger Handler classes so that SOQL queries respect the running user's record-level sharing rules unless system context is explicitly required."
        }
      ],
      refactoredCode: [
        "public with sharing class OpportunityTriggerHandler {",
        "    private static Set<Id> processedAfterOppIds = new Set<Id>();",
        "",
        "    public static void onBeforeInsert(List<Opportunity> newList) {",
        "        for (Opportunity opp : newList) {",
        "            if (opp.Amount != null && opp.Amount > 100000) {",
        "                opp.Description = 'High-Value Deal - Executive Review Required';",
        "            }",
        "        }",
        "    }",
        "",
        "    public static void onAfterUpdate(List<Opportunity> newList, Map<Id, Opportunity> oldMap) {",
        "        Map<Id, Account> accountsToUpdate = new Map<Id, Account>();",
        "        for (Opportunity opp : newList) {",
        "            Opportunity oldOpp = oldMap.get(opp.Id);",
        "            Boolean crossedThreshold = opp.Amount > 100000 && (oldOpp.Amount == null || oldOpp.Amount <= 100000);",
        "            if (crossedThreshold && opp.AccountId != null && !processedAfterOppIds.contains(opp.Id)) {",
        "                processedAfterOppIds.add(opp.Id);",
        "                accountsToUpdate.put(opp.AccountId, new Account(Id = opp.AccountId, Rating = 'Hot'));",
        "            }",
        "        }",
        "        if (!accountsToUpdate.isEmpty()) {",
        "            update as user accountsToUpdate.values();",
        "        }",
        "    }",
        "}"
      ],
      interviewerProbe:
        "Why did the refactored solution construct `new Account(Id = opp.AccountId, Rating = 'Hot')` directly in a `Map<Id, Account>` without running a `SELECT Id, Rating FROM Account` query first? Answer: Because we already have the foreign key `opp.AccountId`, constructing an in-memory SObject with its `Id` saves 100% of the SOQL queries and deduplicates multiple Opportunities pointing to the same Account."
    },
    {
      id: "trig-custom-lookup-rollup",
      category: "Triggers",
      difficulty: "4-5 YoE Core",
      title: "Custom Lookup Roll-Up Trigger: Missing Reparenting, Delete & Zero-Reset",
      fileName: "InvoiceRollupTrigger.trigger",
      language: "Apex",
      relatedAssetId: "content-sfdc-interview-prep-triggers-rollupsummary-png",
      scenario:
        "Because `Invoice__c` has a Lookup relationship (not Master-Detail) to `Account`, a developer wrote this trigger to roll up `SUM(Amount__c)` into `Account.Total_Invoiced__c`. Finance reported stale totals whenever an Invoice is moved to another Account or when the last Invoice on an Account is deleted.",
      instructions:
        "Inspect the trigger and identify why Account totals drift out of sync in production.",
      buggyCode: [
        "trigger InvoiceRollupTrigger on Invoice__c (after insert, after update) {",
        "    Set<Id> accountIds = new Set<Id>();",
        "    for (Invoice__c inv : Trigger.new) {",
        "        if (inv.Account__c != null) {",
        "            accountIds.add(inv.Account__c);",
        "        }",
        "    }",
        "",
        "    List<Account> accountsToUpdate = new List<Account>();",
        "    for (AggregateResult ar : [",
        "        SELECT Account__c accId, SUM(Amount__c) total",
        "        FROM Invoice__c",
        "        WHERE Account__c IN :accountIds",
        "        GROUP BY Account__c",
        "    ]) {",
        "        accountsToUpdate.add(new Account(",
        "            Id = (Id) ar.get('accId'),",
        "            Total_Invoiced__c = (Decimal) ar.get('total')",
        "        ));",
        "    }",
        "    update accountsToUpdate;",
        "}"
      ],
      defectiveLines: [1, 3, 10, 16],
      options: [
        {
          id: "opt-1",
          isDefect: true,
          lineRef: "Line 1",
          label: "Missing `after delete` and `after undelete` trigger events leaves `Account.Total_Invoiced__c` overstated when invoices are deleted.",
          explanation:
            "A custom roll-up summary must fire on `after insert, after update, after delete, after undelete`. In `after delete`, `Trigger.new` is null, so the code must iterate `Trigger.old`."
        },
        {
          id: "opt-2",
          isDefect: true,
          lineRef: "Lines 3–6",
          label: "Reparenting bug: on `after update`, only `inv.Account__c` from `Trigger.new` is collected, ignoring `Trigger.oldMap.get(inv.Id).Account__c`.",
          explanation:
            "If an Invoice is reparented from Account A to Account B, both the old parent (`Account A`) and the new parent (`Account B`) must be added to `accountIds` and recalculated."
        },
        {
          id: "opt-3",
          isDefect: true,
          lineRef: "Lines 10–20",
          label: "Zero-child bug: if the last `Invoice__c` for an Account is deleted or reparented away, `AggregateResult` returns 0 rows for that Account and its total is never reset to `0`.",
          explanation:
            "Pre-seed a `Map<Id, Account>` with `Total_Invoiced__c = 0` for every ID in `accountIds` BEFORE iterating `AggregateResult`, then overwrite the map entries that have aggregate rows."
        },
        {
          id: "opt-4",
          isDefect: false,
          lineRef: "Distractor",
          label: "`GROUP BY Account__c` cannot be used with `SUM(Amount__c)` in Apex SOQL without a `HAVING` clause.",
          explanation:
            "False trap: `GROUP BY` with `SUM()` is valid standard SOQL without `HAVING`."
        }
      ],
      refactoredCode: [
        "trigger InvoiceRollupTrigger on Invoice__c (after insert, after update, after delete, after undelete) {",
        "    Set<Id> accountIds = new Set<Id>();",
        "    List<Invoice__c> records = Trigger.isDelete ? Trigger.old : Trigger.new;",
        "    for (Invoice__c inv : records) {",
        "        if (inv.Account__c != null) accountIds.add(inv.Account__c);",
        "        if (Trigger.isUpdate) {",
        "            Invoice__c oldInv = Trigger.oldMap.get(inv.Id);",
        "            if (oldInv.Account__c != inv.Account__c && oldInv.Account__c != null) {",
        "                accountIds.add(oldInv.Account__c);",
        "            }",
        "        }",
        "    }",
        "    if (accountIds.isEmpty()) return;",
        "",
        "    Map<Id, Account> accMap = new Map<Id, Account>();",
        "    for (Id accId : accountIds) {",
        "        accMap.put(accId, new Account(Id = accId, Total_Invoiced__c = 0));",
        "    }",
        "    for (AggregateResult ar : [",
        "        SELECT Account__c accId, SUM(Amount__c) total",
        "        FROM Invoice__c WHERE Account__c IN :accountIds GROUP BY Account__c",
        "    ]) {",
        "        Id accId = (Id) ar.get('accId');",
        "        accMap.get(accId).Total_Invoiced__c = (Decimal) ar.get('total');",
        "    }",
        "    update accMap.values();",
        "}"
      ],
      interviewerProbe:
        "What happens if two asynchronous batches simultaneously insert Invoices under the same parent Account? Answer: You get `UNABLE_TO_LOCK_ROW` on the parent Account. Mitigate by ordering child batches by `Account__c` (`ORDER BY Account__c`) to minimize lock contention or using `FOR UPDATE` / Queueable retry on lock failure."
    },
    {
      id: "async-future-callout-trap",
      category: "Async Apex",
      difficulty: "4-5 YoE Core",
      title: "Future Callout from Trigger: Loop Invocation, Uncommitted Work & Async Context",
      fileName: "CaseERPNotifier.cls",
      language: "Apex",
      relatedAssetId: "content-sfdc-interview-prep-apex-future-methods-png",
      scenario:
        "When Cases are closed, this handler notifies an external ERP via REST API and logs an Integration Audit record. In production, closing 60 Cases in bulk or running a nightly Case-cleanup Batch job crashes the transaction.",
      instructions:
        "Spot the governor limit violations, callout sequencing bug, and async context hazards.",
      buggyCode: [
        "public with sharing class CaseERPNotifier {",
        "    public static void onAfterUpdate(List<Case> newCases, Map<Id, Case> oldMap) {",
        "        for (Case c : newCases) {",
        "            if (c.Status == 'Closed' && oldMap.get(c.Id).Status != 'Closed') {",
        "                syncCaseToERP(c.Id);",
        "            }",
        "        }",
        "    }",
        "",
        "    @future(callout=true)",
        "    public static void syncCaseToERP(Id caseId) {",
        "        insert new ERP_Audit_Log__c(Case__c = caseId, Stage__c = 'Started');",
        "",
        "        HttpRequest req = new HttpRequest();",
        "        req.setEndpoint('callout:ERP_Named_Cred/api/v1/cases/' + caseId);",
        "        req.setMethod('POST');",
        "        HttpResponse res = new Http().send(req);",
        "    }",
        "}"
      ],
      defectiveLines: [3, 5, 11, 12, 17],
      options: [
        {
          id: "opt-1",
          isDefect: true,
          lineRef: "Lines 3–5 & 11",
          label: "Calling `@future` inside a `for` loop taking a single `Id` breaches the 50 `@future` calls per synchronous transaction limit.",
          explanation:
            "Future methods must accept bulk collections (`Set<Id> caseIds`) so a 200-record trigger makes 1 bulkified `@future` invocation instead of 200."
        },
        {
          id: "opt-2",
          isDefect: true,
          lineRef: "Line 5",
          label: "No `System.isFuture() || System.isBatch()` guard before calling `@future`, causing `AsyncException: Future method cannot be called from a future or batch method`.",
          explanation:
            "When the nightly Batch job closes Cases, the trigger fires inside a Batch context where calling `@future` throws a fatal exception."
        },
        {
          id: "opt-3",
          isDefect: true,
          lineRef: "Lines 12 & 17",
          label: "DML `insert` on line 12 executes BEFORE `new Http().send(req)` on line 17, throwing `System.CalloutException: You have uncommitted work pending`.",
          explanation:
            "Salesforce forbids making an HTTP callout after opening a database transaction (DML, `Database.insert`, etc.) in the same execution thread. All callouts must complete before any DML."
        },
        {
          id: "opt-4",
          isDefect: false,
          lineRef: "Distractor",
          label: "Named Credentials (`callout:ERP_Named_Cred`) cannot be used inside `@future(callout=true)` methods.",
          explanation:
            "False trap: Named Credentials work seamlessly in `@future(callout=true)` and Queueable callouts."
        }
      ],
      refactoredCode: [
        "public with sharing class CaseERPNotifier {",
        "    public static void onAfterUpdate(List<Case> newCases, Map<Id, Case> oldMap) {",
        "        Set<Id> closedCaseIds = new Set<Id>();",
        "        for (Case c : newCases) {",
        "            if (c.Status == 'Closed' && oldMap.get(c.Id).Status != 'Closed') {",
        "                closedCaseIds.add(c.Id);",
        "            }",
        "        }",
        "        if (!closedCaseIds.isEmpty() && !System.isFuture() && !System.isBatch()) {",
        "            syncCasesToERP(closedCaseIds);",
        "        }",
        "    }",
        "",
        "    @future(callout=true)",
        "    public static void syncCasesToERP(Set<Id> caseIds) {",
        "        HttpRequest req = new HttpRequest();",
        "        req.setEndpoint('callout:ERP_Named_Cred/api/v1/cases/bulk');",
        "        req.setMethod('POST');",
        "        req.setBody(JSON.serialize(caseIds));",
        "        HttpResponse res = new Http().send(req);",
        "",
        "        List<ERP_Audit_Log__c> logs = new List<ERP_Audit_Log__c>();",
        "        for (Id cId : caseIds) {",
        "            logs.add(new ERP_Audit_Log__c(",
        "                Case__c = cId,",
        "                Stage__c = res.getStatusCode() == 200 ? 'Success' : 'HTTP ' + res.getStatusCode()",
        "            ));",
        "        }",
        "        insert logs;",
        "    }",
        "}"
      ],
      interviewerProbe:
        "How would you handle the case where a Batch job DOES need to trigger the ERP callout on Case closure? Answer: Replace `@future` with a `Queueable` implementing `Database.AllowsCallouts` (since Batch `execute()` allows 1 `System.enqueueJob` call) OR publish a Platform Event (`AfterCommit`) that an external subscriber or trigger processes outside the batch context."
    },
    {
      id: "async-queueable-chaining-finalizer",
      category: "Async Apex",
      difficulty: "Senior Architect",
      title: "Queueable Chaining in Loop & Unhandled LimitException Recovery",
      fileName: "InvoiceSyncQueueable.cls",
      language: "Apex",
      relatedAssetId: "content-sfdc-interview-prep-apex-queueable-apex-png",
      scenario:
        "This Queueable job syncs batches of Invoices to an external billing API and tries to enqueue a child Queueable for each failed invoice, wrapping execution in `try/catch` to catch `LimitException` if heap or CPU time runs out.",
      instructions:
        "Find the asynchronous governor limit breach and the broken error-recovery assumption.",
      buggyCode: [
        "public class InvoiceSyncQueueable implements Queueable, Database.AllowsCallouts {",
        "    private List<Invoice__c> invoices;",
        "    public InvoiceSyncQueueable(List<Invoice__c> invoices) {",
        "        this.invoices = invoices;",
        "    }",
        "",
        "    public void execute(QueueableContext ctx) {",
        "        try {",
        "            for (Invoice__c inv : this.invoices) {",
        "                Boolean ok = BillingGateway.sendSingle(inv);",
        "                if (!ok) {",
        "                    System.enqueueJob(new InvoiceRetryQueueable(inv.Id));",
        "                }",
        "            }",
        "        } catch (Exception ex) {",
        "            // Catch CPU timeout or 101 SOQL LimitException and mark records failed",
        "            ErrorLogger.logFatal(ctx.getJobId(), ex.getMessage());",
        "        }",
        "    }",
        "}"
      ],
      defectiveLines: [9, 10, 12, 15, 16],
      options: [
        {
          id: "opt-1",
          isDefect: true,
          lineRef: "Line 12",
          label: "Calling `System.enqueueJob()` inside a loop fails on the 2nd failed invoice because an async context (Queueable/Batch/Future) can only call `System.enqueueJob` ONCE per execution (`Limit: 1`).",
          explanation:
            "While synchronous Apex allows 50 `System.enqueueJob()` calls, inside an asynchronous execution (`execute()`), the limit drops to strictly **1** chained job."
        },
        {
          id: "opt-2",
          isDefect: true,
          lineRef: "Lines 15–17",
          label: "`try / catch (Exception ex)` CANNOT catch `System.LimitException` (CPU timeout, heap limit, 101 SOQL); `System.Finalizer` must be attached instead.",
          explanation:
            "`LimitException` immediately terminates the Queueable thread and rolls back all uncommitted DML. Only an attached `System.Finalizer` executes in a fresh post-transaction context where `ctx.getResult() == ParentJobResult.UNHANDLED_EXCEPTION` can be logged or re-enqueued."
        },
        {
          id: "opt-3",
          isDefect: true,
          lineRef: "Lines 9–10",
          label: "Making individual HTTP callouts inside a loop hits the 100 callouts per transaction limit or 120-second cumulative timeout if `this.invoices` exceeds 100 records.",
          explanation:
            "Queueable jobs making per-record callouts must either send a bulk payload or cap chunk size below 100 and chain the remaining IDs into a single follow-up Queueable."
        },
        {
          id: "opt-4",
          isDefect: false,
          lineRef: "Distractor",
          label: "Queueable classes cannot store `List<SObject>` member variables; only primitive `Set<Id>` is allowed by the compiler.",
          explanation:
            "False trap: Queueable classes CAN accept `List<SObject>` (unlike `@future`), though passing `Set<Id>` and re-querying is often safer against stale record state."
        }
      ],
      refactoredCode: [
        "public class InvoiceSyncQueueable implements Queueable, Database.AllowsCallouts, System.Finalizer {",
        "    private List<Id> remainingIds;",
        "    private static final Integer CHUNK_SIZE = 50;",
        "",
        "    public InvoiceSyncQueueable(List<Id> remainingIds) {",
        "        this.remainingIds = remainingIds;",
        "    }",
        "",
        "    public void execute(QueueableContext ctx) {",
        "        System.attachFinalizer(this);",
        "        List<Id> currentBatch = new List<Id>();",
        "        while (!remainingIds.isEmpty() && currentBatch.size() < CHUNK_SIZE) {",
        "            currentBatch.add(remainingIds.remove(0));",
        "        }",
        "        BillingGateway.sendBulk([SELECT Id, Amount__c FROM Invoice__c WHERE Id IN :currentBatch]);",
        "    }",
        "",
        "    public void execute(FinalizerContext fCtx) {",
        "        if (fCtx.getResult() == ParentJobResult.UNHANDLED_EXCEPTION) {",
        "            ErrorLogger.logFatal(fCtx.getAsyncApexJobId(), fCtx.getException().getMessage());",
        "        }",
        "        if (!remainingIds.isEmpty()) {",
        "            System.enqueueJob(new InvoiceSyncQueueable(remainingIds));",
        "        }",
        "    }",
        "}"
      ],
      interviewerProbe:
        "Why is chaining the next Queueable inside `FinalizerContext.execute()` superior to chaining inside `QueueableContext.execute()`? Answer: Because if chunk N hits an uncatchable `LimitException`, the Finalizer still runs, logs the failed batch ID, and continues processing the remaining chunks instead of killing the entire pipeline."
    },
    {
      id: "async-batch-test-boundaries",
      category: "Async Apex",
      difficulty: "4-5 YoE Core",
      title: "Batch Apex Unit Test: Multiple Execute Chunks & Premature Assertion before stopTest()",
      fileName: "AccountDormancyBatchTest.cls",
      language: "Apex",
      relatedAssetId: "content-sfdc-interview-prep-apex-batch-apex-testing-png",
      scenario:
        "A developer wrote this unit test for `AccountDormancyBatch`, inserting 400 Accounts with a batch scope size of 100 and asserting results right after `Database.executeBatch()`. The test fails with two different errors.",
      instructions:
        "Identify why the Batch unit test throws `UnexpectedException` and why the assertion fails.",
      buggyCode: [
        "@IsTest",
        "private class AccountDormancyBatchTest {",
        "    @IsTest",
        "    static void testDormantAccountFlagging() {",
        "        List<Account> accs = new List<Account>();",
        "        for (Integer i = 0; i < 400; i++) {",
        "            accs.add(new Account(Name = 'Test ' + i, Last_Activity_Days__c = 120));",
        "        }",
        "        insert accs;",
        "",
        "        Test.startTest();",
        "        Database.executeBatch(new AccountDormancyBatch(), 100);",
        "        Integer dormantCount = [SELECT COUNT() FROM Account WHERE Status__c = 'Dormant'];",
        "        System.assertEquals(400, dormantCount, 'All accounts should be marked Dormant');",
        "        Test.stopTest();",
        "    }",
        "}"
      ],
      defectiveLines: [6, 12, 13, 14, 15],
      options: [
        {
          id: "opt-1",
          isDefect: true,
          lineRef: "Lines 6 & 12",
          label: "Inserting 400 records and running `Database.executeBatch(..., 100)` executes 4 chunks inside `Test.stopTest()`, throwing `System.UnexpectedException: No more than one executeBatch can be called from within a testmethod`.",
          explanation:
            "In Apex test context, a Batch job is strictly limited to executing `execute()` **at most ONCE**. The number of test records returned by `start()` must be `<= scopeSize` (e.g., 200 records with scope 200)."
        },
        {
          id: "opt-2",
          isDefect: true,
          lineRef: "Lines 13–15",
          label: "Querying `dormantCount` and asserting BEFORE `Test.stopTest()` always sees `0` updated records because asynchronous Batch jobs do not flush synchronously until `Test.stopTest()` executes.",
          explanation:
            "`Database.executeBatch()` only queues the job; `Test.stopTest()` is what forces queued async jobs to run synchronously. All post-batch assertions must come AFTER `Test.stopTest()`."
        },
        {
          id: "opt-3",
          isDefect: false,
          lineRef: "Distractor",
          label: "`insert accs;` must be placed inside `Test.startTest()` or the batch `start()` query cannot see the test records.",
          explanation:
            "False trap: Test data setup (`insert accs`) SHOULD happen before `Test.startTest()` so it does not consume the test's isolated governor limit bucket."
        }
      ],
      refactoredCode: [
        "@IsTest",
        "private class AccountDormancyBatchTest {",
        "    @IsTest",
        "    static void testDormantAccountFlagging() {",
        "        List<Account> accs = new List<Account>();",
        "        for (Integer i = 0; i < 200; i++) {",
        "            accs.add(new Account(Name = 'Test ' + i, Last_Activity_Days__c = 120));",
        "        }",
        "        insert accs;",
        "",
        "        Test.startTest();",
        "        Database.executeBatch(new AccountDormancyBatch(), 200);",
        "        Test.stopTest();",
        "",
        "        Integer dormantCount = [SELECT COUNT() FROM Account WHERE Status__c = 'Dormant'];",
        "        Assert.areEqual(200, dormantCount, 'All 200 accounts should be marked Dormant after stopTest');",
        "    }",
        "}"
      ],
      interviewerProbe:
        "If a Batch job chains a `@future` or `Queueable` inside its `finish()` method, does a single `Test.stopTest()` execute both the Batch and the chained child job? Answer: Ensure you test the chained Queueable/Future separately or verify its `AsyncApexJob` row, as deeply nested async chains across `finish()` boundaries may not fully flush in a single `Test.stopTest()` pass."
    },
    {
      id: "sec-soql-injection-fls",
      category: "Security & SOQL",
      difficulty: "4-5 YoE Core",
      title: "Dynamic SOQL Injection & Missing FLS/CRUD Enforcement in LWC Controller",
      fileName: "CompensationSearchController.cls",
      language: "Apex",
      relatedAssetId: "content-sfdc-interview-prep-apex-dynamic-soql-png",
      scenario:
        "An LWC allows HR coordinators to search employee compensation records and sort by a chosen column. A security penetration test flagged two critical vulnerabilities that allow standard users to exfiltrate restricted executive salary fields.",
      instructions:
        "Identify the SOQL injection vectors and the Field-Level Security (FLS) misconception.",
      buggyCode: [
        "public with sharing class CompensationSearchController {",
        "    @AuraEnabled(cacheable=true)",
        "    public static List<Employee_Comp__c> searchRecords(String deptFilter, String sortField) {",
        "        String query = 'SELECT Id, Name, Base_Salary__c, Executive_Bonus__c ' +",
        "                       'FROM Employee_Comp__c ' +",
        "                       'WHERE Department__c = \\'' + deptFilter + '\\' ' +",
        "                       'ORDER BY ' + sortField + ' DESC LIMIT 50';",
        "        return Database.query(query);",
        "    }",
        "}"
      ],
      defectiveLines: [1, 4, 6, 7, 8],
      options: [
        {
          id: "opt-1",
          isDefect: true,
          lineRef: "Line 6",
          label: "Classic SOQL Injection: concatenating unescaped `deptFilter` into single quotes allows `' OR Name != '` to dump all records.",
          explanation:
            "Instead of string concatenation, bind `:deptFilter` directly inside the dynamic query string (`WHERE Department__c = :deptFilter`) or pass a bind map via `Database.queryWithBinds()`."
        },
        {
          id: "opt-2",
          isDefect: true,
          lineRef: "Line 7",
          label: "`String.escapeSingleQuotes()` alone does NOT protect the unquoted `ORDER BY ' + sortField` clause; it requires a strict field allowlist or `Schema` map validation.",
          explanation:
            "Because `ORDER BY` identifiers are not wrapped in single quotes, an attacker does not need a quote character to inject clauses. Always validate `sortField` against a `Set<String>` allowlist."
        },
        {
          id: "opt-3",
          isDefect: true,
          lineRef: "Lines 1, 4 & 8",
          label: "`with sharing` only enforces record-level sharing (OWD/Sharing Rules); without `WITH USER_MODE` or `AccessLevel.USER_MODE`, `Executive_Bonus__c` leaks even if hidden by FLS.",
          explanation:
            "A top 4–5 YoE interview trap: `with sharing` does NOT enforce Object CRUD or Field-Level Security (FLS). Adding `WITH USER_MODE` or calling `Database.query(query, AccessLevel.USER_MODE)` enforces FLS, CRUD, and sharing simultaneously."
        },
        {
          id: "opt-4",
          isDefect: false,
          lineRef: "Distractor",
          label: "`Database.query()` cannot resolve local Apex bind variables like `:deptFilter` in API v58+.",
          explanation:
            "False trap: `Database.query()` DOES resolve simple in-scope variable binds like `:deptFilter` (and `Database.queryWithBinds` supports map-based binds across scopes)."
        }
      ],
      refactoredCode: [
        "public with sharing class CompensationSearchController {",
        "    private static final Set<String> ALLOWED_SORT_FIELDS = new Set<String>{",
        "        'Name', 'Base_Salary__c', 'CreatedDate'",
        "    };",
        "",
        "    @AuraEnabled(cacheable=true)",
        "    public static List<Employee_Comp__c> searchRecords(String deptFilter, String sortField) {",
        "        String safeSort = ALLOWED_SORT_FIELDS.contains(sortField) ? sortField : 'Name';",
        "        String query = 'SELECT Id, Name, Base_Salary__c, Executive_Bonus__c ' +",
        "                       'FROM Employee_Comp__c ' +",
        "                       'WHERE Department__c = :deptFilter ' +",
        "                       'WITH USER_MODE ' +",
        "                       'ORDER BY ' + safeSort + ' DESC LIMIT 50';",
        "        return Database.queryWithBinds(",
        "            query,",
        "            new Map<String, Object>{ 'deptFilter' => deptFilter },",
        "            AccessLevel.USER_MODE",
        "        );",
        "    }",
        "}"
      ],
      interviewerProbe:
        "What is the difference between `WITH USER_MODE` and `Security.stripInaccessible(AccessType.READABLE, records)`? Answer: `WITH USER_MODE` throws a `SecurityException` (or `QueryException`) immediately if the user lacks FLS on ANY queried field, whereas `Security.stripInaccessible()` silently removes the restricted fields (`Executive_Bonus__c`) and returns the rest of the record gracefully."
    },
    {
      id: "sec-mixed-dml-hardcoded-id",
      category: "Security & SOQL",
      difficulty: "4-5 YoE Core",
      title: "Mixed DML Exception & Hardcoded RecordType / PermissionSet IDs",
      fileName: "PartnerOnboardingService.cls",
      language: "Apex",
      relatedAssetId: "content-sfdc-interview-prep-admin-profile-vs-permissionset-jpg",
      scenario:
        "When a Partner Contact is promoted to Portal Admin, this service updates their `Account` record type and assigns them a Permission Set in the same transaction. It failed immediately after deploying from Full Sandbox to Production.",
      instructions:
        "Find the transaction boundary violation and the deployment-breaking metadata anti-patterns.",
      buggyCode: [
        "public with sharing class PartnerOnboardingService {",
        "    public static void promotePartner(Id accountId, Id userId) {",
        "        Account acc = new Account(",
        "            Id = accountId,",
        "            RecordTypeId = '0128d0000009XYZ',",
        "            Partner_Tier__c = 'Platinum'",
        "        );",
        "        update acc;",
        "",
        "        PermissionSet ps = [SELECT Id FROM PermissionSet WHERE Name = 'Partner_Portal_Admin' LIMIT 1];",
        "        insert new PermissionSetAssignment(",
        "            AssigneeId = userId,",
        "            PermissionSetId = ps.Id",
        "        );",
        "    }",
        "}"
      ],
      defectiveLines: [5, 8, 11],
      options: [
        {
          id: "opt-1",
          isDefect: true,
          lineRef: "Lines 8 & 11",
          label: "`MIXED_DML_OPERATION`: Updating non-setup object `Account` and inserting setup object `PermissionSetAssignment` in the same synchronous transaction throws a fatal exception.",
          explanation:
            "Setup objects (`User`, `PermissionSetAssignment`, `GroupMember`, `UserRole`) cannot be modified in the same transaction as standard/custom non-setup objects because setup changes invalidate sharing recalculation caches. Offload the `PermissionSetAssignment` DML to `@future` or `Queueable`."
        },
        {
          id: "opt-2",
          isDefect: true,
          lineRef: "Line 5",
          label: "Hardcoded 15-character sandbox `RecordTypeId` (`'0128d0000009XYZ'`) breaks in Production and wastes a query if replaced with SOQL instead of `Schema.SObjectType`.",
          explanation:
            "RecordType IDs differ across orgs unless created pre-sandbox-refresh. Resolve by DeveloperName using `Schema.SObjectType.Account.getRecordTypeInfosByDeveloperName().get('Platinum_Partner').getRecordTypeId()`—which consumes 0 SOQL queries."
        },
        {
          id: "opt-3",
          isDefect: false,
          lineRef: "Distractor",
          label: "`PermissionSetAssignment` cannot be inserted via Apex DML; it can only be assigned via the Metadata API.",
          explanation:
            "False trap: `PermissionSetAssignment` is a standard DML-able setup SObject in Apex."
        }
      ],
      refactoredCode: [
        "public with sharing class PartnerOnboardingService {",
        "    public static void promotePartner(Id accountId, Id userId) {",
        "        Id platinumRtId = Schema.SObjectType.Account",
        "            .getRecordTypeInfosByDeveloperName()",
        "            .get('Platinum_Partner')",
        "            .getRecordTypeId();",
        "",
        "        update as user new Account(",
        "            Id = accountId,",
        "            RecordTypeId = platinumRtId,",
        "            Partner_Tier__c = 'Platinum'",
        "        );",
        "",
        "        assignPortalPermissionSetAsync(userId);",
        "    }",
        "",
        "    @future",
        "    private static void assignPortalPermissionSetAsync(Id userId) {",
        "        PermissionSet ps = [SELECT Id FROM PermissionSet WHERE Name = 'Partner_Portal_Admin' LIMIT 1];",
        "        insert new PermissionSetAssignment(AssigneeId = userId, PermissionSetId = ps.Id);",
        "    }",
        "}"
      ],
      interviewerProbe:
        "How do you unit-test a method that normally causes `MIXED_DML_OPERATION` if both setup and non-setup records must be created in `@TestSetup`? Answer: Wrap the setup object DML (`User` / `PermissionSetAssignment`) inside `System.runAs(adminUser) { ... }`, which splits the transaction context in tests."
    },
    {
      id: "lwc-wire-mutation-refreshapex",
      category: "LWC",
      difficulty: "4-5 YoE Core",
      title: "LWC @wire Proxy Mutation, Broken refreshApex & cacheable=true DML Bug",
      fileName: "dealApprovalCard.js",
      language: "JavaScript (LWC)",
      relatedAssetId: "content-sfdc-interview-prep-lwc-wirevsimperativeqns-png",
      scenario:
        "A developer built a Deal Approval LWC that loads an Opportunity via `@wire`, lets the user click 'Approve' to boost its probability to 100% and save to Apex, and then refreshes the wire cache. Clicking 'Approve' fails in the browser console and on the server.",
      instructions:
        "Spot the three classic LWC data-binding and Apex caching defects.",
      buggyCode: [
        "// Apex: @AuraEnabled(cacheable=true) public static void approveDeal(Id oppId) { update new Opportunity(Id=oppId, StageName='Approved'); }",
        "import { LightningElement, api, wire } from 'lwc';",
        "import { refreshApex } from '@salesforce/apex';",
        "import getDeal from '@salesforce/apex/DealController.getDeal';",
        "import approveDeal from '@salesforce/apex/DealController.approveDeal';",
        "",
        "export default class DealApprovalCard extends LightningElement {",
        "    @api recordId;",
        "    deal;",
        "",
        "    @wire(getDeal, { oppId: '$recordId' })",
        "    wiredDeal({ error, data }) {",
        "        if (data) {",
        "            this.deal = data;",
        "        }",
        "    }",
        "",
        "    async handleApprove() {",
        "        this.deal.Probability = 100;",
        "        await approveDeal({ oppId: this.recordId });",
        "        await refreshApex(this.deal);",
        "    }",
        "}"
      ],
      defectiveLines: [1, 12, 14, 19, 21],
      options: [
        {
          id: "opt-1",
          isDefect: true,
          lineRef: "Line 1",
          label: "Apex method `approveDeal` performs DML (`update`) but is annotated with `@AuraEnabled(cacheable=true)`, throwing `System.LimitException: Too many DML statements: 1` (0 DML allowed in cacheable methods).",
          explanation:
            "Methods annotated with `@AuraEnabled(cacheable=true)` are strictly read-only (`Limit: 0 DML statements`). Any imperative Apex method performing DML must use `@AuraEnabled` WITHOUT `cacheable=true`."
        },
        {
          id: "opt-2",
          isDefect: true,
          lineRef: "Lines 14 & 19",
          label: "Mutating `this.deal.Probability = 100` directly on a `@wire` result object throws a runtime `TypeError: Cannot assign to read only property` because Lightning Data Service freezes wired objects.",
          explanation:
            "Objects provisioned by `@wire` are wrapped in an immutable read-only membrane. To edit properties locally, shallow-clone first (`this.deal = { ...data }`) or `structuredClone(data)`."
        },
        {
          id: "opt-3",
          isDefect: true,
          lineRef: "Lines 12 & 21",
          label: "Destructuring `{ error, data }` in `wiredDeal` and passing `refreshApex(this.deal)` silently fails to refresh; `refreshApex()` requires the ENTIRE non-destructured wired result reference.",
          explanation:
            "Store the raw parameter `wiredDealResult` (`wiredDeal(result) { this.wiredDealResult = result; ... }`) and pass `refreshApex(this.wiredDealResult)`."
        },
        {
          id: "opt-4",
          isDefect: false,
          lineRef: "Distractor",
          label: "`'$recordId'` reactive string syntax in `@wire` is deprecated and fails unless `@track recordId` is used.",
          explanation:
            "False trap: `'$recordId'` is the required reactive wire syntax in LWC."
        }
      ],
      refactoredCode: [
        "// Apex: @AuraEnabled public static void approveDeal(Id oppId) { update as user new Opportunity(Id=oppId, StageName='Approved'); }",
        "import { LightningElement, api, wire } from 'lwc';",
        "import { refreshApex } from '@salesforce/apex';",
        "import getDeal from '@salesforce/apex/DealController.getDeal';",
        "import approveDeal from '@salesforce/apex/DealController.approveDeal';",
        "",
        "export default class DealApprovalCard extends LightningElement {",
        "    @api recordId;",
        "    deal;",
        "    wiredDealResult;",
        "",
        "    @wire(getDeal, { oppId: '$recordId' })",
        "    wiredDeal(result) {",
        "        this.wiredDealResult = result;",
        "        if (result.data) {",
        "            this.deal = { ...result.data };",
        "        }",
        "    }",
        "",
        "    async handleApprove() {",
        "        this.deal = { ...this.deal, Probability: 100 };",
        "        await approveDeal({ oppId: this.recordId });",
        "        await refreshApex(this.wiredDealResult);",
        "    }",
        "}"
      ],
      interviewerProbe:
        "If `getDeal` was only reading standard Opportunity fields, what alternative to `refreshApex()` keeps all standard Lightning Record Page components in sync after imperative Apex DML? Answer: Call `notifyRecordUpdateAvailable([{ recordId: this.recordId }])` from `'lightning/uiRecordApi'` to invalidate the Lightning Data Service cache across the entire page."
    },
    {
      id: "lwc-lifecycle-infinite-render-lms",
      category: "LWC",
      difficulty: "4-5 YoE Core",
      title: "LWC Lifecycle Hooks: Constructor DOM Query, Infinite Render Loop & LMS Leak",
      fileName: "orderTelemetryBanner.js",
      language: "JavaScript (LWC)",
      relatedAssetId: "content-sfdc-interview-prep-lwc-lwc-lifecycle-hooks-png",
      scenario:
        "This LWC subscribes to a Lightning Message Service (LMS) channel and highlights a chart canvas on render. Opening the Lightning Tab freezes the browser tab and keeps firing duplicate background callbacks after navigating away.",
      instructions:
        "Identify the three LWC lifecycle hook violations.",
      buggyCode: [
        "import { LightningElement, wire } from 'lwc';",
        "import { subscribe, MessageContext } from 'lightning/messageService';",
        "import ORDER_CHANNEL from '@salesforce/messageChannel/OrderTelemetry__c';",
        "",
        "export default class OrderTelemetryBanner extends LightningElement {",
        "    @wire(MessageContext) messageContext;",
        "    renderCount = 0;",
        "    subscription = null;",
        "",
        "    constructor() {",
        "        super();",
        "        const canvas = this.template.querySelector('.telemetry-canvas');",
        "        canvas.focus();",
        "    }",
        "",
        "    connectedCallback() {",
        "        this.subscription = subscribe(this.messageContext, ORDER_CHANNEL, (msg) => {",
        "            this.handleMessage(msg);",
        "        });",
        "    }",
        "",
        "    renderedCallback() {",
        "        this.renderCount = this.renderCount + 1;",
        "    }",
        "}"
      ],
      defectiveLines: [12, 13, 16, 22, 23],
      options: [
        {
          id: "opt-1",
          isDefect: true,
          lineRef: "Lines 12–13",
          label: "Querying `this.template.querySelector()` inside `constructor()` returns `null` (throwing TypeError on `canvas.focus()`) because the component's shadow DOM has not been mounted or rendered yet.",
          explanation:
            "In `constructor()`, child elements do not exist yet and public `@api` properties are unset. DOM queries belong in `renderedCallback()` or event handlers."
        },
        {
          id: "opt-2",
          isDefect: true,
          lineRef: "Lines 22–23",
          label: "Unconditional reactive property mutation (`this.renderCount = this.renderCount + 1`) inside `renderedCallback()` triggers another re-render when `renderCount` is bound in the template, causing an infinite render loop.",
          explanation:
            "`renderedCallback()` fires after every render cycle. Always guard one-time initialization inside `renderedCallback()` with a non-reactive private boolean flag (`if (this._isInitialized) return; this._isInitialized = true;`)."
        },
        {
          id: "opt-3",
          isDefect: true,
          lineRef: "Line 16",
          label: "Missing `disconnectedCallback()` calling `unsubscribe(this.subscription)` leaks the LMS listener when the component unmounts (especially if `APPLICATION_SCOPE` is used).",
          explanation:
            "Always clean up LMS subscriptions, `window.addEventListener` listeners, and `setInterval` timers inside `disconnectedCallback()`."
        },
        {
          id: "opt-4",
          isDefect: false,
          lineRef: "Distractor",
          label: "`super()` should not be called inside an LWC `constructor()`.",
          explanation:
            "False trap: The LWC specification strictly requires `super()` as the very first statement in `constructor()`."
        }
      ],
      refactoredCode: [
        "import { LightningElement, wire } from 'lwc';",
        "import { subscribe, unsubscribe, MessageContext } from 'lightning/messageService';",
        "import ORDER_CHANNEL from '@salesforce/messageChannel/OrderTelemetry__c';",
        "",
        "export default class OrderTelemetryBanner extends LightningElement {",
        "    @wire(MessageContext) messageContext;",
        "    subscription = null;",
        "    _isCanvasInitialized = false;",
        "",
        "    connectedCallback() {",
        "        if (!this.subscription) {",
        "            this.subscription = subscribe(this.messageContext, ORDER_CHANNEL, (msg) => {",
        "                this.handleMessage(msg);",
        "            });",
        "        }",
        "    }",
        "",
        "    renderedCallback() {",
        "        if (this._isCanvasInitialized) return;",
        "        const canvas = this.template.querySelector('.telemetry-canvas');",
        "        if (canvas) {",
        "            this._isCanvasInitialized = true;",
        "            canvas.focus();",
        "        }",
        "    }",
        "",
        "    disconnectedCallback() {",
        "        if (this.subscription) {",
        "            unsubscribe(this.subscription);",
        "            this.subscription = null;",
        "        }",
        "    }",
        "}"
      ],
      interviewerProbe:
        "In what exact order do `constructor()`, `connectedCallback()`, and `renderedCallback()` execute between a Parent LWC and a Child LWC? Answer: `constructor` and `connectedCallback` run Top-Down (Parent -> Child), whereas `renderedCallback` runs Bottom-Up (Child finishes rendering before Parent's `renderedCallback` completes)."
    },
    {
      id: "int-rest-callout-resilience",
      category: "Integration",
      difficulty: "4-5 YoE Core",
      title: "REST Callout Resilience: HTTP 500 Swallowing, Hardcoded Secret & Timeout",
      fileName: "PaymentGatewayClient.cls",
      language: "Apex",
      relatedAssetId: "content-sfdc-interview-prep-integration-http-callout-explanation-png",
      scenario:
        "This integration client charges a customer's card via an external payment gateway. During a gateway outage returning `HTTP 503 Service Unavailable`, Salesforce marked 140 orders as `'Paid'` even though no money was collected.",
      instructions:
        "Determine why `HTTP 503` was treated as a successful payment and spot the security/idempotency defects.",
      buggyCode: [
        "public with sharing class PaymentGatewayClient {",
        "    public static void chargeOrder(Order__c ord) {",
        "        try {",
        "            HttpRequest req = new HttpRequest();",
        "            req.setEndpoint('https://api.stripe-partner.example.com/v1/charges');",
        "            req.setHeader('Authorization', 'Bearer sk_live_98a7bc654321secret');",
        "            req.setMethod('POST');",
        "            req.setBody(JSON.serialize(new Map<String, Object>{ 'amount' => ord.Total__c }));",
        "",
        "            HttpResponse res = new Http().send(req);",
        "            ord.Payment_Status__c = 'Paid';",
        "            update ord;",
        "        } catch (CalloutException ex) {",
        "            ord.Payment_Status__c = 'Failed';",
        "            update ord;",
        "        }",
        "    }",
        "}"
      ],
      defectiveLines: [5, 6, 8, 10, 11],
      options: [
        {
          id: "opt-1",
          isDefect: true,
          lineRef: "Lines 10–11",
          label: "`Http().send(req)` does NOT throw a `CalloutException` on HTTP `4xx` or `5xx` status codes! Because `res.getStatusCode()` is never checked, an `HTTP 503` response proceeds straight to line 11 (`Payment_Status__c = 'Paid'`).",
          explanation:
            "`CalloutException` only fires on low-level network/DNS/SSL failures, timeouts, or uncommitted DML—never on valid HTTP error responses like `400`, `401`, `500`, or `503`. You must explicitly inspect `res.getStatusCode() >= 200 && res.getStatusCode() < 300`."
        },
        {
          id: "opt-2",
          isDefect: true,
          lineRef: "Lines 5–6",
          label: "Hardcoding live API bearer secret `'Bearer sk_live_...'` in Apex source code exposes credentials in version control and metadata reads; use Named Credentials + External Credentials.",
          explanation:
            "Modern Named Credentials store secrets encrypted outside Apex code and inject Authorization headers automatically at the platform layer."
        },
        {
          id: "opt-3",
          isDefect: true,
          lineRef: "Line 8",
          label: "Missing `Idempotency-Key` header (e.g., `ord.Id`) and explicit `req.setTimeout()`, risking duplicate credit card charges if a network timeout retry occurs.",
          explanation:
            "Payment POST requests must include a deterministic idempotency header (`req.setHeader('Idempotency-Key', String.valueOf(ord.Id))`) so retries never double-charge the customer."
        },
        {
          id: "opt-4",
          isDefect: false,
          lineRef: "Distractor",
          label: "`JSON.serialize()` cannot serialize a `Map<String, Object>` containing a `Decimal` value.",
          explanation:
            "False trap: `JSON.serialize()` handles `Map<String, Object>` and `Decimal` values natively."
        }
      ],
      refactoredCode: [
        "public with sharing class PaymentGatewayClient {",
        "    public static void chargeOrder(Order__c ord) {",
        "        HttpRequest req = new HttpRequest();",
        "        req.setEndpoint('callout:Payment_Gateway_NC/v1/charges');",
        "        req.setMethod('POST');",
        "        req.setTimeout(20000);",
        "        req.setHeader('Content-Type', 'application/json');",
        "        req.setHeader('Idempotency-Key', String.valueOf(ord.Id));",
        "        req.setBody(JSON.serialize(new Map<String, Object>{ 'amount' => ord.Total__c }));",
        "",
        "        try {",
        "            HttpResponse res = new Http().send(req);",
        "            Integer code = res.getStatusCode();",
        "            if (code >= 200 && code < 300) {",
        "                ord.Payment_Status__c = 'Paid';",
        "            } else {",
        "                ord.Payment_Status__c = 'Failed (' + code + ')';",
        "            }",
        "        } catch (CalloutException ex) {",
        "            ord.Payment_Status__c = 'Network Timeout / Error';",
        "        }",
        "        update as user ord;",
        "    }",
        "}"
      ],
      interviewerProbe:
        "What is the default `HttpRequest` timeout in Apex if `req.setTimeout()` is omitted, and what is the maximum cumulative callout timeout per transaction? Answer: Default timeout is **10 seconds** (`10000` ms); maximum per request and cumulative across all callouts in a single transaction is **120 seconds** (`120000` ms)."
    },
    {
      id: "proj-tech-assignment-workload",
      category: "Project Deliverables",
      difficulty: "4-5 YoE Project Story",
      title: "Auto-Assign Technician Trigger: Stale In-Memory Workload Counter & Unfiltered SOQL",
      fileName: "WorkOrderAssignmentHandler.cls",
      language: "Apex",
      relatedAssetId: "content-sfdc-interview-prep-project-deliverable-auto-assign-technician-trigger-code-png",
      scenario:
        "From our Project Deliverable portfolio: This `before insert` trigger assigns incoming `Work_Order__c` records to the available `Technician__c` in the same territory with the lowest `Active_Orders__c`. When 50 Work Orders were imported in Mumbai at once, all 50 were assigned to the EXACT SAME technician instead of load-balancing!",
      instructions:
        "Find the subtle in-memory bulk state bug that caused all 50 Work Orders in the batch to dump onto one technician.",
      buggyCode: [
        "public with sharing class WorkOrderAssignmentHandler {",
        "    public static void assignTechnicians(List<Work_Order__c> newOrders) {",
        "        List<Technician__c> techs = [",
        "            SELECT Id, Territory__c, Active_Orders__c",
        "            FROM Technician__c",
        "            WHERE Is_Available__c = true",
        "            ORDER BY Active_Orders__c ASC",
        "        ];",
        "",
        "        for (Work_Order__c wo : newOrders) {",
        "            Technician__c bestTech = null;",
        "            for (Technician__c t : techs) {",
        "                if (t.Territory__c == wo.Territory__c) {",
        "                    if (bestTech == null || t.Active_Orders__c < bestTech.Active_Orders__c) {",
        "                        bestTech = t;",
        "                    }",
        "                }",
        "            }",
        "            if (bestTech != null) {",
        "                wo.Technician__c = bestTech.Id;",
        "            }",
        "        }",
        "    }",
        "}"
      ],
      defectiveLines: [3, 4, 14, 19, 20],
      options: [
        {
          id: "opt-1",
          isDefect: true,
          lineRef: "Lines 19–20",
          label: "Stale in-memory workload counter: assigning `wo.Technician__c = bestTech.Id` never increments `bestTech.Active_Orders__c++` in memory, so every subsequent Work Order in the same batch picks the exact same technician!",
          explanation:
            "Because the SOQL query only runs once before the loop, `bestTech.Active_Orders__c` never changes during the loop unless you explicitly increment `bestTech.Active_Orders__c += 1` in memory each time you assign a Work Order."
        },
        {
          id: "opt-2",
          isDefect: true,
          lineRef: "Lines 3–8",
          label: "Unbounded SOQL query: querying ALL available `Technician__c` across the entire org without filtering `WHERE Territory__c IN :territories` risks the 50,000 SOQL row limit and wastes heap.",
          explanation:
            "Collect `Set<String> territories` from `newOrders` first, exit early if empty, and filter the query by `WHERE Is_Available__c = true AND Territory__c IN :territories`."
        },
        {
          id: "opt-3",
          isDefect: true,
          lineRef: "Line 14",
          label: "Null-safety bug: if a new `Technician__c` record has `Active_Orders__c == null`, evaluating `t.Active_Orders__c < bestTech.Active_Orders__c` throws a `NullPointerException`.",
          explanation:
            "Always coalesce nullable numeric fields in Apex (`Decimal load = t.Active_Orders__c != null ? t.Active_Orders__c : 0;`) or set a field default value of `0`."
        },
        {
          id: "opt-4",
          isDefect: false,
          lineRef: "Distractor",
          label: "Setting `wo.Technician__c = bestTech.Id` in a `before insert` trigger requires an explicit `update newOrders;` DML call.",
          explanation:
            "False trap: In `before insert` / `before update`, mutating fields on `Trigger.new` records saves automatically without any DML statement."
        }
      ],
      refactoredCode: [
        "public with sharing class WorkOrderAssignmentHandler {",
        "    public static void assignTechnicians(List<Work_Order__c> newOrders) {",
        "        Set<String> territories = new Set<String>();",
        "        for (Work_Order__c wo : newOrders) {",
        "            if (wo.Territory__c != null && wo.Technician__c == null) {",
        "                territories.add(wo.Territory__c);",
        "            }",
        "        }",
        "        if (territories.isEmpty()) return;",
        "",
        "        Map<String, List<Technician__c>> techsByTerritory = new Map<String, List<Technician__c>>();",
        "        for (Technician__c t : [",
        "            SELECT Id, Territory__c, Active_Orders__c",
        "            FROM Technician__c",
        "            WHERE Is_Available__c = true AND Territory__c IN :territories",
        "        ]) {",
        "            if (t.Active_Orders__c == null) t.Active_Orders__c = 0;",
        "            if (!techsByTerritory.containsKey(t.Territory__c)) {",
        "                techsByTerritory.put(t.Territory__c, new List<Technician__c>());",
        "            }",
        "            techsByTerritory.get(t.Territory__c).add(t);",
        "        }",
        "",
        "        for (Work_Order__c wo : newOrders) {",
        "            List<Technician__c> pool = techsByTerritory.get(wo.Territory__c);",
        "            if (pool == null || pool.isEmpty()) continue;",
        "            Technician__c bestTech = pool[0];",
        "            for (Technician__c candidate : pool) {",
        "                if (candidate.Active_Orders__c < bestTech.Active_Orders__c) {",
        "                    bestTech = candidate;",
        "                }",
        "            }",
        "            wo.Technician__c = bestTech.Id;",
        "            bestTech.Active_Orders__c += 1; // Increment in-memory load for next iteration!",
        "        }",
        "    }",
        "}"
      ],
      interviewerProbe:
        "In an interview walkthrough of your Auto-Assign Technician project deliverable, why do we increment `bestTech.Active_Orders__c += 1` in memory inside `before insert`, AND also update the persisted `Technician__c` record in `after insert`? Answer: In-memory increment distributes the current 200-record batch evenly across technicians during `before insert`, while `after insert` persists the new total to the database for future transactions."
    },
    {
      id: "proj-service-order-generation",
      category: "Project Deliverables",
      difficulty: "4-5 YoE Project Story",
      title: "Auto-Generate Service Orders Trigger: Duplicate Creation on Every Edit & Wrong Trigger Context",
      fileName: "ContractServiceOrderHandler.cls",
      language: "Apex",
      relatedAssetId: "content-sfdc-interview-prep-project-deliverable-auto-generate-service-orders-trigger-explanation-trigger-code-png",
      scenario:
        "From our Project Deliverable portfolio: When a `Service_Contract__c` is activated (`Status__c = 'Active'`), this trigger auto-generates child `Service_Order__c` records. In production, every subsequent edit to an already-active Contract (like updating a phone number) created duplicate Service Orders!",
      instructions:
        "Identify why duplicate child Service Orders are spawned on every update and why `before update` is the wrong context for child creation.",
      buggyCode: [
        "public with sharing class ContractServiceOrderHandler {",
        "    public static void onBeforeInsertAndUpdate(List<Service_Contract__c> contracts) {",
        "        List<Service_Order__c> ordersToCreate = new List<Service_Order__c>();",
        "        for (Service_Contract__c sc : contracts) {",
        "            if (sc.Status__c == 'Active') {",
        "                ordersToCreate.add(new Service_Order__c(",
        "                    Service_Contract__c = sc.Id,",
        "                    Priority__c = 'High',",
        "                    Scheduled_Date__c = Date.today().addDays(7)",
        "                ));",
        "            }",
        "        }",
        "        insert ordersToCreate;",
        "    }",
        "}"
      ],
      defectiveLines: [2, 5, 7, 13],
      options: [
        {
          id: "opt-1",
          isDefect: true,
          lineRef: "Line 5",
          label: "Missing state-transition check (`oldMap.get(sc.Id).Status__c != 'Active'`): checking only `sc.Status__c == 'Active'` spawns duplicate `Service_Order__c` records every time an active Contract is edited.",
          explanation:
            "Child record generation on status change MUST compare `Trigger.oldMap` (`oldSc.Status__c != 'Active' && sc.Status__c == 'Active'`) and/or verify no existing active Service Order already exists."
        },
        {
          id: "opt-2",
          isDefect: true,
          lineRef: "Lines 2 & 7",
          label: "Running child record creation in `before insert` leaves `Service_Contract__c = sc.Id` as `null` because the parent `sc.Id` does not exist until `after insert`!",
          explanation:
            "Golden Rule of Triggers: Use `before` triggers to update fields on the same record without DML; use `after` triggers to insert/update related child or parent records that require `sc.Id`."
        },
        {
          id: "opt-3",
          isDefect: false,
          lineRef: "Distractor",
          label: "`Date.today().addDays(7)` cannot be called inside a loop without hitting a CPU governor limit.",
          explanation:
            "False trap: `Date.today().addDays(7)` is a lightweight in-memory date calculation, though hoisting `Date targetDate = Date.today().addDays(7);` outside the loop is clean style."
        }
      ],
      refactoredCode: [
        "public with sharing class ContractServiceOrderHandler {",
        "    public static void onAfterInsertAndUpdate(",
        "        List<Service_Contract__c> newContracts,",
        "        Map<Id, Service_Contract__c> oldMap",
        "    ) {",
        "        List<Service_Order__c> ordersToCreate = new List<Service_Order__c>();",
        "        Date scheduledDate = Date.today().addDays(7);",
        "",
        "        for (Service_Contract__c sc : newContracts) {",
        "            Boolean justActivated = sc.Status__c == 'Active' &&",
        "                (oldMap == null || oldMap.get(sc.Id).Status__c != 'Active');",
        "            if (justActivated) {",
        "                ordersToCreate.add(new Service_Order__c(",
        "                    Service_Contract__c = sc.Id,",
        "                    Priority__c = 'High',",
        "                    Scheduled_Date__c = scheduledDate",
        "                ));",
        "            }",
        "        }",
        "        if (!ordersToCreate.isEmpty()) {",
        "            insert as user ordersToCreate;",
        "        }",
        "    }",
        "}"
      ],
      interviewerProbe:
        "What if a user flips a Contract from `'Active'` back to `'Draft'` and then to `'Active'` again? Answer: Even with `oldMap.get(sc.Id).Status__c != 'Active'`, flipping status twice would create a second Service Order. To make it 100% idempotent, either query existing open `Service_Order__c` records for those Contract IDs or populate an External ID / boolean `Initial_Order_Generated__c = true` flag."
    }
  ];

  function evaluateCodeReview(challenge, selectedLineNumbers, selectedOptionIds) {
    if (!challenge) {
      return {
        scorePercent: 0,
        passed: false,
        lineHits: [],
        lineMisses: [],
        lineFalsePositives: [],
        optionResults: []
      };
    }

    const flaggedSet = new Set((selectedLineNumbers || []).map((n) => Number(n)));
    const expectedLineSet = new Set((challenge.defectiveLines || []).map((n) => Number(n)));
    const selectedOptSet = new Set(selectedOptionIds || []);

    const lineHits = [];
    const lineMisses = [];
    const lineFalsePositives = [];

    expectedLineSet.forEach((lineNum) => {
      if (flaggedSet.has(lineNum)) {
        lineHits.push(lineNum);
      } else {
        lineMisses.push(lineNum);
      }
    });

    flaggedSet.forEach((lineNum) => {
      if (!expectedLineSet.has(lineNum)) {
        lineFalsePositives.push(lineNum);
      }
    });

    let correctOptionDecisions = 0;
    const optionResults = (challenge.options || []).map((opt) => {
      const checked = selectedOptSet.has(opt.id);
      const isCorrectDecision = checked === Boolean(opt.isDefect);
      if (isCorrectDecision) {
        correctOptionDecisions += 1;
      }
      let status = "correct-skip";
      if (opt.isDefect && checked) status = "hit";
      else if (opt.isDefect && !checked) status = "missed";
      else if (!opt.isDefect && checked) status = "trap-triggered";

      return {
        id: opt.id,
        label: opt.label,
        lineRef: opt.lineRef,
        isDefect: Boolean(opt.isDefect),
        checked,
        status,
        explanation: opt.explanation
      };
    });

    const totalOptions = (challenge.options || []).length || 1;
    const optionScoreRatio = correctOptionDecisions / totalOptions;

    const totalExpectedLines = expectedLineSet.size || 1;
    const lineHitRatio = Math.max(
      0,
      (lineHits.length - lineFalsePositives.length * 0.35) / totalExpectedLines
    );

    // 70% weight on defect checklist decisions, 30% on flagging defective lines
    const rawPercent = Math.round((optionScoreRatio * 0.7 + Math.min(1, lineHitRatio) * 0.3) * 100);
    const scorePercent = Math.max(0, Math.min(100, rawPercent));
    const passed =
      optionResults.every((r) => r.status === "hit" || r.status === "correct-skip") &&
      lineHits.length >= Math.ceil(totalExpectedLines * 0.5);

    return {
      scorePercent,
      passed,
      lineHits,
      lineMisses,
      lineFalsePositives,
      optionResults
    };
  }

  root.CODE_LAB_CHALLENGES = CODE_LAB_CHALLENGES;
  root.evaluateCodeReview = evaluateCodeReview;
})(typeof window !== "undefined" ? window : globalThis);
