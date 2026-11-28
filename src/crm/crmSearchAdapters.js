// ═══════════════════════════════════════════════════════════════════════════
// crmSearchAdapters — `hs-uix/crm` adapters over @hubspot/ui-extensions 1.2.0's
// stable `useRecordSearch` hook:
//   - buildRecordSearchConfig / useRecordSearchDataSource / useRecordSearchOptions
//   - CrmDataTable and CrmKanban (CRM-backed DataTable / Kanban)
//
// v3.0 contract: static imports only (no `< 1.0` `useCrmSearch` fallback) and
// `pageSize` everywhere (no `pageLength`).
// ═══════════════════════════════════════════════════════════════════════════

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Flex, Text, useRecordSearch } from "@hubspot/ui-extensions";
import { DataTable } from "../datatable/DataTable.jsx";
import { Kanban } from "../kanban/Kanban.jsx";
import { getByPath } from "../utils/objectPath.js";
import {
  DEFAULT_CRM_FORMAT,
  EMPTY_ARRAY,
  EMPTY_OBJECT,
  buildAutoFiltersFromRows,
  coerceError,
  inferCrmColumns,
  isPlainObject,
  normalizeAutoFilterFields,
  pickArray,
  prettifyPropertyName,
  stableStringify,
  useAccumulatedRows,
} from "./crmShared.js";

const EMPTY_CRM_PARAMS = { search: "", filters: {}, sort: null };

const pickTotal = (response, fallbackLength) => {
  if (!response || Array.isArray(response)) return fallbackLength;
  return (
    response.total ??
    response.totalCount ??
    response.totalResults ??
    response.paging?.total ??
    fallbackLength
  );
};

// ---------------------------------------------------------------------------
// Object types
// ---------------------------------------------------------------------------

const CRM_OBJECT_TYPES = {
  contact: "0-1",
  contacts: "0-1",
  company: "0-2",
  companies: "0-2",
  deal: "0-3",
  deals: "0-3",
  ticket: "0-5",
  tickets: "0-5",
};

/**
 * Resolve friendly object names ("contact", "companies", …) to HubSpot object
 * type ids ("0-1", "0-2", …). Anything else (type ids, custom object names)
 * passes through untouched.
 */
export const resolveCrmObjectType = (objectType) =>
  (typeof objectType === "string" && CRM_OBJECT_TYPES[objectType.toLowerCase()]) || objectType;

// ---------------------------------------------------------------------------
// Record normalization
// ---------------------------------------------------------------------------

export const normalizeCrmSearchRecord = (record, options = EMPTY_OBJECT) => {
  const {
    idField = "id",
    objectIdField = "objectId",
    propertiesKey = "properties",
    flattenProperties = true,
    propertyValueKey,
    mapRecord,
  } = options;

  if (mapRecord) return mapRecord(record);

  const objectId =
    record?.objectId ??
    record?.id ??
    record?.hs_object_id ??
    getByPath(record, `${propertiesKey}.hs_object_id`);
  const properties = record?.[propertiesKey] || EMPTY_OBJECT;
  const flattened = {};

  if (flattenProperties && isPlainObject(properties)) {
    for (const [key, value] of Object.entries(properties)) {
      flattened[key] = propertyValueKey && isPlainObject(value) ? value[propertyValueKey] : value;
    }
  }

  return {
    ...(flattenProperties ? flattened : EMPTY_OBJECT),
    ...record,
    [idField]: objectId,
    [objectIdField]: objectId,
    [propertiesKey]: properties,
  };
};

export const normalizeCrmSearchRows = (response, options = EMPTY_OBJECT) =>
  pickArray(response).map((record) => normalizeCrmSearchRecord(record, options));

// ---------------------------------------------------------------------------
// Search config
// ---------------------------------------------------------------------------

