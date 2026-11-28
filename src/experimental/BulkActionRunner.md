# BulkActionRunner (`hs-uix/experimental`)

[← experimental](./README.md)

A guided, batched workflow for **CRM bulk actions** (`crm-bulk-action` panels and modals, the `crm.bulkActions` extension point), composed from native `@hubspot/ui-extensions` primitives plus hs-uix `DataTable` and `FormBuilder`.

```
Review ──► Configure (optional) ──► Run ──► Results
Statistics +   renderConfig or      ProgressBar   Statistics + outcome
preview table  FormBuilder fields   + Stop        table + Retry failed
```

> **Experimental.** The API may change in a minor release while it collects real-world feedback.

## Quick start

```jsx
import { hubspot } from "@hubspot/ui-extensions";
import { BulkActionRunner } from "hs-uix/experimental";

hubspot.extend(({ context, actions }) => (
  <BulkActionRunner
    context={context}
    actions={actions}
    title="Assign owner"
    description="Reassign the selected records to one owner."
    fields={[{ name: "ownerId", label: "New owner", type: "select", options: OWNERS, required: true }]}
    confirmMessage={(count, label) => `This changes the owner of ${count} ${label.plural}.`}
    runBatch={(ids, { config }) =>
      hubspot.serverless("assignOwner", { parameters: { ids, ownerId: config.ownerId } })
    }
    batchSize={25}
    onClose={actions.closeOverlay}
  />
));
```

## Selection detection (host quirk)

Inside `crm-bulk-action` features HubSpot has been observed reporting `context.location === "crm.record.tab"` instead of `"crm.bulkActions"`. **BulkActionRunner never branches on `location`** — it reads `context.crm.objectIds` (and `context.crm.objectTypeId`). Pass `objectIds` / `objectTypeId` explicitly to override.

For "select all matching" (`BY_QUERY`) selections the host can report a `selection.total` larger than the ids it hands over; the review step shows the full count and the truncation warning explains what will actually run.

## Steps

**Review** — `Statistics` (Selected / Will process) and, above `maxRecords` (default 100), a warning Alert: *"Only the first 100 will be processed"*. A preview `DataTable` lists the records: pass hydrated `records` (matched by `rowIdField`) and `previewColumns`, or let it show record ids. `previewLoading` / `previewError` feed the table's native states.

**Configure** (only with `renderConfig` or `fields`) —

- `fields`: a FormBuilder field list; values become `config`, validated before running.
- `renderConfig({ config, setConfig, ids, getRecord })`: any native controls.
- `validateConfig(config)` returns an error string to block the run.
- `confirmMessage` (string → warning Alert, or any node / `(count, label) => node`).

**Run** — a native `ProgressBar` (processed / total, warning tint once anything fails), live counts, and **Stop** (finishes in-flight work, skips the rest).

- `runBatch(ids, ctx)` — called per `batchSize` ids. Return nothing (all succeeded) or per-record results `[{ id, status?, message?, error? }]`; a throw fails the whole batch with its message.
- `runItem(id, ctx)` — called per record. Return nothing, `false` (skipped), a status, or `{ status, message }`; a throw fails that record.
- `concurrency` (default 1) bounds parallel batches/items; `continueOnError={false}` stops after the first failure.
- `ctx` carries `{ config, objectTypeId, getRecord, signal }` (+ `batchIndex` / `index`). `signal` aborts on Stop or unmount.

**Results** — an Alert (success / partial / failed / skipped), `Statistics` (Succeeded / Failed / Skipped), an outcome `DataTable` of non-successful records (status filter when both kinds exist, search above 5 rows), **Retry N failed** (re-runs only failures and merges the outcomes), and **Done** (`onClose`). With `actions`, a completion toast is raised through `actions.addAlert` (`notifyOnComplete`).

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `context` | extension context | — | Selection source (`context.crm.objectIds`). |
| `actions` | extension actions | — | `addAlert` completion toast. |
| `objectIds` / `objectTypeId` | — | from context | Explicit overrides. |
| `recordLabel` | `{ singular, plural }` | by object type | contacts, companies, deals, tickets, … |
| `maxRecords` | `number` | `100` | Truncation limit. |
| `title` / `description` | `ReactNode` | — | `SectionHeader`. |
| `showSteps` | `boolean` | `true` | Compact `StepIndicator`. |
| `records` / `rowIdField` | — | — / `"id"` | Hydrated rows for preview & outcome labels. |
| `previewColumns` / `previewPageSize` | — | Record column / `5` | |
| `previewLoading` / `previewError` / `showPreview` | — | — | |
| `getRecordLabel` | `(id, record) => string` | name / title / first+last / email / `#id` | |
| `renderConfig` / `fields` / `defaultConfig` / `validateConfig` / `confirmMessage` | — | — | Configure step. |
| `runBatch` + `batchSize` **or** `runItem` | — | `batchSize` 10 | Exactly one runner. |
| `concurrency` / `continueOnError` / `notifyOnComplete` | — | `1` / `true` / `true` | |
| `onStart` / `onComplete(summary, results)` / `onClose` | — | — | |
| `labels` | `BulkActionRunnerLabels` | — | Every visible string. |

## Helpers

Also exported for custom flows and tests: `runBulkJob`, `resolveBulkSelection`, `normalizeOutcome`, `normalizeBatchResult`, `summarizeResults`, `mergeResults`, `chunkIds`, `getObjectTypeLabel`, `formatRecordCount`, `defaultBulkRecordLabel`, `BULK_STATUS`.

## Layout notes

Designed for the ~400–600px bulk-action panel: compact `StepIndicator`, condensed tables with 5-row pages, left-aligned primary-then-secondary footer buttons (HubSpot panel convention), and no fixed widths.
