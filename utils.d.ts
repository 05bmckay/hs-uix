import type { ComponentType } from "react";
import type { DataTableProps, DataTableColumn } from "./src/datatable/index";
import type { KanbanProps } from "./src/kanban/index";

export type AutoStatusTagVariant = "default" | "success" | "warning" | "danger" | "info";
export type AutoTagVariant = "default" | "success" | "warning" | "error" | "info";

export interface AutoTagSharedOptions<TVariant extends string> {
  overrides?: Record<string, TVariant>;
  fallback?: TVariant;
}

export interface AutoStatusTagOptions extends AutoTagSharedOptions<AutoStatusTagVariant> {}

export interface AutoTagOptions extends AutoTagSharedOptions<AutoTagVariant> {}

export interface FormatCurrencyOptions extends Intl.NumberFormatOptions {
  locale?: string;
  currency?: string;
  maximumFractionDigits?: number;
}

export interface FormatDateOptions extends Intl.DateTimeFormatOptions {
  locale?: string;
}

export interface BuildOptionsConfig<Item> {
  labelKey?: keyof Item | string;
  valueKey?: keyof Item | string;
  descriptionKey?: keyof Item | string;
  mapLabel?: (item: Item) => unknown;
  mapValue?: (item: Item) => unknown;
  mapDescription?: (item: Item) => unknown;
}

export interface BuiltOption {
  label: unknown;
  value: unknown;
  description?: unknown;
}

export interface QueryFilterConfig<Row = Record<string, unknown>> {
  name: string;
  type?: "select" | "multiselect" | "dateRange" | string;
  label?: string;
  placeholder?: string;
  chipLabel?: string;
  emptyValue?: unknown;
  options?: Array<{ label: unknown; value: unknown }>;
  filterFn?: (row: Row, value: unknown) => boolean;
}

export interface ActiveFilterChip {
  key: string;
  label: unknown;
}

export interface FilterResetOptions {
  getEmptyValue?: (filter: QueryFilterConfig) => unknown;
  fallbackEmptyValue?: unknown;
}

export interface BuildActiveFilterChipsOptions {
  isFilterActive?: (filter: QueryFilterConfig, value: unknown) => boolean;
  formatDate?: (value: unknown) => string;
  dateFromPrefix?: string;
  dateToPrefix?: string;
  dateJoiner?: string;
}

export declare function getEmptyFilterValue(filter: QueryFilterConfig): unknown;
export declare function getEmptyFilterValues(filters?: QueryFilterConfig[], options?: FilterResetOptions): Record<string, unknown>;
export declare function resetFilterValues(filters?: QueryFilterConfig[], values?: Record<string, unknown>, key?: string, options?: FilterResetOptions): Record<string, unknown>;
export declare function isFilterActive(filter: QueryFilterConfig, value: unknown): boolean;
export declare function formatDateChip(dateObj: unknown): string;
export declare function dateToTimestamp(dateObj: unknown): number | null;
export declare function buildActiveFilterChips(filters?: QueryFilterConfig[], values?: Record<string, unknown>, options?: BuildActiveFilterChipsOptions): ActiveFilterChip[];
export declare function toStableKey(value: unknown): string;
export declare function filterRows<Row = Record<string, unknown>>(rows: Row[], filters?: QueryFilterConfig<Row>[], values?: Record<string, unknown>): Row[];
export declare function searchRows<Row = Record<string, unknown>>(rows: Row[], term: string | null | undefined, fields?: string[], opts?: { fuzzy?: boolean; fuzzyOptions?: Record<string, unknown> }): Row[];

export declare function getAutoTagVariant(value: unknown, options?: AutoTagOptions): AutoTagVariant;
export declare function getAutoStatusTagVariant(value: unknown, options?: AutoStatusTagOptions): AutoStatusTagVariant;
export declare function getAutoTagDisplayValue(value: unknown): unknown;

export interface StatusTagSortComparatorOptions extends AutoStatusTagOptions {
  variantOrder?: readonly string[];
  getLabel?: (value: unknown) => unknown;
}

