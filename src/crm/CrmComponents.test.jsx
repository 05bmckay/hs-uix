import React from "react";
import { describe, expect, it, vi } from "vitest";
import { createRenderer } from "@hubspot/ui-extensions/testing";
import { MultiSelect, SearchInput, Select, Table, TableRow, Text } from "@hubspot/ui-extensions";

import {
  CrmAssociationsDataTable,
  CrmDataTable,
  CrmKanban,
  CrmLookupSelect,
  CrmRecordPicker,
} from "./index.js";

const pagination = (overrides = {}) => ({
  hasNextPage: false,
  hasPreviousPage: false,
  currentPage: 1,
  pageSize: 100,
  nextPage: () => {},
  previousPage: () => {},
  reset: () => {},
  ...overrides,
});

const searchResponse = (results, overrides = {}) => ({
  results,
  total: results.length,
  error: null,
  isLoading: false,
  isRefetching: false,
  refetch: async () => {},
  pagination: pagination(),
  ...overrides,
});

const associationsResponse = (results, overrides = {}) => ({
  results,
  error: null,
  isLoading: false,
  isRefetching: false,
  refetch: async () => {},
  pagination: pagination({ pageSize: 50 }),
  ...overrides,
});

const COMPANIES = [
  { objectId: "1", properties: { name: "Acme", domain: "acme.com" } },
  { objectId: "2", properties: { name: "Globex", domain: "globex.com" } },
];

// Real HubSpot hooks return the same state object until something changes;
// mirror that so effects keyed on the response don't re-run every render.
const stable = (factory) => {
  let cached;
  let key;
  return (...args) => {
    const nextKey = JSON.stringify(args);
    if (cached === undefined || nextKey !== key) {
      key = nextKey;
      cached = factory(...args);
    }
    return cached;
  };
};

const lastCallConfig = (spy) => spy.calls.at(-1)[0];
const allText = (renderer) => renderer.findAll(Text).map((node) => node.text).join(" | ");

describe("CrmLookupSelect", () => {
  it("renders a native Select fed by useRecordSearch with the default pageSize of 20", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordSearch.willCall(stable(() => searchResponse(COMPANIES)));

    renderer.render(
      <CrmLookupSelect name="company" label="Company" objectType="companies" properties={["name", "domain"]} />
    );

    const config = lastCallConfig(renderer.mocks.useRecordSearch);
    expect(config).toMatchObject({ objectType: "0-2", properties: ["name", "domain"], pageSize: 20 });
    expect(config).not.toHaveProperty("pageLength");

    const select = renderer.find(Select);
    expect(select.props.options).toEqual([
      { label: "Acme", value: "1" },
      { label: "Globex", value: "2" },
    ]);
    expect(select.props.label).toBe("Company");
  });

  it("forwards a custom pageSize and description property, and renders MultiSelect when multiple", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordSearch.willCall(stable(() => searchResponse(COMPANIES)));

    renderer.render(
      <CrmLookupSelect
        name="companies"
        objectType="company"
        properties={["name", "domain"]}
        descriptionProperty="domain"
        pageSize={5}
        multiple
        value={[]}
      />
    );

    expect(lastCallConfig(renderer.mocks.useRecordSearch).pageSize).toBe(5);
    const multi = renderer.find(MultiSelect);
    expect(multi.props.options[0]).toEqual({ label: "Acme", value: "1", description: "acme.com" });
    expect(renderer.maybeFind(Select)).toBeNull();
  });

  it("keeps a picked option available after the live results change", () => {
    const renderer = createRenderer("crm.record.tab");
    let response = searchResponse(COMPANIES);
    renderer.mocks.useRecordSearch.willCall(() => response);
    const onChange = vi.fn();

    const Harness = () => {
      const [value, setValue] = React.useState();
      return (
        <CrmLookupSelect
          name="company"
          objectType="companies"
          properties={["name"]}
          debounce={0}
          value={value}
          onChange={(next) => {
            setValue(next);
            onChange(next);
          }}
        />
      );
    };
    renderer.render(<Harness />);
    renderer.find(Select).trigger("onChange", "2");
    expect(onChange).toHaveBeenCalledWith("2");

    // New search page no longer contains the picked record.
    response = searchResponse([{ objectId: "9", properties: { name: "Initech" } }]);
    renderer.find(Select).trigger("onInput", "ini");
    const values = renderer.find(Select).props.options.map((option) => option.value);
    expect(values).toEqual(["2", "9"]);
  });

  it("surfaces search errors as a validation message", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordSearch.willCall(stable(() => searchResponse([], { error: new Error("Search failed") })));

    renderer.render(<CrmLookupSelect name="company" objectType="companies" />);
    const select = renderer.find(Select);
    expect(select.props.error).toBe(true);
    expect(select.props.validationMessage).toBe("Search failed");
  });
});

