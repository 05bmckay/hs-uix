import type { ReactNode } from "react";
import { expectError, expectType } from "tsd";
import * as common from "../common-components";
import {
  AvatarStack,
  DateRangePicker,
  KeyValueList,
  Skeleton,
  SkeletonTable,
  presetToRange,
  type DateRangePickerChangeMeta,
  type DateRangePickerRangeValue,
  type DateRangePickerValue,
} from "../common-components";

expectType<ReactNode>(AvatarStack({ items: ["A", { letter: "S", color: "#fff" }], size: "sm" }));
expectType<ReactNode>(KeyValueList({ items: [{ label: "Amount", value: 500 }], direction: "row" }));
expectType<ReactNode>(Skeleton({ loading: true, variant: "table", rows: 4, columns: 3 }));
expectType<ReactNode>(SkeletonTable({ rows: 3, columns: 4 }));

const range = presetToRange("today");
expectType<DateRangePickerRangeValue | null>(range);
expectType<ReactNode>(DateRangePicker({
  value: range ?? undefined,
  onChange: (value, meta) => {
    expectType<DateRangePickerValue>(value);
    expectType<DateRangePickerChangeMeta>(meta);
  },
}));
expectError(AvatarStack({ items: [42] }));
expectError(KeyValueList({ items: [{ label: "Missing value" }] }));
expectError(Skeleton({ unknownImageProp: true }));
expectError(common.CrmLookupSelect);
expectError(common.CrmRecordPicker);
