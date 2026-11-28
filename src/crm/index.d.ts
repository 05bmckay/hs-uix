import type { ReactNode } from "react";
import type { DataTableColumn, DataTableProps } from "../datatable/index";
import type { KanbanProps } from "../kanban/index";

// ---------------------------------------------------------------------------
// Shared primitives
// ---------------------------------------------------------------------------

/** Friendly CRM object names or any HubSpot object type id / custom object name. */
export type CrmObjectTypeInput =
  | "contact"
  | "contacts"
  | "company"
  | "companies"
  | "deal"
  | "deals"
  | "ticket"
  | "tickets"
  | "0-1"
  | "0-2"
  | "0-3"
  | "0-5"
  | (string & {});

/**
 * Formatting options forwarded to 1.2.0 record hooks (`UnifiedFormattingOptions`).
 * Legacy `{ propertiesToFormat, formattingOptions: {...} }` input is flattened
 * by `normalizeUnifiedFormat`.
 */
export interface CrmFormatOptions {
  propertiesToFormat?: "all" | string[];
  [key: string]: unknown;
}

export interface CrmOption {
  label: unknown;
  value: unknown;
  description?: unknown;
}

export interface CrmSearchFilter {
  propertyName: string;
  operator: string;
  value?: unknown;
  values?: unknown[];
  highValue?: unknown;
  [key: string]: unknown;
}

export interface CrmSearchFilterGroup {
  filters: CrmSearchFilter[];
}

export interface CrmSearchSort {
  propertyName: string;
  direction: "ASCENDING" | "DESCENDING";
}

export interface CrmSearchPagination {
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  currentPage: number;
  pageSize: number;
  nextPage: () => void;
  previousPage: () => void;
  reset: () => void;
}

// ---------------------------------------------------------------------------
// Record search
// ---------------------------------------------------------------------------

