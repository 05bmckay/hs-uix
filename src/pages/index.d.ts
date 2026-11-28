import type { ReactElement, ReactNode, RefObject } from "react";
import type { FormBuilderRef } from "../form/index";

// ---------------------------------------------------------------------------
// Shared
// ---------------------------------------------------------------------------

export type PageStatusDot = "default" | "success" | "warning" | "danger" | "info";
export type PageLayout = "split" | "stacked";

/** Props forwarded to the native `SideNav`. */
export interface PageSideNavProps {
  "aria-label"?: string;
  variant?: "default" | "on-dark";
  /** Render a divider above the navigation. */
  divider?: boolean;
  testId?: string;
}

/**
 * A header action. In `header="page"` mode, `to` renders an in-app
 * `PageHeader.PageLink`; otherwise `href` / `onClick` render a
 * `PageHeader.Link`. In `header="inline"` mode actions render as Buttons and
 * route-only (`to`) actions are skipped.
 */
export interface PageAction {
  label: ReactNode;
  /** App-page path (supports `:param` tokens). Page mode only. */
  to?: string;
  params?: Record<string, string>;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
}

export interface PageBreadcrumb {
  label: ReactNode;
  /** App-page path. The last crumb always renders as the current page. */
  to?: string;
  params?: Record<string, string>;
}

/** A navigation section (SideNav entry). */
export interface PageSection {
  /** Stable id. Falls back to `section-<index>`. */
  id?: string | number;
  /** SideNav title (flattened to text) and the workspace section header. */
  title?: ReactNode;
  /** Microcopy under the section header in the workspace. */
  description?: ReactNode;
  /** Native icon name (or an `<Icon>` element) shown before the title. */
  icon?: string | ReactNode;
  /** Right-aligned count / badge. */
  count?: string | number;
  statusDot?: PageStatusDot;
  disabled?: boolean;
  /** Content for the workspace when this section is active. */
  render?: (section: PageSection & { id: string }) => ReactNode;
  /** Set to `false` to skip the automatic section header. */
  showHeader?: boolean;
  /** Nested entries rendered as a collapsible group (the group itself is not selectable). */
  children?: PageSection[];
  onClick?: () => void;
}

export interface PageRouteSection extends PageSection {
  /**
   * App-page route. Sections with `to` render as native `PageSideNavItem`s:
   * the host marks the active item and your `PageRoutes` render the content
   * (pass it as `children`).
   */
  to?: string;
  params?: Record<string, string>;
  /** Set to `false` to also match nested paths. Default `true`. */
  exact?: boolean;
  children?: PageRouteSection[];
}

// ---------------------------------------------------------------------------
// MasterDetailPage
// ---------------------------------------------------------------------------

export interface MasterDetailPageLabels {
  loading?: string;
  errorTitle?: string;
  errorMessage?: string;
  retry?: string;
  emptyTitle?: string;
  emptyMessage?: string;
  noSelectionTitle?: string;
  noSelectionMessage?: string;
  searchPlaceholder?: string;
  noMatches?: string;
  /** Accessible nav label when `navTitle` is unset. */
  navigation?: string;
  /** Select label in `layout="stacked"` when `navTitle` is unset. */
  selectLabel?: string;
}

export interface MasterDetailPageProps<Item = Record<string, unknown>> {
  /** Page title: native `PageTitle` (also the browser tab title) or an inline Heading. */
  title?: ReactNode;
  /** Microcopy above the workspace. */
  description?: ReactNode;
  breadcrumbs?: PageBreadcrumb[];
  primaryAction?: PageAction;
  secondaryActions?: PageAction[];
  /** Extra in-flow header controls (any native components). */
  headerActions?: ReactNode;
  /**
   * `"page"` (default) — native App Page chrome (PageTitle / PageBreadcrumbs /
   * PageHeader); only valid in the `pages` extension point.
   * `"inline"` — Heading + Buttons in-flow, for settings, CRM tabs, and cards.
   * `"none"` — no header.
   */
  header?: "page" | "inline" | "none";

  /** Section navigation (ignored when `items` is set). */
  sections?: PageRouteSection[];
  activeSection?: string;
  defaultSection?: string;
  onSectionChange?: (sectionId: string, section: PageSection) => void;
  /** Renders the active section when it has no `render`. */
  renderSection?: (section: PageSection & { id: string }) => ReactNode;

  /** Record list for master/detail mode. Records without an id are skipped. */
  items?: Item[];
  /** Default `"id"`. */
  itemIdField?: string;
  /** Nav label per record. Default: `title` → `name` → `label` → id. */
  getItemTitle?: (item: Item) => ReactNode;
  getItemCount?: (item: Item) => string | number | undefined;
  getItemStatus?: (item: Item) => PageStatusDot | undefined;
  /** Controlled selection (string id; `null` = nothing selected). */
  selectedItemId?: string | number | null;
  defaultSelectedItemId?: string | number;
  onSelectItem?: (itemId: string, item: Item) => void;
  /** Uncontrolled: select the first visible record when none is chosen. Default `true`. */
  autoSelectFirst?: boolean;
  /** Renders the selected record in the workspace. */
  renderDetail?: (item: Item) => ReactNode;
  /** Show a search box above the record list. */
  searchable?: boolean;
  /** Controlled search term. */
  searchValue?: string;
  /** When provided, search is server-driven: the list is not filtered locally. */
  onSearchChange?: (term: string) => void;

