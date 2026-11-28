# Release — hs-uix@2.4.0

Status: prepared, not published

Release type: `minor`

This release updates `hs-uix` for `@hubspot/ui-extensions@1.2.0`, adding support
for newly graduated primitives (`FileUpload`, `FileViewer`, `SideNav`,
`Table.density`, `Illustration`) and stable `useRecord*` CRM data hooks while
fixing prop incompatibilities removed in 1.2.0 and hardening `SafePopover` /
Calendar overlays.

## GitHub release notes

```md
### Features
- **HubSpot `@hubspot/ui-extensions` 1.2.0 support:** Align component props, builds, and type declarations with `@hubspot/ui-extensions@1.2.0` while preserving `>=0.14.0` peer compatibility through runtime fallbacks.
- **FormBuilder `file` & `fileViewer` fields:** Add native `FileUpload` (`type: "file"`) and display-only `FileViewer` (`type: "fileViewer"`) field types, map HubSpot `file` schema properties in `fieldsFromHubSpotProperties`, and forward `textAlign` on `number` fields.
- **1.2.0 CRM record & association adapters:** Upgrade search hooks to stable `useRecordSearch` (`useRecordSearchDataSource`, `useRecordSearchOptions`, `buildRecordSearchConfig`, `normalizeUnifiedFormat`, plus `refetch`), add `"ticket"` / `"tickets"` support to `resolveCrmObjectType`, and add `CrmAssociationsDataTable`, `useRecordPropertiesDataSource`, `useCurrentRecordPropertiesDataSource`, `useRecordAssociationsDataSource`, and `useCurrentRecordAssociationsDataSource`.
- **Safe wrappers:** Add `SafeIllustration` (with `ILLUSTRATION_NAMES` and `ILLUSTRATION_NAME_ALIASES`) and `SafeCrmAssociationsDataTable`.
- **DataTable density:** Add a `density` prop with `"default"`, `"condensed"`, and `"compact"` options, forwarded directly to HubSpot's native `Table` component.
- **Wizard native `SideNav`:** Render vertical `Wizard` navigation with HubSpot's native `SideNav` / `SideNavItem` by default (`navVariant="sideNav"`, `sideNavProps`), with automatic fallback to the legacy Link list (`navVariant="list"`).
- **Feed tabs & Skeleton inference:** Forward `tabFill` (`<Tabs fill>`) and `tabs[].tooltipPlacement` (`<Tab tooltipPlacement>`) in `Feed`, and extend `Skeleton` inference for 1.2.0 primitives and CRM components.

### Bug Fixes
- **1.2.0 prop compatibility:** Fix `CurrencyInput` `currency` (replacing `currencyCode`) and drop unsupported `onInput` on numeric editors in `DataTable`; switch `Toggle` `readonly` → `readOnly`, migrate `Checkbox` / `ToggleGroup` `variant` → `size` (keeping legacy aliases), and normalize `ToggleGroupOption.readonly` → `readOnly` in `FormBuilder`; add required `label` to `LoadingSpinner` in `FormBuilder` and `Kanban`; remove invalid `inline` props on `<Link>` (`FormBuilder`, `DataTable`) and invalid `tooltip` on `<Button>` (`Kanban`).
- **Calendar overlays:** Render Calendar's legacy `"popover"` mode and `SafePopover` through a supported native Modal, avoiding `Unsupported component: Popover` with older installed SDKs.

### Documentation
- Update root, DataTable, FormBuilder, Feed, Wizard, Safe, Common Components, and Utilities guides and `.d.ts` declarations for `@hubspot/ui-extensions@1.2.0` APIs and replacements for deprecated CRM hooks.
```

## Verification

- [ ] Preflight passes from a clean, synchronized `main`
- [ ] npm publishes `hs-uix@2.4.0`
- [ ] npm `latest` points to `2.4.0`
- [ ] Version commit and tag `v2.4.0` are pushed to `main`
- [ ] GitHub Actions passes on Node 22 and Node 24
- [ ] GitHub release is created from the reviewed notes above
