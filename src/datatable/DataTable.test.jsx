import React from "react";
import { describe, expect, it } from "vitest";
import { createRenderer } from "@hubspot/ui-extensions/testing";
import { CurrencyInput, NumberInput, StepperInput, Table } from "@hubspot/ui-extensions";

import { DataTable } from "./DataTable.jsx";

describe("DataTable table appearance and 1.2.0 input props", () => {
  it("forwards density to the native HubSpot Table", () => {
    const renderer = createRenderer("crm.record.tab");

    renderer.render(
      <DataTable
        data={[{ id: "one", name: "One" }]}
        columns={[{ field: "name", label: "Name" }]}
        density="condensed"
      />
    );

    expect(renderer.find(Table).props.density).toBe("condensed");
  });

  it("passes currency (not currencyCode) and omits onInput on numeric inline editors", () => {
    const renderer = createRenderer("crm.record.tab");

    renderer.render(
      <DataTable
        data={[{ id: "1", amount: 500, qty: 2, rank: 1 }]}
        editMode="inline"
        columns={[
          { field: "amount", label: "Amount", editable: true, editType: "currency", editProps: { currencyCode: "EUR" } },
          { field: "qty", label: "Qty", editable: true, editType: "number" },
          { field: "rank", label: "Rank", editable: true, editType: "stepper" },
        ]}
      />
    );

    const currencyInput = renderer.find(CurrencyInput);
    expect(currencyInput.props.currency).toBe("EUR");
    expect(currencyInput.props.currencyCode).toBeUndefined();
    expect(currencyInput.props.onInput).toBeUndefined();

    expect(renderer.find(NumberInput).props.onInput).toBeUndefined();
    expect(renderer.find(StepperInput).props.onInput).toBeUndefined();
  });
});
