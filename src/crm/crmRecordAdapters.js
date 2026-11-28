// ═══════════════════════════════════════════════════════════════════════════
// crmRecordAdapters — `hs-uix/crm` adapters over @hubspot/ui-extensions 1.2.0's
// stable record-data hooks:
//   - useRecordProperties / useRecordPropertiesCurrent
//   - useRecordAssociations / useRecordAssociationsCurrent
//
// Plus CrmAssociationsDataTable, the association-backed sibling of
// CrmDataTable that works both on the current CRM record and for any
// arbitrary record (including App Pages and Settings extensions).
//
// v3.0 contract: static imports only (no `useCrmProperties` / `useAssociations`
// fallbacks) and `pageSize` everywhere (no `pageLength`).
// ═══════════════════════════════════════════════════════════════════════════

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRecordAssociations, useRecordProperties } from "@hubspot/ui-extensions";
import { useRecordAssociationsCurrent, useRecordPropertiesCurrent } from "@hubspot/ui-extensions/crm";
import { DataTable } from "../datatable/DataTable.jsx";
import { getByPath } from "../utils/objectPath.js";
import { normalizeUnifiedFormat, resolveCrmObjectType } from "./crmSearchAdapters.js";
import {
  DEFAULT_CRM_FORMAT,
  EMPTY_ARRAY,
  EMPTY_OBJECT,
  buildAutoFiltersFromRows,
  coerceError,
  inferCrmColumns,
  isPlainObject,
  normalizeAutoFilterFields,
  prettifyPropertyName,
  useAccumulatedRows,
} from "./crmShared.js";

// ---------------------------------------------------------------------------
// Association normalization
// ---------------------------------------------------------------------------

/**
 * Flatten one AssociationResult (`{ toObjectId, associationTypes, properties }`)
 * into a table/card-ready row object with top-level properties, `id`,
 * `objectId`, `toObjectId`, `associationTypes`, and `associationLabels`.
 */
export const normalizeCrmAssociationRecord = (record, options = EMPTY_OBJECT) => {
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
    record?.toObjectId ??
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

  const associationTypes = Array.isArray(record?.associationTypes)
    ? record.associationTypes
    : EMPTY_ARRAY;
  const associationLabels = associationTypes
    .map((type) => type?.label)
    .filter((label) => label != null && label !== "");

  return {
    ...(flattenProperties ? flattened : EMPTY_OBJECT),
    ...record,
    [idField]: objectId,
    [objectIdField]: objectId,
    toObjectId: record?.toObjectId ?? objectId,
    associationTypes,
    associationLabels,
    [propertiesKey]: properties,
  };
};

export const normalizeCrmAssociationRows = (response, options = EMPTY_OBJECT) => {
  const records = Array.isArray(response)
    ? response
    : response?.results || response?.data || EMPTY_ARRAY;
  return records.map((record) => normalizeCrmAssociationRecord(record, options));
};

// ---------------------------------------------------------------------------
// Data source shaping
// ---------------------------------------------------------------------------

const resolveOverride = (override, response, fallback) =>
  typeof override === "function" ? override(response) : override ?? fallback;

const shapePropertiesDataSource = (response) => ({
  properties: response?.properties || EMPTY_OBJECT,
  data: response?.properties || EMPTY_OBJECT,
  response,
  loading: !!response?.isLoading,
  isLoading: !!response?.isLoading,
  isRefetching: !!response?.isRefetching,
  error: coerceError(response?.error),
  refetch: response?.refetch,
});

const shapeAssociationDataSource = ({ response, mapResponse, row, rowIdField, loading, error }) => {
  const rows = mapResponse
    ? mapResponse(response)
    : normalizeCrmAssociationRows(response, { idField: rowIdField, ...(row || EMPTY_OBJECT) });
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
    refetch: response?.refetch,
    rowIdField,
  };
};

const withFormat = (format) =>
  format !== undefined ? { format: normalizeUnifiedFormat(format) } : EMPTY_OBJECT;

const withPageSize = (pageSize) => (pageSize !== undefined ? { pageSize } : EMPTY_OBJECT);

// ---------------------------------------------------------------------------
// Property hooks
// ---------------------------------------------------------------------------

