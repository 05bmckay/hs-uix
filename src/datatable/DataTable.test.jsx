import React, { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { createRenderer } from "@hubspot/ui-extensions/testing";
import {
  Button,
  Checkbox,
  CurrencyInput,
  Icon as HsIcon,
  Link,
  NumberInput,
  StepperInput,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Text,
} from "@hubspot/ui-extensions";

import { DataTable } from "./DataTable.jsx";
import { editValidationError } from "./editValidation.js";

const ROWS = [
  { id: 1, name: "Acme", amount: 100 },
  { id: 2, name: "Globex", amount: 200 },
  { id: 3, name: "Initech", amount: 300 },
];
const COLUMNS = [
  { field: "name", label: "Name" },
  { field: "amount", label: "Amount" },
];

const detail = (row) => <Text>{`Detail for ${row.name}`}</Text>;

const render = (node) => {
  const renderer = createRenderer("crm.record.tab");
  renderer.render(node);
  return renderer;
};

const bodyRows = (renderer) => renderer.find(TableBody).findAllChildren(TableRow);

/** Toggle Links (hs-uix Icon renders a clickable native Icon inside a Link). */
const expandToggles = (renderer) =>
  renderer
    .findAll(Link)
    .filter((link) =>
      link.maybeFind(HsIcon, (icon) => /^(Expand|Collapse) row$/.test(icon.props.screenReaderText))
    );

const detailTexts = (renderer) =>
  renderer
    .findAll(Text)
    .map((t) => t.text)
    .filter((t) => t && t.startsWith("Detail for"));

const spanOf = (row) =>
  row.findAllChildren(TableCell).reduce((sum, cell) => sum + (cell.props.colSpan || 1), 0);

describe("DataTable table appearance and 1.2.0 input props", () => {
  it("forwards density to the native HubSpot Table", () => {
    const renderer = render(
      <DataTable
        data={[{ id: "one", name: "One" }]}
        columns={[{ field: "name", label: "Name" }]}
        density="condensed"
      />
    );

    expect(renderer.find(Table).props.density).toBe("condensed");
  });

  it("passes editProps.currency to CurrencyInput and omits onInput on numeric inline editors", () => {
    const renderer = render(
      <DataTable
        data={[{ id: "1", amount: 500, qty: 2, rank: 1 }]}
        editMode="inline"
        columns={[
          { field: "amount", label: "Amount", editable: true, editType: "currency", editProps: { currency: "EUR" } },
          { field: "qty", label: "Qty", editable: true, editType: "number" },
          { field: "rank", label: "Rank", editable: true, editType: "stepper" },
        ]}
      />
    );

    const currencyInput = renderer.find(CurrencyInput);
    expect(currencyInput.props.currency).toBe("EUR");
    expect(currencyInput.props.onInput).toBeUndefined();

    expect(renderer.find(NumberInput).props.onInput).toBeUndefined();
    expect(renderer.find(StepperInput).props.onInput).toBeUndefined();
  });

  it("defaults CurrencyInput to USD and no longer reads the v2 currencyCode alias", () => {
    const renderer = render(
      <DataTable
        data={[{ id: "1", amount: 500 }]}
        editMode="inline"
        columns={[
          { field: "amount", label: "Amount", editable: true, editType: "currency" },
        ]}
      />
    );
    expect(renderer.find(CurrencyInput).props.currency).toBe("USD");

    const legacy = render(
      <DataTable
        data={[{ id: "1", amount: 500 }]}
        editMode="inline"
        columns={[
          { field: "amount", label: "Amount", editable: true, editType: "currency", editProps: { currencyCode: "EUR" } },
        ]}
      />
    );
    expect(legacy.find(CurrencyInput).props.currency).toBe("USD");
  });

  it("uses currency in discrete edit mode too", () => {
    const renderer = render(
      <DataTable
        data={[{ id: "1", amount: 500 }]}
        columns={[
          { field: "amount", label: "Amount", editable: true, editType: "currency", editProps: { currency: "GBP" } },
        ]}
      />
    );
    // Discrete mode: click the cell to start editing.
    renderer.find(TableBody).findAll(Link)[0].trigger("onClick");
    expect(renderer.find(CurrencyInput).props.currency).toBe("GBP");
  });
});

describe("DataTable row expansion — expandOn", () => {
  it('"icon" (default) adds a chevron column that toggles a detail row', () => {
    const onExpandedRowsChange = vi.fn();
    const renderer = render(
      <DataTable
        data={ROWS}
        columns={COLUMNS}
        renderExpandedRow={detail}
        onExpandedRowsChange={onExpandedRowsChange}
      />
    );

    // Header: chevron gutter + 2 data columns.
    expect(renderer.find(TableHead).findAll(TableHeader)).toHaveLength(3);
    expect(expandToggles(renderer)).toHaveLength(3);
    expect(detailTexts(renderer)).toEqual([]);

    expandToggles(renderer)[1].trigger("onClick");
    expect(onExpandedRowsChange).toHaveBeenLastCalledWith([2]);
    expect(detailTexts(renderer)).toEqual(["Detail for Globex"]);

    // Detail row sits directly under its data row.
    const rows = bodyRows(renderer);
    expect(rows).toHaveLength(4);
    expect(rows[2].find(Text).text).toBe("Detail for Globex");

    const toggle = expandToggles(renderer)[1].find(HsIcon);
    expect(toggle.props.screenReaderText).toBe("Collapse row");
    expandToggles(renderer)[1].trigger("onClick");
    expect(onExpandedRowsChange).toHaveBeenLastCalledWith([]);
    expect(detailTexts(renderer)).toEqual([]);
  });

  it('"row" toggles via cell content and renders no chevron column', () => {
    const renderer = render(
      <DataTable data={ROWS} columns={COLUMNS} renderExpandedRow={detail} expandOn="row" />
    );
    expect(renderer.find(TableHead).findAll(TableHeader)).toHaveLength(2);
    expect(expandToggles(renderer)).toHaveLength(0);

    const cellLinks = renderer.find(TableBody).findAll(Link);
    expect(cellLinks).toHaveLength(6); // every cell of every row
    cellLinks[0].trigger("onClick");
    expect(detailTexts(renderer)).toEqual(["Detail for Acme"]);
  });

  it('"both" renders the chevron column and row-content toggles', () => {
    const renderer = render(
      <DataTable data={ROWS} columns={COLUMNS} renderExpandedRow={detail} expandOn="both" />
    );
    expect(renderer.find(TableHead).findAll(TableHeader)).toHaveLength(3);
    expect(expandToggles(renderer)).toHaveLength(3);

    const contentLinks = renderer
      .find(TableBody)
      .findAll(Link)
      .filter((link) => !link.maybeFind(HsIcon));
    expect(contentLinks).toHaveLength(6);
    contentLinks[2].trigger("onClick"); // first cell of row 2
    expect(detailTexts(renderer)).toEqual(["Detail for Globex"]);
    expandToggles(renderer)[1].trigger("onClick");
    expect(detailTexts(renderer)).toEqual([]);
  });

  it("falls back to the icon toggle for unsupported expandOn values", () => {
    const renderer = render(
      <DataTable data={ROWS} columns={COLUMNS} renderExpandedRow={detail} expandOn="hover" />
    );
    expect(expandToggles(renderer)).toHaveLength(3);
    expect(renderer.find(TableHead).findAll(TableHeader)).toHaveLength(3);
  });

  it("does not wrap editable cells in the row toggle", () => {
    const renderer = render(
      <DataTable
        data={ROWS}
        columns={[{ field: "name", label: "Name" }, { field: "amount", label: "Amount", editable: true, editType: "number" }]}
        renderExpandedRow={detail}
        expandOn="row"
        editMode="inline"
      />
    );
    expect(renderer.find(TableBody).findAll(Link)).toHaveLength(3);
    expect(renderer.findAll(NumberInput)).toHaveLength(3);
  });
});

describe("DataTable row expansion — state", () => {
  it("expandSingle collapses the previously expanded row", () => {
    const onExpandedRowsChange = vi.fn();
    const renderer = render(
      <DataTable
        data={ROWS}
        columns={COLUMNS}
        renderExpandedRow={detail}
        expandSingle
        onExpandedRowsChange={onExpandedRowsChange}
      />
    );
    expandToggles(renderer)[0].trigger("onClick");
    expandToggles(renderer)[2].trigger("onClick");
    expect(onExpandedRowsChange).toHaveBeenLastCalledWith([3]);
    expect(detailTexts(renderer)).toEqual(["Detail for Initech"]);
  });

  it("multi-expand keeps several rows open", () => {
    const renderer = render(
      <DataTable data={ROWS} columns={COLUMNS} renderExpandedRow={detail} />
    );
    expandToggles(renderer)[0].trigger("onClick");
    expandToggles(renderer)[2].trigger("onClick");
    expect(detailTexts(renderer)).toEqual(["Detail for Acme", "Detail for Initech"]);
  });

  it("uncontrolled: honors defaultExpandedRowIds", () => {
    const renderer = render(
      <DataTable data={ROWS} columns={COLUMNS} renderExpandedRow={detail} defaultExpandedRowIds={[3]} />
    );
    expect(detailTexts(renderer)).toEqual(["Detail for Initech"]);
  });

  it("controlled: renders expandedRowIds and only changes through the parent", () => {
    const onExpandedRowsChange = vi.fn();
    const renderer = render(
      <DataTable
        data={ROWS}
        columns={COLUMNS}
        renderExpandedRow={detail}
        expandedRowIds={[1]}
        onExpandedRowsChange={onExpandedRowsChange}
      />
    );
    expect(detailTexts(renderer)).toEqual(["Detail for Acme"]);
    expandToggles(renderer)[1].trigger("onClick");
    expect(onExpandedRowsChange).toHaveBeenCalledWith([1, 2]);
    // Parent didn't update the prop → still only row 1.
    expect(detailTexts(renderer)).toEqual(["Detail for Acme"]);
  });

  it("controlled: follows a parent that applies the change", () => {
    const Controlled = () => {
      const [ids, setIds] = useState([]);
      return (
        <DataTable
          data={ROWS}
          columns={COLUMNS}
          renderExpandedRow={detail}
          expandedRowIds={ids}
          onExpandedRowsChange={setIds}
        />
      );
    };
    const renderer = render(<Controlled />);
    expandToggles(renderer)[2].trigger("onClick");
    expect(detailTexts(renderer)).toEqual(["Detail for Initech"]);
  });

  it("ignores renderRow while row expansion is enabled", () => {
    const renderRow = vi.fn(() => null);
    render(<DataTable data={ROWS} columns={COLUMNS} renderExpandedRow={detail} renderRow={renderRow} />);
    expect(renderRow).not.toHaveBeenCalled();
  });
});

describe("DataTable row expansion — column spans", () => {
  it("spans exactly the full table width with selection, chevron, and row actions", () => {
    const renderer = render(
      <DataTable
        data={ROWS}
        columns={COLUMNS}
        selectable
        rowActions={[{ label: "Open", onClick: () => {} }]}
        renderExpandedRow={detail}
        defaultExpandedRowIds={[1]}
      />
    );
    const headerCount = renderer.find(TableHead).findAll(TableHeader).length;
    expect(headerCount).toBe(5); // select + chevron + 2 data + actions

    const [dataRow, detailRow] = bodyRows(renderer);
    expect(spanOf(dataRow)).toBe(headerCount);
    expect(spanOf(detailRow)).toBe(headerCount);

    const detailCells = detailRow.findAllChildren(TableCell);
    // Empty gutters under the checkbox and chevron, then data + actions span.
    expect(detailCells).toHaveLength(3);
    expect(detailCells[2].props.colSpan).toBe(3);
    expect(detailCells[0].maybeFind(Checkbox)).toBeNull();
  });

  it('spans data + actions when expandOn="row" (no chevron gutter)', () => {
    const renderer = render(
      <DataTable
        data={ROWS}
        columns={COLUMNS}
        selectable
        rowActions={[{ label: "Open", onClick: () => {} }]}
        renderExpandedRow={detail}
        expandOn="row"
        defaultExpandedRowIds={[2]}
      />
    );
    const headerCount = renderer.find(TableHead).findAll(TableHeader).length;
    expect(headerCount).toBe(4);
    const detailRow = bodyRows(renderer)[2];
    expect(detailRow.find(Text).text).toBe("Detail for Globex");
    expect(spanOf(detailRow)).toBe(headerCount);
  });

  it("drops the actions column from the span while hidden for an active selection", () => {
    const renderer = render(
      <DataTable
        data={ROWS}
        columns={COLUMNS}
        selectable
        selectedIds={[1]}
        hideRowActionsWhenSelectionActive
        rowActions={[{ label: "Open", onClick: () => {} }]}
        renderExpandedRow={detail}
        defaultExpandedRowIds={[1]}
      />
    );
    const headerCount = renderer.find(TableHead).findAll(TableHeader).length;
    expect(headerCount).toBe(4);
    expect(renderer.find(TableBody).findAll(Button).filter((b) => b.text?.includes("Open"))).toHaveLength(0);
    expect(spanOf(bodyRows(renderer)[1])).toBe(headerCount);
  });
});

describe("editValidationError", () => {
  it("treats true / undefined / null as valid, returns string messages, and falls back otherwise", () => {
    expect(editValidationError(true)).toBeNull();
    expect(editValidationError(undefined)).toBeNull();
    expect(editValidationError(null)).toBeNull();
    expect(editValidationError("Too long")).toBe("Too long");
    expect(editValidationError(false)).toBe("Invalid value");
    expect(editValidationError(0)).toBe("Invalid value");
    expect(editValidationError({})).toBe("Invalid value");
  });
});
