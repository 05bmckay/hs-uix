# Pages (hs-uix/pages)

[![npm version](https://img.shields.io/npm/v/hs-uix)](https://www.npmjs.com/package/hs-uix)
[![npm downloads](https://img.shields.io/npm/dm/hs-uix)](https://www.npmjs.com/package/hs-uix)
[![license](https://img.shields.io/npm/l/hs-uix)](https://github.com/05bmckay/hs-uix/blob/main/LICENSE)

[← All hs-uix components](../../README.md)

Page-level shells for App Pages, App Home, and App Settings, composed entirely from native `@hubspot/ui-extensions` primitives:

- **`MasterDetailPage`** — an App Page with native chrome (`PageTitle`, `PageBreadcrumbs`, `PageHeader` actions), a native `SideNav` of sections or records, and a workspace with loading / error / empty states.
- **`SettingsPage`** — a settings workspace with optional `SideNav` sections and a dirty-change save bar (count, Cancel, Save, error/success Alerts).
- **`useSettingsForm`** — wires a `FormBuilder` into the `SettingsPage` save bar in two spreads.

Both shells use HubSpot's native `SideNav`, including its dark left active-item bar, and HubSpot's current App Pages chrome.

![A MasterDetailPage with a searchable SideNav of accounts beside a record workspace, above a SettingsPage with SideNav sections and a "2 unsaved changes" save bar](https://raw.githubusercontent.com/05bmckay/hs-uix/main/src/pages/assets/showcase-pages.png)

```bash
npm install hs-uix
```

Requires `@hubspot/ui-extensions >= 1.2.0`.

---

## MasterDetailPage

### Record list + detail

```jsx
import { hubspot, Text } from "@hubspot/ui-extensions";
import { KeyValueList } from "hs-uix/common-components";
import { MasterDetailPage } from "hs-uix/pages";

hubspot.extend(() => <AccountsPage />);

const AccountsPage = () => {
  const { accounts, loading, error, reload } = useAccounts();
  return (
    <MasterDetailPage
      title="Accounts"
      breadcrumbs={[{ label: "Home", to: "/" }, { label: "Accounts" }]}
      primaryAction={{ label: "New account", to: "/accounts/new" }}
      secondaryActions={[{ label: "Export", onClick: exportAccounts }]}
      navTitle="Accounts"
      items={accounts}
      getItemTitle={(a) => a.name}
      getItemCount={(a) => a.openDeals || undefined}
      getItemStatus={(a) => (a.atRisk ? "danger" : undefined)}
      searchable
      loading={loading}
      error={error && "Couldn't load accounts"}
      onRetry={reload}
      renderDetail={(account) => (
        <KeyValueList
          items={[
            { label: "Owner", value: account.owner },
            { label: "Renewal", value: account.renewalDate },
          ]}
        />
      )}
    />
  );
};
```

- The first record is selected automatically (uncontrolled). Control selection with `selectedItemId` + `onSelectItem(id, item)`; pass `null` to show the "Select a record" state.
- `searchable` filters record titles client-side. Pass `onSearchChange` to drive search from the server instead (the list is then rendered as given).
- While `loading`, failed, or empty, the record nav is hidden so the state gets the full width.

### Sections

```jsx
<MasterDetailPage
  title="Data tools"
  navTitle="Tools"
  sections={[
    { id: "overview", title: "Overview", description: "Health at a glance", render: () => <Overview /> },
    {
      id: "data",
      title: "Data",
      children: [
        { id: "imports", title: "Imports", count: 2, render: () => <Imports /> },
        { id: "exports", title: "Exports", icon: "upload", render: () => <Exports /> },
      ],
    },
  ]}
/>
```

Sections with `children` render as a collapsible group (the group itself isn't selectable). Each active section gets a `SectionHeader` (title + description) unless `showHeader: false`.

**Route-driven sections** — give a section a `to` and it renders as a native `PageSideNavItem`. The host marks the active item from the current page; render the routed content as `children` (typically your `PageRoutes` outlet). The `SideNav` `value` is left unset, as HubSpot recommends for route navigation.

```jsx
<MasterDetailPage
  title="Reports"
  sections={[
    { id: "home", title: "Home", to: "/", exact: true, icon: "home" },
    { id: "pipeline", title: "Pipeline", to: "/pipeline" },
  ]}
>
  <Outlet />
</MasterDetailPage>
```

### Header modes

| `header` | Renders | Use in |
|---|---|---|
| `"page"` (default) | Native `PageTitle` (also sets the browser tab title), `PageBreadcrumbs`, and `PageHeader.PrimaryAction` / `SecondaryActions`. Actions with `to` become `PageHeader.PageLink`; others become `PageHeader.Link` (`href` / `onClick`). | App Pages (`pages` extension point) |
| `"inline"` | `Heading` + microcopy description + primary/secondary `Button`s on the right. Route-only (`to`) actions are skipped. | Settings, CRM tabs, cards |
| `"none"` | Nothing | Custom chrome |

`description` and `headerActions` always render in-flow above the workspace.

### Layout

- `layout="split"` (default) puts the `SideNav` beside the workspace (`navFlex` / `contentFlex`, default `1` / `3`).
- `layout="stacked"` swaps the side nav for a native `Select` above the workspace — use it in narrow hosts (~400px CRM cards and sidebars). Route sections keep their `SideNav`.

### MasterDetailPage props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `title` | `ReactNode` | — | `PageTitle` in page mode (flattened to text) or an inline Heading. |
| `description` | `ReactNode` | — | Microcopy above the workspace. |
| `breadcrumbs` | `{ label, to?, params? }[]` | — | The last crumb renders as `PageBreadcrumbs.Current`. |
| `primaryAction` | `PageAction` | — | `{ label, to?, params?, href?, onClick?, disabled? }`. |
| `secondaryActions` | `PageAction[]` | — | Grouped into the PageHeader menu. |
| `headerActions` | `ReactNode` | — | Extra in-flow header controls. |
| `header` | `"page" \| "inline" \| "none"` | `"page"` | See header modes. |
| `sections` | `PageRouteSection[]` | — | `{ id, title, description?, icon?, count?, statusDot?, disabled?, render?, showHeader?, children?, to?, params?, exact?, onClick? }`. Ignored when `items` is set. |
| `activeSection` / `defaultSection` / `onSectionChange` | — | first selectable | Controlled / uncontrolled section; `onSectionChange(id, section)`. |
| `renderSection` | `(section) => node` | — | Fallback renderer for sections without `render`. |
| `items` | `Item[]` | — | Enables master/detail mode. |
| `itemIdField` | `string` | `"id"` | |
| `getItemTitle` / `getItemCount` / `getItemStatus` | functions | title → name → label → id / — / — | Nav label, right-side count, and status dot (`"default" \| "success" \| "warning" \| "danger" \| "info"`) per record. |
| `selectedItemId` / `defaultSelectedItemId` / `onSelectItem` | — | — | `onSelectItem(id, item)`; ids are compared as strings. |
| `autoSelectFirst` | `boolean` | `true` | Uncontrolled only. |
| `renderDetail` | `(item) => node` | — | Workspace for the selected record. |
| `searchable` / `searchValue` / `onSearchChange` | — | `false` | Record search; `onSearchChange` makes it server-driven. |
| `navTitle` | `string` | — | `SideNav` heading / stacked `Select` label. |
| `sideNavProps` | `PageSideNavProps` | — | `aria-label`, `divider`, `variant`. |
| `children` | `ReactNode` | — | Route content, or the fallback workspace. |
| `loading` / `error` / `onRetry` | — | — | `error` is `true` or a title; `onRetry` adds a "Try again" button. |
| `emptyState` | `ReactNode` | native `EmptyState` | Replaces the empty record-list state. |
| `layout` | `"split" \| "stacked"` | `"split"` | |
| `navFlex` / `contentFlex` | `number` | `1` / `3` | |
| `labels` | `MasterDetailPageLabels` | — | All visible copy is overridable. |

---

## SettingsPage

### With FormBuilder (recommended)

```jsx
import { FormBuilder } from "hs-uix/form";
import { SettingsPage, useSettingsForm } from "hs-uix/pages";

const FIELDS = [
  { name: "syncEnabled", label: "Sync contacts", type: "toggle" },
  { name: "region", label: "Data region", type: "select", options: REGIONS },
  { name: "webhookUrl", label: "Webhook URL", type: "text", pattern: /^https:\/\// },
];

const AppSettings = ({ saved, persist }) => {
  const settings = useSettingsForm({
    onSave: (values, dirtyFields) => persist(values), // throw to show an error
  });

  return (
    <SettingsPage
      title="Integration settings"
      description="Changes apply to every user in this portal."
      {...settings.settingsProps}
    >
      <FormBuilder fields={FIELDS} initialValues={saved} {...settings.formProps} />
    </SettingsPage>
  );
};
```

`useSettingsForm` owns the dirty baseline, so:

- the save bar shows **"N unsaved changes"** as fields change;
- **Save** validates the form, calls `onSave(values, dirtyFields)`, shows a loading button while it resolves, then clears the bar and shows a success Alert;
- a thrown / rejected `onSave` shows a danger Alert with the error message and keeps the bar;
- **Cancel** restores the last *saved* values (not the original `initialValues`) and clears field errors;
- FormBuilder's own submit row is hidden (`submitPosition="none"`) — the save bar replaces it.

`formProps` is `{ ref, onFieldChange, submitPosition }`. If you need your own `onFieldChange`, pass it to the hook (`useSettingsForm({ onFieldChange })`) so tracking still runs.

#### `useSettingsForm(options)`

| Option | Type | Default | Notes |
|---|---|---|---|
| `onSave` | `(values, dirtyFields: string[]) => unknown` | — | Persist the form. Throw or reject to show the error Alert. |
| `validate` | `boolean` | `true` | Run FormBuilder validation before `onSave`. |
| `onFieldChange` | `(name, value, values) => void` | — | Your own change handler; dirty tracking still runs. |

| Returns | Type | Notes |
|---|---|---|
| `formProps` | `{ ref, onFieldChange, submitPosition: "none" }` | Spread onto `FormBuilder`. |
| `settingsProps` | `{ isDirty, dirtyCount, onCancel, onSave }` | Spread onto `SettingsPage`. |
| `formRef` | `RefObject<FormBuilderRef>` | The FormBuilder ref, for imperative calls. |
| `isDirty` / `dirtyFields` / `dirtyCount` | `boolean` / `string[]` / `number` | Current dirty state against the last saved values. |
| `save()` | `() => Promise<boolean>` | Validate and save. Resolves `false` when validation fails. |
| `cancel()` | `() => void` | Restore the last saved values. |

### Manual wiring

`SettingsPage` doesn't require FormBuilder — drive the bar from any state:

```jsx
<SettingsPage
  title="Notifications"
  sections={[
    { id: "email", title: "Email", render: () => <EmailSettings /> },
    { id: "slack", title: "Slack", statusDot: "warning", render: () => <SlackSettings /> },
  ]}
  navTitle="Channels"
  dirtyCount={changes.length}
  onSave={() => api.save(changes)}   // promise → loading state, rejection → error Alert
  onCancel={discardChanges}
/>
```

Control the lifecycle yourself with `saving`, `saveError`, and `saveSuccess` when you already track it.

### Native SettingsView (opt-in)

```jsx
<SettingsPage useNativeSettingsView {...settings.settingsProps}>…</SettingsPage>
```

Delegates the save bar to HubSpot's **experimental** `SettingsView` (`saveBarVisible`, `numberOfSettingsChanged`, `onSave`, `onCancel`). The in-flow error / success Alerts still render. The default stable bar is recommended until `SettingsView` graduates in the SDK.

### SettingsPage props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `title` / `description` / `actions` | `ReactNode` | — | Inline header (Heading, microcopy, right-side controls). |
| `sections` | `PageSection[]` | — | Optional left `SideNav`; same shape as MasterDetailPage sections (no routes). |
| `activeSection` / `defaultSection` / `onSectionChange` / `renderSection` | — | first selectable | |
| `navTitle` / `sideNavProps` | — | — | |
| `layout` | `"split" \| "stacked"` | `"split"` | `"stacked"` turns sections into a native `Select`. |
| `navFlex` / `contentFlex` | `number` | `1` / `3` | |
| `children` | `ReactNode` | — | Content without sections. |
| `isDirty` | `boolean` | `dirtyCount > 0` | |
| `dirtyCount` | `number` | — | Shown in the save bar. |
| `saving` | `boolean` | tracked | Omit to track `onSave`'s promise. |
| `saveError` | `boolean \| string \| Error` | tracked | Omit to show `onSave` rejections. |
| `saveSuccess` | `boolean \| string` | tracked | Omit to show success after `onSave` resolves (return `false` to skip). |
| `onSave` / `onCancel` | functions | — | |
| `showSaveBar` | `"auto" \| boolean` | `"auto"` | Auto = dirty, saving, or errored. |
| `saveBarPosition` | `"top" \| "bottom"` | `"bottom"` | |
| `useNativeSettingsView` | `boolean` | `false` | Experimental SDK `SettingsView` save bar. |
| `loading` / `error` / `onRetry` | — | — | Content-area states. |
| `labels` | `SettingsPageLabels` | — | `save`, `cancel`, `unsavedChanges(count)`, alert titles, state copy. |

---

## Design notes

- **Native only.** Every pixel is a native component: `SideNav`, `SideNavItem`, `PageSideNavItem`, `PageTitle`, `PageBreadcrumbs`, `PageHeader`, `Tile`, `Divider`, `Alert`, `Button`, `LoadingButton`, `Select`, `SearchInput`, `EmptyState`, `ErrorState`, `LoadingSpinner`.
- **String-only native props.** `SideNavItem` titles and `PageTitle` only accept strings; ReactNode titles are flattened to their text.
- **Skeleton-aware.** Both shells set `displayName`, so `<Skeleton loading>` from `hs-uix/common-components` draws a nav + workspace placeholder for them.
