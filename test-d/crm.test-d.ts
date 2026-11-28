import type { ReactNode } from "react";
import { expectAssignable, expectError, expectType } from "tsd";
import * as crm from "../crm";

expectType<string>(crm.resolveCrmObjectType("tickets"));

expectAssignable<crm.CrmDataTableProps>({
  objectType: "deals",
  properties: ["dealname", "amount"],
  pageSize: 50,
  tablePageSize: 10,
});

expectAssignable<crm.CrmAssociationsDataTableProps>({
  toObjectType: "contacts",
  fromObjectType: "company",
  fromRecordId: 42,
  properties: ["firstname", "email"],
  pageSize: 25,
  tablePageSize: 5,
});

expectType<ReactNode>(crm.CrmLookupSelect({
  objectType: "companies",
  properties: ["name", "domain"],
  pageSize: 20,
}));

expectType<ReactNode>(crm.CrmRecordPicker({
  objectType: "contacts",
  properties: ["firstname", "email"],
  labelField: "firstname",
  pageSize: 20,
}));

// Removed deprecated v2 aliases and pageLength prop
expectError(crm.useCrmSearchDataSource);
expectError(crm.useCrmSearchOptions);
expectError(crm.buildCrmSearchConfig);
expectError(crm.CrmLookupSelect({ objectType: "companies", pageLength: 20 }));
expectError(crm.CrmDataTable({ objectType: "deals", pageLength: 50 }));
