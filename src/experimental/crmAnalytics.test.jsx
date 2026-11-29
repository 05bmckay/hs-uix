import React from "react";
import { describe, expect, it } from "vitest";
import { createRenderer } from "@hubspot/ui-extensions/testing";
import {
  Alert,
  BarChart,
  EmptyState,
  LineChart,
  LoadingSpinner,
  Statistics,
  StatisticsItem,
  StatisticsTrend,
  Tag,
  Text,
  Tile,
} from "@hubspot/ui-extensions";
import { PieChart } from "@hubspot/ui-extensions/experimental";

import {
  CrmChart,
  CrmMetricBar,
  formatAggregationDataAge,
  formatMetricValue,
  getAggregationRowKeys,
  resolveAggregationDependency,
  resolveMetricTrend,
  useRecordAggregationDataSource,
} from "./crmAnalytics.jsx";

const aggregation = (overrides = {}) => ({
  rows: [],
  labels: {},
  formattedRows: undefined,
  truncated: false,
  error: null,
  isLoading: false,
  isStale: false,
  dataAge: null,
  ...overrides,
});

// Real hooks keep returning the same state until it changes.
const stable = (value) => () => value;

const BY_STAGE = {
  from: { objectType: "deal" },
  dimensions: [{ property: "dealstage" }],
  measures: [{ name: "amount", metric: "SUM", field: { property: "amount" } }],
};

const STAGE_ROWS = [
  { dealstage: "appointmentscheduled", amount: 1200 },
  { dealstage: "closedwon", amount: "3400" },
  { dealstage: null, amount: null },
];

const allText = (renderer) => renderer.findAll(Text).map((node) => node.text).join(" | ");

describe("resolveAggregationDependency", () => {
  it("resolves friendly aliases in from and joins and leaves the rest untouched", () => {
    const dependency = {
      from: { objectType: "deal", alias: "d" },
      joins: [
        { objectType: "companies", alias: "c", joinTo: "d" },
        { objectType: "2-999", alias: "x" },
      ],
      dimensions: [{ source: "c", property: "industry" }],
      measures: [{ name: "count", metric: "COUNT" }],
    };
    expect(resolveAggregationDependency(dependency)).toEqual({
      ...dependency,
      from: { objectType: "0-3", alias: "d" },
      joins: [
        { objectType: "0-2", alias: "c", joinTo: "d" },
        { objectType: "2-999", alias: "x" },
      ],
    });
    // Original is not mutated.
    expect(dependency.from.objectType).toBe("deal");
  });

  it("supports contact/ticket aliases and omits joins when absent", () => {
    expect(resolveAggregationDependency({ from: { objectType: "contact" } })).toEqual({
      from: { objectType: "0-1" },
    });
    expect(resolveAggregationDependency({ from: { objectType: "ticket" } }).from.objectType).toBe("0-5");
    expect(resolveAggregationDependency(null)).toBeNull();
  });
});

describe("getAggregationRowKeys", () => {
  it("lists dimension keys (as > property) and measure + calculated measure names", () => {
    expect(
      getAggregationRowKeys({
        dimensions: [{ property: "createdate", as: "month", dateTrunc: "MONTH" }, { property: "pipeline" }],
        measures: [{ name: "won", metric: "SUM" }],
        calculatedMeasures: [{ name: "ratio", left: "won", right: "won", operator: "DIVIDE" }],
      })
    ).toEqual({ dimensions: ["month", "pipeline"], measures: ["won", "ratio"] });
    expect(getAggregationRowKeys(undefined)).toEqual({ dimensions: [], measures: [] });
  });
});