// CRM search uses cursor (`after`) pagination, which is only deterministic over
// a TOTALLY-ordered result set. Without a unique tiebreaker, ties (or no sort at
// all) let the order drift between page requests — cursors then overlap, pages
// come back short, and hasMore lies (the "blank page 2" bug). Appending the
// unique `hs_object_id` key guarantees a stable order for any sort.
const STABLE_SORT_TIEBREAKER = { propertyName: "hs_object_id", direction: "ASCENDING" };

const withStableSort = (sorts) => {
  const base = Array.isArray(sorts) ? sorts : EMPTY_ARRAY;
  if (base.some((s) => s && s.propertyName === STABLE_SORT_TIEBREAKER.propertyName)) return base;
  return [...base, STABLE_SORT_TIEBREAKER];
};

const isEmptyFilterValue = (value) =>
  value === undefined ||
  value === null ||
  value === "" ||
  (Array.isArray(value) && value.length === 0);

// Lightweight default filter mapping for simple DataTable/Kanban select and
// dateRange filters. Anything complex should use `filterMap` for full HubSpot
// CRM search syntax.
const filtersFromPropertyMap = (filters, propertyMap) =>
  Object.entries(filters)
    .filter(([, value]) => !isEmptyFilterValue(value))
    .flatMap(([name, value]) => {
      const propertyName = propertyMap[name] || name;
      if (Array.isArray(value)) return [{ propertyName, operator: "IN", values: value }];
      if (isPlainObject(value) && (value.from || value.to)) {
        const range = [];
        if (value.from) range.push({ propertyName, operator: "GTE", value: value.from });
        if (value.to) range.push({ propertyName, operator: "LTE", value: value.to });
        return range;
      }
      return [{ propertyName, operator: "EQ", value }];
    });

/**
 * Flatten legacy `{ propertiesToFormat, formattingOptions: {...} }` input into
 * the flat `UnifiedFormattingOptions` shape 1.2.0 hooks expect. Flat input
 * passes through unchanged; non-objects return `undefined`.
 */
export const normalizeUnifiedFormat = (format) => {
  if (!format || typeof format !== "object") return undefined;
  if (!format.formattingOptions || typeof format.formattingOptions !== "object") return format;
  const { formattingOptions, ...rest } = format;
  return { ...formattingOptions, ...rest };
};

/**
 * Translate collection params (`{ search, filters, sort }` from DataTable /
 * Kanban `onParamsChange`) plus static options into a `useRecordSearch` config.
 */
export const buildRecordSearchConfig = (params = EMPTY_OBJECT, options = EMPTY_OBJECT) => {
  const {
    objectType,
    properties = EMPTY_ARRAY,
    query,
    filterGroups,
    sorts,
    pageSize,
    format,
    propertyMap = EMPTY_OBJECT,
    filterMap,
    sortMap,
    baseConfig = EMPTY_OBJECT,
  } = options;

  const mappedFilterGroups = filterMap
    ? filterMap(params.filters || EMPTY_OBJECT, params)
    : filterGroups;
  const mappedSorts = sortMap ? sortMap(params.sort || EMPTY_OBJECT, params) : sorts;
  const resolvedFormat = normalizeUnifiedFormat(format ?? baseConfig.format);

  const config = {
    ...baseConfig,
    objectType: resolveCrmObjectType(objectType || baseConfig.objectType),
    properties: properties.length ? properties : baseConfig.properties,
    query: query ?? params.search ?? baseConfig.query,
    filterGroups: mappedFilterGroups ?? baseConfig.filterGroups,
    sorts: withStableSort(mappedSorts ?? baseConfig.sorts),
    pageSize: pageSize ?? params.pageSize ?? baseConfig.pageSize,
    format: resolvedFormat,
  };

  if (!filterMap && propertyMap && Object.keys(propertyMap).length && params.filters) {
    const filters = filtersFromPropertyMap(params.filters, propertyMap);
    if (filters.length) config.filterGroups = [{ filters }];
  }

  Object.keys(config).forEach((key) => config[key] === undefined && delete config[key]);
  return config;
};

// ---------------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------------

const resolveOverride = (override, response, fallback) =>
  typeof override === "function" ? override(response) : override ?? fallback;

