# hs-uix/crm

CRM-backed components and data-source hooks for HubSpot UI Extensions, built on the
stable record hooks in `@hubspot/ui-extensions >= 1.2.0`:

| hs-uix | HubSpot hook |
| --- | --- |
| `useRecordSearchDataSource`, `useRecordSearchOptions`, `CrmDataTable`, `CrmKanban`, `CrmLookupSelect`, `CrmRecordPicker` | `useRecordSearch` |
| `useRecordPropertiesDataSource` | `useRecordProperties` |
| `useCurrentRecordPropertiesDataSource` | `useRecordPropertiesCurrent` (`@hubspot/ui-extensions/crm`) |
| `useRecordAssociationsDataSource`, `CrmAssociationsDataTable` (with `fromObjectType` + `fromRecordId`) | `useRecordAssociations` |
| `useCurrentRecordAssociationsDataSource`, `CrmAssociationsDataTable` (current record) | `useRecordAssociationsCurrent` (`@hubspot/ui-extensions/crm`) |

```js
import { CrmDataTable, CrmRecordPicker, useRecordSearchOptions } from "hs-uix/crm";
```

Every `objectType` / `toObjectType` / `fromObjectType` accepts friendly aliases
(`"contact"`, `"companies"`, `"deal"`, `"tickets"`, …) as well as object type ids
(`"0-3"`) and custom object names. `resolveCrmObjectType` does the mapping.

## Paging: `pageSize` everywhere

`pageSize` always means **records fetched per HubSpot request**, matching
`useRecordSearch` / `useRecordAssociations`.

| Component / hook | `pageSize` default | Rows per table page |
| --- | --- | --- |
| `CrmDataTable` | 100 (CRM search max) | `tablePageSize` (default 10) |
| `CrmAssociationsDataTable` | 50 | `tablePageSize` (default 10) |
| `CrmKanban` | 100 | — (per-column paging stays in `Kanban`) |
| `CrmLookupSelect`, `CrmRecordPicker` | 20 | — |
| `buildRecordSearchConfig`, `useRecordSearchDataSource`, `useRecordSearchOptions`, association hooks | SDK default | — |

## CrmDataTable

```jsx
<CrmDataTable
  objectType="contacts"
  properties={["firstname", "lastname", "email", "lifecyclestage"]}
  autoFilters={["lifecyclestage"]}
  tablePageSize={10}
/>
```

Hybrid querying: one batch of `pageSize` records is fetched and the table searches,
filters, and sorts in memory while the whole result set fits. Once the CRM reports more
matches than are loaded, search / filter / sort are sent to `useRecordSearch` so they
reach the whole dataset (`serverSide` forces this from the start). Table pagination
loads further CRM pages on demand, and a microcopy notice explains when results are
capped.

Custom search syntax: `filterMap(filters, params) => filterGroups`,
`sortMap(sort, params) => sorts`, or `propertyMap` to rename table fields to CRM
properties. A unique `hs_object_id` sort is always appended so cursor paging is stable.

## CrmAssociationsDataTable

```jsx
// On a CRM record card — associations of the current record
<CrmAssociationsDataTable toObjectType="deals" properties={["dealname", "amount"]} />

// Anywhere (App Pages, settings) — associations of a specific record
<CrmAssociationsDataTable
  fromObjectType="company"
  fromRecordId={companyId}
  toObjectType="contacts"
  properties={["email"]}
  pageSize={25}
/>
```

Rows carry `toObjectId`, `associationTypes`, and `associationLabels`.

## CrmKanban

```jsx
<CrmKanban
  objectType="deals"
  properties={["dealname", "amount", "dealstage"]}
  groupBy="dealstage"
  stages={PIPELINE_STAGES} // optional; auto-derived from loaded records otherwise
/>
```

## CrmLookupSelect / CrmRecordPicker

`CrmLookupSelect` is a debounced single (or `multiple`) native select over CRM search.
`CrmRecordPicker` is the association picker: multi-select by default, accepts ids or
record objects as `value`, reports `(ids, records)` from `onChange`, caps at `max`, and
can offer an inline `Create "<term>"` option via `allowCreate={{ onCreate }}`. The
picker's decision logic is exported from `recordPickerCore` (`mergePickerOptions`,
`shouldShowCreateOption`, `normalizeRecordSelection`, …) for reuse and testing.

## Hooks

```js
const contacts = useRecordSearchDataSource(params, options); // { rows, loading, error, totalCount, hasMore, pagination, refetch }
const companies = useRecordSearchOptions({ search }, { objectType: "company", properties: ["name"] }); // + options
const fields = makeCrmSearchSelectField({ name: "company", label: "Company" }, companies); // FormBuilder field
```

Pass memoized `params` / `options` objects: a new object each render rebuilds the
`useRecordSearch` config and resets its request state.

## Migrating from v2

- Import from `hs-uix/crm` (these exports left `hs-uix/utils` and `hs-uix/common-components`).
- `pageLength` → `pageSize`. On `CrmDataTable` / `CrmAssociationsDataTable` the old
  `pageSize` (rows per table page) is now `tablePageSize`.
- `useCrmSearchDataSource` → `useRecordSearchDataSource`, `useCrmSearchOptions` →
  `useRecordSearchOptions`, `buildCrmSearchConfig` → `buildRecordSearchConfig`.
- The pre-1.0 `useCrmSearch` / `useCrmProperties` / `useAssociations` fallbacks are gone;
  `@hubspot/ui-extensions >= 1.2.0` is required.

Live analytics (`useRecordAggregationDataSource`, `CrmChart`, `CrmMetricBar`) are
experimental and ship from `hs-uix/experimental`.
