// ═══════════════════════════════════════════════════════════════════════════
// crmAnalytics — EXPERIMENTAL live CRM analytics built on
// `useRecordAggregation` from `@hubspot/ui-extensions/experimental`.
//
//   - useRecordAggregationDataSource: alias-aware wrapper over the hook
//   - CrmChart: native BarChart / LineChart / experimental PieChart
//   - CrmMetricBar: native Statistics KPI row
//
// Everything composes native HubSpot primitives (Tile, Flex, Text, Tag,
// LoadingSpinner, Alert, EmptyState). `useRecordAggregation` is experimental
// in the SDK, so this whole module ships from `hs-uix/experimental`.
// ═══════════════════════════════════════════════════════════════════════════

import React, { useMemo } from "react";
import {
  Alert,
  BarChart,
  EmptyState,
  Flex,
  LineChart,
  LoadingSpinner,
  Statistics,
  StatisticsItem,
  StatisticsTrend,
  Tag,
  Text,
  Tile,
} from "@hubspot/ui-extensions";
import { PieChart, useRecordAggregation } from "@hubspot/ui-extensions/experimental";
import { normalizeUnifiedFormat, resolveCrmObjectType } from "../crm/crmSearchAdapters.js";
import { formatCurrency, formatCurrencyCompact, formatPercentage } from "../utils/formatters.js";

const EMPTY_ARRAY = [];
const EMPTY_OBJECT = {};

const prettify = (name) =>
  String(name || "")
    .replace(/^hs_/, "")
    .replace(/_/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, (char) => char.toUpperCase());

// ---------------------------------------------------------------------------
// Dependency helpers
// ---------------------------------------------------------------------------

const resolveSource = (source) =>
  source && typeof source === "object" && source.objectType != null
    ? { ...source, objectType: resolveCrmObjectType(source.objectType) }
    : source;

/**
 * Resolve friendly object aliases ("contact", "companies", "deal", "ticket", …)
 * in `from.objectType` and every `joins[].objectType` to HubSpot object type
 * ids. Everything else in the dependency is passed through untouched.
 */
export const resolveAggregationDependency = (dependency) => {
  if (!dependency || typeof dependency !== "object") return dependency;
  const resolved = { ...dependency, from: resolveSource(dependency.from) };
  if (Array.isArray(dependency.joins)) resolved.joins = dependency.joins.map(resolveSource);
  return resolved;
};

const dimensionKey = (dimension) => dimension?.as ?? dimension?.property;

/** Row keys an aggregation produces: dimensions, then measures, then calculated measures. */
export const getAggregationRowKeys = (dependency) => ({
  dimensions: (dependency?.dimensions || EMPTY_ARRAY).map(dimensionKey).filter(Boolean),
  measures: [
    ...(dependency?.measures || EMPTY_ARRAY),
    ...(dependency?.calculatedMeasures || EMPTY_ARRAY),
  ]
    .map((measure) => measure?.name)
    .filter(Boolean),
});

/**
 * Human-readable age for a `dataAge` Date ("just now", "5 min ago", "3 hr ago",
 * "2 days ago"). Returns null when the age is unknown.
 */