/**
 * Data source hook backed by `useRecordProperties` (works across all extension
 * points for any CRM record).
 */
export const useRecordPropertiesDataSource = (options = EMPTY_OBJECT) => {
  const { objectType, recordId, properties = EMPTY_ARRAY, format } = options;
  const hookOptions = useMemo(
    () => ({
      objectType: resolveCrmObjectType(objectType),
      recordId,
      properties,
      ...withFormat(format),
    }),
    [objectType, recordId, properties, format]
  );

  const response = useRecordProperties(hookOptions);
  return useMemo(() => shapePropertiesDataSource(response), [response]);
};

/**
 * Data source hook backed by `useRecordPropertiesCurrent` (CRM record
 * extension points — reads the record the card is rendered on).
 */
export const useCurrentRecordPropertiesDataSource = (options = EMPTY_OBJECT) => {
  const { properties = EMPTY_ARRAY, format } = options;
  const hookOptions = useMemo(
    () => ({ properties, ...withFormat(format) }),
    [properties, format]
  );

  const response = useRecordPropertiesCurrent(hookOptions);
  return useMemo(() => shapePropertiesDataSource(response), [response]);
};

// ---------------------------------------------------------------------------
// Association hooks
// ---------------------------------------------------------------------------

/**
 * Data source hook backed by `useRecordAssociations` (works across all
 * extension points for any CRM record).
 */
export const useRecordAssociationsDataSource = (options = EMPTY_OBJECT) => {
  const {
    fromObjectType,
    fromRecordId,
    toObjectType,
    properties = EMPTY_ARRAY,
    pageSize,
    format,
    row,
    rowIdField = "toObjectId",
    loading,
    error,
    mapResponse,
  } = options;

  const hookOptions = useMemo(
    () => ({
      fromObjectType: resolveCrmObjectType(fromObjectType),
      fromRecordId,
      toObjectType: resolveCrmObjectType(toObjectType),
      properties,
      ...withPageSize(pageSize),
      ...withFormat(format),
    }),
    [fromObjectType, fromRecordId, toObjectType, properties, pageSize, format]
  );

  const response = useRecordAssociations(hookOptions);

  return useMemo(
    () => shapeAssociationDataSource({ response, mapResponse, row, rowIdField, loading, error }),
    [response, mapResponse, row, rowIdField, loading, error]
  );
};

/**
 * Data source hook backed by `useRecordAssociationsCurrent` (CRM record
 * extension points — associations of the record the card is rendered on).
 */
export const useCurrentRecordAssociationsDataSource = (options = EMPTY_OBJECT) => {
  const {
    toObjectType,
    properties = EMPTY_ARRAY,
    pageSize,
    format,
    row,
    rowIdField = "toObjectId",
    loading,
    error,
    mapResponse,
  } = options;

  const hookOptions = useMemo(
    () => ({
      toObjectType: resolveCrmObjectType(toObjectType),
      properties,
      ...withPageSize(pageSize),
      ...withFormat(format),
    }),
    [toObjectType, properties, pageSize, format]
  );

  const response = useRecordAssociationsCurrent(hookOptions);

  return useMemo(
    () => shapeAssociationDataSource({ response, mapResponse, row, rowIdField, loading, error }),
    [response, mapResponse, row, rowIdField, loading, error]
  );
};

// ---------------------------------------------------------------------------
// CrmAssociationsDataTable
// ---------------------------------------------------------------------------

