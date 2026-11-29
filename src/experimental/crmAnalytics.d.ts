import type { ReactNode } from "react";
import type {
  ChartAxisFormat,
  ChartColor,
  ChartFieldType,
  EmptyStateImageName,
  TileProps,
} from "@hubspot/ui-extensions";
import type { CrmFormatOptions, CrmObjectTypeInput } from "../crm/index";

// ---------------------------------------------------------------------------
// Aggregation dependency (mirrors @hubspot/ui-extensions 1.2.0's
// `RecordAggregationDependency`, which the SDK does not export publicly) with
// friendly object-type aliases allowed in `from` / `joins`.
// ---------------------------------------------------------------------------

export type AggregationMetric = "COUNT" | "SUM" | "AVERAGE" | "MIN" | "MAX" | "DISTINCT_COUNT" | "MEDIAN";
export type AggregationDateInterval = "DAY" | "WEEK" | "MONTH" | "QUARTER" | "YEAR";
export type AggregationFilterOperator =
  | "EQ"
  | "NEQ"
  | "CONTAINS"
  | "NOT_CONTAINS"
  | "STARTS_WITH"
  | "ENDS_WITH"
  | "GT"
  | "GTE"
  | "LT"
  | "LTE"
  | "IN"
  | "NOT_IN"
  | "IS_KNOWN"
  | "IS_UNKNOWN";

export interface AggregationDataSource {
  objectType: CrmObjectTypeInput;
  alias?: string;
}

export interface AggregationJoin {
  objectType: CrmObjectTypeInput;
  alias: string;
  joinTo?: string;
  on?: string;
}

export interface AggregationFieldRef {
  source?: string;
  property: string;
}

export interface AggregationDimension {
  source?: string;
  property: string;
  as?: string;
  dateTrunc?: AggregationDateInterval;
}

export interface AggregationMeasure {
  name: string;
  metric: AggregationMetric;
  field?: AggregationFieldRef;
  fixedBy?: readonly string[];
}

export interface AggregationCalculatedMeasure {
  name: string;
  left: string;
  right: string;
  operator: "ADD" | "SUBTRACT" | "MULTIPLY" | "DIVIDE";
}

export interface AggregationFilter {
  source?: string;
  propertyName: string;
  operator: AggregationFilterOperator;
  value?: string;
  values?: readonly string[];
}

export interface AggregationFilterGroup {
  filters: readonly AggregationFilter[];
}

export interface AggregationSort {
  by: string;
  direction?: "ASCENDING" | "DESCENDING";
}

export interface CrmAggregationDependency {
  from: AggregationDataSource;
  joins?: readonly AggregationJoin[];
  dimensions: readonly AggregationDimension[];
  measures: readonly AggregationMeasure[];
  calculatedMeasures?: readonly AggregationCalculatedMeasure[];
  filterGroups?: readonly AggregationFilterGroup[];
  sort?: AggregationSort;
  limit?: number;
}

export type AggregationValue = string | number | null;
export type AggregationRow = Record<string, AggregationValue>;
/** `{ [rowKey]: { [rawValue]: label } }` — passed to charts as `propertyLabels`. */
export type AggregationLabels = Record<string, Record<string, string>>;

export interface AggregationError extends Error {
  code: "TIMEOUT" | "FAILED";
}

export interface RecordAggregationDataSourceOptions {
  format?: CrmFormatOptions;
}

export interface RecordAggregationDataSource<Row extends AggregationRow = AggregationRow> {
  rows: Row[];
  labels: AggregationLabels;
  formattedRows?: Array<Record<string, AggregationValue>>;
  truncated: boolean;
  error: AggregationError | null;
  errorMessage: string | null;
  loading: boolean;
  isLoading: boolean;
  isStale: boolean;
  dataAge: Date | null;
  /** True once loaded without error and with zero rows. */
  isEmpty: boolean;
  /** Raw `useRecordAggregation` result. */
  response: unknown;
}

export declare function resolveAggregationDependency<D extends CrmAggregationDependency>(dependency: D): D;
export declare function getAggregationRowKeys(dependency: CrmAggregationDependency | null | undefined): {
  dimensions: string[];
  measures: string[];
};
export declare function formatAggregationDataAge(dataAge: Date | string | number | null | undefined, now?: number): string | null;
export declare function useRecordAggregationDataSource<Row extends AggregationRow = AggregationRow>(
  dependency: CrmAggregationDependency,
  options?: RecordAggregationDataSourceOptions
): RecordAggregationDataSource<Row>;

// ---------------------------------------------------------------------------
// Shared component props
// ---------------------------------------------------------------------------

export interface CrmAnalyticsStatusLabels {
  /** Tag shown when the aggregation was truncated. Default "Partial results". */
  truncated?: string;
  /** Microcopy prefix shown for stale (cached) data. Default "Cached data". */
  stale?: string;
}