export const formatAggregationDataAge = (dataAge, now = Date.now()) => {
  if (dataAge == null) return null;
  const time = dataAge instanceof Date ? dataAge.getTime() : new Date(dataAge).getTime();
  if (Number.isNaN(time)) return null;
  const minutes = Math.floor(Math.max(0, now - time) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
};

// ---------------------------------------------------------------------------
// useRecordAggregationDataSource
// ---------------------------------------------------------------------------

/**
 * Alias-aware wrapper over `useRecordAggregation`.
 *
 *   const { rows, loading, error } = useRecordAggregationDataSource({
 *     from: { objectType: "deal" },
 *     dimensions: [{ property: "dealstage" }],
 *     measures: [{ name: "total", metric: "SUM", field: { property: "amount" } }],
 *   });
 *
 * Returns `{ rows, labels, formattedRows, truncated, error, errorMessage,
 * loading, isLoading, isStale, dataAge, isEmpty, response }`. `error` is the
 * SDK's `AggregationError` (with `code: "TIMEOUT" | "FAILED"`) or null.
 */
export const useRecordAggregationDataSource = (dependency, options = EMPTY_OBJECT) => {
  const format = options?.format;
  const resolvedDependency = useMemo(() => resolveAggregationDependency(dependency), [dependency]);
  const hookOptions = useMemo(
    () => (format !== undefined ? { format: normalizeUnifiedFormat(format) } : undefined),
    [format]
  );

  const response = useRecordAggregation(resolvedDependency, hookOptions);
  const {
    rows = EMPTY_ARRAY,
    labels = EMPTY_OBJECT,
    formattedRows,
    truncated = false,
    error = null,
    isLoading = false,
    isStale = false,
    dataAge = null,
  } = response || EMPTY_OBJECT;

  return useMemo(() => {
    const loading = !!isLoading;
    const resolvedError = error || null;
    return {
      rows: rows || EMPTY_ARRAY,
      labels: labels || EMPTY_OBJECT,
      formattedRows,
      truncated: !!truncated,
      error: resolvedError,
      errorMessage: resolvedError
        ? resolvedError.message || "Failed to fetch record aggregation results"
        : null,
      loading,
      isLoading: loading,
      isStale: !!isStale,
      dataAge: dataAge ?? null,
      isEmpty: !loading && !resolvedError && (!rows || rows.length === 0),
      response,
    };
    // `response` is a fresh object every render; depend on its fields instead.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, labels, formattedRows, truncated, error, isLoading, isStale, dataAge]);
};

// ---------------------------------------------------------------------------
// Shared layout pieces
// ---------------------------------------------------------------------------

const DEFAULT_STATUS_LABELS = {
  truncated: "Partial results",
  stale: "Cached data",
};

const AnalyticsHeader = ({ title, description, truncated, statusLabels }) => {
  if (!title && !description && !truncated) return null;
  return (
    <Flex direction="row" justify="between" align="start" gap="sm">
      <Flex direction="column" gap="flush">
        {title ? <Text format={{ fontWeight: "demibold" }}>{title}</Text> : null}
        {description ? <Text variant="microcopy">{description}</Text> : null}
      </Flex>
      {truncated ? <Tag variant="warning">{statusLabels.truncated}</Tag> : null}
    </Flex>
  );
};

const StaleNotice = ({ isStale, dataAge, statusLabels }) => {
  if (!isStale) return null;
  const age = formatAggregationDataAge(dataAge);
  return (
    <Text variant="microcopy">
      {age ? `${statusLabels.stale} · updated ${age}` : statusLabels.stale}
    </Text>
  );
};

const AnalyticsFrame = ({ container, tileProps, children }) => {
  const body = (
    <Flex direction="column" gap="sm">
      {children}
    </Flex>
  );
  if (container === "tile" || container === true) {
    return <Tile {...(tileProps || EMPTY_OBJECT)}>{body}</Tile>;
  }
  return body;
};

const ErrorAlert = ({ title, dataSource }) => (
  <Alert title={title} variant="error">
    {dataSource.error?.code === "TIMEOUT"
      ? "The report took too long to run. Try narrowing the filters or date range."
      : dataSource.errorMessage}
  </Alert>
);

// ---------------------------------------------------------------------------
// CrmChart
// ---------------------------------------------------------------------------

const fieldOf = (axis) => (typeof axis === "string" ? axis : axis?.field);
const axisObject = (axis) => (axis && typeof axis === "object" ? axis : EMPTY_OBJECT);

const toNumber = (value) => {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};

/**
 * Convert aggregation rows (values may be null) into chart rows (`number |
 * string` only): measure fields become numbers (null → 0) and category fields
 * get `emptyLabel` for null / blank values.
 */
const toChartRows = (rows, { categoryKeys, valueKeys, emptyLabel }) =>
  rows.map((row) => {
    const out = {};
    for (const [key, value] of Object.entries(row || EMPTY_OBJECT)) {
      if (valueKeys.includes(key)) out[key] = toNumber(value);
      else if (categoryKeys.includes(key)) out[key] = value == null || value === "" ? emptyLabel : value;
      else if (value != null) out[key] = value;
    }
    for (const key of valueKeys) if (!(key in out)) out[key] = 0;
    for (const key of categoryKeys) if (!(key in out)) out[key] = emptyLabel;
    return out;
  });

const hasLabels = (labels) => labels && Object.keys(labels).length > 0;

/**
 * Live CRM chart: runs an aggregation and renders a native `BarChart`,
 * `LineChart`, or experimental `PieChart`.
 *
 *   <CrmChart
 *     type="bar"
 *     title="Pipeline by stage"
 *     dependency={{
 *       from: { objectType: "deal" },
 *       dimensions: [{ property: "dealstage" }],
 *       measures: [{ name: "amount", metric: "SUM", field: { property: "amount" } }],
 *     }}
 *     y={{ field: "amount", label: "Amount", format: { type: "currency", currencyCode: "USD" } }}
 *   />
 *
 * `x` defaults to the first dimension, `y` to the first measure, and `group`
 * (series colour) to the second dimension when there is one.
 */
const buildStaticDataSource = ({ rows, labels, loading, error }) => {
  const resolvedRows = Array.isArray(rows) ? rows : EMPTY_ARRAY;
  const resolvedError =
    error == null
      ? null
      : typeof error === "string"
        ? Object.assign(new Error(error), { code: "FAILED" })
        : error;
  const isLoading = !!loading;
  return {
    rows: resolvedRows,
    labels: labels || EMPTY_OBJECT,
    formattedRows: undefined,
    truncated: false,
    error: resolvedError,
    errorMessage: resolvedError
      ? resolvedError.message || "Failed to fetch record aggregation results"
      : null,
    loading: isLoading,
    isLoading,
    isStale: false,
    dataAge: null,
    isEmpty: !isLoading && !resolvedError && resolvedRows.length === 0,
    response: null,
  };
};

const CrmChartView = ({
  dataSource,
  dependency,
  type = "bar",
  x,
  y,
  group,
  stacking,
  colors,
  colorList,
  title,
  description,
  showLegend,
  showTooltips = true,
  showDataLabels,
  useLabels = true,
  emptyValueLabel = "(No value)",
  mapRows,
  container = "none",
  tileProps,
  loadingLabel = "Loading chart data",
  errorTitle = "Couldn't load chart data",
  emptyTitle = "No data to chart",
  emptyMessage = "No CRM records match this report yet.",
  emptyImageName = "emptyStateCharts",
  showStatus = true,
  statusLabels,
  chartProps = EMPTY_OBJECT,
}) => {
  const labels = { ...DEFAULT_STATUS_LABELS, ...(statusLabels || EMPTY_OBJECT) };

  const keys = useMemo(() => getAggregationRowKeys(dependency), [dependency]);
  const xKey = fieldOf(x) ?? keys.dimensions[0];
  const yKey = fieldOf(y) ?? keys.measures[0];
  const groupKey =
    type === "pie" || group === false ? undefined : group ?? (keys.dimensions[1] || undefined);

  const chartRows = useMemo(() => {
    const source = mapRows ? mapRows(dataSource.rows, dataSource) : dataSource.rows;
    const categoryKeys = [xKey, groupKey].filter(Boolean);
    const valueKeys = [yKey].filter(Boolean);
    return toChartRows(source || EMPTY_ARRAY, { categoryKeys, valueKeys, emptyLabel: emptyValueLabel });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataSource.rows, mapRows, xKey, yKey, groupKey, emptyValueLabel]);

  const chartData =
    useLabels && hasLabels(dataSource.labels)
      ? { data: chartRows, options: { propertyLabels: dataSource.labels } }
      : chartRows;

  // HubSpot's experimental PieChart clips wide left callout labels when paired
  // with a legend; default showDataLabels to false on pie charts unless opted in.
  const resolvedShowDataLabels =
    showDataLabels !== undefined ? showDataLabels : type === "pie" ? false : undefined;

  const options = {
    showLegend: showLegend ?? (type === "pie" || !!groupKey),
    showTooltips,
    ...(resolvedShowDataLabels !== undefined ? { showDataLabels: resolvedShowDataLabels } : EMPTY_OBJECT),
    ...(colorList ? { colorList } : EMPTY_OBJECT),
  };

  let body;
  if (dataSource.loading) {
    body = <LoadingSpinner label={loadingLabel} layout="centered" />;
  } else if (dataSource.error) {
    body = <ErrorAlert title={errorTitle} dataSource={dataSource} />;
  } else if (!chartRows.length || !xKey || !yKey) {
    body = (
      <EmptyState title={emptyTitle} imageName={emptyImageName} layout="vertical" flush>
        <Text>{emptyMessage}</Text>
      </EmptyState>
    );
  } else if (type === "pie") {
    const yAxis = axisObject(y);
    body = (
      <PieChart
        data={chartData}
        fields={{
          category: { field: xKey },
          value: { field: yKey, label: yAxis.label ?? prettify(yKey) },
          ...(colors ? { options: { colors } } : EMPTY_OBJECT),
        }}
        options={options}
        {...chartProps}
      />
    );
  } else {
    const xAxis = axisObject(x);
    const yAxis = axisObject(y);
    const xDimension = (dependency?.dimensions || EMPTY_ARRAY).find((d) => dimensionKey(d) === xKey);
    const axes = {
      x: {
        field: xKey,
        fieldType: xAxis.fieldType ?? (xDimension?.dateTrunc ? "datetime" : "category"),
        label: xAxis.label ?? prettify(xKey),
        ...(xAxis.format ? { format: xAxis.format } : EMPTY_OBJECT),
      },
      y: {
        field: yKey,
        fieldType: yAxis.fieldType ?? "linear",
        label: yAxis.label ?? prettify(yKey),
        ...(yAxis.format ? { format: yAxis.format } : EMPTY_OBJECT),
      },
    };
    const axisOptions = {
      ...(groupKey ? { groupFieldByColor: groupKey } : EMPTY_OBJECT),
      ...(stacking !== undefined ? { stacking } : EMPTY_OBJECT),
      ...(colors ? { colors } : EMPTY_OBJECT),
    };
    if (Object.keys(axisOptions).length) axes.options = axisOptions;
    const Chart = type === "line" ? LineChart : BarChart;
    body = <Chart data={chartData} axes={axes} options={options} {...chartProps} />;
  }

  return (
    <AnalyticsFrame container={container} tileProps={tileProps}>
      <AnalyticsHeader
        title={title}
        description={description}
        truncated={showStatus && dataSource.truncated}
        statusLabels={labels}
      />
      {body}
      {showStatus ? (
        <StaleNotice isStale={dataSource.isStale} dataAge={dataSource.dataAge} statusLabels={labels} />
      ) : null}
    </AnalyticsFrame>
  );
};

const CrmChartFromAggregation = ({ dependency, format, ...rest }) => {
  const dataSource = useRecordAggregationDataSource(dependency, { format });
  return <CrmChartView dataSource={dataSource} dependency={dependency} {...rest} />;
};

export const CrmChart = ({ rows, labels, loading, error, dependency, format, ...rest }) => {
  if (Array.isArray(rows)) {
    const dataSource = buildStaticDataSource({ rows, labels, loading, error });
    return <CrmChartView dataSource={dataSource} dependency={dependency} {...rest} />;
  }
  return <CrmChartFromAggregation dependency={dependency} format={format} {...rest} />;
};

// ---------------------------------------------------------------------------
// CrmMetricBar
// ---------------------------------------------------------------------------

const toFiniteNumber = (value) => {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
};

/**
 * Format one metric value. `format` may be a function, or one of "number",
 * "currency", "currencyCompact", "percentage" (value is a ratio: 0.25 → 25%).
 * Without a format, the SDK's formatted value (when `format` was requested on
 * the aggregation) wins, then a locale-grouped number.
 */
export const formatMetricValue = (value, metric = EMPTY_OBJECT, context = EMPTY_OBJECT) => {
  const { emptyValue = "—", locale = "en-US", currency = "USD", formattedValue } = context;
  const { format, precision } = metric;
  if (typeof format === "function") return format(value, context);
  if (value == null || value === "") return emptyValue;

  const numeric = toFiniteNumber(value);
  if (numeric == null) return String(value);

  const digits = precision != null ? { maximumFractionDigits: precision } : EMPTY_OBJECT;
  const metricCurrency = metric.currency || currency;
  switch (format) {
    case "currency":
      return formatCurrency(numeric, { locale, currency: metricCurrency, ...digits });
    case "currencyCompact":
      return formatCurrencyCompact(numeric, {
        locale,
        currency: metricCurrency,
        minimumFractionDigits: 0,
        ...digits,
      });
    case "percentage":
      return formatPercentage(numeric, { locale, maximumFractionDigits: precision ?? 1 });
    case "number":
      return new Intl.NumberFormat(locale, { maximumFractionDigits: precision ?? 2 }).format(numeric);
    default:
      if (typeof formattedValue === "string" && formattedValue !== "") return formattedValue;
      return new Intl.NumberFormat(locale, { maximumFractionDigits: precision ?? 2 }).format(numeric);
  }
};

/**
 * Resolve a metric's trend. `trend` may be a static `{ value, direction,
 * color? }`, a function of `{ value, previousValue, row, previousRow, rows,
 * metric }`, or `"previous"` — percent change versus the previous row (useful
 * with a date dimension sorted ascending and `rowIndex={-1}`).
 */
export const resolveMetricTrend = (metric, context) => {
  const { trend, invertTrend = false } = metric || EMPTY_OBJECT;
  if (!trend) return null;

  let resolved = null;
  if (typeof trend === "function") resolved = trend(context);
  else if (trend === "previous") {
    const current = toFiniteNumber(context.value);
    const previous = toFiniteNumber(context.previousValue);
    if (current == null || previous == null || previous === 0 || current === previous) return null;
    const change = (current - previous) / Math.abs(previous);
    resolved = {
      value: formatPercentage(Math.abs(change), { locale: context.locale, maximumFractionDigits: 1 }),
      direction: change > 0 ? "increase" : "decrease",
    };
  } else if (typeof trend === "object") resolved = trend;

  if (!resolved || !resolved.direction || resolved.value == null) return null;
  const good = resolved.direction === "increase" ? !invertTrend : invertTrend;
  return {
    value: String(resolved.value),
    direction: resolved.direction,
    color: resolved.color || (good ? "green" : "red"),
  };
};

/**
 * Live CRM KPI row: runs an aggregation and renders native `Statistics` /
 * `StatisticsItem` (with optional `StatisticsTrend`).
 *
 *   <CrmMetricBar
 *     dependency={{
 *       from: { objectType: "deal" },
 *       dimensions: [],
 *       measures: [
 *         { name: "pipeline", metric: "SUM", field: { property: "amount" } },
 *         { name: "deals", metric: "COUNT" },
 *       ],
 *     }}
 *     metrics={[
 *       { name: "pipeline", label: "Open pipeline", format: "currencyCompact" },
 *       { name: "deals", label: "Open deals" },
 *     ]}
 *   />
 *
 * `metrics` defaults to every measure / calculated measure. Values are read
 * from `rows[rowIndex]` (default 0; negative indexes count from the end).
 */
const CrmMetricBarView = ({
  dataSource,
  dependency,
  metrics,
  rowIndex = 0,
  title,
  description,
  container = "none",
  tileProps,
  loadingLabel = "Loading metrics",
  errorTitle = "Couldn't load metrics",
  emptyValue = "—",
  locale = "en-US",
  currency = "USD",
  showStatus = true,
  statusLabels,
}) => {
  const labels = { ...DEFAULT_STATUS_LABELS, ...(statusLabels || EMPTY_OBJECT) };

  const resolvedMetrics = useMemo(() => {
    if (Array.isArray(metrics) && metrics.length) {
      return metrics.map((metric) => (typeof metric === "string" ? { name: metric } : metric));
    }
    return getAggregationRowKeys(dependency).measures.map((name) => ({ name }));
  }, [metrics, dependency]);

  const { rows, formattedRows } = dataSource;
  const index = rowIndex < 0 ? rows.length + rowIndex : rowIndex;
  const row = rows[index];
  const previousRow = index > 0 ? rows[index - 1] : undefined;
  const formattedRow = formattedRows ? formattedRows[index] : undefined;

  let body;
  if (dataSource.loading) {
    body = <LoadingSpinner label={loadingLabel} layout="centered" />;
  } else if (dataSource.error) {
    body = <ErrorAlert title={errorTitle} dataSource={dataSource} />;
  } else {
    body = (
      <Statistics>
        {resolvedMetrics.map((metric) => {
          const value = row ? row[metric.name] : null;
          const context = {
            value,
            previousValue: previousRow ? previousRow[metric.name] : null,
            row,
            previousRow,
            rows,
            metric,
            locale,
            currency,
            emptyValue,
            formattedValue: formattedRow ? formattedRow[metric.name] : undefined,
          };
          const trend = row ? resolveMetricTrend(metric, context) : null;
          return (
            <StatisticsItem
              key={metric.id || metric.name}
              id={metric.id || metric.name}
              label={metric.label || prettify(metric.name)}
              number={formatMetricValue(value, metric, context)}
            >
              {trend ? (
                <StatisticsTrend value={trend.value} direction={trend.direction} color={trend.color} />
              ) : null}
            </StatisticsItem>
          );
        })}
      </Statistics>
    );
  }

  return (
    <AnalyticsFrame container={container} tileProps={tileProps}>
      <AnalyticsHeader
        title={title}
        description={description}
        truncated={showStatus && dataSource.truncated}
        statusLabels={labels}
      />
      {body}
      {showStatus ? (
        <StaleNotice isStale={dataSource.isStale} dataAge={dataSource.dataAge} statusLabels={labels} />
      ) : null}
    </AnalyticsFrame>
  );
};

const CrmMetricBarFromAggregation = ({ dependency, format, ...rest }) => {
  const dataSource = useRecordAggregationDataSource(dependency, { format });
  return <CrmMetricBarView dataSource={dataSource} dependency={dependency} {...rest} />;
};

export const CrmMetricBar = ({ rows, labels, loading, error, dependency, format, ...rest }) => {
  if (Array.isArray(rows)) {
    const dataSource = buildStaticDataSource({ rows, labels, loading, error });
    return <CrmMetricBarView dataSource={dataSource} dependency={dependency} {...rest} />;
  }
  return <CrmMetricBarFromAggregation dependency={dependency} format={format} {...rest} />;
};

CrmChart.displayName = "CrmChart";
CrmMetricBar.displayName = "CrmMetricBar";