/**
 * Data source hook over `useRecordSearch`. Returns table-ready `rows` plus
 * `loading` / `error` / `totalCount` / `hasMore` / `pagination` / `refetch`.
 *
 * Pass a memoized `options` object (and `params`) — a new object each render
 * rebuilds the search config.
 */
export const useRecordSearchDataSource = (params = EMPTY_OBJECT, options = EMPTY_OBJECT) => {
  const { row, rowIdField = "id", totalCount, loading, error, mapResponse } = options;

  const config = useMemo(() => buildRecordSearchConfig(params, options), [params, options]);
  const response = useRecordSearch(config);

  return useMemo(() => {
    const rows = mapResponse
      ? mapResponse(response)
      : normalizeCrmSearchRows(response, { idField: rowIdField, ...(row || EMPTY_OBJECT) });
    const isLoading = !!resolveOverride(loading, response, !!response?.isLoading);

    return {
      data: rows,
      rows,
      response,
      pagination: response?.pagination,
      hasMore: response?.pagination?.hasNextPage ?? response?.hasMore ?? false,
      loading: isLoading,
      isLoading,
      isRefetching: !!response?.isRefetching,
      error: resolveOverride(error, response, coerceError(response?.error)),
      totalCount: resolveOverride(totalCount, response, pickTotal(response, rows.length)),
      refetch: response?.refetch,
      rowIdField,
    };
  }, [response, mapResponse, row, rowIdField, totalCount, loading, error]);
};

/** Map a normalized CRM row to a `{ label, value, description? }` option. */
export const crmSearchResultToOption = (row, options = EMPTY_OBJECT) => {
  const {
    label = "name",
    value = "objectId",
    description,
    fallbackLabel = "Untitled record",
    mapOption,
  } = options;
  if (mapOption) return mapOption(row);
  const option = {
    label: getByPath(row, label) ?? getByPath(row, "properties.name") ?? fallbackLabel,
    value: getByPath(row, value) ?? getByPath(row, "id") ?? getByPath(row, "objectId"),
  };
  const desc = description ? getByPath(row, description) : undefined;
  if (desc != null && desc !== "") option.description = desc;
  return option;
};

/** `useRecordSearchDataSource` plus select-ready `options`. */
export const useRecordSearchOptions = (params = EMPTY_OBJECT, options = EMPTY_OBJECT) => {
  const dataSource = useRecordSearchDataSource(params, options);
  const optionConfig = options.option || options;

  return useMemo(
    () => ({
      ...dataSource,
      options: dataSource.rows.map((row) => crmSearchResultToOption(row, optionConfig)),
    }),
    [dataSource, optionConfig]
  );
};

export const makeCrmSearchSelectField = (field, searchOptions) => ({
  type: "select",
  ...field,
  options: searchOptions.options || EMPTY_ARRAY,
  loading: searchOptions.loading || searchOptions.isLoading || field?.loading,
});

export const makeCrmSearchMultiSelectField = (field, searchOptions) => ({
  type: "multiselect",
  ...field,
  options: searchOptions.options || EMPTY_ARRAY,
  loading: searchOptions.loading || searchOptions.isLoading || field?.loading,
});

// ---------------------------------------------------------------------------
// Shared wiring for CrmDataTable / CrmKanban
// ---------------------------------------------------------------------------

const defaultCrmMapRecord = (record) => ({ objectId: record.objectId, ...record.properties });

// Default sort translator: maps the active table sort ({ field, direction }) to
// CRM `sorts`, honoring propertyMap for renamed columns. Users only need a
// custom sortMap for non-trivial cases.
const crmSortsFromState = (sort, propertyMap) => {
  if (!sort || !sort.field || !sort.direction || sort.direction === "none") return undefined;
  const propertyName = (propertyMap && propertyMap[sort.field]) || sort.field;
  return [{ propertyName, direction: sort.direction === "descending" ? "DESCENDING" : "ASCENDING" }];
};

