// ═══════════════════════════════════════════════════════════════════════════
// crmRecordAdapters — adapters for @hubspot/ui-extensions 1.2.0's stable
// record-data hooks:
//   - useRecordProperties / useRecordPropertiesCurrent
//   - useRecordAssociations / useRecordAssociationsCurrent
//
// Plus CrmAssociationsDataTable, the association-backed sibling of
// CrmDataTable that works both on the current CRM record and for any
// arbitrary record (including App Pages and Settings extensions).
// ═══════════════════════════════════════════════════════════════════════════

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as HubSpot from "@hubspot/ui-extensions";
import * as HubSpotCrm from "@hubspot/ui-extensions/crm";
import { DataTable } from "../datatable/DataTable.jsx";
import { getByPath } from "./objectPath.js";
import { normalizeUnifiedFormat, resolveCrmObjectType } from "./crmSearchAdapters.js";

const EMPTY_ARRAY = [];
const EMPTY_OBJECT = {};
const DEFAULT_CRM_FORMAT = { propertiesToFormat: "all" };

const HAS_RECORD_PROPERTIES_CURRENT =
  typeof HubSpotCrm.useRecordPropertiesCurrent === "function";
const HAS_RECORD_ASSOCIATIONS_CURRENT =
  typeof HubSpotCrm.useRecordAssociationsCurrent === "function";

const isPlainObject = (value) =>
  value != null && Object.prototype.toString.call(value) === "[object Object]";

const coerceError = (error) => {
  if (!error) return false;
  if (typeof error === "string") return error;
  if (error.message) return error.message;
  return true;
};

const toLegacyFetchHookOptions = (format) => {
  if (!format || typeof format !== "object") return undefined;
  if (format.formattingOptions) return format;
  const { propertiesToFormat, ...formattingOptions } = format;
  const hasFormattingOptions = Object.keys(formattingOptions).length > 0;
  return {
    ...(propertiesToFormat !== undefined ? { propertiesToFormat } : {}),
    ...(hasFormattingOptions ? { formattingOptions } : {}),
  };
};

