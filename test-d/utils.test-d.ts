import { expectError, expectType } from "tsd";
import * as utils from "../utils";
import { applyPatches, buildActiveFilterChips, filterRows, formatCurrency, type ActiveFilterChip } from "../utils";

const rows = [{ id: 42, status: "open" }];
const filters = [{ name: "status", type: "select" }];
expectType<typeof rows>(filterRows(rows, filters, { status: "" }));
expectType<ActiveFilterChip[]>(buildActiveFilterChips(filters, { status: "open" }));
expectType<string>(formatCurrency(42, { currency: "USD" }));

const invoice = { id: 42, approved: false };
expectType<typeof invoice>(applyPatches(invoice, [{ op: "replace", path: "/approved", value: true }]));
expectError(applyPatches(invoice, [{ op: "update", path: "/approved", value: true }]));
// Moved to hs-uix/crm in v3
expectError(utils.CrmDataTable);
expectError(utils.useRecordSearchDataSource);