describe("formatAggregationDataAge", () => {
  const now = Date.parse("2026-11-28T12:00:00Z");
  it("formats relative ages", () => {
    expect(formatAggregationDataAge(new Date(now - 10_000), now)).toBe("just now");
    expect(formatAggregationDataAge(new Date(now - 5 * 60_000), now)).toBe("5 min ago");
    expect(formatAggregationDataAge(new Date(now - 3 * 3_600_000), now)).toBe("3 hr ago");
    expect(formatAggregationDataAge(new Date(now - 24 * 3_600_000), now)).toBe("1 day ago");
    expect(formatAggregationDataAge(new Date(now - 72 * 3_600_000), now)).toBe("3 days ago");
  });
  it("returns null for unknown ages", () => {
    expect(formatAggregationDataAge(null, now)).toBeNull();
    expect(formatAggregationDataAge("not a date", now)).toBeNull();
  });
});

describe("useRecordAggregationDataSource", () => {
  it("passes the alias-resolved dependency and normalized format to useRecordAggregation", () => {
    const renderer = createRenderer("crm.record.tab");
    const dataAge = new Date("2026-11-28T11:00:00Z");
    renderer.mocks.useRecordAggregation.willCall(
      stable(aggregation({ rows: [{ total: 5 }], truncated: true, isStale: true, dataAge }))
    );
    let current;
    const Probe = () => {
      current = useRecordAggregationDataSource(
        {
          from: { objectType: "company" },
          joins: [{ objectType: "contacts", alias: "c" }],
          dimensions: [],
          measures: [{ name: "total", metric: "COUNT" }],
        },
        { format: { propertiesToFormat: "all", formattingOptions: { currency: { addSymbol: true } } } }
      );
      return <Text>probe</Text>;
    };
    renderer.render(<Probe />);

    const [dependency, options] = renderer.mocks.useRecordAggregation.calls[0];
    expect(dependency.from.objectType).toBe("0-2");
    expect(dependency.joins[0].objectType).toBe("0-1");
    expect(options).toEqual({ format: { propertiesToFormat: "all", currency: { addSymbol: true } } });
    expect(current).toMatchObject({
      rows: [{ total: 5 }],
      truncated: true,
      error: null,
      errorMessage: null,
      loading: false,
      isLoading: false,
      isStale: true,
      dataAge,
      isEmpty: false,
    });
  });

  it("omits options when no format is given and reports loading / errors / empty", () => {
    const renderer = createRenderer("crm.record.tab");
    const error = Object.assign(new Error("Boom"), { code: "FAILED" });
    renderer.mocks.useRecordAggregation.willCall(stable(aggregation({ error })));
    let current;
    const Probe = () => {
      current = useRecordAggregationDataSource(BY_STAGE);
      return <Text>probe</Text>;
    };
    renderer.render(<Probe />);

    expect(renderer.mocks.useRecordAggregation.calls[0][1]).toBeUndefined();
    expect(current.error).toBe(error);
    expect(current.errorMessage).toBe("Boom");
    expect(current.isEmpty).toBe(false);

    const loadingRenderer = createRenderer("crm.record.tab");
    loadingRenderer.mocks.useRecordAggregation.willCall(stable(aggregation({ isLoading: true })));
    loadingRenderer.render(<Probe />);
    expect(current.loading).toBe(true);
    expect(current.isEmpty).toBe(false);

    const emptyRenderer = createRenderer("crm.record.tab");
    emptyRenderer.mocks.useRecordAggregation.willCall(stable(aggregation()));
    emptyRenderer.render(<Probe />);
    expect(current.isEmpty).toBe(true);
  });
});