/**
 * Everything CrmDataTable and CrmKanban share: stable search options, the
 * sticky client→server query switch, cursor-page accumulation, and auto filters.
 *
 * Hybrid model: fetch ONE batch (`pageSize` records) and let the collection do
 * search / filter / sort in memory while the whole result set fits. Once a
 * fetch comes back capped (more matches than loaded), live params are fed to
 * the CRM query so they reach the whole dataset. `serverSide` forces that from
 * the first render.
 */
const useCrmCollectionSource = ({
  objectType,
  properties,
  pageSize,
  serverSide,
  format,
  filterMap,
  propertyMap,
  sortMap,
  mapRecord,
  rowIdField,
  autoFilters,
  autoFilterMaxOptions,
}) => {
  const [params, setParams] = useState(EMPTY_CRM_PARAMS);
  const defaultPropertyMap = useMemo(
    () => Object.fromEntries(properties.map((property) => [property, property])),
    [properties]
  );
  const effectivePropertyMap = propertyMap || defaultPropertyMap;
  const resolvedSortMap = useMemo(
    () => sortMap || ((sort) => crmSortsFromState(sort, effectivePropertyMap)),
    [sortMap, effectivePropertyMap]
  );
  const resolvedMapRecord = mapRecord || defaultCrmMapRecord;
  const resolvedObjectType = resolveCrmObjectType(objectType);

  // Stable options so the underlying useRecordSearch config doesn't churn every
  // render (which would otherwise reset the CRM search request state).
  const dataSourceOptions = useMemo(
    () => ({
      objectType: resolvedObjectType,
      properties,
      pageSize,
      format,
      filterMap,
      propertyMap: effectivePropertyMap,
      sortMap: resolvedSortMap,
      rowIdField,
      row: { idField: rowIdField, mapRecord: resolvedMapRecord },
    }),
    [resolvedObjectType, properties, pageSize, format, filterMap, effectivePropertyMap, resolvedSortMap, rowIdField, resolvedMapRecord]
  );

  const [serverQuerying, setServerQuerying] = useState(!!serverSide);
  const effectiveParams = serverQuerying ? params : EMPTY_CRM_PARAMS;
  const dataSource = useRecordSearchDataSource(effectiveParams, dataSourceOptions);

  const queryKey = useMemo(
    () => stableStringify({ effectiveParams, objectType: resolvedObjectType, properties, pageSize }),
    [effectiveParams, resolvedObjectType, properties, pageSize]
  );
  const loadedRows = useAccumulatedRows(dataSource, queryKey, rowIdField);

  // Sticky: once we know the dataset exceeds what's loaded, keep querying the
  // server for search / filter / sort.
  useEffect(() => {
    if (!serverQuerying && typeof dataSource.totalCount === "number" && dataSource.totalCount > loadedRows.length) {
      setServerQuerying(true);
    }
  }, [serverQuerying, dataSource.totalCount, loadedRows.length]);

  const autoFilterFields = useMemo(
    () => normalizeAutoFilterFields(autoFilters, properties),
    [autoFilters, properties]
  );
  const autoFilterLabelsRef = useRef({});
  const generatedFilters = useMemo(
    () =>
      buildAutoFiltersFromRows({
        rows: loadedRows,
        fields: autoFilterFields,
        labelsRef: autoFilterLabelsRef,
        maxOptions: autoFilterMaxOptions,
      }),
    [loadedRows, autoFilterFields, autoFilterMaxOptions]
  );

  const busy = dataSource.loading || dataSource.isRefetching;
  const loadNextPage = useCallback(() => {
    if (!dataSource.hasMore || busy) return;
    dataSource.pagination?.nextPage?.();
  }, [dataSource.hasMore, busy, dataSource.pagination]);

  return { dataSource, loadedRows, setParams, generatedFilters, busy, loadNextPage };
};