export interface CrmAnalyticsFrameProps {
  /** Aggregation query to run via `useRecordAggregation`. Optional when pre-aggregated `rows` are supplied. */
  dependency?: CrmAggregationDependency;
  /** Pre-aggregated rows (e.g., from `useRecordSearch` or static data). When provided, bypasses `useRecordAggregation`. */
  rows?: AggregationRow[];
  /** Optional category display labels `{ [field]: { [rawValue]: label } }` paired with `rows`. */
  labels?: AggregationLabels;
  /** Optional loading flag when supplying `rows`. */
  loading?: boolean;
  /** Optional error when supplying `rows`. */
  error?: AggregationError | Error | string | null;
  format?: CrmFormatOptions;
  title?: string;
  description?: string;
  /** "tile" (or `true`) wraps the content in a native `Tile`. Default "none". */
  container?: "tile" | "none" | boolean;
  tileProps?: Partial<Omit<TileProps, "children">>;
  /** Required `LoadingSpinner` label. */
  loadingLabel?: string;
  errorTitle?: string;
  /** Show the truncated Tag and stale microcopy. Default true. */
  showStatus?: boolean;
  statusLabels?: CrmAnalyticsStatusLabels;
}

// ---------------------------------------------------------------------------
// CrmChart
// ---------------------------------------------------------------------------

export type CrmChartType = "bar" | "line" | "pie";

export interface CrmChartAxis {
  field: string;
  label?: string;
  fieldType?: ChartFieldType;
  format?: ChartAxisFormat;
}

export interface CrmChartProps extends CrmAnalyticsFrameProps {
  type?: CrmChartType;
  /** Category axis / pie category. Defaults to the first dimension. */
  x?: string | CrmChartAxis;
  /** Value axis / pie value. Defaults to the first measure. */
  y?: string | CrmChartAxis;
  /** Series (colour) field for bar/line. Defaults to the second dimension; `false` disables. */
  group?: string | false;
  stacking?: boolean;
  /** Colour per category value (pie) or per series value (bar/line). */
  colors?: Record<string, ChartColor>;
  colorList?: ChartColor[];
  showLegend?: boolean;
  showTooltips?: boolean;
  showDataLabels?: boolean;
  /** Pass aggregation `labels` to the chart as `propertyLabels`. Default true. */
  useLabels?: boolean;
  /** Label for null / blank category values. Default "(No value)". */
  emptyValueLabel?: string;
  /** Reshape rows before charting (sort, slice, rename…). */
  mapRows?: (rows: AggregationRow[], dataSource: RecordAggregationDataSource) => AggregationRow[];
  emptyTitle?: string;
  emptyMessage?: ReactNode;
  emptyImageName?: EmptyStateImageName;
  /** Extra props spread onto the native chart component. */
  chartProps?: Record<string, unknown>;
}

export declare function CrmChart(props: CrmChartProps): ReactNode;

// ---------------------------------------------------------------------------
// CrmMetricBar
// ---------------------------------------------------------------------------

export interface CrmMetricTrend {
  value: string | number;
  direction: "increase" | "decrease";
  color?: "red" | "green";
}

export interface CrmMetricContext {
  value: AggregationValue | undefined;
  previousValue: AggregationValue | undefined;
  row: AggregationRow | undefined;
  previousRow: AggregationRow | undefined;
  rows: AggregationRow[];
  metric: CrmMetricDefinition;
  locale: string;
  currency: string;
  emptyValue: string;
  formattedValue?: AggregationValue;
}

export type CrmMetricFormat =
  | "number"
  | "currency"
  | "currencyCompact"
  | "percentage"
  | ((value: AggregationValue | undefined, context: CrmMetricContext) => string | number);

export interface CrmMetricDefinition {
  /** Measure / calculated measure name to read from the row. */
  name: string;
  label?: string;
  id?: string;
  /** "percentage" treats the value as a ratio (0.25 → 25%). */
  format?: CrmMetricFormat;
  currency?: string;
  precision?: number;
  /** Static trend, a resolver, or "previous" (percent change vs the previous row). */
  trend?: CrmMetricTrend | "previous" | ((context: CrmMetricContext) => CrmMetricTrend | null | undefined);
  /** Treat decreases as good (green) — e.g. open tickets, churn. */
  invertTrend?: boolean;
}

export interface CrmMetricBarProps extends CrmAnalyticsFrameProps {
  /** Defaults to every measure and calculated measure. */
  metrics?: Array<CrmMetricDefinition | string>;
  /** Row to read values from. Default 0; negative indexes count from the end. */
  rowIndex?: number;
  /** Shown for missing values. Default "—". */
  emptyValue?: string;
  locale?: string;
  currency?: string;
}

export declare function formatMetricValue(
  value: AggregationValue | undefined,
  metric?: Partial<CrmMetricDefinition>,
  context?: Partial<CrmMetricContext>
): string | number;
export declare function resolveMetricTrend(
  metric: Partial<CrmMetricDefinition> | null | undefined,
  context: Partial<CrmMetricContext>
): { value: string; direction: "increase" | "decrease"; color: "red" | "green" } | null;

export declare function CrmMetricBar(props: CrmMetricBarProps): ReactNode;