describe("CrmChart", () => {
  it("renders a native BarChart with axes inferred from the dependency", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordAggregation.willCall(stable(aggregation({ rows: STAGE_ROWS })));

    renderer.render(<CrmChart dependency={BY_STAGE} title="Pipeline by stage" description="Open deals" />);

    expect(renderer.mocks.useRecordAggregation.calls[0][0].from.objectType).toBe("0-3");
    const chart = renderer.find(BarChart);
    expect(chart.props.data).toEqual([
      { dealstage: "appointmentscheduled", amount: 1200 },
      { dealstage: "closedwon", amount: 3400 },
      { dealstage: "(No value)", amount: 0 },
    ]);
    expect(chart.props.axes).toEqual({
      x: { field: "dealstage", fieldType: "category", label: "Dealstage" },
      y: { field: "amount", fieldType: "linear", label: "Amount" },
    });
    expect(chart.props.options).toEqual({ showLegend: false, showTooltips: true });
    expect(allText(renderer)).toContain("Pipeline by stage");
    expect(allText(renderer)).toContain("Open deals");
    expect(renderer.maybeFind(Tile)).toBeNull();
  });

  it("renders a LineChart with datetime x, grouping, formats, labels and a Tile container", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordAggregation.willCall(
      stable(
        aggregation({
          rows: [
            { month: "2026-01-01", pipeline: "default", won: 10 },
            { month: "2026-02-01", pipeline: "default", won: 12 },
          ],
          labels: { pipeline: { default: "Sales pipeline" } },
        })
      )
    );

    renderer.render(
      <CrmChart
        type="line"
        container="tile"
        tileProps={{ compact: true }}
        dependency={{
          from: { objectType: "deals" },
          dimensions: [{ property: "closedate", as: "month", dateTrunc: "MONTH" }, { property: "pipeline" }],
          measures: [{ name: "won", metric: "SUM", field: { property: "amount" } }],
        }}
        y={{ field: "won", label: "Won revenue", format: { type: "currency", currencyCode: "USD" } }}
        stacking
        colorList={["orange", "blue"]}
      />
    );

    const chart = renderer.find(LineChart);
    expect(chart.props.axes).toEqual({
      x: { field: "month", fieldType: "datetime", label: "Month" },
      y: { field: "won", fieldType: "linear", label: "Won revenue", format: { type: "currency", currencyCode: "USD" } },
      options: { groupFieldByColor: "pipeline", stacking: true },
    });
    expect(chart.props.data).toEqual({
      data: [
        { month: "2026-01-01", pipeline: "default", won: 10 },
        { month: "2026-02-01", pipeline: "default", won: 12 },
      ],
      options: { propertyLabels: { pipeline: { default: "Sales pipeline" } } },
    });
    expect(chart.props.options).toEqual({ showLegend: true, showTooltips: true, colorList: ["orange", "blue"] });
    expect(renderer.find(Tile).props.compact).toBe(true);
    expect(renderer.maybeFind(BarChart)).toBeNull();
  });

  it("renders the experimental PieChart with category/value fields", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordAggregation.willCall(stable(aggregation({ rows: STAGE_ROWS.slice(0, 2) })));

    renderer.render(
      <CrmChart type="pie" dependency={BY_STAGE} colors={{ closedwon: "green" }} showDataLabels />
    );

    const pie = renderer.find(PieChart);
    expect(pie.props.fields).toEqual({
      category: { field: "dealstage" },
      value: { field: "amount", label: "Amount" },
      options: { colors: { closedwon: "green" } },
    });
    expect(pie.props.options).toEqual({ showLegend: true, showTooltips: true, showDataLabels: true });
    expect(pie.props.data).toHaveLength(2);
  });

  it("shows a labelled LoadingSpinner while loading", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordAggregation.willCall(stable(aggregation({ isLoading: true })));

    renderer.render(<CrmChart dependency={BY_STAGE} loadingLabel="Crunching deals" />);
    expect(renderer.find(LoadingSpinner).props.label).toBe("Crunching deals");
    expect(renderer.maybeFind(BarChart)).toBeNull();
  });

  it("shows an error Alert, with timeout-specific guidance", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordAggregation.willCall(
      stable(aggregation({ error: Object.assign(new Error("Timed out"), { code: "TIMEOUT" }) }))
    );

    renderer.render(<CrmChart dependency={BY_STAGE} errorTitle="Report failed" />);
    const alert = renderer.find(Alert);
    expect(alert.props.title).toBe("Report failed");
    expect(alert.props.variant).toBe("error");
    expect(alert.text).toContain("took too long");

    const failed = createRenderer("crm.record.tab");
    failed.mocks.useRecordAggregation.willCall(
      stable(aggregation({ error: Object.assign(new Error("Missing scope"), { code: "FAILED" }) }))
    );
    failed.render(<CrmChart dependency={BY_STAGE} />);
    expect(failed.find(Alert).text).toContain("Missing scope");
  });

  it("shows an EmptyState when there are no rows", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordAggregation.willCall(stable(aggregation()));

    renderer.render(<CrmChart dependency={BY_STAGE} emptyTitle="Nothing yet" emptyMessage="Close a deal first." />);
    const empty = renderer.find(EmptyState);
    expect(empty.props.title).toBe("Nothing yet");
    expect(empty.props.imageName).toBe("emptyStateCharts");
    expect(allText(renderer)).toContain("Close a deal first.");
  });

  it("shows truncated Tag and stale microcopy, and hides them with showStatus={false}", () => {
    const renderer = createRenderer("crm.record.tab");
    const dataAge = new Date(Date.now() - 12 * 60_000);
    renderer.mocks.useRecordAggregation.willCall(
      stable(aggregation({ rows: STAGE_ROWS, truncated: true, isStale: true, dataAge }))
    );

    renderer.render(<CrmChart dependency={BY_STAGE} title="Pipeline" />);
    expect(renderer.find(Tag).props.variant).toBe("warning");
    expect(renderer.find(Tag).text).toBe("Partial results");
    expect(allText(renderer)).toContain("Cached data · updated 12 min ago");

    const quiet = createRenderer("crm.record.tab");
    quiet.mocks.useRecordAggregation.willCall(
      stable(aggregation({ rows: STAGE_ROWS, truncated: true, isStale: true, dataAge }))
    );
    quiet.render(<CrmChart dependency={BY_STAGE} title="Pipeline" showStatus={false} />);
    expect(quiet.maybeFind(Tag)).toBeNull();
    expect(allText(quiet)).not.toContain("Cached data");
  });

  it("supports mapRows and explicit x / group=false", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordAggregation.willCall(
      stable(aggregation({ rows: [{ owner: "a", stage: "s", n: 2 }, { owner: "b", stage: "s", n: 5 }] }))
    );

    renderer.render(
      <CrmChart
        dependency={{
          from: { objectType: "deal" },
          dimensions: [{ property: "stage" }, { property: "owner" }],
          measures: [{ name: "n", metric: "COUNT" }],
        }}
        x="owner"
        group={false}
        mapRows={(rows) => [...rows].sort((a, b) => b.n - a.n)}
      />
    );
    const chart = renderer.find(BarChart);
    expect(chart.props.data.map((row) => row.owner)).toEqual(["b", "a"]);
    expect(chart.props.axes.x.field).toBe("owner");
    expect(chart.props.axes.options).toBeUndefined();
  });
});

