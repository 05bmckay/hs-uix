# CRM search demo

[![npm version](https://img.shields.io/npm/v/hs-uix)](https://www.npmjs.com/package/hs-uix)
[![npm downloads](https://img.shields.io/npm/dm/hs-uix)](https://www.npmjs.com/package/hs-uix)
[![license](https://img.shields.io/npm/l/hs-uix)](https://github.com/05bmckay/hs-uix/blob/main/LICENSE)

[← All hs-uix components](../../README.md)

Demo for wiring HubSpot's `useRecordSearch` hook into hs-uix components without making the components CRM-only.

> **Most apps don't need this low-level wiring.** Reach for `CrmDataTable` / `CrmKanban` / `CrmAssociationsDataTable` from `hs-uix/crm` — they point at an `objectType` + `properties`, fetch a batch (`pageSize`), and paginate client-side (`tablePageSize`) by default (opt into `serverSide` for very large datasets). This demo deliberately shows the lower-level `useRecordSearch*` hooks for cases that need full control over the data source.

## Requirements

- `@hubspot/ui-extensions >= 1.2.0`
- `hs-uix >= 3.0.0` installed in your UI extension project
- A HubSpot extension with read access to contacts, companies, and deals

`useRecordSearch` is imported statically from `@hubspot/ui-extensions` (replacing the deprecated `< 1.0` `useCrmSearch` hook) and uses `pageSize` instead of `pageLength`.

## What this tests

`CrmSearchDemo.jsx` has three slices:

1. **DataTable** — server-side search/filter/sort powered by `useRecordSearchDataSource`.
2. **Kanban** — CRM deal rows normalized from `useRecordSearch` and rendered in stages.
3. **FormBuilder** — a text input drives `useRecordSearchOptions`, which feeds a select field via `makeCrmSearchSelectField`.

## Adapter approach

The demo keeps search support balanced:

- hs-uix components stay generic and keep their existing controlled props (`data`, `loading`, `error`, `searchValue`, `filterValues`, `onParamsChange`).
- `hs-uix/crm` provides CRM-specific adapters and hooks as optional helpers.
- Consumers can use the helpers for common CRM searches or replace `filterMap`, `sortMap`, `mapRecord`, and `mapOption` for custom object/property mappings.

## Usage sketch

Copy `CrmSearchDemo.jsx` into a HubSpot UI extension project, or import the same patterns into an existing extension:

```jsx
import { DataTable } from "hs-uix/datatable";
import { useRecordSearchDataSource } from "hs-uix/crm";

const [params, setParams] = useState({ search: "", filters: {}, sort: {}, page: 1 });
const contacts = useRecordSearchDataSource(params, {
  objectType: "contact",
  properties: ["firstname", "lastname", "email"],
  pageSize: 10,
  row: {
    mapRecord: (record) => ({ objectId: record.objectId, ...record.properties }),
  },
});

<DataTable
  serverSide
  data={contacts.data}
  loading={contacts.loading}
  error={contacts.error}
  totalCount={contacts.totalCount}
  columns={columns}
  searchFields={["firstname", "lastname", "email"]}
  searchValue={params.search}
  onParamsChange={(next) => setParams((prev) => ({ ...prev, ...next }))}
/>;
```
