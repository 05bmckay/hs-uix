# hs-uix v3.0 Contract & Architecture

This document is the single source of truth for the `hs-uix` v3.0 major release.

## 1. Platform Floor & Tooling

- **Peer dependencies:** `@hubspot/ui-extensions >= 1.2.0`, `react >= 18.0.0`
- **Node engine:** `engines.node >= 20`
- **Source language:** JavaScript/JSX + hand-written `.d.ts` declarations verified with `tsd` (`npm run test:types`) and `tsc --noEmit`.
- **No custom HTML/CSS:** Every component composes native `@hubspot/ui-extensions` primitives (or existing data-URI `<Image>` helpers where the platform has no primitive, such as `Icon`, `AvatarStack`, `StyledText`, `Skeleton`).

## 2. Subpath Map (v3.0)

| Subpath | Contents | Notes |
| --- | --- | --- |
| `hs-uix` | Root barrel | Re-exports stable surfaces (not `experimental`) |
| `hs-uix/datatable` | `DataTable` (including graduated row expansion) | Removes `ExperimentalDataTable` alias and `editProps.currencyCode` |
| `hs-uix/form` | `FormBuilder`, `useFormPrefill`, `fieldsFromHubSpotProperties`, helpers | Removes `allValues`, legacy `Checkbox`/`ToggleGroup` `variant` size alias, lowercase `readonly` option |
| `hs-uix/kanban` | `Kanban`, `KanbanCardActions` | — |
| `hs-uix/feed` | `Feed`, `DEFAULT_FEED_TYPE_PRESETS`, live-buffer helpers | Unifies empty select filter sentinel `"all"` → `""` |
| `hs-uix/calendar` | `Calendar`, date/reschedule/resource helpers | Removes `overlayMode="popover"` (default `"modal"`), drops `SafePopover` |
| `hs-uix/filter` | `FilterBuilder`, filter-tree helpers | — |
| `hs-uix/wizard` | **Graduated** `Wizard`, `OnboardingChecklist`, `wizardState` helpers | Native `SideNav` / `SideNavItem` vertical nav only; fixes action semantics & Accordion title/description |
| `hs-uix/crm` | **New dedicated subpath** | `CrmDataTable`, `CrmAssociationsDataTable`, `CrmKanban`, `CrmLookupSelect`, `CrmRecordPicker`, `recordPickerCore` helpers, `useRecordSearchDataSource`, `useRecordSearchOptions`, `useRecordPropertiesDataSource`, `useCurrentRecordPropertiesDataSource`, `useRecordAssociationsDataSource`, `useCurrentRecordAssociationsDataSource`, `buildRecordSearchConfig`, `normalizeUnifiedFormat`, `resolveCrmObjectType`, `normalizeCrmSearchRecord`/`Rows`, `normalizeCrmAssociationRecord`/`Rows`, `crmSearchResultToOption`, `makeCrmSearchSelectField`, `makeCrmSearchMultiSelectField` |
| `hs-uix/pages` | **New subpath** | `MasterDetailPage`, `SettingsPage` (App Pages & Settings shells built on `@hubspot/ui-extensions/pages` + `SideNav` + `FormBuilder` dirty-state integration) |
| `hs-uix/common-components` | Shared visual wrappers + **graduated `Skeleton`** (`Skeleton`, `SkeletonText`, `SkeletonBox`, `SkeletonCircle`, `SkeletonTable`) | Moves `CrmLookupSelect` & `CrmRecordPicker` to `hs-uix/crm`; narrows `Skeleton` props |
| `hs-uix/utils` | **Pure non-JSX helpers only** | Formatters, options, `hubspotValues`, `collections`, `tagVariants`, `viewAdapters`, `query`, `applyPatches` (CRM components/hooks move to `hs-uix/crm`) |
| `hs-uix/safe` | `SafeIcon`, `SafeEmptyState`, `SafeIllustration`, `SafeStatisticsTrend`, collection safe wrappers (`SafeDataTable`, `SafeCrmDataTable`, `SafeCrmAssociationsDataTable`, `SafeCrmKanban`, etc.) | Removes `SafePopover` |
| `hs-uix/experimental` | **Next-wave staging ground** | `useRecordAggregationDataSource`, `CrmChart`, `CrmMetricBar`, `BulkActionRunner` (`crm.bulkActions`), plus low-level `makeSkeletonDataUri`, `SKELETON_WIDTH_TOKENS` |

## 3. Breaking Changes Checklist

1. **Drop `< 1.0` SDK fallbacks:** Remove dynamic `import * as HubSpot` feature-detection for `useCrmSearch`, `useCrmProperties`, `useAssociations`, legacy `{ propertiesToFormat, formattingOptions }` format shape, `SideNav` presence detection, and `FileUpload` / `FileViewer` presence checks. Use static imports from `@hubspot/ui-extensions` and `@hubspot/ui-extensions/crm`.
2. **Standardize `pageSize` (drop `pageLength`):** All CRM search/association hooks and components (`CrmDataTable`, `CrmAssociationsDataTable`, `CrmKanban`, `CrmLookupSelect`, `CrmRecordPicker`, `buildRecordSearchConfig`, `useRecordSearchDataSource`, `useRecordSearchOptions`, `useRecordAssociationsDataSource`, `useCurrentRecordAssociationsDataSource`) use `pageSize` to match HubSpot 1.2.0's `useRecordSearch` and `useRecordAssociations`.
3. **Drop deprecated CRM hook aliases:** Remove `useCrmSearchDataSource`, `useCrmSearchOptions`, and `buildCrmSearchConfig`; keep `useRecordSearchDataSource`, `useRecordSearchOptions`, and `buildRecordSearchConfig`.
4. **`FormBuilder`:** Remove `allValues` in render/validation callbacks (`values` only), remove `variant`→`size` alias on `checkbox`/`checkboxGroup`/`radioGroup`, remove lowercase `readonly` option alias (`readOnly` only).
5. **`DataTable`:** Graduate 6 row-expansion props (`renderExpandedRow`, `expandedRowIds`, `defaultExpandedRowIds`, `onExpandedRowsChange`, `expandOn`, `expandSingle`) into stable `DataTableProps`/README, remove `ExperimentalDataTable`, remove `editProps.currencyCode` (`currency` only).
6. **`Calendar` & `Safe`:** Remove `overlayMode="popover"` (valid values: `"modal" | "panel" | "none"`, default `"modal"`), delete `SafePopover`.
7. **`Feed`:** Unify empty select filter sentinel to `""` (matching `DataTable`, `Kanban`, `Calendar`, and `query.js`), dropping `"all"` empty-filter special-casing while keeping `defaultTab = "all"` for tabs.
8. **`Button variant="transparent"`:** Do **not** blindly replace before live visual QA in HubSpot portal `46993937`. Keep existing visual weight until the live side-by-side audit decides where an alternative looks genuinely HubSpot-native.

## 4. Visual Craft Standard

Every component must look unmistakably native to HubSpot:
- Tight, consistent spacing rhythm (`gap="xs" | "sm" | "md"`), clean hierarchy (`Heading`, `Text format={{ fontWeight: "demibold" }}`, `Text variant="microcopy"`), zero awkward overflow or crushed inputs in narrow CRM cards (~400px), CRM middle tabs, and full-width App Pages (`pages`).
- Interactive verification happens live inside `../hs-uix-demos` on HubSpot portal `46993937` (`cmc`).