describe("formatMetricValue", () => {
  it("formats by keyword, function, SDK formatted value, and empty fallback", () => {
    expect(formatMetricValue(1234.5, { format: "currency" })).toBe("$1,235");
    expect(formatMetricValue(1234.5, { format: "currency", precision: 2 })).toBe("$1,234.50");
    expect(formatMetricValue(4160, { format: "currencyCompact" })).toBe("$4.2K");
    expect(formatMetricValue(0.256, { format: "percentage" })).toBe("25.6%");
    expect(formatMetricValue(1234567.891, { format: "number" })).toBe("1,234,567.89");
    expect(formatMetricValue(1234567, {})).toBe("1,234,567");
    expect(formatMetricValue("42", {})).toBe("42");
    expect(formatMetricValue(10, {}, { formattedValue: "$10.00" })).toBe("$10.00");
    expect(formatMetricValue(10, { format: (value) => `${value} deals` })).toBe("10 deals");
    expect(formatMetricValue(null, {})).toBe("—");
    expect(formatMetricValue(null, {}, { emptyValue: "n/a" })).toBe("n/a");
    expect(formatMetricValue("abc", {})).toBe("abc");
  });
});

describe("resolveMetricTrend", () => {
  it("computes percent change versus the previous row", () => {
    expect(resolveMetricTrend({ trend: "previous" }, { value: 120, previousValue: 100 })).toEqual({
      value: "20%",
      direction: "increase",
      color: "green",
    });
    expect(resolveMetricTrend({ trend: "previous", invertTrend: true }, { value: 75, previousValue: 100 })).toEqual({
      value: "25%",
      direction: "decrease",
      color: "green",
    });
    expect(resolveMetricTrend({ trend: "previous" }, { value: 75, previousValue: 100 }).color).toBe("red");
  });

  it("returns null without a usable comparison", () => {
    expect(resolveMetricTrend({ trend: "previous" }, { value: 10, previousValue: 0 })).toBeNull();
    expect(resolveMetricTrend({ trend: "previous" }, { value: 10, previousValue: null })).toBeNull();
    expect(resolveMetricTrend({ trend: "previous" }, { value: 10, previousValue: 10 })).toBeNull();
    expect(resolveMetricTrend({}, { value: 10 })).toBeNull();
  });

  it("accepts static and function trends", () => {
    expect(resolveMetricTrend({ trend: { value: "5%", direction: "decrease" } }, {})).toEqual({
      value: "5%",
      direction: "decrease",
      color: "red",
    });
    expect(
      resolveMetricTrend({ trend: ({ value }) => ({ value: `${value}`, direction: "increase", color: "red" }) }, { value: 3 })
    ).toEqual({ value: "3", direction: "increase", color: "red" });
    expect(resolveMetricTrend({ trend: () => null }, {})).toBeNull();
  });
});

