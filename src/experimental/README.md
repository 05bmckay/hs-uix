# experimental (`hs-uix/experimental`)

[![npm version](https://img.shields.io/npm/v/hs-uix)](https://www.npmjs.com/package/hs-uix)
[![npm downloads](https://img.shields.io/npm/dm/hs-uix)](https://www.npmjs.com/package/hs-uix)
[![license](https://img.shields.io/npm/l/hs-uix)](https://github.com/05bmckay/hs-uix/blob/main/LICENSE)

[← All hs-uix components](../../README.md)

APIs staged for real-world feedback — built on `@hubspot/ui-extensions@1.2.0`'s newest experimental capabilities (`useRecordAggregation`, `PieChart`, and `crm.bulkActions`). Previously experimental surfaces (`Wizard` / `OnboardingChecklist`, `DataTable` row expansion, and `Skeleton`) graduated in v3.0 to `hs-uix/wizard`, `hs-uix/datatable`, and `hs-uix/common-components`.

Currently here:

- **CRM Analytics (`CrmChart`, `CrmMetricBar`, `useRecordAggregationDataSource`)** — server-aggregated HubSpot charts (`BarChart`, `LineChart`, `PieChart`) and KPI `Statistics` bars powered by `useRecordAggregation`.
- **`BulkActionRunner`** (+ `bulkRunner` pure helpers) — guided multi-step workflow for `crm-bulk-action` panels/modals (`Review → Configure → Run → Results` with batched progress and failure retry).
- **Low-level Skeleton SVG helpers** (`makeSkeletonDataUri`, `SKELETON_WIDTH_TOKENS`) — for composing custom SVG data-URI placeholders.

---

## CRM Analytics (`CrmChart`, `CrmMetricBar`, `useRecordAggregationDataSource`)

```jsx
import { CrmChart, CrmMetricBar } from "hs-uix/experimental";

const dealPipeline = {
  from: { objectType: "deals" },
  dimensions: [{ property: "dealstage" }],
  measures: [
    { name: "total_amount", metric: "SUM", field: { property: "amount" } },
    { name: "deal_count", metric: "COUNT" },
  ],
};

<CrmMetricBar
  title="Pipeline KPIs"
  dependency={dealPipeline}
  metrics={[
    { name: "total_amount", label: "Pipeline", format: "currencyCompact", trend: "previous" },
    { name: "deal_count", label: "Deals", format: "number" },
  ]}
/>

<CrmChart
  title="Pipeline by stage"
  type="bar"
  dependency={dealPipeline}
  container="tile"
/>
```

`CrmChart` supports `type="bar" | "line" | "pie"`, auto-infers x/y/group axes and date field types from `dependency`, passes HubSpot's aggregation `labels` as `propertyLabels`, and shows subtle status indicators when results are truncated or served from cache.

---

## `BulkActionRunner`

A guided, batched workflow for **CRM bulk actions** (`crm-bulk-action` panels and modals, the `crm.bulkActions` extension point), composed from native `@hubspot/ui-extensions` primitives plus `DataTable` and `FormBuilder`.

```
Review ──► Configure (optional) ──► Run ──► Results
Statistics +   renderConfig or      ProgressBar   Statistics + outcome
preview table  FormBuilder fields   + Stop        table + Retry failed
```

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

### Selection detection (host quirk)

Inside `crm-bulk-action` features, HubSpot has been observed reporting `context.location === "crm.record.tab"` instead of `"crm.bulkActions"`. **`BulkActionRunner` never branches on `location`** — it reads `context.crm.objectIds` (and `context.crm.objectTypeId` / `context.crm.selection.total`). Pass `objectIds` / `objectTypeId` explicitly to override.

### Helpers

Also exported for custom flows and tests: `runBulkJob`, `resolveBulkSelection`, `normalizeOutcome`, `normalizeBatchResult`, `summarizeResults`, `mergeResults`, `chunkIds`, `getObjectTypeLabel`, `formatRecordCount`, `defaultBulkRecordLabel`, `BULK_STATUS`.

---

## Low-level Skeleton SVG helpers

- `makeSkeletonDataUri(options)` — returns `{ src, width, height }` for composing placeholders into custom SVGs.
- `SKELETON_WIDTH_TOKENS` — `{ sm: 120, md: 240, lg: 360 }`.

For `<Skeleton>`, `<SkeletonText>`, `<SkeletonBox>`, `<SkeletonCircle>`, and `<SkeletonTable>`, import from `hs-uix/common-components` or `hs-uix`.