describe("CrmRecordPicker", () => {
  it("renders SearchInput + MultiSelect in multi mode with pageSize forwarded", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordSearch.willCall(stable(() => searchResponse(COMPANIES)));

    renderer.render(
      <CrmRecordPicker
        name="companies"
        label="Companies"
        objectType="companies"
        properties={["name", "domain"]}
        labelField="name"
        descriptionField="domain"
        pageSize={10}
      />
    );

    const config = lastCallConfig(renderer.mocks.useRecordSearch);
    expect(config).toMatchObject({ objectType: "0-2", pageSize: 10 });
    expect(config).not.toHaveProperty("pageLength");
    expect(renderer.find(SearchInput).props.name).toBe("companies-search");
    expect(renderer.find(MultiSelect).props.options).toEqual([
      { label: "Acme", value: "1", description: "acme.com" },
      { label: "Globex", value: "2", description: "globex.com" },
    ]);
  });

  it("defaults pageSize to 20 and reports ids + records on change", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordSearch.willCall(stable(() => searchResponse(COMPANIES)));
    const onChange = vi.fn();

    renderer.render(
      <CrmRecordPicker name="companies" objectType="companies" properties={["name"]} labelField="name" onChange={onChange} />
    );
    expect(lastCallConfig(renderer.mocks.useRecordSearch).pageSize).toBe(20);

    renderer.find(MultiSelect).trigger("onChange", ["2"]);
    expect(onChange).toHaveBeenCalledWith(["2"], [expect.objectContaining({ objectId: "2", name: "Globex" })]);
  });

  it("enforces max and supports single mode via Select", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordSearch.willCall(stable(() => searchResponse(COMPANIES)));
    const onChange = vi.fn();

    renderer.render(
      <CrmRecordPicker objectType="companies" properties={["name"]} labelField="name" max={1} value={["1"]} onChange={onChange} />
    );
    renderer.find(MultiSelect).trigger("onChange", ["1", "2"]);
    expect(onChange).toHaveBeenLastCalledWith(["1"], [expect.objectContaining({ objectId: "1" })]);

    const single = createRenderer("crm.record.tab");
    single.mocks.useRecordSearch.willCall(stable(() => searchResponse(COMPANIES)));
    const onSingle = vi.fn();
    single.render(
      <CrmRecordPicker objectType="companies" properties={["name"]} labelField="name" multi={false} onChange={onSingle} />
    );
    expect(single.maybeFind(MultiSelect)).toBeNull();
    single.find(Select).trigger("onChange", "1");
    expect(onSingle).toHaveBeenCalledWith("1", expect.objectContaining({ objectId: "1", name: "Acme" }));
  });

  it("seeds labels from record objects passed as value", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordSearch.willCall(stable(() => searchResponse([])));

    renderer.render(
      <CrmRecordPicker objectType="contacts" labelField="name" value={[{ objectId: 77, name: "Ada Lovelace" }]} />
    );
    const multi = renderer.find(MultiSelect);
    expect(multi.props.value).toEqual(["77"]);
    expect(multi.props.options).toEqual([{ label: "Ada Lovelace", value: "77" }]);
  });
});