const AssociationsTableView = ({
  dataSource,
  toObjectType,
  properties = EMPTY_ARRAY,
  columns,
  title,
  tablePageSize = 10,
  filters,
  autoFilters = false,
  autoFilterMaxOptions = 25,
  searchFields,
  searchPlaceholder,
  rowIdField = "toObjectId",
  queryKey,
  dataTableProps = EMPTY_OBJECT,
  ...props
}) => {
  const resolvedColumns = useMemo(() => columns || inferCrmColumns(properties), [columns, properties]);
  const autoFilterFields = useMemo(
    () => normalizeAutoFilterFields(autoFilters, properties),
    [autoFilters, properties]
  );
  const autoFilterLabelsRef = useRef({});
  const loadedRows = useAccumulatedRows(dataSource, queryKey, rowIdField);
  const [requestedPage, setRequestedPage] = useState(1);

  const ensurePageLoaded = useCallback(
    (page) => {
      const requiredRows = (Number(page) || 1) * tablePageSize;
      if (requiredRows <= loadedRows.length) return;
      if (!dataSource.hasMore || dataSource.loading || dataSource.isRefetching) return;
      dataSource.pagination?.nextPage?.();
    },
    [tablePageSize, loadedRows.length, dataSource.hasMore, dataSource.loading, dataSource.isRefetching, dataSource.pagination]
  );

  useEffect(() => {
    ensurePageLoaded(requestedPage);
  }, [requestedPage, ensurePageLoaded]);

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

  const objectLabel = prettifyPropertyName(toObjectType).toLowerCase();

  return React.createElement(DataTable, {
    title: title || `Associated ${objectLabel}`,
    data: loadedRows,
    loading: dataSource.loading || dataSource.isRefetching,
    error: dataSource.error,
    columns: resolvedColumns,
    rowIdField,
    pageSize: tablePageSize,
    filters: filters || generatedFilters,
    searchFields: searchFields || properties,
    searchPlaceholder: searchPlaceholder || `Search ${objectLabel}...`,
    onParamsChange: (next) => {
      setRequestedPage(next.page || 1);
      ensurePageLoaded(next.page);
    },
    ...dataTableProps,
    ...props,
  });
};

const useAssociationRowOptions = (mapRecord, rowIdField) =>
  useMemo(
    () => (mapRecord ? { idField: rowIdField, mapRecord } : { idField: rowIdField }),
    [mapRecord, rowIdField]
  );

const CurrentRecordAssociationsDataTable = ({
  toObjectType,
  properties = EMPTY_ARRAY,
  pageSize = 50,
  format = DEFAULT_CRM_FORMAT,
  mapRecord,
  rowIdField = "toObjectId",
  ...rest
}) => {
  const row = useAssociationRowOptions(mapRecord, rowIdField);
  const dataSourceOptions = useMemo(
    () => ({ toObjectType, properties, pageSize, format, rowIdField, row }),
    [toObjectType, properties, pageSize, format, rowIdField, row]
  );
  const dataSource = useCurrentRecordAssociationsDataSource(dataSourceOptions);
  const queryKey = `${toObjectType}|${properties.join(",")}|${pageSize}`;

  return React.createElement(AssociationsTableView, {
    dataSource,
    toObjectType,
    properties,
    rowIdField,
    queryKey,
    ...rest,
  });
};

const AnyRecordAssociationsDataTable = ({
  fromObjectType,
  fromRecordId,
  toObjectType,
  properties = EMPTY_ARRAY,
  pageSize = 50,
  format = DEFAULT_CRM_FORMAT,
  mapRecord,
  rowIdField = "toObjectId",
  ...rest
}) => {
  const row = useAssociationRowOptions(mapRecord, rowIdField);
  const dataSourceOptions = useMemo(
    () => ({ fromObjectType, fromRecordId, toObjectType, properties, pageSize, format, rowIdField, row }),
    [fromObjectType, fromRecordId, toObjectType, properties, pageSize, format, rowIdField, row]
  );
  const dataSource = useRecordAssociationsDataSource(dataSourceOptions);
  const queryKey = `${fromObjectType}|${fromRecordId}|${toObjectType}|${properties.join(",")}|${pageSize}`;

  return React.createElement(AssociationsTableView, {
    dataSource,
    toObjectType,
    properties,
    rowIdField,
    queryKey,
    ...rest,
  });
};

/**
 * DataTable backed by `useRecordAssociationsCurrent` (default, for CRM record
 * cards) or `useRecordAssociations` (when `fromObjectType` and `fromRecordId`
 * are provided — works on any extension point).
 *
 * `pageSize` is the associations batch fetched per request (default 50);
 * `tablePageSize` is the rows shown per table page (default 10).
 */
export const CrmAssociationsDataTable = (props) => {
  const { fromObjectType, fromRecordId } = props;
  if (fromObjectType != null && fromRecordId != null) {
    return React.createElement(AnyRecordAssociationsDataTable, props);
  }
  return React.createElement(CurrentRecordAssociationsDataTable, props);
};

CrmAssociationsDataTable.displayName = "CrmAssociationsDataTable";
