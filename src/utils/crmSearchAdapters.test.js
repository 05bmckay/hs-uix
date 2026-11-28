import { describe, it, expect } from "vitest";
import {
  buildCrmSearchConfig,
  buildRecordSearchConfig,
  normalizeUnifiedFormat,
  resolveCrmObjectType,
} from "./crmSearchAdapters.js";

describe("resolveCrmObjectType", () => {
  it("normalizes standard CRM object aliases including tickets", () => {
    expect(resolveCrmObjectType("contact")).toBe("0-1");
    expect(resolveCrmObjectType("companies")).toBe("0-2");
    expect(resolveCrmObjectType("deal")).toBe("0-3");
    expect(resolveCrmObjectType("ticket")).toBe("0-5");
    expect(resolveCrmObjectType("tickets")).toBe("0-5");
    expect(resolveCrmObjectType("p_custom")).toBe("p_custom");
  });
});

describe("normalizeUnifiedFormat", () => {
  it("passes flat UnifiedFormattingOptions through and flattens legacy formattingOptions", () => {
    expect(normalizeUnifiedFormat({ propertiesToFormat: "all", currency: { addSymbol: true } })).toEqual({
      propertiesToFormat: "all",
      currency: { addSymbol: true },
    });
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
});

describe("buildRecordSearchConfig", () => {
  it("maps pageLength/pageSize and unified format for useRecordSearch", () => {
    const config = buildRecordSearchConfig(
      { search: "acme" },
      {
        objectType: "0-2",
        properties: ["name"],
        pageLength: 50,
        format: { propertiesToFormat: "all", formattingOptions: { date: { relative: true } } },
      }
    );

    expect(config).toEqual({
      objectType: "0-2",
      properties: ["name"],
      query: "acme",
      pageSize: 50,
      format: { propertiesToFormat: "all", date: { relative: true } },
      sorts: [{ propertyName: "hs_object_id", direction: "ASCENDING" }],
    });
  });
});

describe("buildCrmSearchConfig", () => {
  it("lets filterMap take precedence over the default propertyMap filter mapping", () => {
    const config = buildCrmSearchConfig(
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

  it("uses propertyMap for lightweight default filter mapping when no filterMap is provided", () => {
    const config = buildCrmSearchConfig(
      { filters: { stage: "open" } },
      {
        objectType: "0-3",
        propertyMap: { stage: "dealstage" },
      }
    );

    expect(config.filterGroups).toEqual([
      { filters: [{ propertyName: "dealstage", operator: "EQ", value: "open" }] },
    ]);
  });
});
