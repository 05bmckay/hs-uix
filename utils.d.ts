export interface AutoTagSharedOptions<TVariant extends string> {
  overrides?: Record<string, TVariant>;
  fallback?: TVariant;
}

export type AutoStatusTagVariant = "default" | "success" | "warning" | "danger" | "info";
export type AutoTagVariant = "default" | "success" | "warning" | "error" | "info";

export interface AutoStatusTagOptions extends AutoTagSharedOptions<AutoStatusTagVariant> {}
export interface AutoTagOptions extends AutoTagSharedOptions<AutoTagVariant> {}

export interface FormatCurrencyOptions extends Intl.NumberFormatOptions {
  locale?: string;
  currency?: string;
  maximumFractionDigits?: number;
}

export interface FormatCurrencyCompactOptions extends Intl.NumberFormatOptions {
  locale?: string;
  currency?: string;
  maximumFractionDigits?: number;
  compactDisplay?: "short" | "long";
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

export interface StatusTagSortComparatorOptions extends AutoTagOptions {
  variantOrder?: readonly string[];
  getLabel?: (value: unknown) => unknown;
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
export declare function createStatusTagSortComparator(
  options?: StatusTagSortComparatorOptions
): (aValue: unknown, bValue: unknown) => number;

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