export interface CrmSearchParams {
  search?: string;
  filters?: Record<string, unknown>;
  sort?: unknown;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CrmSearchNormalizeOptions<Row = Record<string, unknown>> {
  idField?: string;
  objectIdField?: string;
  propertiesKey?: string;
  flattenProperties?: boolean;
  propertyValueKey?: string;
  mapRecord?: (record: any) => Row;
}

export interface CrmSearchOptionOptions<Row = Record<string, unknown>> {
  label?: string | ((row: Row) => unknown);
  value?: string | ((row: Row) => unknown);
  description?: string | ((row: Row) => unknown);
  fallbackLabel?: string;
  mapOption?: (row: Row) => CrmOption;
}

export interface CrmSearchConfigOptions<Row = Record<string, unknown>> {
  objectType?: CrmObjectTypeInput;
  properties?: string[];
  query?: string;
  filterGroups?: CrmSearchFilterGroup[];
  sorts?: CrmSearchSort[];
  /** Records fetched per `useRecordSearch` request. */
  pageSize?: number;
  propertyMap?: Record<string, string>;
  filterMap?: (filters: Record<string, unknown>, params: CrmSearchParams) => CrmSearchFilterGroup[] | undefined;
  sortMap?: (sort: any, params: CrmSearchParams) => CrmSearchSort[] | undefined;
  baseConfig?: Record<string, unknown>;
  format?: CrmFormatOptions;
  row?: CrmSearchNormalizeOptions<Row>;
  rowIdField?: string;
  option?: CrmSearchOptionOptions<Row>;
  mapResponse?: (response: unknown) => Row[];
  totalCount?: number | ((response: unknown) => number);
  loading?: boolean | ((response: unknown) => boolean);
  error?: string | boolean | ((response: unknown) => string | boolean);
}

/** The `useRecordSearch` config produced by `buildRecordSearchConfig`. */
export interface RecordSearchConfig {
  objectType: string;
  properties?: string[];
  query?: string;
  filterGroups?: CrmSearchFilterGroup[];
  sorts: CrmSearchSort[];
  pageSize?: number;
  format?: CrmFormatOptions;
  [key: string]: unknown;
}

export interface CrmSearchDataSource<Row = Record<string, unknown>> {
  data: Row[];
  rows: Row[];
  response: unknown;
  pagination?: CrmSearchPagination;
  hasMore: boolean;
  loading: boolean;
  isLoading: boolean;
  isRefetching: boolean;
  error: string | boolean;
  totalCount: number;
  refetch?: () => Promise<void>;
  rowIdField: string;
}

export interface CrmSearchOptionsDataSource<Row = Record<string, unknown>> extends CrmSearchDataSource<Row> {
  options: CrmOption[];
}

export interface CrmSearchFormField extends Record<string, unknown> {
  type: "select" | "multiselect";
  options: CrmOption[];
  loading?: boolean;
}

export declare function resolveCrmObjectType(objectType: CrmObjectTypeInput): string;
export declare function normalizeUnifiedFormat(format?: CrmFormatOptions | Record<string, unknown> | null): CrmFormatOptions | undefined;
export declare function buildRecordSearchConfig<Row = Record<string, unknown>>(
  params?: CrmSearchParams,
  options?: CrmSearchConfigOptions<Row>
): RecordSearchConfig;
export declare function normalizeCrmSearchRecord<Row = Record<string, unknown>>(
  record: unknown,
  options?: CrmSearchNormalizeOptions<Row>
): Row;
export declare function normalizeCrmSearchRows<Row = Record<string, unknown>>(
  response: unknown,
  options?: CrmSearchNormalizeOptions<Row>
): Row[];
export declare function useRecordSearchDataSource<Row = Record<string, unknown>>(
  params?: CrmSearchParams,
  options?: CrmSearchConfigOptions<Row>
): CrmSearchDataSource<Row>;
export declare function crmSearchResultToOption<Row = Record<string, unknown>>(
  row: Row,
  options?: CrmSearchOptionOptions<Row>
): CrmOption;
export declare function useRecordSearchOptions<Row = Record<string, unknown>>(
  params?: CrmSearchParams,
  options?: CrmSearchConfigOptions<Row> & CrmSearchOptionOptions<Row>
): CrmSearchOptionsDataSource<Row>;
export declare function makeCrmSearchSelectField<Field = Record<string, unknown>>(
  field: Field,
  searchOptions: { options?: CrmOption[]; loading?: boolean; isLoading?: boolean }
): Field & CrmSearchFormField;
export declare function makeCrmSearchMultiSelectField<Field = Record<string, unknown>>(
  field: Field,
  searchOptions: { options?: CrmOption[]; loading?: boolean; isLoading?: boolean }
): Field & CrmSearchFormField;

// ---------------------------------------------------------------------------
// Record properties / associations
// ---------------------------------------------------------------------------

export interface CrmRecordPropertiesDataSourceOptions {
  objectType: CrmObjectTypeInput;
  recordId: number;
  properties: string[];
  format?: CrmFormatOptions;
}

export interface CrmCurrentRecordPropertiesDataSourceOptions {
  properties: string[];
  format?: CrmFormatOptions;
}

export interface CrmRecordPropertiesDataSource {
  properties: Record<string, string | null>;
  data: Record<string, string | null>;
  response: unknown;
  loading: boolean;
  isLoading: boolean;
  isRefetching: boolean;
  error: string | boolean;
  refetch?: () => Promise<void>;
}

export interface CrmCurrentRecordAssociationsDataSourceOptions<Row = Record<string, unknown>> {
  toObjectType: CrmObjectTypeInput;
  properties?: string[];
  /** Associations fetched per request. */
  pageSize?: number;
  format?: CrmFormatOptions;
  row?: CrmSearchNormalizeOptions<Row>;
  rowIdField?: string;
  mapResponse?: (response: unknown) => Row[];
  loading?: boolean | ((response: unknown) => boolean);
  error?: string | boolean | ((response: unknown) => string | boolean);
}

export interface CrmRecordAssociationsDataSourceOptions<Row = Record<string, unknown>>
  extends CrmCurrentRecordAssociationsDataSourceOptions<Row> {
  fromObjectType: CrmObjectTypeInput;
  fromRecordId: number;
}

export interface CrmRecordAssociationsDataSource<Row = Record<string, unknown>> {
  data: Row[];
  rows: Row[];
  response: unknown;
  pagination?: CrmSearchPagination;
  hasMore: boolean;
  loading: boolean;
  isLoading: boolean;
  isRefetching: boolean;
  error: string | boolean;
  refetch?: () => Promise<void>;
  rowIdField: string;
}

export declare function normalizeCrmAssociationRecord<Row = Record<string, unknown>>(
  record: unknown,
  options?: CrmSearchNormalizeOptions<Row>
): Row;
export declare function normalizeCrmAssociationRows<Row = Record<string, unknown>>(
  response: unknown,
  options?: CrmSearchNormalizeOptions<Row>
): Row[];
export declare function useRecordPropertiesDataSource(
  options: CrmRecordPropertiesDataSourceOptions
): CrmRecordPropertiesDataSource;
export declare function useCurrentRecordPropertiesDataSource(
  options: CrmCurrentRecordPropertiesDataSourceOptions
): CrmRecordPropertiesDataSource;
export declare function useRecordAssociationsDataSource<Row = Record<string, unknown>>(
  options: CrmRecordAssociationsDataSourceOptions<Row>
): CrmRecordAssociationsDataSource<Row>;
export declare function useCurrentRecordAssociationsDataSource<Row = Record<string, unknown>>(
  options: CrmCurrentRecordAssociationsDataSourceOptions<Row>
): CrmRecordAssociationsDataSource<Row>;

// ---------------------------------------------------------------------------
// Collection components
// ---------------------------------------------------------------------------

type CrmManagedDataTableProps =
  | "data"
  | "loading"
  | "error"
  | "columns"
  | "searchValue"
  | "onParamsChange"
  | "totalCount"
  | "clientTotalCount"
  | "pageSize";

export interface CrmAutoFilterProps {
  /** `true` derives select filters from every non-identity property; or pass the fields. */
  autoFilters?: boolean | string[] | { fields?: string[] };
  /** Skip fields with more distinct values than this. Default 25. */
  autoFilterMaxOptions?: number;
}

export interface CrmDataTableProps<Row = Record<string, unknown>>
  extends Omit<DataTableProps<Row>, CrmManagedDataTableProps>,
    CrmAutoFilterProps {
  objectType: CrmObjectTypeInput;
  properties?: string[];
  columns?: DataTableColumn<Row>[];
  /** Records fetched per `useRecordSearch` request. Default 100 (CRM search max). */
  pageSize?: number;
  /** Rows shown per table page (client-side). Default 10. */
  tablePageSize?: number;
  /** Query the CRM for search / filter / sort from the first render. */
  serverSide?: boolean;
  filters?: DataTableProps<Row>["filters"];
  filterMap?: CrmSearchConfigOptions<Row>["filterMap"];
  propertyMap?: Record<string, string>;
  sortMap?: CrmSearchConfigOptions<Row>["sortMap"];
  searchFields?: string[];
  format?: CrmFormatOptions;
  mapRecord?: (record: any) => Row;
  dataTableProps?: Partial<DataTableProps<Row>>;
}

export interface CrmAssociationsDataTableProps<Row = Record<string, unknown>>
  extends Omit<DataTableProps<Row>, CrmManagedDataTableProps>,
    CrmAutoFilterProps {
  /** Target associated CRM object type ("contact", "company", "deal", "ticket", or type ID). */
  toObjectType: CrmObjectTypeInput;
  /** Optional source object type (paired with `fromRecordId` to query any record via `useRecordAssociations`). */
  fromObjectType?: CrmObjectTypeInput;
  /** Optional source record ID (paired with `fromObjectType`; omit for the current CRM record). */
  fromRecordId?: number;
  properties?: string[];
  columns?: DataTableColumn<Row>[];
  /** Associations fetched per request. Default 50. */
  pageSize?: number;
  /** Rows shown per table page (client-side). Default 10. */
  tablePageSize?: number;
  filters?: DataTableProps<Row>["filters"];
  searchFields?: string[];
  format?: CrmFormatOptions;
  mapRecord?: (record: any) => Row;
  dataTableProps?: Partial<DataTableProps<Row>>;
}

export interface CrmKanbanProps<Row = Record<string, unknown>>
  extends Omit<
      KanbanProps<Row>,
      "data" | "loading" | "error" | "stages" | "groupBy" | "searchValue" | "filterValues" | "onParamsChange"
    >,
    CrmAutoFilterProps {
  objectType: CrmObjectTypeInput;
  properties?: string[];
  groupBy: KanbanProps<Row>["groupBy"];
  /** Pass for real pipeline labels; auto-derived from the loaded records when omitted. */
  stages?: KanbanProps<Row>["stages"];
  /** Friendly labels for auto-derived stages — object map or fn. */
  stageLabels?: Record<string, string> | ((value: string) => string);
  /** Records fetched per `useRecordSearch` request. Default 100. */
  pageSize?: number;
  serverSide?: boolean;
  filterMap?: CrmSearchConfigOptions<Row>["filterMap"];
  propertyMap?: Record<string, string>;
  sortMap?: CrmSearchConfigOptions<Row>["sortMap"];
  searchFields?: string[];
  format?: CrmFormatOptions;
  mapRecord?: (record: any) => Row;
  kanbanProps?: Partial<KanbanProps<Row>>;
}

export declare function CrmDataTable<Row = Record<string, unknown>>(props: CrmDataTableProps<Row>): ReactNode;
export declare function CrmAssociationsDataTable<Row = Record<string, unknown>>(
  props: CrmAssociationsDataTableProps<Row>
): ReactNode;
export declare function CrmKanban<Row = Record<string, unknown>>(props: CrmKanbanProps<Row>): ReactNode;

// ---------------------------------------------------------------------------
// CrmLookupSelect
// ---------------------------------------------------------------------------

export type CrmLookupSelectValue = string | number | boolean;

export interface CrmLookupSelectProps {
  objectType: CrmObjectTypeInput;
  properties?: string[];
  name?: string;
  label?: string;
  value?: CrmLookupSelectValue | CrmLookupSelectValue[];
  onChange?: (value: CrmLookupSelectValue | CrmLookupSelectValue[]) => void;
  multiple?: boolean;
  placeholder?: string;
  description?: string;
  tooltip?: string;
  required?: boolean;
  readOnly?: boolean;
  error?: boolean;
  validationMessage?: string;
  variant?: "transparent" | "input";
  debounce?: number;
  minSearchLength?: number;
  /** Records fetched per `useRecordSearch` request. Default 20. */
  pageSize?: number;
  option?: CrmSearchOptionOptions<Record<string, unknown>>;
  labelProperty?: string | ((row: Record<string, unknown>) => unknown);
  valueProperty?: string | ((row: Record<string, unknown>) => unknown);
  descriptionProperty?: string | ((row: Record<string, unknown>) => unknown);
  selectedOptions?: CrmOption | CrmOption[];
  format?: CrmFormatOptions;
  row?: CrmSearchNormalizeOptions<Record<string, unknown>>;
  baseConfig?: Record<string, unknown>;
  query?: string;
  onSearchChange?: (query: string) => void;
  noResultsOption?: CrmOption;
  loadingOption?: CrmOption;
  selectProps?: Record<string, unknown>;
}

export declare function CrmLookupSelect(props: CrmLookupSelectProps): ReactNode;

// ---------------------------------------------------------------------------
// CrmRecordPicker + recordPickerCore
// ---------------------------------------------------------------------------

/** Dotted property path ("properties.domain") or accessor function. */
export type CrmRecordPickerFieldAccessor = string | ((record: Record<string, unknown>) => unknown);

export type CrmRecordPickerId = string | number;

export type CrmRecordPickerRecord = Record<string, unknown>;

/** A scalar or array of record ids and/or record objects. */
export type CrmRecordPickerValue =
  | CrmRecordPickerId
  | CrmRecordPickerRecord
  | Array<CrmRecordPickerId | CrmRecordPickerRecord>;

export interface CrmRecordPickerOption {
  label: ReactNode;
  value: CrmRecordPickerId;
  description?: string;
}

export interface CrmRecordPickerCreateConfig {
  /** Static label or `(term) => label` formatter. Default `Create "<term>"`. */
  label?: string | ((term: string) => string);
  /** Create the record for the search term; return the new record or its id. */
  onCreate: (
    searchTerm: string
  ) => Promise<CrmRecordPickerRecord | CrmRecordPickerId> | CrmRecordPickerRecord | CrmRecordPickerId;
}

export interface CrmRecordPickerProps {
  objectType: CrmObjectTypeInput;
  properties?: string[];
  labelField?: CrmRecordPickerFieldAccessor;
  descriptionField?: CrmRecordPickerFieldAccessor;
  value?: CrmRecordPickerValue;
  defaultValue?: CrmRecordPickerValue;
  /**
   * Multi mode passes (ids, records) arrays; single mode passes a scalar id
   * (or null) and the matching record (or null). Records never seen by the
   * picker come back as `{ objectId: id }` stubs.
   */
  onChange?: (
    ids: CrmRecordPickerId[] | CrmRecordPickerId | null,
    records: CrmRecordPickerRecord[] | CrmRecordPickerRecord | null
  ) => void;
  multi?: boolean;
  max?: number;
  placeholder?: string;
  label?: string;
  name?: string;
  required?: boolean;
  readOnly?: boolean;
  error?: boolean;
  validationMessage?: string;
  description?: string;
  tooltip?: string;
  variant?: "transparent" | "input";
  /** Records fetched per `useRecordSearch` request. Default 20. */
  pageSize?: number;
  debounce?: number;
  minSearchLength?: number;
  filterMap?: (filters: Record<string, unknown>, params: CrmSearchParams) => CrmSearchFilterGroup[] | undefined;
  allowCreate?: false | CrmRecordPickerCreateConfig;
  fallbackLabel?: string;
  format?: CrmFormatOptions;
  baseConfig?: Record<string, unknown>;
  onSearchChange?: (query: string) => void;
  [key: string]: unknown;
}

export interface CrmRecordPickerCreateOptionRules {
  allowCreate?: false | true | CrmRecordPickerCreateConfig;
  searchTerm?: string;
  options?: CrmRecordPickerOption[];
  searching?: boolean;
  createPending?: boolean;
  atMax?: boolean;
}

export interface CrmRecordPickerOptionConfig {
  labelField?: CrmRecordPickerFieldAccessor;
  descriptionField?: CrmRecordPickerFieldAccessor;
  fallbackLabel?: string;
}

export interface CrmRecordPickerSelection {
  ids: string[];
  records: CrmRecordPickerRecord[];
}

export declare function CrmRecordPicker(props: CrmRecordPickerProps): ReactNode;

/** Sentinel option value for the inline "Create <term>" option. */
export declare const CREATE_OPTION_VALUE: "__create__";
export declare function isRecordLike(value: unknown): value is CrmRecordPickerRecord;
export declare function getRecordId(record: unknown): string | undefined;
export declare function normalizeRecordSelection(value: CrmRecordPickerValue | null | undefined): CrmRecordPickerSelection;
export declare function recordToPickerOption(
  record: CrmRecordPickerRecord,
  config?: CrmRecordPickerOptionConfig
): CrmRecordPickerOption;
export declare function mergePickerOptions<Option extends { value?: unknown }>(
  options: Option[] | null | undefined,
  selectedOptions: Option | Option[] | null | undefined
): Option[];
export declare function enforceSelectionMax<Id>(ids: Id | Id[] | null | undefined, max?: number): Id[];
export declare function shouldShowCreateOption(rules?: CrmRecordPickerCreateOptionRules): boolean;
export declare function makeCreateOption(
  term: string,
  label?: string | ((term: string) => string)
): { label: string; value: "__create__" };
export declare function splitCreateSelection<Id>(next: Id | Id[] | null | undefined): { ids: Id[]; create: boolean };
export declare function mapIdsToRecords(
  ids: CrmRecordPickerId | CrmRecordPickerId[] | null | undefined,
  recordsById: Map<CrmRecordPickerId, CrmRecordPickerRecord> | Record<string, CrmRecordPickerRecord> | null | undefined
): CrmRecordPickerRecord[];
export declare function upsertRecords(
  records: CrmRecordPickerRecord[] | null | undefined,
  additions: CrmRecordPickerRecord | CrmRecordPickerRecord[] | null | undefined
): CrmRecordPickerRecord[];