const prettifyPropertyName = (name) =>
  String(name || "")
    .replace(/^hs_/, "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

const inferColumns = (properties = EMPTY_ARRAY) =>
  properties.map((property) => ({
    field: property,
    label: prettifyPropertyName(property),
    sortable: true,
  }));

const appendUniqueRows = (previousRows, nextRows, rowIdField) => {
  if (!previousRows.length) return nextRows || EMPTY_ARRAY;
  if (!nextRows?.length) return previousRows;
  const seen = new Set(
    previousRows.map((row) => getByPath(row, rowIdField) ?? row?.toObjectId ?? row?.objectId ?? row?.id)
  );
  const additions = nextRows.filter((row) => {
    const id = getByPath(row, rowIdField) ?? row?.toObjectId ?? row?.objectId ?? row?.id;
    if (id == null) return true;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
  return additions.length ? [...previousRows, ...additions] : previousRows;
};

const normalizeAutoFilterFields = (autoFilters, properties = EMPTY_ARRAY) => {
  if (!autoFilters) return EMPTY_ARRAY;
  if (Array.isArray(autoFilters)) return autoFilters;
  if (typeof autoFilters === "object" && Array.isArray(autoFilters.fields)) return autoFilters.fields;
  return properties.filter(
    (property) =>
      !["id", "objectId", "toObjectId", "hs_object_id", "email", "firstname", "lastname", "name", "domain"].includes(property)
  );
};

const buildAutoFiltersFromRows = ({ rows, fields, labelsRef, maxOptions = 25 }) => {
  if (!fields.length) return EMPTY_ARRAY;
  for (const row of rows || EMPTY_ARRAY) {
    for (const field of fields) {
      const value = getByPath(row, field);
      if (value == null || value === "" || Array.isArray(value) || isPlainObject(value)) continue;
      if (!labelsRef.current[field]) labelsRef.current[field] = new Map();
      const map = labelsRef.current[field];
      if (map.size < maxOptions || map.has(value)) map.set(value, String(value));
    }
  }

  return fields
    .map((field) => {
      const map = labelsRef.current[field];
      if (!map || map.size === 0 || map.size > maxOptions) return null;
      return {
        name: field,
        label: prettifyPropertyName(field),
        placeholder: `Any ${prettifyPropertyName(field).toLowerCase()}`,
        options: Array.from(map.entries()).map(([value, label]) => ({ value, label })),
      };
    })
    .filter(Boolean);
};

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
      flattened[key] =
        propertyValueKey && isPlainObject(value) ? value[propertyValueKey] : value;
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

const shapeAssociationDataSource = ({
  response,
  mapResponse,
  row,
  rowIdField,
  loading,
  error,
}) => {
  const rows = mapResponse
    ? mapResponse(response)
    : normalizeCrmAssociationRows(response, { idField: rowIdField, ...(row || EMPTY_OBJECT) });

  return {
    data: rows,
    rows,
    response,
    pagination: response?.pagination,
    hasMore: response?.pagination?.hasNextPage ?? response?.hasMore ?? false,
    loading: typeof loading === "function" ? loading(response) : loading ?? !!response?.isLoading,
    isLoading: typeof loading === "function" ? loading(response) : loading ?? !!response?.isLoading,
    isRefetching: !!response?.isRefetching,
    error: typeof error === "function" ? error(response) : error ?? coerceError(response?.error),
    refetch: response?.refetch,
    rowIdField,
  };
};

/**
 * Data source hook backed by `@hubspot/ui-extensions`'s `useRecordProperties`
 * (works across all extension points for any CRM record).
 */
export const useRecordPropertiesDataSource = (options = EMPTY_OBJECT) => {
  const { objectType, recordId, properties = EMPTY_ARRAY, format } = options;
  const hookOptions = useMemo(
    () => ({
      objectType: resolveCrmObjectType(objectType),
      recordId,
      properties,
      ...(format !== undefined ? { format: normalizeUnifiedFormat(format) } : {}),
    }),
    [objectType, recordId, properties, format]
  );

  const response = HubSpot.useRecordProperties(hookOptions);

  return useMemo(
    () => ({
      properties: response?.properties || EMPTY_OBJECT,
      data: response?.properties || EMPTY_OBJECT,
      response,
      loading: !!response?.isLoading,
      isLoading: !!response?.isLoading,
      isRefetching: !!response?.isRefetching,
      error: coerceError(response?.error),
      refetch: response?.refetch,
    }),
    [response]
  );
};

/**
 * Data source hook backed by `@hubspot/ui-extensions/crm`'s
 * `useRecordPropertiesCurrent` (with fallback to `useCrmProperties` on older SDKs).
 */
export const useCurrentRecordPropertiesDataSource = (options = EMPTY_OBJECT) => {
  const { properties = EMPTY_ARRAY, format } = options;
  const hookOptions = useMemo(
    () => ({
      properties,
      ...(format !== undefined ? { format: normalizeUnifiedFormat(format) } : {}),
    }),
    [properties, format]
  );
  const legacyFormat = useMemo(
    () => (HAS_RECORD_PROPERTIES_CURRENT ? undefined : toLegacyFetchHookOptions(format)),
    [format]
  );

  const response = HAS_RECORD_PROPERTIES_CURRENT
    ? HubSpotCrm.useRecordPropertiesCurrent(hookOptions)
    : HubSpotCrm.useCrmProperties(properties, legacyFormat);

  return useMemo(
    () => ({
      properties: response?.properties || EMPTY_OBJECT,
      data: response?.properties || EMPTY_OBJECT,
      response,
      loading: !!response?.isLoading,
      isLoading: !!response?.isLoading,
      isRefetching: !!response?.isRefetching,
      error: coerceError(response?.error),
      refetch: response?.refetch,
    }),
    [response]
  );
};

/**
 * Data source hook backed by `@hubspot/ui-extensions`'s `useRecordAssociations`
 * (works across all extension points for any CRM record).
 */
export const useRecordAssociationsDataSource = (options = EMPTY_OBJECT) => {
  const {
    fromObjectType,
    fromRecordId,
    toObjectType,
    properties = EMPTY_ARRAY,
    pageSize,
    pageLength,
    format,
    row,
    rowIdField = "toObjectId",
    loading,
    error,
    mapResponse,
  } = options;

  const resolvedPageSize = pageSize ?? pageLength;
  const hookOptions = useMemo(
    () => ({
      fromObjectType: resolveCrmObjectType(fromObjectType),
      fromRecordId,
      toObjectType: resolveCrmObjectType(toObjectType),
      properties,
      ...(resolvedPageSize !== undefined ? { pageSize: resolvedPageSize } : {}),
      ...(format !== undefined ? { format: normalizeUnifiedFormat(format) } : {}),
    }),
    [fromObjectType, fromRecordId, toObjectType, properties, resolvedPageSize, format]
  );

  const response = HubSpot.useRecordAssociations(hookOptions);

  return useMemo(
    () =>
      shapeAssociationDataSource({
        response,
        mapResponse,
        row,
        rowIdField,
        loading,
        error,
      }),
    [response, mapResponse, row, rowIdField, loading, error]
  );
};

/**
 * Data source hook backed by `@hubspot/ui-extensions/crm`'s
 * `useRecordAssociationsCurrent` (with fallback to `useAssociations` on older SDKs).
 */
export const useCurrentRecordAssociationsDataSource = (options = EMPTY_OBJECT) => {
  const {
    toObjectType,
    properties = EMPTY_ARRAY,
    pageSize,
    pageLength,
    format,
    row,
    rowIdField = "toObjectId",
    loading,
    error,
    mapResponse,
  } = options;

  const resolvedPageSize = pageSize ?? pageLength;
  const hookOptions = useMemo(
    () =>
      HAS_RECORD_ASSOCIATIONS_CURRENT
        ? {
            toObjectType: resolveCrmObjectType(toObjectType),
            properties,
            ...(resolvedPageSize !== undefined ? { pageSize: resolvedPageSize } : {}),
            ...(format !== undefined ? { format: normalizeUnifiedFormat(format) } : {}),
          }
        : {
            toObjectType: resolveCrmObjectType(toObjectType),
            properties,
            ...(resolvedPageSize !== undefined ? { pageLength: resolvedPageSize } : {}),
          },
    [toObjectType, properties, resolvedPageSize, format]
  );
  const legacyFormat = useMemo(
    () => (HAS_RECORD_ASSOCIATIONS_CURRENT ? undefined : toLegacyFetchHookOptions(format)),
    [format]
  );

  const response = HAS_RECORD_ASSOCIATIONS_CURRENT
    ? HubSpotCrm.useRecordAssociationsCurrent(hookOptions)
    : HubSpotCrm.useAssociations(hookOptions, legacyFormat);

  return useMemo(
    () =>
      shapeAssociationDataSource({
        response,
        mapResponse,
        row,
        rowIdField,
        loading,
        error,
      }),
    [response, mapResponse, row, rowIdField, loading, error]
  );
};

const AssociationsTableView = ({
  dataSource,
  toObjectType,
  properties = EMPTY_ARRAY,
  columns,
  title,
  pageSize = 10,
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
  const resolvedColumns = useMemo(
    () => columns || inferColumns(properties),
    [columns, properties]
  );
  const resolvedSearchFields = searchFields || properties;
  const autoFilterFields = useMemo(
    () => normalizeAutoFilterFields(autoFilters, properties),
    [autoFilters, properties]
  );
  const autoFilterLabelsRef = useRef({});

  const [accumulatedRows, setAccumulatedRows] = useState(EMPTY_ARRAY);
  const [requestedPage, setRequestedPage] = useState(1);
  const lastQueryKeyRef = useRef(queryKey);
  const loadedRows = accumulatedRows.length ? accumulatedRows : dataSource.data;

  useEffect(() => {
    if (lastQueryKeyRef.current !== queryKey) {
      lastQueryKeyRef.current = queryKey;
      setAccumulatedRows(dataSource.data);
      return;
    }
    const currentPage = dataSource.pagination?.currentPage || 1;
    setAccumulatedRows((prev) =>
      currentPage <= 1 ? dataSource.data : appendUniqueRows(prev, dataSource.data, rowIdField)
    );
  }, [queryKey, dataSource.data, dataSource.pagination?.currentPage, rowIdField]);

  const ensurePageLoaded = useCallback(
    (page) => {
      const pageNumber = Number(page) || 1;
      const requiredRows = pageNumber * pageSize;
      if (requiredRows <= loadedRows.length) return;
      if (!dataSource.hasMore || dataSource.loading || dataSource.isRefetching) return;
      dataSource.pagination?.nextPage?.();
    },
    [pageSize, loadedRows.length, dataSource.hasMore, dataSource.loading, dataSource.isRefetching, dataSource.pagination]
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
  const resolvedFilters = filters || generatedFilters;

  return React.createElement(DataTable, {
    title: title || `Associated ${prettifyPropertyName(toObjectType).toLowerCase()}`,
    data: loadedRows,
    loading: dataSource.loading || dataSource.isRefetching,
    error: dataSource.error,
    columns: resolvedColumns,
    rowIdField,
    pageSize,
    filters: resolvedFilters,
    searchFields: resolvedSearchFields,
    searchPlaceholder: searchPlaceholder || `Search ${prettifyPropertyName(toObjectType).toLowerCase()}...`,
    onParamsChange: (next) => {
      setRequestedPage(next.page || 1);
      ensurePageLoaded(next.page);
    },
    ...dataTableProps,
    ...props,
  });
};

const CurrentRecordAssociationsDataTable = ({
  toObjectType,
  properties = EMPTY_ARRAY,
  pageLength = 50,
  format = DEFAULT_CRM_FORMAT,
  mapRecord,
  rowIdField = "toObjectId",
  ...rest
}) => {
  const dataSourceOptions = useMemo(
    () => ({
      toObjectType,
      properties,
      pageSize: pageLength,
      format,
      rowIdField,
      row: mapRecord ? { idField: rowIdField, mapRecord } : { idField: rowIdField },
    }),
    [toObjectType, properties, pageLength, format, mapRecord, rowIdField]
  );
  const dataSource = useCurrentRecordAssociationsDataSource(dataSourceOptions);
  const queryKey = `${toObjectType}|${properties.join(",")}|${pageLength}`;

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
  pageLength = 50,
  format = DEFAULT_CRM_FORMAT,
  mapRecord,
  rowIdField = "toObjectId",
  ...rest
}) => {
  const dataSourceOptions = useMemo(
    () => ({
      fromObjectType,
      fromRecordId,
      toObjectType,
      properties,
      pageSize: pageLength,
      format,
      rowIdField,
      row: mapRecord ? { idField: rowIdField, mapRecord } : { idField: rowIdField },
    }),
    [fromObjectType, fromRecordId, toObjectType, properties, pageLength, format, mapRecord, rowIdField]
  );
  const dataSource = useRecordAssociationsDataSource(dataSourceOptions);
  const queryKey = `${fromObjectType}|${fromRecordId}|${toObjectType}|${properties.join(",")}|${pageLength}`;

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
 * DataTable backed by HubSpot's `useRecordAssociationsCurrent` (default, for
 * CRM record cards) or `useRecordAssociations` (when `fromObjectType` and
 * `fromRecordId` are provided — works on any extension point).
 */
export const CrmAssociationsDataTable = (props) => {
  const { fromObjectType, fromRecordId } = props;
  if (fromObjectType != null && fromRecordId != null) {
    return React.createElement(AnyRecordAssociationsDataTable, props);
  }
  return React.createElement(CurrentRecordAssociationsDataTable, props);
};

CrmAssociationsDataTable.displayName = "CrmAssociationsDataTable";
