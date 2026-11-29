import type { ReactElement, ReactNode } from "react";
import { expectAssignable, expectError, expectType } from "tsd";
import * as experimental from "../experimental";

const dep: experimental.CrmAggregationDependency = {
  from: { objectType: "deals" },
  dimensions: [{ property: "dealstage" }],
  measures: [{ name: "total_amount", metric: "SUM", field: { property: "amount" } }],
};

expectAssignable<experimental.CrmChartProps>({
  dependency: dep,
  type: "bar",
  title: "Pipeline by stage",
  container: "tile",
});

expectType<ReactNode>(experimental.CrmChart({ dependency: dep, type: "pie" }));
expectType<ReactNode>(
  experimental.CrmChart({
    rows: [{ dealstage: "closedwon", total_amount: 12000 }],
    x: "dealstage",
    y: "total_amount",
    type: "pie",
  })
);
expectType<ReactNode>(experimental.CrmMetricBar({
  dependency: dep,
  metrics: [{ name: "total_amount", label: "Pipeline", format: "currencyCompact", trend: "previous" }],
}));
expectType<ReactNode>(
  experimental.CrmMetricBar({
    rows: [{ total_amount: 12000 }],
    metrics: [{ name: "total_amount", label: "Pipeline", format: "currencyCompact" }],
  })
);
expectType<ReactNode>(
  experimental.ExpandableSection({
    maxHeight: 240,
    expandLabel: "Show all",
    collapseLabel: "Hide",
    container: "tile",
    children: "Long body",
  })
);

expectType<ReactElement | null>(experimental.BulkActionRunner({
  context: { crm: { objectTypeId: "0-1", objectIds: [1, 2] } },
  title: "Update contacts",
  runItem: async () => {},
}));

expectType<{ sm: number; md: number; lg: number }>(experimental.SKELETON_WIDTH_TOKENS);

// Graduated APIs removed from hs-uix/experimental in v3
expectError(experimental.Wizard);
expectError(experimental.ExperimentalDataTable);
expectError(experimental.Skeleton);
