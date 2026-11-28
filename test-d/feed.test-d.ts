import type { ReactNode } from "react";
import { expectAssignable, expectError, expectType } from "tsd";
import { Feed, partitionNewItems, type FeedFilterConfig, type FeedParams } from "../feed";

interface Activity {
  id: number;
  title: string;
  outcome: string;
  timestamp: Date;
}

const activity: Activity = {
  id: 42,
  title: "Reviewed contract",
  outcome: "all",
  timestamp: new Date(),
};

const filter: FeedFilterConfig<Activity> = {
  name: "outcome",
  type: "select",
  defaultValue: "",
  options: [{ label: "All audiences", value: "all" }],
  filterFn: (item, value) => {
    expectType<Activity>(item);
    expectType<unknown>(value);
    return item.outcome === value;
  },
};

expectType<ReactNode>(Feed({
  items: [activity],
  filters: [filter],
  filterValues: { outcome: "" },
  defaultTab: "all",
  onParamsChange: (params) => {
    expectType<FeedParams>(params);
    expectType<Record<string, unknown>>(params.filters);
  },
  renderItem: (item) => item.title,
}));
expectType<Activity[]>(partitionNewItems(null, [activity], (item) => item.timestamp).buffered);
expectError(expectAssignable<FeedFilterConfig<Activity>>({ name: "outcome", type: "radio" }));
