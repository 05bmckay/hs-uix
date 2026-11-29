# Release — hs-uix@3.0.0

Status: prepared, not published

Release type: `major` (`npm run release:major`, 2.4.0 → 3.0.0)

v3 raises the platform floor to `@hubspot/ui-extensions >= 1.2.0` and turns hs-uix into
the native component layer for every HubSpot UI Extensions surface. It adds
`hs-uix/crm`, `hs-uix/pages`, and `hs-uix/wizard`, graduates Wizard, DataTable row
expansion, and Skeleton to stable, and stages `BulkActionRunner` and CRM analytics in
`hs-uix/experimental`. Breaking changes are listed in `MIGRATING.md`.

## GitHub release notes

```md
## hs-uix v3.0.0

**Native React components for every HubSpot UI Extensions surface:** CRM cards and record tabs, App Pages, App Home, App Settings, and CRM bulk actions. Every component is composed from native `@hubspot/ui-extensions` primitives, with no custom HTML or CSS.

![hs-uix v3 gallery](https://raw.githubusercontent.com/05bmckay/hs-uix/main/docs/assets/hs-uix-gallery.png)

> **Upgrading from v2?** Follow [MIGRATING.md](https://github.com/05bmckay/hs-uix/blob/main/MIGRATING.md). Most apps need three passes: raise the SDK floor, fix moved imports, and rename a handful of props.

### Highlights

- **`hs-uix/crm` (new):** `CrmDataTable`, `CrmAssociationsDataTable`, `CrmKanban`, `CrmLookupSelect`, `CrmRecordPicker`, and the `useRecord*` data-source hooks in one subpath. `pageSize` is used everywhere, and standard properties get HubSpot's own labels ("First name", "Lifecycle stage").
- **`hs-uix/pages` (new):** `MasterDetailPage` and `SettingsPage` shells for App Pages and App Settings, built on native `SideNav`, `PageTitle`, `PageBreadcrumbs`, and `PageHeader`. `useSettingsForm` connects a `FormBuilder` to a dirty-change save bar in two spreads.
- **`hs-uix/wizard` (graduated):** `Wizard` with native `SideNav` / `StepIndicator` navigation, and `OnboardingChecklist`, which now supports interactive native `Checkbox` rows through `onToggle`.
- **DataTable row expansion (graduated):** `renderExpandedRow`, controlled or uncontrolled expansion, `expandOn="icon" | "row" | "both"`, and `expandSingle`.
- **Skeleton (graduated):** `Skeleton`, `SkeletonText`, `SkeletonBox`, `SkeletonCircle`, and `SkeletonTable` in `hs-uix/common-components`.
- **`BulkActionRunner` (experimental):** Review → Configure → Run → Results for `crm.bulkActions`, with batching, progress, Stop, and Retry failed.
- **CRM analytics (experimental):** `CrmChart`, `CrmMetricBar`, and `useRecordAggregationDataSource`.
- **HubSpot 2026 visual parity:** compact `<Tile>` selection bars with `Select all N` and a `Close` dismiss, quiet `Link` row actions, `SideNav`'s dark active-item bar, Kanban `Tag`-token count badges, and alignment and density fixes across Feed, FormBuilder, Calendar, and AvatarStack.

### Breaking changes

- Peer floor: `@hubspot/ui-extensions >= 1.2.0`, `react >= 18`, Node `>= 20`. All `< 1.0` SDK fallbacks are removed.
- CRM components and hooks moved from `hs-uix/utils` and `hs-uix/common-components` to `hs-uix/crm`. `hs-uix/utils` is now pure, non-JSX helpers.
- `pageLength` → `pageSize` across CRM APIs; CRM table rows per page → `tablePageSize`.
- Removed `useCrmSearchDataSource`, `useCrmSearchOptions`, and `buildCrmSearchConfig`.
- FormBuilder: `allValues` → `values`; checkbox `variant` size alias → `size`; option `readonly` → `readOnly`.
- DataTable: removed `ExperimentalDataTable` and `editProps.currencyCode`; `rowActions` without `variant` render as `Link`s; new selection-bar defaults.
- Calendar: removed `overlayMode="popover"` (default `"modal"`). `hs-uix/safe`: removed `SafePopover`.
- Feed: the empty select filter value is `""` (was `"all"`).
- Wizard: removed `navVariant`.
- `Wizard` / `OnboardingChecklist` import from `hs-uix/wizard`; `Skeleton*` from `hs-uix/common-components`.

### Types and builds

- Hand-written `.d.ts` files for all 14 entry points, checked by 14 `tsd` suites.
- Split ESM + CJS chunks via tsup.

Full details: [CHANGELOG.md](https://github.com/05bmckay/hs-uix/blob/main/CHANGELOG.md)
```

## Verification

- [ ] Preflight passes from a clean, synchronized `main` (`npm ci`, `npm test`, `npm run test:types`, `npm run build`, `npm pack --dry-run`)
- [ ] `npm pack --dry-run` lists all 14 root `.d.ts` entry files and `dist/`
- [ ] npm publishes `hs-uix@3.0.0`
- [ ] npm `latest` points to `3.0.0`
- [ ] Version commit and tag `v3.0.0` are pushed to `main`
- [ ] GitHub Actions passes on Node 22 and Node 24
- [ ] Raw GitHub PNG showcase URLs on `main` resolve (`docs/assets/hs-uix-gallery.png`, `src/*/assets/showcase-*.png`)
- [ ] GitHub release is created from the reviewed notes above
