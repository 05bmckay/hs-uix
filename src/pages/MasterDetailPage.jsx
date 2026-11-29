// ═══════════════════════════════════════════════════════════════════════════
// MasterDetailPage — HubSpot-native App Page shell: page chrome (PageTitle,
// PageBreadcrumbs, PageHeader actions) over a side-navigation + workspace
// split. Two navigation models:
//
//   sections — named areas of the app. Items with `to` become route-driven
//              PageSideNavItems (the host decides which is active and your
//              PageRoutes render the content); items without `to` are local
//              SideNavItems whose `render()` fills the workspace.
//   items    — a record list (the "master"). Each record is a SideNavItem;
//              selecting one renders `renderDetail(item)` (the "detail"),
//              with optional client-side search over record titles.
//
// Loading / error / empty states, and a "stacked" layout for narrow hosts
// (the side nav collapses into a native Select above the workspace).
// Everything is composed from native @hubspot/ui-extensions primitives.
// ═══════════════════════════════════════════════════════════════════════════

import React, { useMemo, useState } from "react";
import {
  Box,
  Divider,
  Flex,
  Icon,
  SearchInput,
  Select,
  SideNav,
  SideNavItem,
  Text,
} from "@hubspot/ui-extensions";
import { PageSideNavItem } from "@hubspot/ui-extensions/pages";
import { SectionHeader } from "../common-components/SectionHeader.js";
import { nodeTextOr } from "../common-components/nodeText.js";
import {
  InlineHeader,
  NativePageChrome,
  PageEmpty,
  PageError,
  PageLoading,
  useControllableState,
} from "./pageChrome.jsx";
import {
  defaultItemTitle,
  filterItemsByTitle,
  findSection,
  flattenSections,
  getItemId,
  isSelectableSection,
  normalizeSections,
  resolveActiveSectionId,
  usesRouteNavigation,
} from "./pageNav.js";

const DEFAULT_LABELS = {
  loading: "Loading",
  errorTitle: "Something went wrong",
  errorMessage: "We couldn't load this page. Try again in a moment.",
  retry: "Try again",
  emptyTitle: "Nothing here yet",
  emptyMessage: "Records you add will show up here.",
  noSelectionTitle: "Select a record",
  noSelectionMessage: "Choose a record from the list to see its details.",
  searchPlaceholder: "Search",
  noMatches: "No matches",
  navigation: "Navigation",
  selectLabel: "View",
};

const iconNode = (icon) =>
  typeof icon === "string" ? <Icon name={icon} /> : icon ?? undefined;

/**
 * MasterDetailPage — App Page shell with side navigation and a workspace.
 *
 * See src/pages/README.md and src/pages/index.d.ts for the full prop table.
 */