  /** SideNav heading (also the stacked Select label). */
  navTitle?: string;
  sideNavProps?: PageSideNavProps;
  /** Workspace content for route sections, or a fallback. */
  children?: ReactNode;
  loading?: boolean;
  /** `true` or a title string. */
  error?: boolean | string;
  onRetry?: () => void;
  /** Replaces the empty-record-list state. */
  emptyState?: ReactNode;
  /** `"split"` (default): nav beside the workspace. `"stacked"`: a native Select above it — for narrow hosts. */
  layout?: PageLayout;
  /** Default 1. */
  navFlex?: number;
  /** Default 3. */
  contentFlex?: number;
  labels?: MasterDetailPageLabels;
}

export declare function MasterDetailPage<Item = Record<string, unknown>>(
  props: MasterDetailPageProps<Item>
): ReactElement | null;

// ---------------------------------------------------------------------------
// SettingsPage
// ---------------------------------------------------------------------------

export interface SettingsPageLabels {
  save?: string;
  cancel?: string;
  /** Save-bar summary. Default `"{n} unsaved change(s)"` / `"You have unsaved changes"`. */
  unsavedChanges?: (count: number) => string;
  saveErrorTitle?: string;
  /** Used when the save error carries no message. */
  saveErrorMessage?: string;
  saveSuccessTitle?: string;
  loading?: string;
  errorTitle?: string;
  errorMessage?: string;
  retry?: string;
  navigation?: string;
  selectLabel?: string;
}

export interface SettingsPageProps {
  title?: ReactNode;
  description?: ReactNode;
  /** Header controls on the right (any native components). */
  actions?: ReactNode;

  /** Optional left navigation. */
  sections?: PageSection[];
  activeSection?: string;
  defaultSection?: string;
  onSectionChange?: (sectionId: string, section: PageSection) => void;
  renderSection?: (section: PageSection & { id: string }) => ReactNode;
  navTitle?: string;
  sideNavProps?: PageSideNavProps;
  /** `"split"` (default) or `"stacked"` (sections become a native Select). */
  layout?: PageLayout;
  navFlex?: number;
  contentFlex?: number;
  /** Content when there are no sections (or for sections without `render`). */
  children?: ReactNode;

  /** Unsaved changes exist. Defaults to `dirtyCount > 0`. */
  isDirty?: boolean;
  /** Number of changed settings shown in the save bar. */
  dirtyCount?: number;
  /** Controlled saving state. Omit to track the promise returned by `onSave`. */
  saving?: boolean;
  /** Controlled save error (`true`, a message, or an Error). Omit to show `onSave` rejections. */
  saveError?: boolean | string | Error | null;
  /** Controlled success state (`true` or a message). Omit to show success after `onSave` resolves. */
  saveSuccess?: boolean | string | null;
  /**
   * Save handler. May return a promise (tracked as `saving`); a rejection
   * shows the error Alert; resolving to `false` means nothing was saved.
   */
  onSave?: () => unknown;
  onCancel?: () => void;
  /** `"auto"` (default): visible while dirty, saving, or errored. */
  showSaveBar?: "auto" | boolean;
  /** Default `"bottom"`. */
  saveBarPosition?: "top" | "bottom";
  /**
   * Delegate the save bar to HubSpot's experimental `SettingsView`
   * (`@hubspot/ui-extensions/experimental`). Default `false` — the stable
   * Tile / Button save bar works in every host.
   */
  useNativeSettingsView?: boolean;

  loading?: boolean;
  error?: boolean | string;
  onRetry?: () => void;
  labels?: SettingsPageLabels;
}

export declare function SettingsPage(props: SettingsPageProps): ReactElement | null;

// ---------------------------------------------------------------------------
// useSettingsForm — FormBuilder ↔ SettingsPage bridge
// ---------------------------------------------------------------------------

export interface UseSettingsFormOptions {
  /** Persist the values. Throw / reject to report a failure in the save bar. */
  onSave?: (values: Record<string, unknown>, dirtyFields: string[]) => unknown;
  /** Run FormBuilder validation before saving. Default `true`. */
  validate?: boolean;
  /** Chained after the hook's change tracking. */
  onFieldChange?: (name: string, value: unknown, values: Record<string, unknown>) => void;
}

export interface UseSettingsFormResult {
  formRef: RefObject<FormBuilderRef>;
  isDirty: boolean;
  /** Names of fields that differ from the last saved values. */
  dirtyFields: string[];
  dirtyCount: number;
  /** Validate, call `onSave`, and move the baseline. Resolves `false` when nothing was saved. */
  save: () => Promise<boolean>;
  /** Restore the last saved values and clear field errors. */
  cancel: () => void;
  /** Spread onto `<FormBuilder>` (ref, change tracking, built-in submit row hidden). */
  formProps: {
    ref: RefObject<FormBuilderRef>;
    onFieldChange: (name: string, value: unknown, values: Record<string, unknown>) => void;
    submitPosition: "none";
  };
  /** Spread onto `<SettingsPage>`. */
  settingsProps: Pick<SettingsPageProps, "isDirty" | "dirtyCount" | "onCancel"> & {
    onSave: () => Promise<boolean>;
  };
}

export declare function useSettingsForm(options?: UseSettingsFormOptions): UseSettingsFormResult;
