import React from "react";
import { describe, expect, it } from "vitest";
import { createRenderer } from "@hubspot/ui-extensions/testing";
import { Table, TableRow, Text } from "@hubspot/ui-extensions";

import { CrmDataTable } from "./crmSearchAdapters.js";
import {
  CrmAssociationsDataTable,
  normalizeCrmAssociationRecord,
  normalizeCrmAssociationRows,
  useCurrentRecordPropertiesDataSource,
  useRecordPropertiesDataSource,
} from "./crmRecordAdapters.js";

describe("normalizeCrmAssociationRecord / Rows", () => {
  it("flattens association properties and extracts associationLabels", () => {
    const rows = normalizeCrmAssociationRows({
      results: [
        {
          toObjectId: 501,
          associationTypes: [
            { category: "HUBSPOT_DEFINED", typeId: 1, label: "Primary" },
            { category: "USER_DEFINED", typeId: 9, label: "Decision Maker" },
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

    const custom = normalizeCrmAssociationRecord(
      { toObjectId: 7, properties: { dealname: "Big Deal" } },
      { idField: "recordId" }
    );
    expect(custom.recordId).toBe(7);
    expect(custom.dealname).toBe("Big Deal");
  });
});

describe("1.2.0 record-data hooks and tables", () => {
  it("CrmDataTable queries via stable useRecordSearch and resolves tickets", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordSearch.willCall(() => ({
      results: [{ objectId: 10, properties: { subject: "Login issue" } }],
      total: 1,
      error: null,
      isLoading: false,
      isRefetching: false,
      refetch: async () => {},
      pagination: {
        hasNextPage: false,
        hasPreviousPage: false,
        currentPage: 1,
        pageSize: 100,
        nextPage: () => {},
        previousPage: () => {},
        reset: () => {},
      },
    }));

    renderer.render(
      <CrmDataTable
        objectType="tickets"
        properties={["subject"]}
      />
    );

    expect(renderer.mocks.useRecordSearch.calls.length).toBeGreaterThan(0);
    expect(renderer.mocks.useRecordSearch.calls[0][0].objectType).toBe("0-5");
    expect(renderer.mocks.useRecordSearch.calls[0][0].pageSize).toBe(100);
    expect(renderer.find(Table)).toBeTruthy();
    expect(renderer.findAll(TableRow).length).toBe(2); // header + 1 row
  });

  it("CrmAssociationsDataTable uses useRecordAssociationsCurrent when fromRecordId is omitted", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordAssociationsCurrent.willCall(() => ({
      results: [
        {
          toObjectId: 201,
          associationTypes: [{ category: "HUBSPOT_DEFINED", typeId: 1, label: "Primary" }],
          properties: { dealname: "Renewal Q4" },
        },
      ],
      error: null,
      isLoading: false,
      isRefetching: false,
      refetch: async () => {},
      pagination: {
        hasNextPage: false,
        hasPreviousPage: false,
        currentPage: 1,
        pageSize: 50,
        nextPage: () => {},
        previousPage: () => {},
        reset: () => {},
      },
    }));

    renderer.render(
      <CrmAssociationsDataTable
        toObjectType="deals"
        properties={["dealname"]}
      />
    );

    expect(renderer.mocks.useRecordAssociationsCurrent.calls.length).toBeGreaterThan(0);
    expect(renderer.mocks.useRecordAssociationsCurrent.calls[0][0].toObjectType).toBe("0-3");
    expect(renderer.find(Table)).toBeTruthy();
  });

  it("CrmAssociationsDataTable uses useRecordAssociations when fromObjectType + fromRecordId are provided", () => {
    const renderer = createRenderer("pages");
    renderer.mocks.useRecordAssociations.willCall(() => ({
      results: [
        {
          toObjectId: 301,
          associationTypes: [],
          properties: { email: "ada@example.com" },
        },
      ],
      error: null,
      isLoading: false,
      isRefetching: false,
      refetch: async () => {},
      pagination: {
        hasNextPage: false,
        hasPreviousPage: false,
        currentPage: 1,
        pageSize: 25,
        nextPage: () => {},
        previousPage: () => {},
        reset: () => {},
      },
    }));

    renderer.render(
      <CrmAssociationsDataTable
        fromObjectType="company"
        fromRecordId={42}
        toObjectType="contacts"
        properties={["email"]}
        pageLength={25}
      />
    );

    expect(renderer.mocks.useRecordAssociations.calls.length).toBeGreaterThan(0);
    expect(renderer.mocks.useRecordAssociations.calls[0][0]).toMatchObject({
      fromObjectType: "0-2",
      fromRecordId: 42,
      toObjectType: "0-1",
      pageSize: 25,
    });
    expect(renderer.find(Table)).toBeTruthy();
  });

  it("useRecordPropertiesDataSource and useCurrentRecordPropertiesDataSource wrap 1.2.0 property hooks", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordProperties.willCall(() => ({
      properties: { dealname: "Enterprise" },
      error: null,
      isLoading: false,
      isRefetching: false,
      refetch: async () => {},
    }));
    renderer.mocks.useRecordPropertiesCurrent.willCall(() => ({
      properties: { email: "sam@acme.com" },
      error: null,
      isLoading: false,
      isRefetching: false,
      refetch: async () => {},
    }));

    const Probe = () => {
      const anyRec = useRecordPropertiesDataSource({
        objectType: "deals",
        recordId: 77,
        properties: ["dealname"],
      });
      const currentRec = useCurrentRecordPropertiesDataSource({
        properties: ["email"],
      });
      return <Text>{`${anyRec.properties.dealname}|${currentRec.properties.email}`}</Text>;
    };

    renderer.render(<Probe />);
    expect(renderer.find(Text).text).toBe("Enterprise|sam@acme.com");
    expect(renderer.mocks.useRecordProperties.calls[0][0]).toMatchObject({
      objectType: "0-3",
      recordId: 77,
      properties: ["dealname"],
    });
  });
});