const withCapNotice = (content, { total, loadedCount, hasMore, moreHint }) => {
  const capped = typeof total === "number" && total > loadedCount;
  if (!capped) return content;
  return React.createElement(
    Flex,
    { direction: "column", gap: "xs" },
    React.createElement(
      Text,
      { variant: "microcopy" },
      hasMore
        ? `Loaded ${loadedCount} of ${total} matching. ${moreHint}`
        : `Showing ${loadedCount} of ${total} matching. Refine your search or filters to narrow the results.`
    ),
    content
  );
};

// ---------------------------------------------------------------------------
// CrmDataTable
// ---------------------------------------------------------------------------

/**
 * DataTable backed by HubSpot's `useRecordSearch` in a few lines.
 *
 *   <CrmDataTable objectType="contacts" properties={["firstname", "lastname", "email"]} />
 *
 * `pageSize` is the CRM batch fetched per `useRecordSearch` request (default
 * 100, the CRM search max); `tablePageSize` is the rows shown per table page
 * (default 10). Table pagination stays client-side over the loaded batches and
 * fetches the next CRM page on demand.
 */
export const CrmDataTable = ({
  objectType,
  properties = EMPTY_ARRAY,
  columns,
  title,
  pageSize = 100,
  tablePageSize = 10,
  serverSide = false,
  filters,
  autoFilters = false,
  autoFilterMaxOptions = 25,
  filterMap,
  propertyMap,
  sortMap,
  searchFields,
  searchPlaceholder,
  format = DEFAULT_CRM_FORMAT,
  mapRecord,
  rowIdField = "objectId",
  dataTableProps = EMPTY_OBJECT,
  ...props
}) => {
  const { dataSource, loadedRows, setParams, generatedFilters, busy, loadNextPage } =
    useCrmCollectionSource({
      objectType,
      properties,
      pageSize,
      serverSide,
      format,
      filterMap,
      propertyMap,
      sortMap,
      mapRecord,
      rowIdField,
      autoFilters,
      autoFilterMaxOptions,
    });

  const resolvedColumns = useMemo(() => columns || inferCrmColumns(properties), [columns, properties]);
  const [requestedPage, setRequestedPage] = useState(1);

  const ensurePageLoaded = useCallback(
    (page) => {
      const requiredRows = (Number(page) || 1) * tablePageSize;
      if (requiredRows <= loadedRows.length) return;
      loadNextPage();
    },
    [tablePageSize, loadedRows.length, loadNextPage]
  );

  useEffect(() => {
    ensurePageLoaded(requestedPage);
  }, [requestedPage, ensurePageLoaded]);

  const objectLabel = prettifyPropertyName(objectType);

  // Always a client-side table (pagination in-memory over the fetched rows).
  // We only LISTEN for search / filter / sort via onParamsChange; when
  // server-querying, storing them refetches a fresh batch, otherwise it's a
  // harmless no-op the in-memory table already handled.
  const table = React.createElement(DataTable, {
    title: title || `${objectLabel} records`,
    data: loadedRows,
    loading: busy,
    error: dataSource.error,
    columns: resolvedColumns,
    rowIdField,
    pageSize: tablePageSize,
    clientTotalCount: dataSource.totalCount,
    filters: filters || generatedFilters,
    searchFields: searchFields || properties,
    searchPlaceholder: searchPlaceholder || `Search ${objectLabel.toLowerCase()}...`,
    searchDebounce: 300,
    onParamsChange: (next) => {
      setParams((prev) => ({ ...prev, search: next.search, filters: next.filters, sort: next.sort }));
      setRequestedPage(next.page || 1);
      ensurePageLoaded(next.page);
    },
    ...dataTableProps,
    ...props,
  });

  return withCapNotice(table, {
    total: dataSource.totalCount,
    loadedCount: loadedRows.length,
    hasMore: dataSource.hasMore,
    moreHint: "Use the table pagination to load more CRM results.",
  });
};

// ---------------------------------------------------------------------------
// CrmKanban
// ---------------------------------------------------------------------------

