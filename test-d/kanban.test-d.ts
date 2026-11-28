import type { ReactElement } from "react";
import { expectAssignable, expectError, expectType } from "tsd";
import { Kanban, KanbanCardActions, type KanbanProps } from "../kanban";

interface Deal {
  id: number;
  stage: string;
  owner: string;
}

const props = {
  data: [{ id: 42, stage: "open", owner: "Sam" }],
  stages: [{ label: "Open", value: "open", wipLimit: 3 }],
};

expectAssignable<KanbanProps<Deal, number>>({
  ...props,
  groupBy: (deal) => deal.stage,
  swimlaneBy: (deal) => deal.owner,
  onSelectionChange: (ids) => expectType<number[]>(ids),
  renderCard: (row) => {
    expectType<Deal>(row);
    return row.owner;
  },
});

expectType<ReactElement | null>(Kanban(props));
expectType<ReactElement | null>(KanbanCardActions({ actions: [{ label: "Open" }], display: "iconAndLabel" }));
expectError(Kanban({ ...props, cardDensity: "dense" }));
