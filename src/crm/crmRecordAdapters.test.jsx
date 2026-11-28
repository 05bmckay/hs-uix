import React from "react";
import { describe, expect, it } from "vitest";
import { createRenderer } from "@hubspot/ui-extensions/testing";
import { Text } from "@hubspot/ui-extensions";

import {
  normalizeCrmAssociationRecord,
  normalizeCrmAssociationRows,
  useCurrentRecordAssociationsDataSource,
  useCurrentRecordPropertiesDataSource,
  useRecordAssociationsDataSource,
  useRecordPropertiesDataSource,
} from "./crmRecordAdapters.js";

const pagination = (overrides = {}) => ({
  hasNextPage: false,
  hasPreviousPage: false,
  currentPage: 1,
  pageSize: 50,
  nextPage: () => {},
  previousPage: () => {},
  reset: () => {},
  ...overrides,
});

const associationsResponse = (results, overrides = {}) => ({
  results,
  error: null,
  isLoading: false,
  isRefetching: false,
  refetch: async () => {},
  pagination: pagination(),
  ...overrides,
});

const propertiesResponse = (properties, overrides = {}) => ({
  properties,
  error: null,
  isLoading: false,
  isRefetching: false,
  refetch: async () => {},
  ...overrides,
});

describe("normalizeCrmAssociationRecord / Rows", () => {
  it("flattens association properties and extracts associationLabels", () => {
    const rows = normalizeCrmAssociationRows({
      results: [
        {
          toObjectId: 501,
          associationTypes: [
            { category: "HUBSPOT_DEFINED", typeId: 1, label: "Primary" },
            { category: "USER_DEFINED", typeId: 9, label: "Decision Maker" },
            { category: "HUBSPOT_DEFINED", typeId: 2, label: null },
          ],
          properties: { firstname: "Ada", lastname: "Lovelace" },
        },
      ],
    });

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: 501,
      objectId: 501,
      toObjectId: 501,
      firstname: "Ada",
      lastname: "Lovelace",
      associationLabels: ["Primary", "Decision Maker"],
    });
  });

  it("supports custom id fields, mapRecord, bare arrays and missing association types", () => {
    const custom = normalizeCrmAssociationRecord(
      { toObjectId: 7, properties: { dealname: "Big Deal" } },
      { idField: "recordId" }
    );
    expect(custom.recordId).toBe(7);
    expect(custom.dealname).toBe("Big Deal");
    expect(custom.associationTypes).toEqual([]);
    expect(custom.associationLabels).toEqual([]);

    expect(normalizeCrmAssociationRecord({ toObjectId: 1 }, { mapRecord: (r) => ({ x: r.toObjectId }) })).toEqual({
      x: 1,
    });
    expect(normalizeCrmAssociationRows([{ objectId: 3 }])[0].toObjectId).toBe(3);
    expect(normalizeCrmAssociationRows(undefined)).toEqual([]);
  });
});

describe("record properties data sources", () => {
  it("useRecordPropertiesDataSource wraps useRecordProperties and resolves object aliases", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordProperties.willCall(() => propertiesResponse({ dealname: "Enterprise" }));
    const result = { current: undefined };
    const Probe = () => {
      result.current = useRecordPropertiesDataSource({
        objectType: "deals",
        recordId: 77,
        properties: ["dealname"],
        format: { propertiesToFormat: "all", formattingOptions: { currency: { addSymbol: true } } },
      });
      return <Text>probe</Text>;
    };
    renderer.render(<Probe />);

    const lastCall = renderer.mocks.useRecordProperties.calls.at(-1)[0];
    expect(lastCall).toEqual({
      objectType: "0-3",
      recordId: 77,
      properties: ["dealname"],
      format: { propertiesToFormat: "all", currency: { addSymbol: true } },
    });
    expect(result.current).toMatchObject({
      properties: { dealname: "Enterprise" },
      data: { dealname: "Enterprise" },
      loading: false,
      isLoading: false,
      isRefetching: false,
      error: false,
    });
  });

  it("useCurrentRecordPropertiesDataSource wraps useRecordPropertiesCurrent and coerces errors", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordPropertiesCurrent.willCall(() =>
      propertiesResponse({}, { error: new Error("Missing scope"), isLoading: false })
    );
    let current;
    const Probe = () => {
      current = useCurrentRecordPropertiesDataSource({ properties: ["email"] });
      return <Text>{String(current.error)}</Text>;
    };
    renderer.render(<Probe />);

    expect(renderer.mocks.useRecordPropertiesCurrent.calls[0][0]).toEqual({ properties: ["email"] });
    expect(current.error).toBe("Missing scope");
    expect(renderer.find(Text).text).toBe("Missing scope");
  });
});

describe("record associations data sources", () => {
  it("useRecordAssociationsDataSource forwards pageSize (never pageLength) and resolves aliases", () => {
    const renderer = createRenderer("pages");
    renderer.mocks.useRecordAssociations.willCall(() =>
      associationsResponse([{ toObjectId: 301, associationTypes: [], properties: { email: "ada@example.com" } }], {
        pagination: pagination({ hasNextPage: true, pageSize: 25 }),
      })
    );
    let current;
    const Probe = () => {
      current = useRecordAssociationsDataSource({
        fromObjectType: "company",
        fromRecordId: 42,
        toObjectType: "contacts",
        properties: ["email"],
        pageSize: 25,
      });
      return <Text>probe</Text>;
    };
    renderer.render(<Probe />);

    const call = renderer.mocks.useRecordAssociations.calls[0][0];
    expect(call).toEqual({
      fromObjectType: "0-2",
      fromRecordId: 42,
      toObjectType: "0-1",
      properties: ["email"],
      pageSize: 25,
    });
    expect(call).not.toHaveProperty("pageLength");
    expect(current.rows[0]).toMatchObject({ toObjectId: 301, email: "ada@example.com" });
    expect(current.hasMore).toBe(true);
    expect(current.rowIdField).toBe("toObjectId");
  });

  it("useCurrentRecordAssociationsDataSource wraps useRecordAssociationsCurrent with format + overrides", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordAssociationsCurrent.willCall(() =>
      associationsResponse([{ toObjectId: 1, properties: { dealname: "Renewal" } }])
    );
    let current;
    const Probe = () => {
      current = useCurrentRecordAssociationsDataSource({
        toObjectType: "deal",
        properties: ["dealname"],
        format: { propertiesToFormat: ["amount"] },
        loading: () => true,
        error: "Custom error",
        mapResponse: (response) => response.results.map((r) => ({ id: r.toObjectId })),
      });
      return <Text>probe</Text>;
    };
    renderer.render(<Probe />);

    expect(renderer.mocks.useRecordAssociationsCurrent.calls[0][0]).toEqual({
      toObjectType: "0-3",
      properties: ["dealname"],
      format: { propertiesToFormat: ["amount"] },
    });
    expect(current.rows).toEqual([{ id: 1 }]);
    expect(current.loading).toBe(true);
    expect(current.isLoading).toBe(true);
    expect(current.error).toBe("Custom error");
  });
});