export const MasterDetailPage = ({
  // Header
  title,
  description,
  breadcrumbs,
  primaryAction,
  secondaryActions,
  headerActions,
  header = "page",
  // Section navigation
  sections: rawSections,
  activeSection,
  defaultSection,
  onSectionChange,
  renderSection,
  // Record (master/detail) navigation
  items,
  itemIdField = "id",
  getItemTitle,
  getItemCount,
  getItemStatus,
  selectedItemId,
  defaultSelectedItemId,
  onSelectItem,
  autoSelectFirst = true,
  renderDetail,
  searchable = false,
  searchValue,
  onSearchChange,
  // Shared
  navTitle,
  sideNavProps,
  children,
  loading = false,
  error,
  onRetry,
  emptyState,
  layout = "split",
  navFlex = 1,
  contentFlex = 3,
  labels: labelOverrides,
}) => {
  const labels = { ...DEFAULT_LABELS, ...labelOverrides };
  const isItemsMode = Array.isArray(items);
  const sections = useMemo(() => normalizeSections(rawSections), [rawSections]);
  const routeNav = usesRouteNavigation(sections);

  // ── Section state ────────────────────────────────────────────────────────
  const [sectionValue, setSectionValue] = useControllableState(
    activeSection,
    defaultSection,
    onSectionChange
  );
  const activeSectionId = routeNav ? null : resolveActiveSectionId(sections, sectionValue);
  const currentSection = activeSectionId ? findSection(sections, activeSectionId) : null;

  // ── Record state ─────────────────────────────────────────────────────────
  const titleOf = (item) => {
    const value = getItemTitle ? getItemTitle(item) : defaultItemTitle(item, itemIdField);
    return nodeTextOr(value, getItemId(item, itemIdField) || "");
  };
  const [internalSearch, setInternalSearch] = useState("");
  const term = searchValue !== undefined ? searchValue : internalSearch;
  const handleSearch = (next) => {
    const value = next ?? "";
    if (searchValue === undefined) setInternalSearch(value);
    if (onSearchChange) onSearchChange(value);
  };
  const records = isItemsMode ? items.filter((item) => getItemId(item, itemIdField) != null) : [];
  // Server-driven search (onSearchChange) owns filtering; otherwise filter titles locally.
  const visibleRecords =
    searchable && !onSearchChange ? filterItemsByTitle(records, term, titleOf) : records;

  const [selectedValue, setSelectedValue] = useControllableState(
    selectedItemId !== undefined ? (selectedItemId == null ? null : String(selectedItemId)) : undefined,
    defaultSelectedItemId != null ? String(defaultSelectedItemId) : undefined,
    onSelectItem
  );
  const explicitRecord =
    selectedValue != null ? records.find((item) => getItemId(item, itemIdField) === String(selectedValue)) : null;
  const uncontrolled = selectedItemId === undefined;
  const selectedRecord =
    explicitRecord ||
    (uncontrolled && autoSelectFirst && selectedValue == null ? visibleRecords[0] || null : null);
  const selectedId = selectedRecord ? getItemId(selectedRecord, itemIdField) : null;
  const selectRecord = (item) => setSelectedValue(getItemId(item, itemIdField), item);

  // ── Navigation ───────────────────────────────────────────────────────────
  const renderSectionNavItem = (section) => {
    const nested =
      section.children && section.children.length > 0
        ? section.children.map(renderSectionNavItem)
        : undefined;
    const shared = {
      key: section.id,
      title: nodeTextOr(section.title, section.id),
      count: section.count,
      statusDot: section.statusDot,
      disabled: section.disabled,
      iconLeft: iconNode(section.icon),
    };
    if (typeof section.to === "string") {
      return (
        <PageSideNavItem
          {...shared}
          to={section.to}
          params={section.params}
          exact={section.exact}
          onClick={section.onClick}
        >
          {nested}
        </PageSideNavItem>
      );
    }
    const selectable = isSelectableSection(section);
    return (
      <SideNavItem
        {...shared}
        value={section.id}
        defaultOpen={nested ? true : undefined}
        onClick={
          selectable
            ? () => {
                if (section.id !== activeSectionId) setSectionValue(section.id, section);
                if (section.onClick) section.onClick();
              }
            : undefined
        }
      >
        {nested}
      </SideNavItem>
    );
  };

  const navHeading = navTitle != null ? nodeTextOr(navTitle, labels.navigation) : undefined;

  const sideNav = isItemsMode ? (
    <SideNav
      value={selectedId ?? undefined}
      headingText={navHeading}
      aria-label={navHeading || labels.navigation}
      {...(sideNavProps || {})}
    >
      {visibleRecords.map((item) => {
        const id = getItemId(item, itemIdField);
        return (
          <SideNavItem
            key={id}
            value={id}
            title={titleOf(item)}
            count={getItemCount ? getItemCount(item) : undefined}
            statusDot={getItemStatus ? getItemStatus(item) : undefined}
            onClick={() => {
              if (id !== selectedId) selectRecord(item);
            }}
          />
        );
      })}
    </SideNav>
  ) : (
    <SideNav
      value={routeNav ? undefined : activeSectionId ?? undefined}
      headingText={navHeading}
      aria-label={navHeading || labels.navigation}
      {...(sideNavProps || {})}
    >
      {sections.map(renderSectionNavItem)}
    </SideNav>
  );

  const searchBox =
    isItemsMode && searchable ? (
      <SearchInput
        name="master-detail-search"
        label=""
        placeholder={labels.searchPlaceholder}
        value={term}
        onInput={handleSearch}
        onChange={handleSearch}
        clearable
      />
    ) : null;

  const noMatches =
    isItemsMode && searchable && records.length > 0 && visibleRecords.length === 0 ? (
      <Text variant="microcopy">{labels.noMatches}</Text>
    ) : null;

  // Stacked layout: a compact native Select replaces the side nav (route
  // navigation keeps the SideNav, since PageSideNavItem owns its routing).
  const stackedPicker = (() => {
    if (isItemsMode) {
      return (
        <Select
          name="master-detail-record"
          label={navHeading || labels.selectLabel}
          value={selectedId ?? undefined}
          options={visibleRecords.map((item) => ({ label: titleOf(item), value: getItemId(item, itemIdField) }))}
          onChange={(value) => {
            const item = records.find((r) => getItemId(r, itemIdField) === String(value));
            if (item) selectRecord(item);
          }}
        />
      );
    }
    if (routeNav) return sideNav;
    const options = flattenSections(sections)
      .filter(isSelectableSection)
      .map((section) => ({ label: nodeTextOr(section.title, section.id), value: section.id }));
    return (
      <Select
        name="master-detail-section"
        label={navHeading || labels.selectLabel}
        value={activeSectionId ?? undefined}
        options={options}
        onChange={(value) => {
          const section = findSection(sections, value);
          if (section) setSectionValue(section.id, section);
        }}
      />
    );
  })();

  // ── Workspace ────────────────────────────────────────────────────────────
  const errorState = error ? (
    <PageError
      title={typeof error === "string" ? error : labels.errorTitle}
      message={labels.errorMessage}
      retryLabel={labels.retry}
      onRetry={onRetry}
    />
  ) : null;

  const emptyNode =
    emptyState !== undefined ? emptyState : <PageEmpty title={labels.emptyTitle} message={labels.emptyMessage} />;

  const workspace = (() => {
    if (loading) return <PageLoading label={labels.loading} />;
    if (errorState) return errorState;
    if (isItemsMode) {
      if (records.length === 0) return emptyNode;
      if (!selectedRecord) {
        return <PageEmpty title={labels.noSelectionTitle} message={labels.noSelectionMessage} imageWidth={140} />;
      }
      return typeof renderDetail === "function" ? renderDetail(selectedRecord) : children;
    }
    if (currentSection) {
      const content =
        typeof currentSection.render === "function"
          ? currentSection.render(currentSection)
          : typeof renderSection === "function"
            ? renderSection(currentSection)
            : children;
      if (currentSection.showHeader === false || currentSection.title == null) return content;
      return (
        <Flex direction="column" gap="md">
          <SectionHeader title={currentSection.title} description={currentSection.description} />
          {content}
        </Flex>
      );
    }
    return children ?? null;
  })();

  // Record lists hide the nav while loading, failed, or empty so the state
  // gets the full width; section nav stays put around its content.
  const showNav = isItemsMode ? !loading && !errorState && records.length > 0 : sections.length > 0;

  // ── Header ───────────────────────────────────────────────────────────────
  const headerNode =
    header === "page" ? (
      <NativePageChrome
        title={title}
        breadcrumbs={breadcrumbs}
        primaryAction={primaryAction}
        secondaryActions={secondaryActions}
      />
    ) : header === "inline" ? (
      <InlineHeader
        title={title}
        description={description}
        primaryAction={primaryAction}
        secondaryActions={secondaryActions}
        actions={headerActions}
      />
    ) : null;
  // In page mode the title lives in the host chrome; description and any
  // extra header actions stay in-flow above the workspace.
  const pageIntro =
    header === "page" && (description != null || headerActions != null) ? (
      <Flex direction="row" justify="between" align="center" gap="sm" wrap="wrap">
        <Box flex={1}>{description != null ? <Text variant="microcopy">{description}</Text> : null}</Box>
        {headerActions ?? null}
      </Flex>
    ) : null;

  // HubSpot's native SideNavItem extends its active highlight ~14px to the left
  // of <SideNav>. Giving SideNav a 16px left gutter (empty Box + gap="md") stops
  // ancestor Flex overflow rules from clipping the active pill & status dot.
  const insetSideNav = (
    <Flex direction="row" gap="md" wrap="nowrap">
      <Box />
      <Box flex={1}>{sideNav}</Box>
    </Flex>
  );

  const navColumn = (
    <Flex direction="column" gap="sm">
      {searchBox}
      {noMatches}
      {insetSideNav}
    </Flex>
  );

  const body = !showNav ? (
    workspace
  ) : layout === "stacked" ? (
    <Flex direction="column" gap="md">
      {searchBox}
      {noMatches}
      {stackedPicker}
      <Divider size="sm" />
      {workspace}
    </Flex>
  ) : (
    <Flex direction="row" gap="lg" align="start" wrap="nowrap">
      <Box flex={navFlex}>{navColumn}</Box>
      <Box flex={contentFlex}>{workspace}</Box>
    </Flex>
  );

  return (
    <Flex direction="column" gap="md">
      {headerNode}
      {pageIntro}
      {body}
    </Flex>
  );
};

MasterDetailPage.displayName = "MasterDetailPage";
