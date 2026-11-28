import type { ReactNode } from "react";
import { expectError, expectType } from "tsd";
import {
  FilterBuilder,
  createCondition,
  createGroup,
  getNodeAtPath,
  toCrmSearchFilterGroups,
  type FilterCrmSearchFilterGroups,
  type FilterGroupNode,
  type FilterNode,
} from "../filter";

const condition = createCondition("amount", "GTE", 500);
const tree = createGroup("AND", [condition]);
expectType<FilterGroupNode>(tree);
expectType<FilterNode | undefined>(getNodeAtPath(tree, [0]));
expectType<FilterCrmSearchFilterGroups>(toCrmSearchFilterGroups(tree));
expectType<ReactNode>(FilterBuilder({
  properties: [{ name: "amount", type: "number" }],
  value: tree,
  onChange: (next) => expectType<FilterGroupNode>(next),
}));
expectError(createGroup("XOR", [condition]));
expectError(FilterBuilder({ properties: [], value: condition }));
