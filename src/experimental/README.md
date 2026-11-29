# experimental (`hs-uix/experimental`)

[![npm version](https://img.shields.io/npm/v/hs-uix)](https://www.npmjs.com/package/hs-uix)
[![npm downloads](https://img.shields.io/npm/dm/hs-uix)](https://www.npmjs.com/package/hs-uix)
[![license](https://img.shields.io/npm/l/hs-uix)](https://github.com/05bmckay/hs-uix/blob/main/LICENSE)

[← All hs-uix components](../../README.md)

The next wave of hs-uix, staged for real-world feedback. These APIs build on the newest capabilities in `@hubspot/ui-extensions` 1.2.0 (`useRecordAggregation`, `PieChart`, and the `crm.bulkActions` extension point). They can change in a minor release, and the root `hs-uix` barrel doesn't re-export them.

![BulkActionRunner on its Review step: a step indicator, a preview table of five selected deals, and a Continue button](https://raw.githubusercontent.com/05bmckay/hs-uix/main/src/experimental/assets/showcase-experimental.png)

Currently here:

- **CRM Analytics (`CrmChart`, `CrmMetricBar`, `useRecordAggregationDataSource`)** — server-aggregated HubSpot charts (`BarChart`, `LineChart`, `PieChart`) and KPI `Statistics` bars powered by `useRecordAggregation`, or pre-aggregated client `rows` (great for Free/Starter portals).
- **`BulkActionRunner`** (+ `bulkRunner` pure helpers) — guided multi-step workflow for `crm-bulk-action` panels/modals (`Review → Configure → Run → Results` with batched progress and failure retry).
- **`ExpandableSection`** — height-clamped container built on HubSpot's experimental `ExpandableText`, letting you clamp arbitrary JSX cards, feed bodies, or chat threads to `maxHeight` with a native Show more / Show less toggle.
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

Shared props (`CrmChart` and `CrmMetricBar`): `dependency` (required unless `rows` is supplied), `rows` (pre-aggregated rows — bypasses `useRecordAggregation`), `labels`, `loading`, `error`, `format`, `title`, `description`, `container` (`"tile" | "none" | boolean`, default `"none"`), `tileProps`, `loadingLabel`, `errorTitle`, `showStatus` (default `true`), and `statusLabels`.

| `CrmChart` prop | Notes |
| --- | --- |
| `type` | `"bar" \| "line" \| "pie"` |
| `x` / `y` / `group` | Field name or `{ field, label?, fieldType?, format? }`. Inferred from `dependency` when omitted. `group={false}` disables grouping. |
| `stacking`, `colors`, `colorList`, `showLegend`, `showTooltips`, `showDataLabels` | Passed to the native chart. `showDataLabels` defaults to `false` on `type="pie"` to prevent left-edge SVG label clipping alongside the legend. |
| `useLabels` / `emptyValueLabel` | Use HubSpot's aggregation labels for dimension values. |
| `mapRows` | `(rows, dataSource) => rows` to reshape results before charting. |
| `emptyTitle` / `emptyMessage` / `emptyImageName` | Empty state. |
| `chartProps` | Extra props for the native chart. |

| `CrmMetricBar` prop | Notes |
| --- | --- |
| `metrics` | `Array<string \| { name, label?, format?, currency?, precision?, trend?, invertTrend? }>`. Defaults to every measure. `format` is `"number" \| "currency" \| "currencyCompact" \| "percentage"` or a function. `trend: "previous"` compares against the previous row. |
| `rowIndex` | Row to read. Default `0`; negative values count from the end. |
| `emptyValue` | Shown for missing values. Default `"—"`. |
| `locale` / `currency` | Number formatting. |

`useRecordAggregationDataSource(dependency, options)` is the hook underneath both components. Helpers exported for custom views: `resolveAggregationDependency`, `getAggregationRowKeys`, `formatAggregationDataAge`, `formatMetricValue`, and `resolveMetricTrend`.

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

### Props

`runBatch` and `runItem` are mutually exclusive. Defaults are from `BulkActionRunner.jsx`.

| Prop | Default | Notes |
| --- | --- | --- |
| `context` / `actions` | — | Pass the extension's `context` and `actions`. The selection is read from `context.crm`. |
| `objectIds` / `objectTypeId` | from `context` | Override the detected selection. |
| `recordLabel` | from object type | `{ singular, plural }`. |
| `maxRecords` | `100` | Selection cap. |
| `title` / `description` / `showSteps` | — / — / `true` | Header and step indicator. |
| `records` / `rowIdField` / `previewColumns` / `previewPageSize` | — / `"id"` / — / `5` | Review-step preview table (a `DataTable`). |
| `previewLoading` / `previewError` / `showPreview` | `false` / — / `true` | Preview states. |
| `getRecordLabel(id, record)` | `defaultBulkRecordLabel` | Row label in results. |
| `fields` / `renderConfig(ctx)` | — | Configure step: `FormBuilder` fields, or your own UI with `{ config, setConfig, ids, getRecord, objectTypeId }`. |
| `defaultConfig` / `validateConfig(config)` | — | Initial config and validation (`true`, or an error string). |
| `confirmMessage` | — | `ReactNode` or `(count, label) => ReactNode`, shown before running. |
| `runBatch(ids, ctx)` / `batchSize` | — / `10` | Batch mode. `ctx` is `{ config, objectTypeId, getRecord, signal, batchIndex }`. |
| `runItem(id, ctx)` | — | Item mode. Return `true`, `false`, `"succeeded"`, `"failed"`, `"skipped"`, or `{ status, message, error }`. |
| `concurrency` / `continueOnError` / `notifyOnComplete` | `1` / `true` / `true` | Execution. `notifyOnComplete` raises a HubSpot alert via `actions.addAlert`. |
| `onStart` / `onComplete(summary, results)` / `onClose` | — | Lifecycle. `summary` is `{ total, processed, succeeded, failed, skipped }`. |
| `labels` | English | Every visible string. |

### Selection detection (host quirk)

Inside `crm-bulk-action` features, HubSpot has been observed reporting `context.location === "crm.record.tab"` instead of `"crm.bulkActions"`. **`BulkActionRunner` never branches on `location`** — it reads `context.crm.objectIds` (and `context.crm.objectTypeId` / `context.crm.selection.total`). Pass `objectIds` / `objectTypeId` explicitly to override.

### Helpers

Also exported for custom flows and tests: `runBulkJob`, `resolveBulkSelection`, `normalizeOutcome`, `normalizeBatchResult`, `summarizeResults`, `mergeResults`, `chunkIds`, `getObjectTypeLabel`, `formatRecordCount`, `defaultBulkRecordLabel`, `BULK_STATUS`.

---

## `ExpandableSection`

Clamps arbitrary JSX content (long notes, feed items, card stacks) to a pixel `maxHeight` with HubSpot's native Show more / Show less toggle (`ExpandableText` from `@hubspot/ui-extensions/experimental`).

```jsx
import { ExpandableSection } from "hs-uix/experimental";

<ExpandableSection
  title="Recent messages"
  maxHeight={240}
  expandLabel="Show full thread"
  collapseLabel="Collapse thread"
  container="tile"
  tileProps={{ compact: true }}
>
  {messages.map((m) => <MessageTile key={m.id} message={m} />)}
</ExpandableSection>
```

| Prop | Default | Notes |
| --- | --- | --- |
| `maxHeight` | `200` | Collapsed height cap in pixels. |
| `expandLabel` / `collapseLabel` | `"Show more"` / `"Show less"` | Toggle button labels. |
| `expanded` | — | Optional controlled expanded state. |
| `title` / `description` | — | Optional heading and microcopy rendered above the clamped content. |
| `container` / `tileProps` | `"none"` / — | Pass `container="tile"` (or `true`) to wrap in a native `Tile`. |

---

## Low-level Skeleton SVG helpers

- `makeSkeletonDataUri(options)` — returns `{ src, width, height }` for composing placeholders into custom SVGs.
- `SKELETON_WIDTH_TOKENS` — `{ sm: 120, md: 240, lg: 360 }`.

For `<Skeleton>`, `<SkeletonText>`, `<SkeletonBox>`, `<SkeletonCircle>`, and `<SkeletonTable>`, import from `hs-uix/common-components` or `hs-uix`.

---

## Graduated in v3.0

These used to live here. Update the imports:

| v2 (`hs-uix/experimental`) | v3 |
| --- | --- |
| `Wizard`, `OnboardingChecklist` | [`hs-uix/wizard`](../wizard/README.md) |
| `ExperimentalDataTable` (row expansion) | `DataTable` from [`hs-uix/datatable`](../datatable/README.md) |
| `Skeleton`, `SkeletonText`, `SkeletonBox`, `SkeletonCircle`, `SkeletonTable` | [`hs-uix/common-components`](../common-components/README.md) |

See [MIGRATING.md](../../MIGRATING.md).
