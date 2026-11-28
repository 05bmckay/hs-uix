import { describe, it, expect } from "vitest";
import * as crm from "./index.js";
import {
  buildRecordSearchConfig,
  crmSearchResultToOption,
  makeCrmSearchMultiSelectField,
  makeCrmSearchSelectField,
  normalizeCrmSearchRecord,
  normalizeCrmSearchRows,
  normalizeUnifiedFormat,
  resolveCrmObjectType,
} from "./crmSearchAdapters.js";

const TIEBREAKER = { propertyName: "hs_object_id", direction: "ASCENDING" };

describe("hs-uix/crm public surface", () => {
  it("drops the deprecated v2 aliases", () => {
    expect(crm.useCrmSearchDataSource).toBeUndefined();
    expect(crm.useCrmSearchOptions).toBeUndefined();
    expect(crm.buildCrmSearchConfig).toBeUndefined();
  });

  it("exports the v3 CRM surface", () => {
    const expected = [
      "useRecordSearchDataSource",
      "useRecordSearchOptions",
      "buildRecordSearchConfig",
      "normalizeUnifiedFormat",
      "resolveCrmObjectType",
      "normalizeCrmSearchRecord",
      "normalizeCrmSearchRows",
      "normalizeCrmAssociationRecord",
      "normalizeCrmAssociationRows",
      "crmSearchResultToOption",
      "makeCrmSearchSelectField",
      "makeCrmSearchMultiSelectField",
      "useRecordPropertiesDataSource",
      "useCurrentRecordPropertiesDataSource",
      "useRecordAssociationsDataSource",
      "useCurrentRecordAssociationsDataSource",
      "CrmDataTable",
      "CrmAssociationsDataTable",
      "CrmKanban",
      "CrmLookupSelect",
      "CrmRecordPicker",
      "CREATE_OPTION_VALUE",
      "enforceSelectionMax",
      "getRecordId",
      "isRecordLike",
      "makeCreateOption",
      "mapIdsToRecords",
      "mergePickerOptions",
      "normalizeRecordSelection",
      "recordToPickerOption",
      "shouldShowCreateOption",
      "splitCreateSelection",
      "upsertRecords",
    ];
    for (const name of expected) expect(crm[name], name).toBeDefined();
  });

  it("does not leak internal helpers", () => {
    expect(crm.useAccumulatedRows).toBeUndefined();
    expect(crm.stableStringify).toBeUndefined();
  });
});

describe("resolveCrmObjectType", () => {
  it("normalizes standard CRM object aliases including tickets", () => {
    expect(resolveCrmObjectType("contact")).toBe("0-1");
    expect(resolveCrmObjectType("contacts")).toBe("0-1");
    expect(resolveCrmObjectType("company")).toBe("0-2");
    expect(resolveCrmObjectType("companies")).toBe("0-2");
    expect(resolveCrmObjectType("deal")).toBe("0-3");
    expect(resolveCrmObjectType("deals")).toBe("0-3");
    expect(resolveCrmObjectType("ticket")).toBe("0-5");
    expect(resolveCrmObjectType("tickets")).toBe("0-5");
  });

  it("is case-insensitive for aliases and passes everything else through", () => {
    expect(resolveCrmObjectType("Deals")).toBe("0-3");
    expect(resolveCrmObjectType("0-3")).toBe("0-3");
    expect(resolveCrmObjectType("p_custom")).toBe("p_custom");
    expect(resolveCrmObjectType("2-12345")).toBe("2-12345");
    expect(resolveCrmObjectType(undefined)).toBeUndefined();
  });
});