export declare function createStatusTagSortComparator(
  options?: StatusTagSortComparatorOptions
): (aValue: unknown, bValue: unknown) => number;
export declare function normalizeUnifiedFormat(format?: Record<string, unknown>): Record<string, unknown> | undefined;
export declare function buildCrmSearchConfig(params?: CrmSearchParams, options?: CrmSearchConfigOptions): Record<string, unknown>;
export declare function buildRecordSearchConfig(params?: CrmSearchParams, options?: CrmSearchConfigOptions): Record<string, unknown>;
export declare function normalizeCrmSearchRecord<Row = Record<string, unknown>>(record: unknown, options?: CrmSearchNormalizeOptions<Row>): Row;
export declare function normalizeCrmSearchRows<Row = Record<string, unknown>>(response: unknown, options?: CrmSearchNormalizeOptions<Row>): Row[];
export declare function useRecordSearchDataSource<Row = Record<string, unknown>>(params?: CrmSearchParams, options?: CrmSearchConfigOptions<Row>): CrmSearchDataSource<Row>;
export declare function useCrmSearchDataSource<Row = Record<string, unknown>>(params?: CrmSearchParams, options?: CrmSearchConfigOptions<Row>): CrmSearchDataSource<Row>;
export declare function crmSearchResultToOption<Row = Record<string, unknown>>(row: Row, options?: CrmSearchOptionOptions<Row>): BuiltOption;
export declare function useRecordSearchOptions<Row = Record<string, unknown>>(params?: CrmSearchParams, options?: CrmSearchConfigOptions<Row> & CrmSearchOptionOptions<Row>): CrmSearchOptionsDataSource<Row>;
export declare function useCrmSearchOptions<Row = Record<string, unknown>>(params?: CrmSearchParams, options?: CrmSearchConfigOptions<Row> & CrmSearchOptionOptions<Row>): CrmSearchOptionsDataSource<Row>;
export declare function makeCrmSearchSelectField<Field = Record<string, unknown>>(field: Field, searchOptions: { options?: BuiltOption[]; loading?: boolean; isLoading?: boolean }): Field & CrmSearchFormField;
export declare function makeCrmSearchMultiSelectField<Field = Record<string, unknown>>(field: Field, searchOptions: { options?: BuiltOption[]; loading?: boolean; isLoading?: boolean }): Field & CrmSearchFormField;
export declare function resolveCrmObjectType(objectType: string): string;
export declare const CrmDataTable: ComponentType<CrmDataTableProps>;
export declare const CrmKanban: ComponentType<CrmKanbanProps>;
export declare function normalizeCrmAssociationRecord<Row = Record<string, unknown>>(record: unknown, options?: CrmSearchNormalizeOptions<Row>): Row;
export declare function normalizeCrmAssociationRows<Row = Record<string, unknown>>(response: unknown, options?: CrmSearchNormalizeOptions<Row>): Row[];
export declare function useRecordPropertiesDataSource(options: CrmRecordPropertiesDataSourceOptions): CrmRecordPropertiesDataSource;
export declare function useCurrentRecordPropertiesDataSource(options: CrmCurrentRecordPropertiesDataSourceOptions): CrmRecordPropertiesDataSource;
export declare function useRecordAssociationsDataSource<Row = Record<string, unknown>>(options: CrmRecordAssociationsDataSourceOptions<Row>): CrmRecordAssociationsDataSource<Row>;
export declare function useCurrentRecordAssociationsDataSource<Row = Record<string, unknown>>(options: CrmCurrentRecordAssociationsDataSourceOptions<Row>): CrmRecordAssociationsDataSource<Row>;
export declare const CrmAssociationsDataTable: ComponentType<CrmAssociationsDataTableProps>;
export interface FormatCurrencyCompactOptions extends Intl.NumberFormatOptions {
  locale?: string;
  currency?: string;
  maximumFractionDigits?: number;
  compactDisplay?: "short" | "long";
}

export interface CrmSearchParams {
  search?: string;
  filters?: Record<string, unknown>;
  sort?: unknown;
  pageSize?: number;
  pageLength?: number;
  [key: string]: unknown;
}