describe("CrmMetricBar", () => {
  const KPI = {
    from: { objectType: "deal" },
    dimensions: [],
    measures: [
      { name: "pipeline", metric: "SUM", field: { property: "amount" } },
      { name: "deal_count", metric: "COUNT" },
    ],
  };

  it("renders native Statistics items for every measure by default", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordAggregation.willCall(stable(aggregation({ rows: [{ pipeline: 250000, deal_count: 42 }] })));

    renderer.render(<CrmMetricBar dependency={KPI} title="Pipeline health" />);

    expect(renderer.mocks.useRecordAggregation.calls[0][0].from.objectType).toBe("0-3");
    expect(renderer.find(Statistics)).toBeTruthy();
    const items = renderer.findAll(StatisticsItem);
    expect(items.map((item) => [item.props.label, item.props.number])).toEqual([
      ["Pipeline", "250,000"],
      ["Deal Count", "42"],
    ]);
    expect(allText(renderer)).toContain("Pipeline health");
    expect(renderer.maybeFind(StatisticsTrend)).toBeNull();
  });

  it("applies metric labels, formatters and previous-row trends with negative rowIndex", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordAggregation.willCall(
      stable(
        aggregation({
          rows: [
            { month: "2026-09-01", won: 100000, tickets: 40 },
            { month: "2026-10-01", won: 125000, tickets: 30 },
          ],
        })
      )
    );

    renderer.render(
      <CrmMetricBar
        container="tile"
        dependency={{
          from: { objectType: "deal" },
          dimensions: [{ property: "closedate", as: "month", dateTrunc: "MONTH" }],
          measures: [
            { name: "won", metric: "SUM", field: { property: "amount" } },
            { name: "tickets", metric: "COUNT" },
          ],
        }}
        rowIndex={-1}
        metrics={[
          { name: "won", label: "Won this month", format: "currencyCompact", trend: "previous" },
          { name: "tickets", label: "Open tickets", trend: "previous", invertTrend: true },
        ]}
      />
    );

    expect(renderer.find(Tile)).toBeTruthy();
    const items = renderer.findAll(StatisticsItem);
    expect(items.map((item) => [item.props.label, item.props.number])).toEqual([
      ["Won this month", "$125K"],
      ["Open tickets", "30"],
    ]);
    const trends = renderer.findAll(StatisticsTrend);
    expect(trends.map((trend) => trend.props)).toEqual([
      expect.objectContaining({ value: "25%", direction: "increase", color: "green" }),
      expect.objectContaining({ value: "25%", direction: "decrease", color: "green" }),
    ]);
  });

  it("prefers SDK formatted rows when no explicit format is set", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordAggregation.willCall(
      stable(aggregation({ rows: [{ pipeline: 1000, deal_count: 2 }], formattedRows: [{ pipeline: "$1,000.00", deal_count: "2" }] }))
    );

    renderer.render(<CrmMetricBar dependency={KPI} format={{ propertiesToFormat: "all" }} metrics={["pipeline"]} />);
    expect(renderer.mocks.useRecordAggregation.calls[0][1]).toEqual({ format: { propertiesToFormat: "all" } });
    expect(renderer.find(StatisticsItem).props.number).toBe("$1,000.00");
  });

  it("renders empty values when no rows come back", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordAggregation.willCall(stable(aggregation()));

    renderer.render(<CrmMetricBar dependency={KPI} emptyValue="0" />);
    expect(renderer.findAll(StatisticsItem).map((item) => item.props.number)).toEqual(["0", "0"]);
  });

  it("renders loading and error states", () => {
    const loading = createRenderer("crm.record.tab");
    loading.mocks.useRecordAggregation.willCall(stable(aggregation({ isLoading: true })));
    loading.render(<CrmMetricBar dependency={KPI} />);
    expect(loading.find(LoadingSpinner).props.label).toBe("Loading metrics");
    expect(loading.maybeFind(Statistics)).toBeNull();

    const failed = createRenderer("crm.record.tab");
    failed.mocks.useRecordAggregation.willCall(
      stable(aggregation({ error: Object.assign(new Error("Nope"), { code: "FAILED" }) }))
    );
    failed.render(<CrmMetricBar dependency={KPI} />);
    expect(failed.find(Alert).props.title).toBe("Couldn't load metrics");
    expect(failed.find(Alert).text).toContain("Nope");
  });

  it("supports pre-aggregated rows without calling useRecordAggregation", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.render(
      <CrmMetricBar
        rows={[{ pipeline: 250000, deal_count: 8 }]}
        metrics={[
          { name: "pipeline", label: "Open pipeline", format: "currencyCompact" },
          { name: "deal_count", label: "Deals" },
        ]}
      />
    );
    expect(renderer.mocks.useRecordAggregation.calls.length).toBe(0);
    expect(renderer.findAll(StatisticsItem).map((i) => [i.props.label, i.props.number])).toEqual([
      ["Open pipeline", "$250K"],
      ["Deals", "8"],
    ]);
  });
});

describe("CrmChart — pie defaults and pre-aggregated rows", () => {
  it("defaults showDataLabels to false on pie charts and allows opting in", () => {
    const def = createRenderer("crm.record.tab");
    def.render(
      <CrmChart
        type="pie"
        rows={[
          { stage: "Discovery", amount: 10000 },
          { stage: "Closed Won", amount: 50000 },
        ]}
        x="stage"
        y="amount"
      />
    );
    expect(def.mocks.useRecordAggregation.calls.length).toBe(0);
    expect(def.find(PieChart).props.options.showDataLabels).toBe(false);
    expect(def.find(PieChart).props.options.showLegend).toBe(true);

    const optIn = createRenderer("crm.record.tab");
    optIn.render(
      <CrmChart
        type="pie"
        rows={[{ stage: "Discovery", amount: 10000 }]}
        x="stage"
        y="amount"
        showDataLabels={true}
      />
    );
    expect(optIn.find(PieChart).props.options.showDataLabels).toBe(true);
  });
});