describe("normalizeUnifiedFormat", () => {
  it("passes flat UnifiedFormattingOptions through", () => {
    const flat = { propertiesToFormat: "all", currency: { addSymbol: true } };
    expect(normalizeUnifiedFormat(flat)).toBe(flat);
  });

  it("flattens nested formattingOptions", () => {
    expect(
      normalizeUnifiedFormat({
        propertiesToFormat: ["amount"],
        formattingOptions: { currency: { addSymbol: true }, date: { relative: true } },
      })
    ).toEqual({
      propertiesToFormat: ["amount"],
      currency: { addSymbol: true },
      date: { relative: true },
    });
  });

  it("returns undefined for non-objects", () => {
    expect(normalizeUnifiedFormat(undefined)).toBeUndefined();
    expect(normalizeUnifiedFormat(null)).toBeUndefined();
    expect(normalizeUnifiedFormat("all")).toBeUndefined();
  });
});

describe("buildRecordSearchConfig", () => {
  it("builds a useRecordSearch config with pageSize and unified format", () => {
    const config = buildRecordSearchConfig(
      { search: "acme" },
      {
        objectType: "companies",
        properties: ["name"],
        pageSize: 50,
        format: { propertiesToFormat: "all", formattingOptions: { date: { relative: true } } },
      }
    );

    expect(config).toEqual({
      objectType: "0-2",
      properties: ["name"],
      query: "acme",
      pageSize: 50,
      format: { propertiesToFormat: "all", date: { relative: true } },
      sorts: [TIEBREAKER],
    });
  });

  it("never emits pageLength, even when callers still pass it", () => {
    const config = buildRecordSearchConfig({}, { objectType: "0-1", pageLength: 25 });
    expect(config).not.toHaveProperty("pageLength");
    expect(config).not.toHaveProperty("pageSize");
  });

  it("falls back to params.pageSize then baseConfig.pageSize", () => {
    expect(buildRecordSearchConfig({ pageSize: 30 }, { objectType: "0-1" }).pageSize).toBe(30);
    expect(
      buildRecordSearchConfig({}, { objectType: "0-1", baseConfig: { pageSize: 15 } }).pageSize
    ).toBe(15);
    expect(
      buildRecordSearchConfig({ pageSize: 30 }, { objectType: "0-1", pageSize: 5 }).pageSize
    ).toBe(5);
  });

  it("lets filterMap take precedence over the default propertyMap filter mapping", () => {
    const config = buildRecordSearchConfig(
      { filters: { stage: "open" } },
      {
        objectType: "0-3",
        propertyMap: { stage: "dealstage" },
        filterMap: () => [{ filters: [{ propertyName: "pipeline", operator: "EQ", value: "sales" }] }],
      }
    );

    expect(config.filterGroups).toEqual([
      { filters: [{ propertyName: "pipeline", operator: "EQ", value: "sales" }] },
    ]);
  });

  it("maps EQ, IN and date-range filters through propertyMap and skips empty values", () => {
    const config = buildRecordSearchConfig(
      {
        filters: {
          stage: "open",
          owner: ["1", "2"],
          closed: { from: "2026-01-01", to: "2026-03-31" },
          empty: "",
          none: [],
          missing: null,
        },
      },
      { objectType: "0-3", propertyMap: { stage: "dealstage", closed: "closedate" } }
    );

    expect(config.filterGroups).toEqual([
      {
        filters: [
          { propertyName: "dealstage", operator: "EQ", value: "open" },
          { propertyName: "owner", operator: "IN", values: ["1", "2"] },
          { propertyName: "closedate", operator: "GTE", value: "2026-01-01" },
          { propertyName: "closedate", operator: "LTE", value: "2026-03-31" },
        ],
      },
    ]);
  });

  it("appends the hs_object_id tiebreaker once to sortMap output", () => {
    const config = buildRecordSearchConfig(
      { sort: { field: "amount", direction: "descending" } },
      {
        objectType: "0-3",
        sortMap: (sort) => [{ propertyName: sort.field, direction: "DESCENDING" }],
      }
    );
    expect(config.sorts).toEqual([{ propertyName: "amount", direction: "DESCENDING" }, TIEBREAKER]);

    const explicit = buildRecordSearchConfig({}, { objectType: "0-3", sorts: [TIEBREAKER] });
    expect(explicit.sorts).toEqual([TIEBREAKER]);
  });

  it("merges baseConfig and strips undefined keys", () => {
    const config = buildRecordSearchConfig(
      {},
      {
        baseConfig: {
          objectType: "deal",
          properties: ["dealname"],
          filterGroups: [{ filters: [{ propertyName: "pipeline", operator: "EQ", value: "default" }] }],
        },
      }
    );
    expect(config).toEqual({
      objectType: "0-3",
      properties: ["dealname"],
      filterGroups: [{ filters: [{ propertyName: "pipeline", operator: "EQ", value: "default" }] }],
      sorts: [TIEBREAKER],
    });
    expect(Object.values(config)).not.toContain(undefined);
  });
});

