# Migrating from hs-uix v2 to v3

v3 is a clean break from the pre-1.0 HubSpot SDK. Most apps finish the migration in
three passes:

1. Raise the platform floor.
2. Fix imports that moved to a new subpath.
3. Rename or delete the handful of removed props and aliases below.

Every removed API in this guide fails loudly in TypeScript (the `.d.ts` files no longer
declare it). In plain JavaScript, search for the identifiers in each heading.

- [1. Platform floor](#1-platform-floor)
- [2. Subpath moves](#2-subpath-moves)
- [3. CRM: `pageSize` everywhere](#3-crm-pagesize-everywhere)
- [4. CRM: removed hook aliases](#4-crm-removed-hook-aliases)
- [5. FormBuilder](#5-formbuilder)
- [6. DataTable](#6-datatable)
- [7. Kanban selection bar](#7-kanban-selection-bar)
- [8. Calendar and `hs-uix/safe`](#8-calendar-and-hs-uixsafe)
- [9. Feed](#9-feed)
- [10. Wizard and OnboardingChecklist](#10-wizard-and-onboardingchecklist)
- [11. Skeleton](#11-skeleton)
- [Checklist](#checklist)

---

## 1. Platform floor

| | v2 | v3 |
| --- | --- | --- |
| `@hubspot/ui-extensions` | `>= 0.14.0` | **`>= 1.2.0`** |
| `react` | `>= 18.0.0` | `>= 18.0.0` |
| Node (`engines`) | not set | **`>= 20`** |

```bash
npm install hs-uix@^3 @hubspot/ui-extensions@^1.2.0
```

v3 imports `@hubspot/ui-extensions` and `@hubspot/ui-extensions/crm` statically. The
runtime feature detection that kept v2 working on older SDKs is gone, including:

- `useCrmSearch`, `useCrmProperties`, and `useAssociations` fallbacks (v3 uses
  `useRecordSearch`, `useRecordProperties*`, and `useRecordAssociations*`)
- the legacy `{ propertiesToFormat, formattingOptions }` CRM format shape (pass the
  unified `format` object; `normalizeUnifiedFormat` shows the accepted shape)
- `SideNav`, `FileUpload`, and `FileViewer` presence checks

If your extension still runs on an SDK older than 1.2.0, stay on `hs-uix@2`.

---

## 2. Subpath moves

v3 ships 14 entry points. New subpaths: `hs-uix/crm`, `hs-uix/wizard`, `hs-uix/pages`.

| Export | v2 import | v3 import |
| --- | --- | --- |
| `CrmDataTable`, `CrmAssociationsDataTable`, `CrmKanban` | `hs-uix/utils` | `hs-uix/crm` |
| `useRecordSearchDataSource`, `useRecordSearchOptions`, `buildRecordSearchConfig`, `normalizeUnifiedFormat`, `resolveCrmObjectType` | `hs-uix/utils` | `hs-uix/crm` |
| `useRecordPropertiesDataSource`, `useCurrentRecordPropertiesDataSource`, `useRecordAssociationsDataSource`, `useCurrentRecordAssociationsDataSource` | `hs-uix/utils` | `hs-uix/crm` |
| `normalizeCrmSearchRecord` / `Rows`, `normalizeCrmAssociationRecord` / `Rows`, `crmSearchResultToOption`, `makeCrmSearchSelectField`, `makeCrmSearchMultiSelectField` | `hs-uix/utils` | `hs-uix/crm` |
| `CrmLookupSelect`, `CrmRecordPicker` | `hs-uix/common-components` | `hs-uix/crm` |
| `recordPickerCore` helpers (`mergePickerOptions`, `shouldShowCreateOption`, `normalizeRecordSelection`, `CREATE_OPTION_VALUE`, …) | `hs-uix/common-components` | `hs-uix/crm` |
| `Wizard`, `OnboardingChecklist` | `hs-uix/experimental` | `hs-uix/wizard` (or `hs-uix`) |
| `Skeleton`, `SkeletonText`, `SkeletonBox`, `SkeletonCircle`, `SkeletonTable` | `hs-uix/experimental` | `hs-uix/common-components` (or `hs-uix`) |
| `DataTable` with row expansion | `hs-uix/experimental` (`ExperimentalDataTable`) | `hs-uix/datatable` (`DataTable`) |
| `makeSkeletonDataUri`, `SKELETON_WIDTH_TOKENS` | `hs-uix/experimental` | `hs-uix/experimental` (unchanged) |

```diff
- import { CrmDataTable, CrmKanban, useRecordSearchOptions } from "hs-uix/utils";
- import { CrmRecordPicker } from "hs-uix/common-components";
- import { Wizard, OnboardingChecklist, Skeleton } from "hs-uix/experimental";
+ import { CrmDataTable, CrmKanban, CrmRecordPicker, useRecordSearchOptions } from "hs-uix/crm";
+ import { Wizard, OnboardingChecklist } from "hs-uix/wizard";
+ import { Skeleton } from "hs-uix/common-components";
```

`hs-uix/utils` now contains pure, non-JSX helpers only: formatters, options,
`hubspotValues`, `collections`, `tagVariants`, `viewAdapters` (including
`deriveCardFieldsFromColumns`), `query`, and `applyPatches`. Those imports keep working.

The root `hs-uix` barrel re-exports every stable subpath, now including `hs-uix/crm`,
`hs-uix/wizard`, `hs-uix/pages`, and the Skeleton family. It does **not** re-export
`hs-uix/experimental`.

---

## 3. CRM: `pageSize` everywhere

`pageSize` now always means **records fetched per HubSpot request**, matching
`useRecordSearch` and `useRecordAssociations` in SDK 1.2.0. `pageLength` is gone from
every CRM component, hook, and config builder.

On the two CRM tables, the v2 `pageSize` (rows per table page) is now `tablePageSize`,
so swap both props:

```diff
  <CrmDataTable
    objectType="contacts"
    properties={["firstname", "lastname", "email"]}
-   pageLength={100}
-   pageSize={10}
+   pageSize={100}
+   tablePageSize={10}
  />
```

Everywhere else, rename `pageLength` to `pageSize`:

```diff
- <CrmKanban objectType="deals" groupBy="dealstage" pageLength={100} />
+ <CrmKanban objectType="deals" groupBy="dealstage" pageSize={100} />

- <CrmRecordPicker objectType="companies" pageLength={20} />
+ <CrmRecordPicker objectType="companies" pageSize={20} />

- useRecordSearchOptions(params, { objectType: "company", pageLength: 25 });
+ useRecordSearchOptions(params, { objectType: "company", pageSize: 25 });
```

| Component / hook | `pageSize` default | Rows per table page |
| --- | --- | --- |
| `CrmDataTable` | `100` | `tablePageSize` (default `10`) |
| `CrmAssociationsDataTable` | `50` | `tablePageSize` (default `10`) |
| `CrmKanban` | `100` | — |
| `CrmLookupSelect`, `CrmRecordPicker` | `20` | — |

---

## 4. CRM: removed hook aliases

The v2 compatibility aliases are deleted. The canonical names were already available in
v2.4, so this is a rename:

```diff
- import { useCrmSearchDataSource, useCrmSearchOptions, buildCrmSearchConfig } from "hs-uix/utils";
+ import { useRecordSearchDataSource, useRecordSearchOptions, buildRecordSearchConfig } from "hs-uix/crm";
```

| Removed | Use |
| --- | --- |
| `useCrmSearchDataSource` | `useRecordSearchDataSource` |
| `useCrmSearchOptions` | `useRecordSearchOptions` |
| `buildCrmSearchConfig` | `buildRecordSearchConfig` |

---

## 5. FormBuilder

### `allValues` → `values`

Every callback that received `allValues` now receives `values`. Positional callbacks
keep the same position; only the name changed. Object-argument callbacks no longer
include an `allValues` key.

```diff
  const fields = [
    {
      name: "endDate",
      type: "date",
      label: "End date",
-     validate: (value, allValues) => value > allValues.startDate || "Must be after start",
+     validate: (value, values) => value > values.startDate || "Must be after start",
-     render: ({ value, onChange, allValues }) => <Preview start={allValues.startDate} end={value} />,
+     render: ({ value, onChange, values }) => <Preview start={values.startDate} end={value} />,
    },
  ];
```

The same applies to `FieldTypePlugin.render({ values })`, field-level
`onFieldChange(value, values, helpers)`, and form-level `onFieldChange(name, value, values)`.

### Checkbox and toggle sizing: `variant` → `size`

`variant` only configures the native `Select` now. `checkbox`, `checkboxGroup`, and
`radioGroup` fields size with `size`:

```diff
- { name: "optIn", type: "checkbox", label: "Email me", variant: "small" }
+ { name: "optIn", type: "checkbox", label: "Email me", size: "small" }
```

`size` accepts `"xs" | "extra-small" | "sm" | "small" | "md" | "medium"`.

### Option `readonly` → `readOnly`

```diff
  options: [
-   { label: "Admin", value: "admin", readonly: true },
+   { label: "Admin", value: "admin", readOnly: true },
  ]
```

---

## 6. DataTable

### Row expansion is stable

Row expansion moved out of `hs-uix/experimental`. The props are unchanged:
`renderExpandedRow`, `expandedRowIds`, `defaultExpandedRowIds`, `onExpandedRowsChange`,
`expandOn` (`"icon" | "row" | "both"`, default `"icon"`), and `expandSingle`.

```diff
- import { ExperimentalDataTable } from "hs-uix/experimental";
+ import { DataTable } from "hs-uix/datatable";

- <ExperimentalDataTable data={rows} columns={columns} renderExpandedRow={renderDetail} />
+ <DataTable data={rows} columns={columns} renderExpandedRow={renderDetail} />
```

### `editProps.currencyCode` → `editProps.currency`

```diff
- { field: "amount", editable: true, editType: "currency", editProps: { currencyCode: "EUR" } }
+ { field: "amount", editable: true, editType: "currency", editProps: { currency: "EUR" } }
```

`currency` defaults to `"USD"`.

### `rowActions` without `variant` render as Links

A row action with no `variant` now renders as a quiet native `<Link>`, matching
HubSpot's own record tables. Actions with a `variant` still render as extra-small
`<Button>`s. To keep the v2 look, set the variant v2 used implicitly:

```diff
  rowActions={[
-   { label: "Edit", onClick: editRow },
+   { label: "Edit", onClick: editRow, variant: "transparent" },
  ]}
```

### Compact selection bar

The default selection bar is now a single-line native `<Tile compact>`:
`"3 selected"`, then a `Select all N` link, then your `selectionActions` aligned right,
then a `Close` icon that clears the selection.

- The v2 **Deselect all** button is gone. `labels.deselectAll` is now the Close icon's
  screen-reader text.
- Default copy changed. `labels.selected` defaults to `"{count} selected"`, or
  `"{count} {recordLabel} selected"` when `recordLabel` is set. `labels.selectAll`
  defaults to `"Select all {count}"`. Pass your own `labels` to keep the v2 strings.
- To render a different bar, use `renderSelectionBar`.

---

## 7. Kanban selection bar

Kanban's bulk-selection bar matches the DataTable bar: compact `<Tile>`, `Select all N`
link, right-aligned actions, and a `Close` icon in place of the **Deselect all** button.
`labels.selectAll` now defaults to `` (count) => `Select all ${count}` `` instead of
`` `Select all ${count} ${label}` ``. Override `labels.selectAll` to keep the old copy.

---

## 8. Calendar and `hs-uix/safe`

### `overlayMode="popover"` is removed

Valid values are `"modal"` (default), `"panel"`, and `"none"`. v2 already drew
`"popover"` as a Modal, so this is a rename with no visual change:

```diff
- <Calendar events={events} overlayMode="popover" />
+ <Calendar events={events} />            {/* "modal" is the default */}
```

### `SafePopover` is deleted

v2 always rendered `SafePopover` as a native Modal. Use `Modal` from
`@hubspot/ui-extensions` directly. `fallbackTitle` becomes `title` and `fallbackWidth`
becomes `width`:

```diff
- import { SafePopover } from "hs-uix/safe";
+ import { Modal, ModalBody } from "@hubspot/ui-extensions";

  <Button
    overlay={
-     <SafePopover id="details" fallbackTitle="Details">{body}</SafePopover>
+     <Modal id="details" title="Details" width="small">
+       <ModalBody>{body}</ModalBody>
+     </Modal>
    }
  >
    View details
  </Button>
```

---

## 9. Feed

An unselected `select` filter now uses `""`, the same sentinel as DataTable, Kanban,
Calendar, and the `hs-uix/utils` query helpers. v2 used `"all"`.

```diff
  // Controlled filters
- const [filterValues, setFilterValues] = useState({ type: "all" });
+ const [filterValues, setFilterValues] = useState({ type: "" });

  // Checks in your own code
- const isFiltered = filterValues.type !== "all";
+ const isFiltered = filterValues.type !== "";
```

Tabs are unaffected. `defaultTab` still defaults to `"all"`, the All items tab.

---

## 10. Wizard and OnboardingChecklist

### New import path

```diff
- import { Wizard, OnboardingChecklist } from "hs-uix/experimental";
+ import { Wizard, OnboardingChecklist } from "hs-uix/wizard";
```

### `navVariant` is removed

Vertical `Wizard` navigation always renders HubSpot's native `SideNav` / `SideNavItem`.
The legacy Link list is gone. Delete `navVariant` and keep `sideNavProps` for native
`SideNav` props.

```diff
- <Wizard orientation="vertical" navVariant="list" steps={steps} />
+ <Wizard orientation="vertical" steps={steps} />
```

### New: interactive checklist items

`OnboardingChecklist` stays read-only by default. Pass `onToggle` to render native
`<Checkbox>` items that users can tick. Pass `item.onToggle` to override the handler
for one item.

```jsx
<OnboardingChecklist
  title="Get set up"
  items={items}
  onToggle={(item, nextDone) =>
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, done: nextDone } : i)))
  }
/>
```

`wizardState` helpers (`normalizeWizardSteps`, `isStepReachable`, `getChecklistProgress`,
…) are now public exports of `hs-uix/wizard`.

---

## 11. Skeleton

Import from `hs-uix/common-components` (or `hs-uix`). Skeleton props are now an explicit
interface: sizing props (`width`, `height`, `lines`, `lastLineWidth`, `gap`, `radius`,
`columns`, `columnGap`, `fill`) plus `alt`, `href`, `onClick`, and `testId`. Arbitrary
extra props no longer type-check.

```diff
- import { Skeleton, SkeletonText } from "hs-uix/experimental";
+ import { Skeleton, SkeletonText } from "hs-uix/common-components";
```

---

## Checklist

```bash
# Imports and aliases that moved or were removed
grep -rnE "hs-uix/experimental|CrmDataTable|CrmKanban|CrmAssociationsDataTable|CrmLookupSelect|CrmRecordPicker|useRecord[A-Za-z]+DataSource|useRecordSearchOptions" src/
grep -rnE "useCrmSearchDataSource|useCrmSearchOptions|buildCrmSearchConfig|ExperimentalDataTable|SafePopover" src/

# Renamed props
grep -rnE "pageLength|allValues|currencyCode|navVariant|overlayMode=\"popover\"|readonly:" src/
```

- [ ] `@hubspot/ui-extensions >= 1.2.0`, Node `>= 20`
- [ ] CRM components and hooks import from `hs-uix/crm`
- [ ] `Wizard` / `OnboardingChecklist` import from `hs-uix/wizard`; `Skeleton*` from `hs-uix/common-components`
- [ ] `pageLength` → `pageSize`; CRM table rows per page → `tablePageSize`
- [ ] `useCrmSearch*` / `buildCrmSearchConfig` → `useRecordSearch*` / `buildRecordSearchConfig`
- [ ] FormBuilder: `allValues` → `values`, checkbox `variant` → `size`, option `readonly` → `readOnly`
- [ ] DataTable: `ExperimentalDataTable` → `DataTable`, `currencyCode` → `currency`, check `rowActions` variants and selection-bar labels
- [ ] Calendar: drop `overlayMode="popover"`; replace `SafePopover` with `Modal`
- [ ] Feed: empty select filter value `"all"` → `""`
- [ ] Wizard: drop `navVariant`

See [CHANGELOG.md](./CHANGELOG.md) for everything that's new in v3.