export interface CrmSearchConfigOptions<Row = Record<string, unknown>> {
  objectType?: string;
  properties?: string[];
  query?: string;
  filterGroups?: Array<{ filters: Array<Record<string, unknown>> }>;
  sorts?: Array<Record<string, unknown>>;
  pageSize?: number;
  pageLength?: number;
  propertyMap?: Record<string, string>;
  filterMap?: (filters: Record<string, unknown>, params: CrmSearchParams) => Array<{ filters: Array<Record<string, unknown>> }> | undefined;
  sortMap?: (sort: unknown, params: CrmSearchParams) => Array<Record<string, unknown>> | undefined;
  baseConfig?: Record<string, unknown>;
  format?: Record<string, unknown>;
  row?: CrmSearchNormalizeOptions<Row>;
  rowIdField?: string;
  option?: CrmSearchOptionOptions<Row>;
  mapResponse?: (response: unknown) => Row[];
  totalCount?: number | ((response: unknown) => number);
  loading?: boolean | ((response: unknown) => boolean);
  error?: string | boolean | ((response: unknown) => string | boolean);
}

export interface CrmSearchNormalizeOptions<Row = Record<string, unknown>> {
  idField?: string;
  objectIdField?: string;
  propertiesKey?: string;
  flattenProperties?: boolean;
  propertyValueKey?: string;
  mapRecord?: (record: unknown) => Row;
}

