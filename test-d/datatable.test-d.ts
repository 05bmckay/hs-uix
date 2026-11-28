import type { ReactElement } from "react";
import { expectAssignable, expectError, expectType } from "tsd";
import { DataTable, type DataTableProps } from "../datatable";

interface Deal {
  id: number;
  name: string;
  amount: number;
}

const deal: Deal = { id: 42, name: "Renewal", amount: 500 };

expectAssignable<DataTableProps<Deal, number>>({
  data: [deal],
  columns: [{
    field: "amount",
    label: "Amount",
    editType: "currency",
    editProps: { currency: "USD" },
    renderCell: (value, row) => {
      expectType<unknown>(value);
      expectType<Deal>(row);
      return row.amount;
    },
  }],
  selectable: true,
  selectedIds: [deal.id],
  onSelectionChange: (ids) => expectType<number[]>(ids),
  density: "compact",
  renderExpandedRow: (row) => {
    expectType<Deal>(row);
    return row.name;
  },
  expandOn: "both",
  expandSingle: true,
  expandedRowIds: [deal.id],
  onExpandedRowsChange: (ids) => expectType<number[]>(ids),
});

expectType<ReactElement | null>(DataTable({ data: [deal], columns: [] }));
expectError(DataTable<Deal, number>({ data: [deal], columns: [], selectedIds: ["42"] }));
expectError(DataTable<Deal, number>({ data: [deal], columns: [], expandOn: "click" }));
