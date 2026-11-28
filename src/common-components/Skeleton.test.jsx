import React from "react";
import { describe, expect, it, vi } from "vitest";
import { createRenderer } from "@hubspot/ui-extensions/testing";
import { Flex, Image, Select, Statistics, StatisticsItem, Table, Text, Tile } from "@hubspot/ui-extensions";
import { PageHeader } from "@hubspot/ui-extensions/pages";

import {
  Skeleton,
  SkeletonBox,
  SkeletonCircle,
  SkeletonTable,
  SkeletonText,
} from "./Skeleton.js";
import { DataTable } from "../datatable/DataTable.jsx";

const render = (node) => {
  const renderer = createRenderer("crm.record.tab");
  renderer.render(node);
  return renderer;
};

const images = (renderer) => renderer.findAll(Image);
const svgOf = (image) => decodeURIComponent(image.props.src.replace(/^data:image\/svg\+xml[^,]*,/, ""));

describe("Skeleton — wrapper mode (auto inference)", () => {
  it("renders children untouched when loading is false (the default)", () => {
    const renderer = render(
      <Skeleton>
        <Text>Loaded content</Text>
      </Skeleton>
    );
    expect(renderer.find(Text).text).toBe("Loaded content");
    expect(renderer.maybeFind(Image)).toBeNull();

    const explicit = render(
      <Skeleton loading={false}>
        <Text>Still here</Text>
      </Skeleton>
    );
    expect(explicit.find(Text).text).toBe("Still here");
  });

  it("never renders children while loading", () => {
    const child = vi.fn(() => <Text>Expensive</Text>);
    const Child = () => child();
    const renderer = render(
      <Skeleton loading>
        <Child />
      </Skeleton>
    );
    expect(child).not.toHaveBeenCalled();
    expect(renderer.maybeFind(Text)).toBeNull();
    expect(images(renderer).length).toBeGreaterThan(0);
  });

  it("sizes a DataTable placeholder from columns × pageSize", () => {
    const renderer = render(
      <Skeleton loading>
        <DataTable
          data={[]}
          columns={[{ field: "a", label: "A" }, { field: "b", label: "B" }]}
          pageSize={6}
        />
      </Skeleton>
    );
    expect(renderer.maybeFind(Table)).toBeNull();
    const rows = images(renderer);
    expect(rows).toHaveLength(6);
    // Each row image is split into 2 cells.
    expect((svgOf(rows[0]).match(/<rect/g) || []).length).toBe(2);
  });

  it("infers native components (Statistics → stat blocks, Select → input row)", () => {
    const stats = render(
      <Skeleton loading>
        <Statistics>
          <StatisticsItem label="A" number="1" />
          <StatisticsItem label="B" number="2" />
        </Statistics>
      </Skeleton>
    );
    // 2 stats × (label line + value block)
    expect(images(stats)).toHaveLength(4);

    const select = render(
      <Skeleton loading>
        <Select name="s" label="S" options={[]} />
      </Skeleton>
    );
    expect(images(select)).toHaveLength(2);
  });

  it("resolves anonymous native compound components such as PageHeader by identity", () => {
    const renderer = render(
      <Skeleton loading>
        <PageHeader>{null}</PageHeader>
      </Skeleton>
    );
    const [chip] = images(renderer);
    expect(chip.props.width).toBe(96);
    expect(chip.props.height).toBe(24);
  });

  it("stacks several children in a column of placeholders", () => {
    const renderer = render(
      <Skeleton loading>
        <Text>One</Text>
        <Tile>Two</Tile>
      </Skeleton>
    );
    const column = renderer.find(Flex);
    expect(column.props.direction).toBe("column");
    expect(column.props.gap).toBe("lg");
    expect(images(renderer)).toHaveLength(2);
  });

  it("announces a composite placeholder once (first image labelled, rest decorative)", () => {
    const renderer = render(
      <Skeleton loading alt="Loading deals">
        <Table />
      </Skeleton>
    );
    const alts = images(renderer).map((image) => image.props.alt);
    expect(alts[0]).toBe("Loading deals");
    expect(alts.slice(1).every((alt) => alt === "")).toBe(true);
  });
});

describe("Skeleton — overrides", () => {
  it("renders a custom `skeleton` node instead of inference", () => {
    const renderer = render(
      <Skeleton loading skeleton={<Text>Custom placeholder</Text>}>
        <Table />
      </Skeleton>
    );
    expect(renderer.find(Text).text).toBe("Custom placeholder");
    expect(renderer.maybeFind(Image)).toBeNull();
  });

  it("variant replaces the inferred shape and sizing props refine it", () => {
    const renderer = render(
      <Skeleton loading variant="table" rows={3} columns={5}>
        <Text>Not a table</Text>
      </Skeleton>
    );
    const rows = images(renderer);
    expect(rows).toHaveLength(3);
    expect((svgOf(rows[0]).match(/<rect/g) || []).length).toBe(5);
  });
});

describe("Skeleton — static helpers", () => {
  it("Skeleton defaults to a single text line with the Loading label", () => {
    const renderer = render(<Skeleton />);
    const [image] = images(renderer);
    expect(image.props.alt).toBe("Loading");
    expect(image.props.src.startsWith("data:image/svg+xml")).toBe(true);
    expect(image.props.width).toBe(240);
    expect(image.props.height).toBe(12);
  });

  it("forwards only the explicit image props", () => {
    const onClick = vi.fn();
    const renderer = render(
      <Skeleton variant="box" width={80} height={40} onClick={onClick} testId="sk" alt="Chart loading" />
    );
    const image = renderer.find(Image);
    expect(image.props).toMatchObject({ width: 80, height: 40, alt: "Chart loading", testId: "sk" });
    image.trigger("onClick");
    expect(onClick).toHaveBeenCalled();
  });

  it("SkeletonText draws stacked lines (default 3, md width)", () => {
    const renderer = render(<SkeletonText />);
    const image = renderer.find(Image);
    expect(image.props.width).toBe(240);
    expect((svgOf(image).match(/<rect/g) || []).length).toBe(3);
  });

  it("SkeletonBox draws a block (default md × 96)", () => {
    const image = render(<SkeletonBox />).find(Image);
    expect(image.props.width).toBe(240);
    expect(image.props.height).toBe(96);
  });

  it("SkeletonCircle draws a disc of the given diameter", () => {
    const image = render(<SkeletonCircle size={32} />).find(Image);
    expect(image.props.width).toBe(32);
    expect(image.props.height).toBe(32);
    expect(svgOf(image)).toContain("<circle");
  });

  it("SkeletonTable renders rows of cells with one accessible label", () => {
    const renderer = render(<SkeletonTable rows={3} columns={4} gap="xs" testId="table-sk" />);
    const flex = renderer.find(Flex);
    expect(flex.props).toMatchObject({ direction: "column", gap: "xs", testId: "table-sk" });
    const rows = images(renderer);
    expect(rows).toHaveLength(3);
    expect(rows.map((r) => r.props.alt)).toEqual(["Loading table", "", ""]);
    expect((svgOf(rows[0]).match(/<rect/g) || []).length).toBe(4);
  });

  it("static composite variants render without children", () => {
    const renderer = render(<Skeleton variant="split" rows={3} />);
    // 3 nav lines + heading + paragraph + block
    expect(images(renderer)).toHaveLength(6);
  });
});