/**
 * CrmKanban — the Kanban analog of CrmDataTable.
 *
 * Fetches `pageSize` records (default 100) per `useRecordSearch` request and
 * lets Kanban do search / filter / sort client-side by default. Stages are
 * optional: pass `stages` when you know the pipeline (recommended — real
 * labels), otherwise they're auto-derived from the loaded `groupBy` values,
 * labelled via `stageLabels` (object or fn) or prettified.
 *
 *   <CrmKanban objectType="deals" properties={DEAL_PROPS} groupBy="dealstage" />
 */
export const CrmKanban = ({
  objectType,
  properties = EMPTY_ARRAY,
  groupBy,
  stages,
  stageLabels,
  title,
  pageSize = 100,
  serverSide = false,
  filters,
  autoFilters = false,
  autoFilterMaxOptions = 25,
  filterMap,
  propertyMap,
  sortMap,
  searchFields,
  searchPlaceholder,
  format = DEFAULT_CRM_FORMAT,
  mapRecord,
  rowIdField = "objectId",
  stageMeta,
  onLoadMore,
  kanbanProps = EMPTY_OBJECT,
  ...props
}) => {
  const { dataSource, loadedRows, setParams, generatedFilters, busy, loadNextPage } =
    useCrmCollectionSource({
      objectType,
      properties,
      pageSize,
      serverSide,
      format,
      filterMap,
      propertyMap,
      sortMap,
      mapRecord,
      rowIdField,
      autoFilters,
      autoFilterMaxOptions,
    });

  const handleLoadMore = useCallback(
    (stage) => {
      if (onLoadMore) onLoadMore(stage);
      else loadNextPage();
    },
    [onLoadMore, loadNextPage]
  );

  // Stages: explicit pass-through, else auto-derive from the loaded groupBy
  // values (first-seen order) with stageLabels / prettified labels.
  const resolvedStages = useMemo(() => {
    if (stages) return stages;
    const seen = [];
    for (const row of loadedRows) {
      const value = typeof groupBy === "function" ? groupBy(row) : row[groupBy];
      if (value != null && value !== "" && !seen.includes(value)) seen.push(value);
    }
    return seen.map((value) => ({
      value,
      label:
        typeof stageLabels === "function"
          ? stageLabels(value)
          : (stageLabels && stageLabels[value]) || prettifyPropertyName(String(value)),
    }));
  }, [stages, stageLabels, loadedRows, groupBy]);

  // While more CRM pages exist, every column offers "Load more" (the CRM page
  // isn't stage-scoped, so any column's button fetches the next batch).
  const resolvedStageMeta = useMemo(() => {
    if (stageMeta || !dataSource.hasMore) return stageMeta;
    return Object.fromEntries(
      resolvedStages.map((stage) => [
        stage.value,
        { hasMore: true, loading: busy, totalCount: dataSource.totalCount },
      ])
    );
  }, [stageMeta, dataSource.hasMore, busy, dataSource.totalCount, resolvedStages]);

  const objectLabel = prettifyPropertyName(objectType);

  const board = React.createElement(Kanban, {
    title: title || `${objectLabel} board`,
    data: loadedRows,
    loading: busy,
    error: dataSource.error,
    rowIdField,
    groupBy,
    stages: resolvedStages,
    stageMeta: resolvedStageMeta,
    onLoadMore: dataSource.hasMore || onLoadMore ? handleLoadMore : undefined,
    filters: filters || generatedFilters,
    searchFields: searchFields || properties,
    searchPlaceholder: searchPlaceholder || `Search ${objectLabel.toLowerCase()}...`,
    searchDebounce: 300,
    onParamsChange: (next) => {
      setParams((prev) => ({ ...prev, search: next.search, filters: next.filters }));
    },
    ...kanbanProps,
    ...props,
  });

  return withCapNotice(board, {
    total: dataSource.totalCount,
    loadedCount: loadedRows.length,
    hasMore: dataSource.hasMore,
    moreHint: "Use Load more to fetch more CRM results.",
  });
};

CrmDataTable.displayName = "CrmDataTable";
CrmKanban.displayName = "CrmKanban";
