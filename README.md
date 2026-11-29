# hs-uix

[![npm version](https://img.shields.io/npm/v/hs-uix)](https://www.npmjs.com/package/hs-uix)
[![npm downloads](https://img.shields.io/npm/dm/hs-uix)](https://www.npmjs.com/package/hs-uix)
[![license](https://img.shields.io/npm/l/hs-uix)](./LICENSE)

**Native React components for every HubSpot UI Extensions surface.**

HubSpot gives you primitives: `Table`, `Select`, `Tile`, `SideNav`. Real extensions need
search, filters, pagination, validation, CRM data, save bars, empty states, and bulk
workflows on top of them, and every team ends up writing that layer again. hs-uix is
that layer, built once from the same primitives. Every pixel is a native
`@hubspot/ui-extensions` component, with no custom HTML or CSS.

v3 covers the whole platform: CRM cards and record tabs, App Pages, App Home, App
Settings, and CRM bulk actions.

![DataTable, Kanban, FormBuilder, MasterDetailPage, SettingsPage, Wizard, OnboardingChecklist, and Calendar running inside HubSpot](https://raw.githubusercontent.com/05bmckay/hs-uix/main/docs/assets/hs-uix-gallery.png)

## Install

```bash
npm install hs-uix
```

| Requirement | Version |
| --- | --- |
| `@hubspot/ui-extensions` | `>= 1.2.0` (peer) |
| `react` | `>= 18.0.0` (peer) |
| Node | `>= 20` |

Upgrading from v2? Start with **[MIGRATING.md](./MIGRATING.md)**.

## A live CRM table in one component

This record tab lists the current company's deals, straight from the CRM. Users get
search, a stage filter, sorting, pagination, row selection with bulk actions, and loading
and empty states:

```jsx
import { hubspot } from "@hubspot/ui-extensions";
import { CrmAssociationsDataTable } from "hs-uix/crm";

hubspot.extend(() => (
  <CrmAssociationsDataTable
    toObjectType="deals"
    properties={["dealname", "dealstage", "amount", "closedate"]}
    autoFilters={["dealstage"]}
    selectable
    selectionActions={[{ label: "Export", onClick: (ids) => exportDeals(ids) }]}
    rowActions={[{ label: "Preview", onClick: (deal) => openPreview(deal) }]}
  />
));
```

You don't write `useRecordAssociationsCurrent`, a column config, a filter-options query,
or a paging state machine. Column labels come from the property names (`dealstage`
becomes "Deal stage"). When you need control, the full `DataTable` API (`columns`,
`renderCell`, `groupBy`, inline editing, row expansion) is still available on the same
component.

## An App Settings page with a real save bar

```jsx
import { FormBuilder } from "hs-uix/form";
import { SettingsPage, useSettingsForm } from "hs-uix/pages";

const FIELDS = [
  { name: "syncEnabled", label: "Sync contacts", type: "toggle" },
  { name: "interval", label: "Sync interval", type: "select", options: INTERVALS },
  { name: "webhookUrl", label: "Webhook URL", type: "text", pattern: /^https:\/\// },
];

export const Settings = ({ saved, persist }) => {
  const settings = useSettingsForm({ onSave: (values) => persist(values) });

  return (
    <SettingsPage title="Sync settings" {...settings.settingsProps}>
      <FormBuilder fields={FIELDS} initialValues={saved} {...settings.formProps} />
    </SettingsPage>
  );
};
```

As fields change, the save bar shows "2 unsaved changes". **Save** validates, waits on
your promise, and shows a success or error Alert. **Cancel** restores the last saved
values.

## Gallery

Each image links to that subpath's guide.

| DataTable | Kanban |
| --- | --- |
| [![DataTable with a compact selection bar, row actions, and an expanded detail row](https://raw.githubusercontent.com/05bmckay/hs-uix/main/src/datatable/assets/showcase-table.png)](./src/datatable/README.md) | [![Kanban deal board with stage metrics and card actions](https://raw.githubusercontent.com/05bmckay/hs-uix/main/src/kanban/assets/showcase-kanban.png)](./src/kanban/README.md) |
| **FormBuilder** | **Pages** |
| [![Sectioned FormBuilder with validation, file upload, and toggles](https://raw.githubusercontent.com/05bmckay/hs-uix/main/src/form/assets/showcase-form.png)](./src/form/README.md) | [![MasterDetailPage with SideNav records and a SettingsPage save bar](https://raw.githubusercontent.com/05bmckay/hs-uix/main/src/pages/assets/showcase-pages.png)](./src/pages/README.md) |
| **CRM** | **Wizard + OnboardingChecklist** |
| [![Live CRM contacts table and CRM record picker](https://raw.githubusercontent.com/05bmckay/hs-uix/main/src/crm/assets/showcase-crm.png)](./src/crm/README.md) | [![Vertical SideNav Wizard and interactive launch checklist](https://raw.githubusercontent.com/05bmckay/hs-uix/main/src/wizard/assets/showcase-wizard-checklist.png)](./src/wizard/README.md) |
| **Calendar** | **Feed** |
| [![Month Calendar with searchable CRM events](https://raw.githubusercontent.com/05bmckay/hs-uix/main/src/calendar/assets/showcase-calendar.png)](./src/calendar/README.md) | [![Searchable CRM activity Feed with type tabs](https://raw.githubusercontent.com/05bmckay/hs-uix/main/src/feed/assets/showcase-feed.png)](./src/feed/README.md) |
| **FilterBuilder** | **Common components** |
| [![Nested AND / OR FilterBuilder](https://raw.githubusercontent.com/05bmckay/hs-uix/main/src/filter/assets/showcase-filter-builder.png)](./src/filter/README.md) | [![Deal summary composed from SectionHeader, tags, AvatarStack, and KeyValueList](https://raw.githubusercontent.com/05bmckay/hs-uix/main/src/common-components/assets/showcase-overview.png)](./src/common-components/README.md) |
| **Safe wrappers** | **Experimental** |
| [![Safe wrappers repairing invalid icon and EmptyState props](https://raw.githubusercontent.com/05bmckay/hs-uix/main/src/safe/assets/showcase-safe-wrappers.png)](./src/safe/README.md) | [![BulkActionRunner reviewing selected deals before a bulk update](https://raw.githubusercontent.com/05bmckay/hs-uix/main/src/experimental/assets/showcase-experimental.png)](./src/experimental/README.md) |

## Every surface, one library

| HubSpot surface | Reach for |
| --- | --- |
| **CRM cards and record tabs** | `CrmDataTable`, `CrmAssociationsDataTable`, `CrmKanban`, `CrmRecordPicker`, `DataTable`, `FormBuilder`, `Feed`, `KeyValueList` |
| **App Pages** | `MasterDetailPage` (native `PageTitle`, breadcrumbs, header actions, `SideNav`), `DataTable`, `Kanban`, `Calendar` |
| **App Home** | `OnboardingChecklist`, `Wizard`, `MasterDetailPage`, `CrmMetricBar` (experimental) |
| **App Settings** | `SettingsPage` + `useSettingsForm` + `FormBuilder` |
| **CRM bulk actions** | `BulkActionRunner` (experimental): Review → Configure → Run → Results |

## Subpaths

Import what you use. Each subpath ships ESM and CJS builds with hand-written type
declarations.

| Import | What's inside | Guide |
| --- | --- | --- |
| `hs-uix` | Root barrel: every stable subpath below except `hs-uix/experimental` | — |
| `hs-uix/datatable` | `DataTable`: search, filters, sort, pagination, grouping, inline editing, selection, row actions, row expansion | [DataTable](./src/datatable/README.md) |
| `hs-uix/form` | `FormBuilder`, `useFormPrefill`, `fieldsFromHubSpotProperties` | [FormBuilder](./src/form/README.md) |
| `hs-uix/kanban` | `Kanban`, `KanbanCardActions`, swimlane and WIP helpers | [Kanban](./src/kanban/README.md) |
| `hs-uix/feed` | `Feed`, `DEFAULT_FEED_TYPE_PRESETS`, live-buffer helpers | [Feed](./src/feed/README.md) |
| `hs-uix/calendar` | `Calendar`: month, week, day, agenda, and resource views | [Calendar](./src/calendar/README.md) |
| `hs-uix/filter` | `FilterBuilder`, filter-tree helpers, `toCrmSearchFilterGroups` | [FilterBuilder](./src/filter/README.md) |
| `hs-uix/wizard` | `Wizard`, `OnboardingChecklist`, `wizardState` helpers | [Wizard](./src/wizard/README.md) |
| `hs-uix/crm` | `CrmDataTable`, `CrmAssociationsDataTable`, `CrmKanban`, `CrmLookupSelect`, `CrmRecordPicker`, `useRecord*` data-source hooks, search config and normalizers | [CRM](./src/crm/README.md) |
| `hs-uix/pages` | `MasterDetailPage`, `SettingsPage` (with optional `useNativeSettingsView`), `useSettingsForm` | [Pages](./src/pages/README.md) |
| `hs-uix/experimental` | `BulkActionRunner`, `CrmChart`, `CrmMetricBar` (aggregation or pre-aggregated `rows`), `ExpandableSection`, `useRecordAggregationDataSource`, `makeSkeletonDataUri`, `SKELETON_WIDTH_TOKENS` | [Experimental](./src/experimental/README.md) |
| `hs-uix/common-components` | `AutoTag`, `AutoStatusTag`, `AvatarStack`, `CollectionToolbar`, `DateRangePicker`, `Icon`, `KeyValueList`, `SectionHeader`, `Skeleton` family, `Spinner`, `StyledText` | [Common components](./src/common-components/README.md) |
| `hs-uix/utils` | Pure non-JSX helpers: formatters, options, query and filter helpers, tag variants, view adapters, `applyPatches` | [Utilities](./src/utils/README.md) |
| `hs-uix/safe` | `SafeIcon`, `SafeEmptyState`, `SafeIllustration`, `SafeScoreCircle`, `SafeStatisticsTrend`, `Safe*` collection wrappers | [Safe wrappers](./src/safe/README.md) |

```jsx
import { DataTable } from "hs-uix/datatable";
import { CrmRecordPicker } from "hs-uix/crm";
import { MasterDetailPage } from "hs-uix/pages";
import { Skeleton, KeyValueList } from "hs-uix/common-components";
import { formatCurrency } from "hs-uix/utils";

// Or the root barrel (stable surfaces only)
import { DataTable, FormBuilder, Kanban, Wizard, SettingsPage } from "hs-uix";
```

APIs in `hs-uix/experimental` can change in a minor release. Everything else follows
semver.

## Looks like HubSpot

hs-uix doesn't approximate HubSpot's design. It composes the same components, matched
against the current HubSpot UI:

- **Selection bars** on DataTable and Kanban are one compact native `Tile`:
  `3 selected · Select all 48`, your actions flush right, and a `Close` icon to dismiss.
- **Row actions** default to quiet teal `Link`s, the way HubSpot's own record tables show
  them. Give an action a `variant` and it becomes a `Button`.
- **Side navigation** in `MasterDetailPage`, `SettingsPage`, and vertical `Wizard` is
  native `SideNav` with HubSpot's dark active-item bar.
- **Row expansion** uses slate `Down` / `Right` chevrons with full-width detail cards.
- **Kanban** collapsed-stage count badges and card footers use HubSpot's `Tag` tokens.

## One collection model

`DataTable`, `Kanban`, `Feed`, and `Calendar` share the same state vocabulary (`data`,
`searchValue`, `filterValues`, `selectedIds`, `loading`, `error`) and use `""` as the
empty value for every select filter. Switching views doesn't mean rebuilding the data
layer:

```jsx
import { DataTable } from "hs-uix/datatable";
import { Kanban } from "hs-uix/kanban";
import { deriveCardFieldsFromColumns } from "hs-uix/utils";

const cardFields = deriveCardFieldsFromColumns(columns);

return view === "table" ? (
  <DataTable data={deals} columns={columns} />
) : (
  <Kanban data={deals} stages={stages} groupBy="stage" cardFields={cardFields} />
);
```

## Platform constraints

hs-uix runs inside the UI Extensions sandbox and doesn't pretend it's a browser DOM:

- Kanban stage changes use native controls. UI Extensions don't expose drag-and-drop.
- Calendar rescheduling emits the proposed dates. Your app persists them.
- Inputs don't inherit text alignment from their parent layout.
- Icons, avatars, skeletons, and styled text that have no native primitive are drawn as
  SVG data URIs through the native `Image`, never with custom CSS.

Each component guide lists its own platform limits and escape hatches.

## Types and builds

- Hand-written `.d.ts` for every subpath, checked by 14 `tsd` suites (`npm run test:types`)
- ESM and CommonJS builds from tsup, with shared chunks split across subpaths
- Static imports from `@hubspot/ui-extensions` only, with no runtime SDK feature detection

## Development

```bash
npm install
npm test            # vitest
npm run test:types  # tsd
npm run build       # tsup
```

The source is JavaScript/JSX. See [CHANGELOG.md](./CHANGELOG.md) for release history.

## License

[MIT](./LICENSE)