describe("normalizeCrmSearchRecord / Rows", () => {
  it("flattens properties and mirrors the id into id + objectId", () => {
    const row = normalizeCrmSearchRecord({ objectId: 7, properties: { name: "Acme" } });
    expect(row).toMatchObject({ id: 7, objectId: 7, name: "Acme", properties: { name: "Acme" } });
  });

  it("resolves ids from hs_object_id and properties.hs_object_id", () => {
    expect(normalizeCrmSearchRecord({ hs_object_id: 3 }).objectId).toBe(3);
    expect(normalizeCrmSearchRecord({ properties: { hs_object_id: "4" } }).objectId).toBe("4");
  });

  it("supports custom id fields, propertyValueKey and mapRecord", () => {
    const record = { objectId: 1, properties: { amount: { value: "10", label: "$10" } } };
    expect(normalizeCrmSearchRecord(record, { idField: "rowId" }).rowId).toBe(1);
    expect(normalizeCrmSearchRecord(record, { propertyValueKey: "label" }).amount).toBe("$10");
    expect(normalizeCrmSearchRecord(record, { mapRecord: (r) => ({ k: r.objectId }) })).toEqual({ k: 1 });
    expect(normalizeCrmSearchRecord(record, { flattenProperties: false })).not.toHaveProperty("amount");
  });

  it("reads results/data/items arrays and bare arrays", () => {
    expect(normalizeCrmSearchRows({ results: [{ objectId: 1 }] })).toHaveLength(1);
    expect(normalizeCrmSearchRows({ data: [{ objectId: 1 }, { objectId: 2 }] })).toHaveLength(2);
    expect(normalizeCrmSearchRows([{ objectId: 1 }])).toHaveLength(1);
    expect(normalizeCrmSearchRows(null)).toEqual([]);
  });
});

describe("crmSearchResultToOption", () => {
  it("maps label/value/description paths with fallbacks", () => {
    expect(
      crmSearchResultToOption(
        { objectId: 1, name: "Acme", domain: "acme.com" },
        { description: "domain" }
      )
    ).toEqual({ label: "Acme", value: 1, description: "acme.com" });
    expect(crmSearchResultToOption({ id: 2, properties: { name: "Globex" } })).toEqual({
      label: "Globex",
      value: 2,
    });
    expect(crmSearchResultToOption({ objectId: 3 }, { fallbackLabel: "—" }).label).toBe("—");
  });

  it("supports mapOption", () => {
    expect(crmSearchResultToOption({ objectId: 1 }, { mapOption: () => ({ label: "x", value: "y" }) })).toEqual({
      label: "x",
      value: "y",
    });
  });
});

describe("makeCrmSearch*Field", () => {
  it("builds FormBuilder select / multiselect fields from search options", () => {
    const searchOptions = { options: [{ label: "Acme", value: "1" }], loading: true };
    expect(makeCrmSearchSelectField({ name: "company", label: "Company" }, searchOptions)).toEqual({
      type: "select",
      name: "company",
      label: "Company",
      options: [{ label: "Acme", value: "1" }],
      loading: true,
    });
    expect(makeCrmSearchMultiSelectField({ name: "companies" }, { options: undefined }).type).toBe("multiselect");
    expect(makeCrmSearchMultiSelectField({ name: "companies" }, { options: undefined }).options).toEqual([]);
  });
});