export interface CrmSearchOptionOptions<Row = Record<string, unknown>> {
  label?: string | ((row: Row) => unknown);
  value?: string | ((row: Row) => unknown);
  description?: string | ((row: Row) => unknown);
  fallbackLabel?: string;
  mapOption?: (row: Row) => BuiltOption;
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

export interface CrmSearchDataSource<Row = Record<string, unknown>> {
  data: Row[];
  rows: Row[];
  response: unknown;
  pagination?: CrmSearchPagination;
  hasMore: boolean;
  loading: boolean;
  isLoading: boolean;
  error: string | boolean;
  totalCount: number;
  refetch?: () => Promise<void>;
  rowIdField: string;
}

export interface CrmSearchOptionsDataSource<Row = Record<string, unknown>> extends CrmSearchDataSource<Row> {
  options: BuiltOption[];
}

export interface CrmSearchFormField<Field = Record<string, unknown>> extends Record<string, unknown> {
  type: "select" | "multiselect";
  options: BuiltOption[];
  loading?: boolean;
}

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

export interface CrmRecordPropertiesDataSourceOptions {
  objectType: CrmObjectTypeInput;
  recordId: number;
  properties: string[];
  format?: Record<string, unknown>;
}

export interface CrmCurrentRecordPropertiesDataSourceOptions {
  properties: string[];
  format?: Record<string, unknown>;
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
  pageSize?: number;
  pageLength?: number;
  format?: Record<string, unknown>;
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

export interface CrmAssociationsDataTableProps<Row = Record<string, unknown>>
  extends Omit<DataTableProps<Row>, "data" | "loading" | "error" | "columns" | "searchValue" | "onParamsChange" | "totalCount" | "clientTotalCount"> {
  /** Target associated CRM object type ("contact", "company", "deal", "ticket", or type ID). */
  toObjectType: CrmObjectTypeInput;
  /** Optional source object type (paired with `fromRecordId` to query any record via `useRecordAssociations`). */
  fromObjectType?: CrmObjectTypeInput;
  /** Optional source record ID (paired with `fromObjectType` to query any record; omit for current CRM record). */
  fromRecordId?: number;
  properties?: string[];
  columns?: DataTableColumn<Row>[];
  pageLength?: number;
  filters?: DataTableProps<Row>["filters"];
  autoFilters?: boolean | string[] | { fields?: string[] };
  autoFilterMaxOptions?: number;
  searchFields?: string[];
  format?: Record<string, unknown>;
  mapRecord?: (record: unknown) => Row;
  dataTableProps?: Partial<DataTableProps<Row>>;
}

export interface CrmDataTableProps<Row = Record<string, unknown>> extends Omit<DataTableProps<Row>, "data" | "loading" | "error" | "columns" | "searchValue" | "onParamsChange" | "totalCount" | "clientTotalCount"> {
  objectType: CrmObjectTypeInput;
  properties?: string[];
  columns?: DataTableColumn<Row>[];
  pageLength?: number;
  serverSide?: boolean;
  filters?: DataTableProps<Row>["filters"];
  autoFilters?: boolean | string[] | { fields?: string[] };
  autoFilterMaxOptions?: number;
  filterMap?: CrmSearchConfigOptions<Row>["filterMap"];
  propertyMap?: Record<string, string>;
  sortMap?: CrmSearchConfigOptions<Row>["sortMap"];
  searchFields?: string[];
  format?: Record<string, unknown>;
  mapRecord?: (record: unknown) => Row;
  dataTableProps?: Partial<DataTableProps<Row>>;
}

export interface CrmKanbanProps<Row = Record<string, unknown>>
  extends Omit<KanbanProps<Row>, "data" | "loading" | "error" | "stages" | "groupBy" | "searchValue" | "filterValues" | "onParamsChange"> {
  objectType: CrmObjectTypeInput;
  properties?: string[];
  groupBy: KanbanProps<Row>["groupBy"];
  /** Pass for real pipeline labels; auto-derived from the batch when omitted. */
  stages?: KanbanProps<Row>["stages"];
  /** Friendly labels for auto-derived stages — object map or fn. */
  stageLabels?: Record<string, string> | ((value: string) => string);
  pageLength?: number;
  serverSide?: boolean;
  autoFilters?: boolean | string[] | { fields?: string[] };
  autoFilterMaxOptions?: number;
  filterMap?: CrmSearchConfigOptions<Row>["filterMap"];
  propertyMap?: Record<string, string>;
  sortMap?: CrmSearchConfigOptions<Row>["sortMap"];
  searchFields?: string[];
  format?: Record<string, unknown>;
  mapRecord?: (record: unknown) => Row;
  kanbanProps?: Partial<KanbanProps<Row>>;
}

export interface DeriveCardFieldsOptions<Row = Record<string, unknown>> {
  titleField?: string;
  titleHref?: (row: Row) => string | { url: string; external?: boolean };
  placements?: Record<string, "title" | "subtitle" | "meta" | "body" | "footer">;
  exclude?: string[];
  include?: string[];
  maxBodyFields?: number;
}

export interface DerivedCardField<Row = Record<string, unknown>> {
  key: string;
  field: string;
  placement: "title" | "subtitle" | "meta" | "body" | "footer";
  label?: unknown;
  render?: (value: unknown, row: Row) => unknown;
  truncate?: true | number | { maxLength?: number };
  href?: (row: Row) => string | { url: string; external?: boolean };
}

export type JsonPatchOp = "add" | "replace" | "remove" | "move" | "copy" | "test";

export interface JsonPatchOperation {
  /** Supported: add / replace / remove / move / copy. Others (incl. `test`) are skipped with a warning. */
  op: JsonPatchOp;
  /** JSON Pointer (RFC 6901), e.g. "/elements/hero/props/title". "" or "/" addresses the document root. */
  path: string;
  /** Source pointer for "move" / "copy". */
  from?: string;
  value?: unknown;
}

export declare function applyPatches<Doc = unknown>(
  doc: Doc | null | undefined,
  patches: ReadonlyArray<JsonPatchOperation> | null | undefined
): Doc;

export declare function formatCurrency(value: unknown, options?: FormatCurrencyOptions): string;
export declare function formatCurrencyCompact(value: unknown, options?: FormatCurrencyCompactOptions): string;
export declare function formatDate(value: unknown, options?: FormatDateOptions): string;
export declare function formatDateTime(value: unknown, options?: FormatDateOptions): string;
export declare function formatPercentage(value: unknown, options?: Intl.NumberFormatOptions & { locale?: string }): string;
export declare function buildOptions<Item = Record<string, unknown>>(items: Item[] | null | undefined, config?: BuildOptionsConfig<Item>): BuiltOption[];
export declare function findOptionLabel(options: Array<{ label?: unknown; value?: unknown }> | null | undefined, value: unknown, fallback?: string): unknown;
export declare function isDateValueObject(value: unknown): boolean;
export declare function isTimeValueObject(value: unknown): boolean;
export declare function isDateTimeValueObject(value: unknown): boolean;
export declare function sumBy<Item = Record<string, unknown>>(items: Item[] | null | undefined, keyOrFn: keyof Item | ((item: Item) => unknown)): number;
export declare function deriveCardFieldsFromColumns<Row = Record<string, unknown>>(
  columns: ReadonlyArray<Record<string, unknown>> | null | undefined,
  options?: DeriveCardFieldsOptions<Row>
): DerivedCardField<Row>[];
