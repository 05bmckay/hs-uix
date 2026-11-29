# CRM (`hs-uix/crm`)

[![npm version](https://img.shields.io/npm/v/hs-uix)](https://www.npmjs.com/package/hs-uix)
[![npm downloads](https://img.shields.io/npm/dm/hs-uix)](https://www.npmjs.com/package/hs-uix)
[![license](https://img.shields.io/npm/l/hs-uix)](https://github.com/05bmckay/hs-uix/blob/main/LICENSE)

[← All hs-uix components](../../README.md)

Live HubSpot CRM data, wired into hs-uix collections and pickers. Point a component at an
`objectType` and `properties` and you get a working table, board, or record picker. You
don't write data-source code, a paging state machine, or a column config.

![A live CRM contacts table with auto-filters and pagination, above a CRM record picker](https://raw.githubusercontent.com/05bmckay/hs-uix/main/src/crm/assets/showcase-crm.png)

```bash
npm install hs-uix
```

Requires `@hubspot/ui-extensions >= 1.2.0`. Everything here is built on that SDK's stable
record hooks:

| hs-uix | HubSpot hook |
| --- | --- |
| `CrmDataTable`, `CrmKanban`, `CrmLookupSelect`, `CrmRecordPicker`, `useRecordSearchDataSource`, `useRecordSearchOptions` | `useRecordSearch` |
| `useRecordPropertiesDataSource` | `useRecordProperties` |
| `useCurrentRecordPropertiesDataSource` | `useRecordPropertiesCurrent` (`@hubspot/ui-extensions/crm`) |
| `CrmAssociationsDataTable` with `fromObjectType` + `fromRecordId`, `useRecordAssociationsDataSource` | `useRecordAssociations` |
| `CrmAssociationsDataTable` on the current record, `useCurrentRecordAssociationsDataSource` | `useRecordAssociationsCurrent` (`@hubspot/ui-extensions/crm`) |

```js
import {
  CrmDataTable,
  CrmAssociationsDataTable,
  CrmKanban,
  CrmLookupSelect,
  CrmRecordPicker,
  useRecordSearchDataSource,
  useRecordSearchOptions,
} from "hs-uix/crm";
```

Every `objectType`, `toObjectType`, and `fromObjectType` accepts friendly aliases
(`"contact"`, `"companies"`, `"deal"`, `"tickets"`, …), object type ids (`"0-3"`), and
custom object names. `resolveCrmObjectType` does the mapping (`"contact"` → `"0-1"`,
`"company"` → `"0-2"`, `"deal"` → `"0-3"`, `"ticket"` → `"0-5"`).

---

## Contents

- [`pageSize` everywhere](#pagesize-everywhere)
- [Readable column labels](#readable-column-labels)
- [CrmDataTable](#crmdatatable)
- [CrmAssociationsDataTable](#crmassociationsdatatable)
- [CrmKanban](#crmkanban)
- [Shared collection props](#shared-collection-props)
- [CrmLookupSelect](#crmlookupselect)
- [CrmRecordPicker](#crmrecordpicker)
- [Hooks](#hooks)
- [Lower-level helpers](#lower-level-helpers)
- [Migrating from v2](#migrating-from-v2)

---

## `pageSize` everywhere

`pageSize` always means **records fetched per HubSpot request**, matching
`useRecordSearch` and `useRecordAssociations`. The two CRM tables use `tablePageSize` for
rows shown per table page.

| Component / hook | `pageSize` default | Rows per table page |
| --- | --- | --- |
| `CrmDataTable` | `100` (CRM search max) | `tablePageSize` (default `10`) |
| `CrmAssociationsDataTable` | `50` | `tablePageSize` (default `10`) |
| `CrmKanban` | `100` | none (per-column paging stays in `Kanban`) |
| `CrmLookupSelect`, `CrmRecordPicker` | `20` | none |
| `buildRecordSearchConfig`, `useRecordSearchDataSource`, `useRecordSearchOptions`, association hooks | SDK default | none |

## Readable column labels

When you omit `columns`, `CrmDataTable` and `CrmAssociationsDataTable` build one sortable
column per property. Labels use HubSpot's own wording for standard properties:
`firstname` → "First name", `lifecyclestage` → "Lifecycle stage", `dealstage` → "Deal
stage", `hubspot_owner_id` → "Owner", `hs_lastmodifieddate` → "Last modified". Any other
property drops a leading `hs_`, turns underscores into spaces, and title-cases each word.

The same labels name auto-filters (`Any lifecycle stage`) and the stages `CrmKanban`
derives on its own. Pass `columns`, `stageLabels`, or filter `label`s when you need
different wording.

---

## CrmDataTable

A `DataTable` bound to CRM search. It accepts every `DataTable` prop except the ones it
manages (`data`, `loading`, `error`, `columns` is optional, `searchValue`,
`onParamsChange`, `totalCount`, `clientTotalCount`, and the table `pageSize`, which is
`tablePageSize` here).

```jsx
import { CrmDataTable } from "hs-uix/crm";

<CrmDataTable
  objectType="contacts"
  properties={["firstname", "lastname", "email", "lifecyclestage"]}
  autoFilters={["lifecyclestage"]}
  tablePageSize={10}
/>
```

With explicit columns:

```jsx
import { CrmDataTable } from "hs-uix/crm";
import { formatCurrency } from "hs-uix/utils";

<CrmDataTable
  objectType="deal"
  properties={["dealname", "amount", "dealstage", "closedate"]}
  columns={[
    { field: "dealname", label: "Deal", sortable: true },
    { field: "amount", label: "Amount", sortable: true, renderCell: (v) => formatCurrency(v) },
    { field: "dealstage", label: "Stage" },
  ]}
  searchFields={["dealname"]}
  autoFilters={["dealstage"]}
/>
```

**Hybrid querying.** The table fetches one batch of `pageSize` records and searches,
filters, and sorts it in memory while the whole result set fits. Once the CRM reports
more matches than are loaded, search, filter, and sort go to `useRecordSearch` so they
cover the whole dataset. `serverSide` sends them to the CRM from the first render.
Table pagination loads further CRM pages through the native cursor as needed (with
`pageSize={100}` and `tablePageSize={10}`, page 11 fetches the next batch). A microcopy
notice explains when results are capped.

**Custom search syntax.** Use `filterMap(filters, params) => filterGroups`,
`sortMap(sort, params) => sorts`, or `propertyMap` to map table fields to CRM
properties. A built-in translator turns the active column sort into CRM `sorts`, and a
unique `hs_object_id` sort is always appended so cursor paging stays stable.

## CrmAssociationsDataTable

A `DataTable` bound to associated records. Omit `fromObjectType` and `fromRecordId` to
read the current CRM record's associations. Pass both to read any record's.

```jsx
import { CrmAssociationsDataTable } from "hs-uix/crm";

// CRM record card: deals associated with the current record
<CrmAssociationsDataTable toObjectType="deals" properties={["dealname", "amount", "dealstage"]} />

// Anywhere (App Pages, settings): contacts associated with a specific company
<CrmAssociationsDataTable
  fromObjectType="company"
  fromRecordId={companyId}
  toObjectType="contacts"
  properties={["firstname", "lastname", "email"]}
  pageSize={25}
/>
```

Rows carry `toObjectId`, `associationTypes`, and `associationLabels`.

## CrmKanban

The board version of `CrmDataTable`. `groupBy` is required. `stages` is optional: pass
it for real pipeline labels, or let stages derive from the loaded records (labelled via
`stageLabels`). When more CRM results exist, columns show a `Load more` affordance that
fetches the next batch.

```jsx
import { CrmKanban } from "hs-uix/crm";
import { formatCurrency } from "hs-uix/utils";

<CrmKanban
  objectType="deals"
  properties={["dealname", "amount", "dealstage"]}
  groupBy="dealstage"
  stageLabels={{ appointmentscheduled: "Appointment", qualifiedtobuy: "Qualified" }}
  cardFields={[
    { field: "dealname", placement: "title" },
    { field: "amount", placement: "meta", render: (v) => formatCurrency(v) },
  ]}
/>
```

## Shared collection props

| Prop | Type | Default | Applies to | Description |
| --- | --- | --- | --- | --- |
| `objectType` | string | required | `CrmDataTable`, `CrmKanban` | CRM object to search. |
| `toObjectType` | string | required | `CrmAssociationsDataTable` | Associated object type. |
| `fromObjectType` / `fromRecordId` | string / number | current record | `CrmAssociationsDataTable` | Source record. Pass both or neither. |
| `properties` | `string[]` | — | all | CRM properties to fetch. |
| `columns` | `DataTableColumn[]` | inferred | tables | Omit to get one sortable column per property. |
| `pageSize` | number | `100` / `50` / `100` | all | Records fetched per request. |
| `tablePageSize` | number | `10` | tables | Rows per table page. |
| `serverSide` | boolean | `false` | `CrmDataTable`, `CrmKanban` | Query the CRM for search, filter, and sort from the first render. |
| `autoFilters` | `boolean \| string[] \| { fields? }` | — | all | Derive select filters from the loaded values. `true` uses every non-identity property. |
| `autoFilterMaxOptions` | number | `25` | all | Skip auto-filter fields with more distinct values than this. |
| `filters` | `DataTableFilterConfig[]` | — | tables | Your own filters, alongside any auto-filters. |
| `propertyMap` | `Record<string, string>` | — | `CrmDataTable`, `CrmKanban` | Table field → CRM property, used for CRM sorts and filters. |
| `filterMap` / `sortMap` | function | — | `CrmDataTable`, `CrmKanban` | Translate filters and sorts to CRM search config yourself. |
| `searchFields` | `string[]` | — | all | Fields the search box matches. |
| `format` | `CrmFormatOptions` | — | all | Unified 1.2.0 formatting options. |
| `mapRecord` | `(record) => Row` | — | all | Customize how a raw CRM record becomes a row. |
| `groupBy` / `stages` / `stageLabels` | — | — | `CrmKanban` | Board grouping and stage labels. |
| `dataTableProps` / `kanbanProps` | object | — | tables / `CrmKanban` | Passed straight through to the underlying `DataTable` / `Kanban`. |

---

## CrmLookupSelect

A CRM-backed `Select` (or `MultiSelect` with `multiple`) that searches as the user types.
A picked option stays valid after the live results change. `loadingOption` shows during
the debounce window as well as the request, and `noResultsOption` only appears once a
query has settled, so the list never flashes "no results" while someone is typing.

![CrmLookupSelect live search](https://raw.githubusercontent.com/05bmckay/hs-uix/main/src/common-components/assets/crmLookUp.gif)

```jsx
import { CrmLookupSelect } from "hs-uix/crm";

<CrmLookupSelect
  objectType="contact"
  properties={["firstname", "lastname", "email"]}
  label="Primary contact"
  value={contactId}
  onChange={setContactId}
  labelProperty={(r) => `${r.firstname} ${r.lastname}`}
  valueProperty="hs_object_id"
  descriptionProperty="email"
/>
```

It fetches the first `pageSize` matches for each query. For a custom lookup UI that
needs native cursor controls, use `useRecordSearchOptions`, which exposes `pagination`,
`hasMore`, and `refetch`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `objectType` | string | required | CRM object to search. |
| `properties` | `string[]` | — | Properties to fetch and search. |
| `name` / `label` | string | — | Native field name and label. |
| `value` / `onChange` | value(s) / `(value) => void` | — | Controlled selection. |
| `multiple` | boolean | `false` | Render a `MultiSelect`. |
| `labelProperty` / `valueProperty` / `descriptionProperty` | string \| `(row) => unknown` | — | How each option's label, value, and description are derived. |
| `option` | object | — | Full mapping: `{ label, value, description, fallbackLabel, mapOption }`. |
| `selectedOptions` | option(s) | — | Seed options for values that aren't in the current results. |
| `debounce` | number | `300` | Milliseconds to debounce the query. |
| `minSearchLength` | number | `0` | Minimum query length before searching. |
| `pageSize` | number | `20` | Records fetched per query. |
| `loadingOption` / `noResultsOption` | option | — | Placeholder options while loading and after an empty settled query. |
| `query` / `onSearchChange` | string / `(q) => void` | — | Controlled search query. |
| `format` / `row` / `baseConfig` | object | — | Advanced passthroughs to the search config and row normalizer. |
| `selectProps` | object | — | Extra props for the native `Select` / `MultiSelect`. |
| `variant` | `"transparent" \| "input"` | — | Native select variant. |
| `placeholder`, `description`, `tooltip`, `required`, `readOnly`, `error`, `validationMessage` | — | — | Standard native field props. |

---

## CrmRecordPicker

The association picker. `CrmLookupSelect` picks one record. `CrmRecordPicker` picks
many, hands you the records back, and can create one inline. Use it to manage a record's
associations (contacts on a deal, companies on a ticket) or anywhere you need full record
objects, not just ids.

- **Selections never vanish.** A selected record stays an option even after the live
  search page drops it.
- **Ids and records.** `onChange(ids, records)` returns both, so you don't need a second
  fetch. `value` accepts ids, records, or a mix.
- **`max` is enforced.** A pick past the cap is rejected, the existing selection stays,
  and the create option hides.
- **Guarded inline create.** With `allowCreate`, a settled search with no exact label
  match gets a `Create "<term>"` option. Choosing it awaits `onCreate(term)`, selects the
  result, and merges it into the options. Repeat clicks are ignored while the call is
  pending.

```jsx
import { hubspot } from "@hubspot/ui-extensions";
import { CrmRecordPicker } from "hs-uix/crm";

<CrmRecordPicker
  objectType="contact"
  properties={["firstname", "lastname", "email"]}
  label="Associated contacts"
  labelField={(r) => `${r.firstname} ${r.lastname}`}
  descriptionField="email"
  value={contactIds}
  onChange={(ids, records) => {
    setContactIds(ids);
    syncAssociations(records);
  }}
  max={10}
  allowCreate={{
    label: (term) => `Create contact "${term}"`,
    onCreate: async (term) => {
      const created = await hubspot.serverless("createContact", { parameters: { email: term } });
      return created; // a record object or its id
    },
  }}
/>
```

Single mode (`multi={false}`) renders a `Select` and calls `onChange(id, record)` with a
scalar id, or `null` when cleared. Unlike `CrmLookupSelect`, it still supports
`allowCreate`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `objectType` | string | required | CRM object to search. |
| `properties` | `string[]` | — | Properties to fetch. They drive labels and descriptions. |
| `labelField` | string \| `(record) => unknown` | — | Option label: a dotted path or an accessor. Falls back to `name`, `properties.name`, then `fallbackLabel`. |
| `descriptionField` | string \| `(record) => unknown` | — | Option description, omitted when empty. |
| `value` / `defaultValue` | ids and/or records (scalar when `multi={false}`) | — | Controlled / uncontrolled selection. Record objects seed the id → record registry. |
| `onChange` | `(ids, records) => void` | — | Multi mode passes arrays. Single mode passes a scalar id (or `null`) and a record (or `null`). Ids the picker never saw come back as `{ objectId: id }` stubs. |
| `multi` | boolean | `true` | `MultiSelect` or `Select`. |
| `max` | number | — | Selection cap. |
| `allowCreate` | `false \| { label?, onCreate }` | `false` | `onCreate: async (term) => recordOrId`. `label` is a string or `(term) => string`. The default is `Create "<term>"`. |
| `filterMap` | `(filters, params) => filterGroups` | — | Scope the search with full CRM search syntax (for example, one pipeline). |
| `pageSize` | number | `20` | Records fetched per query. |
| `debounce` / `minSearchLength` | number | `300` / `0` | Search tuning. |
| `fallbackLabel` | string | `"Untitled record"` | Label for records whose `labelField` resolves empty. |
| `onSearchChange` | `(query) => void` | — | Observe the search input. |
| `format` / `baseConfig` | object | — | Advanced passthroughs to the search config. |
| `label`, `name`, `placeholder`, `description`, `tooltip`, `required`, `readOnly`, `error`, `validationMessage`, `variant` | — | — | Standard native field props. Any other props are spread through too. |

The picker's pure decision logic is exported for custom pickers and tests:
`mergePickerOptions`, `enforceSelectionMax`, `shouldShowCreateOption`,
`makeCreateOption`, `splitCreateSelection`, `normalizeRecordSelection`,
`recordToPickerOption`, `mapIdsToRecords`, `getRecordId`, `isRecordLike`,
`upsertRecords`, and `CREATE_OPTION_VALUE` (`"__create__"`).

---

## Hooks

Drive your own views with the same data layer.

### Record search

```js
import {
  makeCrmSearchSelectField,
  useRecordSearchDataSource,
  useRecordSearchOptions,
} from "hs-uix/crm";

const params = useMemo(() => ({ search }), [search]);

const contacts = useRecordSearchDataSource(params, {
  objectType: "contacts",
  properties: ["firstname", "email"],
  pageSize: 50,
});
// { data, rows, response, loading, isLoading, isRefetching, error,
//   totalCount, pagination, hasMore, refetch, rowIdField }

const companies = useRecordSearchOptions(params, {
  objectType: "company",
  properties: ["name"],
  label: "name",
});
// ...the same shape, plus `options: { label, value, description? }[]`

const companyField = makeCrmSearchSelectField({ name: "company", label: "Company" }, companies);
// A FormBuilder select field wired to the live options and loading state
```

Pass memoized `params` and `options` objects. A new object on every render rebuilds the
`useRecordSearch` config and resets its request state.

### Record properties and associations

| Hook | Options | Returns |
| --- | --- | --- |
| `useRecordPropertiesDataSource` | `{ objectType, recordId, properties, format? }` | `{ properties, data, response, loading, isLoading, isRefetching, error, refetch }` |
| `useCurrentRecordPropertiesDataSource` | `{ properties, format? }` | same as above |
| `useRecordAssociationsDataSource` | `{ fromObjectType, fromRecordId, toObjectType, properties?, pageSize?, format?, row?, rowIdField?, mapResponse? }` | `{ data, rows, response, pagination, hasMore, loading, isLoading, isRefetching, error, refetch, rowIdField }` |
| `useCurrentRecordAssociationsDataSource` | `{ toObjectType, properties?, pageSize?, format?, row?, rowIdField?, mapResponse? }` | same as above |

## Lower-level helpers

| Export | Purpose |
| --- | --- |
| `buildRecordSearchConfig(params, options)` | Build the `useRecordSearch` config: unified `format`, `pageSize`, mapped filters and sorts, and a deterministic `hs_object_id` sort tiebreaker. |
| `normalizeUnifiedFormat(format)` | Normalize a formatting object into the unified 1.2.0 shape. |
| `resolveCrmObjectType(type)` | Resolve aliases to object type ids. |
| `normalizeCrmSearchRecord` / `normalizeCrmSearchRows` | Flatten `useRecordSearch` results into plain rows. |
| `normalizeCrmAssociationRecord` / `normalizeCrmAssociationRows` | Flatten association results into plain rows. |
| `crmSearchResultToOption(row, options)` | Map one record to a `{ label, value, description? }` option. |
| `makeCrmSearchSelectField` / `makeCrmSearchMultiSelectField` | Turn a FormBuilder field config plus live options into a `select` / `multiselect` field. |

---

## Migrating from v2

- Import from `hs-uix/crm`. These exports left `hs-uix/utils` (tables, Kanban, hooks,
  helpers) and `hs-uix/common-components` (`CrmLookupSelect`, `CrmRecordPicker`,
  `recordPickerCore`).
- `pageLength` is now `pageSize`. On `CrmDataTable` and `CrmAssociationsDataTable`, the
  v2 `pageSize` (rows per table page) is now `tablePageSize`.
- `useCrmSearchDataSource` → `useRecordSearchDataSource`, `useCrmSearchOptions` →
  `useRecordSearchOptions`, `buildCrmSearchConfig` → `buildRecordSearchConfig`.
- The pre-1.0 `useCrmSearch` / `useCrmProperties` / `useAssociations` fallbacks are gone.
  `@hubspot/ui-extensions >= 1.2.0` is required.

See [MIGRATING.md](../../MIGRATING.md#3-crm-pagesize-everywhere) for before/after
snippets.

Live analytics (`useRecordAggregationDataSource`, `CrmChart`, `CrmMetricBar`) are
experimental and ship from [`hs-uix/experimental`](../experimental/README.md).
