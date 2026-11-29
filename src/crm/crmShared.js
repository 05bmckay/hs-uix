// ═══════════════════════════════════════════════════════════════════════════
// crmShared — internal helpers shared by the CRM adapters in `hs-uix/crm`.
// Not part of the public surface (src/crm/index.js does not re-export it).
// ═══════════════════════════════════════════════════════════════════════════

import { useEffect, useRef, useState } from "react";
import { getByPath } from "../utils/objectPath.js";

export const EMPTY_ARRAY = [];
export const EMPTY_OBJECT = {};

/** Default `format` for CRM-backed components: let HubSpot format every property. */
export const DEFAULT_CRM_FORMAT = { propertiesToFormat: "all" };

export const isPlainObject = (value) =>
  value != null && Object.prototype.toString.call(value) === "[object Object]";

/** Collapse a hook error into the `string | boolean` shape the data sources expose. */
export const coerceError = (error) => {
  if (!error) return false;
  if (typeof error === "string") return error;
  if (error.message) return error.message;
  return true;
};

const STANDARD_PROPERTY_LABELS = {
  firstname: "First name",
  lastname: "Last name",
  lifecyclestage: "Lifecycle stage",
  hs_lead_status: "Lead status",
  dealstage: "Deal stage",
  dealname: "Deal name",
  closedate: "Close date",
  createdate: "Create date",
  hs_lastmodifieddate: "Last modified",
  hubspot_owner_id: "Owner",
  annualrevenue: "Annual revenue",
  jobtitle: "Job title",
  phone: "Phone number",
  mobilephone: "Mobile phone",
  num_associated_deals: "Associated deals",
};

export const prettifyPropertyName = (name) => {
  const key = String(name || "");
  if (STANDARD_PROPERTY_LABELS[key]) return STANDARD_PROPERTY_LABELS[key];
  return key
    .replace(/^hs_/, "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

export const inferCrmColumns = (properties = EMPTY_ARRAY) =>
  properties.map((property) => ({
    field: property,
    label: prettifyPropertyName(property),
    sortable: true,
  }));

const DEFAULT_AUTO_FILTER_EXCLUDES = [
  "id",
  "objectId",
  "toObjectId",
  "hs_object_id",
  "email",
  "firstname",
  "lastname",
  "name",
  "domain",
];

/**
 * Resolve the `autoFilters` prop into a list of fields: `true` means "every
 * fetched property except identity/free-text ones", an array or `{ fields }`
 * is used verbatim.
 */
export const normalizeAutoFilterFields = (autoFilters, properties = EMPTY_ARRAY) => {
  if (!autoFilters) return EMPTY_ARRAY;
  if (Array.isArray(autoFilters)) return autoFilters;
  if (typeof autoFilters === "object" && Array.isArray(autoFilters.fields)) return autoFilters.fields;
  return properties.filter((property) => !DEFAULT_AUTO_FILTER_EXCLUDES.includes(property));
};

/**
 * Build select filters from the distinct values seen in loaded rows. Values are
 * accumulated in `labelsRef` so options don't vanish when a later page or a
 * filtered refetch no longer contains them. Fields with more than `maxOptions`
 * distinct values are skipped (they aren't useful as a select).
 */
export const buildAutoFiltersFromRows = ({ rows, fields, labelsRef, maxOptions = 25 }) => {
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

const defaultRowId = (row, rowIdField) =>
  getByPath(row, rowIdField) ?? row?.toObjectId ?? row?.objectId ?? row?.id;

/** Append rows from the next CRM page, skipping ids already loaded. */
export const appendUniqueRows = (previousRows, nextRows, rowIdField) => {
  if (!previousRows.length) return nextRows || EMPTY_ARRAY;
  if (!nextRows?.length) return previousRows;
  const seen = new Set(previousRows.map((row) => defaultRowId(row, rowIdField)));
  const additions = nextRows.filter((row) => {
    const id = defaultRowId(row, rowIdField);
    if (id == null) return true;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
  return additions.length ? [...previousRows, ...additions] : previousRows;
};

/** Order-insensitive JSON key used to detect when a CRM query actually changed. */
export const stableStringify = (value) => {
  const normalize = (item) => {
    if (Array.isArray(item)) return item.map(normalize);
    if (isPlainObject(item)) {
      return Object.keys(item)
        .sort()
        .reduce((acc, key) => {
          acc[key] = normalize(item[key]);
          return acc;
        }, {});
    }
    if (typeof item === "function") return item.name || "[function]";
    return item;
  };
  try {
    return JSON.stringify(normalize(value));
  } catch {
    return String(value);
  }
};

/**
 * Normalize a list response (`{ results }`, `{ data }`, a bare array, …) to an
 * array of records.
 */
export const pickArray = (response) => {
  if (Array.isArray(response)) return response;
  if (!response) return EMPTY_ARRAY;
  return (
    response.results ||
    response.data ||
    response.items ||
    response.records ||
    response.objects ||
    EMPTY_ARRAY
  );
};

/**
 * Accumulate rows across CRM cursor pages. `useRecordSearch` /
 * `useRecordAssociations` return ONE page at a time; tables and boards want
 * every page loaded so far. Rows reset whenever `queryKey` changes (new
 * search / filter / sort) or the hook falls back to page 1.
 */
export const useAccumulatedRows = (dataSource, queryKey, rowIdField) => {
  const [accumulatedRows, setAccumulatedRows] = useState(EMPTY_ARRAY);
  const lastQueryKeyRef = useRef(queryKey);
  const currentPage = dataSource.pagination?.currentPage || 1;

  useEffect(() => {
    if (lastQueryKeyRef.current !== queryKey) {
      lastQueryKeyRef.current = queryKey;
      setAccumulatedRows(dataSource.data);
      return;
    }
    setAccumulatedRows((prev) =>
      currentPage <= 1 ? dataSource.data : appendUniqueRows(prev, dataSource.data, rowIdField)
    );
  }, [queryKey, dataSource.data, currentPage, rowIdField]);

  return accumulatedRows.length ? accumulatedRows : dataSource.data;
};