describe("CrmDataTable", () => {
  it("queries useRecordSearch with pageSize (default 100) and renders rows", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordSearch.willCall(stable(() =>
      searchResponse([{ objectId: 10, properties: { subject: "Login issue" } }])
    ));

    renderer.render(<CrmDataTable objectType="tickets" properties={["subject"]} />);

    const config = lastCallConfig(renderer.mocks.useRecordSearch);
    expect(config).toMatchObject({
      objectType: "0-5",
      properties: ["subject"],
      pageSize: 100,
      format: { propertiesToFormat: "all" },
    });
    expect(config).not.toHaveProperty("pageLength");
    expect(renderer.find(Table)).toBeTruthy();
    expect(renderer.findAll(TableRow).length).toBe(2); // header + 1 row
  });

  it("uses pageSize for the CRM batch and tablePageSize for rows per page", () => {
    const renderer = createRenderer("crm.record.tab");
    const rows = Array.from({ length: 12 }, (_, index) => ({
      objectId: String(index + 1),
      properties: { name: `Company ${index + 1}` },
    }));
    renderer.mocks.useRecordSearch.willCall(stable(() => searchResponse(rows)));

    renderer.render(<CrmDataTable objectType="companies" properties={["name"]} pageSize={25} tablePageSize={5} />);

    expect(lastCallConfig(renderer.mocks.useRecordSearch).pageSize).toBe(25);
    expect(renderer.findAll(TableRow).length).toBe(6); // header + 5 rows
  });

  it("shows a capped notice when the CRM total exceeds the loaded rows", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordSearch.willCall(stable(() =>
      searchResponse(COMPANIES, { total: 250, pagination: pagination({ hasNextPage: true }) })
    ));

    renderer.render(<CrmDataTable objectType="companies" properties={["name"]} />);
    expect(allText(renderer)).toContain("Loaded 2 of 250 matching.");
  });
});

describe("CrmAssociationsDataTable", () => {
  it("uses useRecordAssociationsCurrent with pageSize (default 50) on CRM record cards", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordAssociationsCurrent.willCall(stable(() =>
      associationsResponse([
        {
          toObjectId: 201,
          associationTypes: [{ category: "HUBSPOT_DEFINED", typeId: 1, label: "Primary" }],
          properties: { dealname: "Renewal Q4" },
        },
      ])
    ));

    renderer.render(<CrmAssociationsDataTable toObjectType="deals" properties={["dealname"]} />);

    const config = lastCallConfig(renderer.mocks.useRecordAssociationsCurrent);
    expect(config).toMatchObject({ toObjectType: "0-3", properties: ["dealname"], pageSize: 50 });
    expect(config).not.toHaveProperty("pageLength");
    expect(renderer.findAll(TableRow).length).toBe(2);
  });

  it("uses useRecordAssociations with a custom pageSize when fromObjectType + fromRecordId are set", () => {
    const renderer = createRenderer("pages");
    renderer.mocks.useRecordAssociations.willCall(stable(() =>
      associationsResponse([{ toObjectId: 301, associationTypes: [], properties: { email: "ada@example.com" } }])
    ));

    renderer.render(
      <CrmAssociationsDataTable
        fromObjectType="company"
        fromRecordId={42}
        toObjectType="contacts"
        properties={["email"]}
        pageSize={25}
        tablePageSize={5}
      />
    );

    expect(lastCallConfig(renderer.mocks.useRecordAssociations)).toMatchObject({
      fromObjectType: "0-2",
      fromRecordId: 42,
      toObjectType: "0-1",
      pageSize: 25,
    });
    expect(renderer.find(Table)).toBeTruthy();
  });
});

describe("CrmKanban", () => {
  const DEALS = [
    { objectId: "1", properties: { dealname: "Alpha", dealstage: "appointmentscheduled" } },
    { objectId: "2", properties: { dealname: "Beta", dealstage: "closedwon" } },
    { objectId: "3", properties: { dealname: "Gamma", dealstage: "appointmentscheduled" } },
  ];

  it("queries useRecordSearch with pageSize and auto-derives stages", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordSearch.willCall(stable(() => searchResponse(DEALS)));

    renderer.render(
      <CrmKanban
        objectType="deals"
        properties={["dealname", "dealstage"]}
        groupBy="dealstage"
        stageLabels={{ appointmentscheduled: "Appointment scheduled", closedwon: "Closed won" }}
        pageSize={40}
      />
    );

    const config = lastCallConfig(renderer.mocks.useRecordSearch);
    expect(config).toMatchObject({ objectType: "0-3", pageSize: 40 });
    expect(config).not.toHaveProperty("pageLength");
    const text = allText(renderer);
    expect(text).toContain("Appointment scheduled");
    expect(text).toContain("Closed won");
  });

  it("defaults pageSize to 100", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.mocks.useRecordSearch.willCall(stable(() => searchResponse(DEALS)));

    renderer.render(<CrmKanban objectType="deals" properties={["dealname", "dealstage"]} groupBy="dealstage" />);
    expect(lastCallConfig(renderer.mocks.useRecordSearch).pageSize).toBe(100);
  });
});
