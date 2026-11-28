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
import { makeSkeletonDataUri, SKELETON_WIDTH_TOKENS } from "./skeletonSvg.js";
import { SKELETON_FILL } from "./svgDefaults.js";
import {
  applySpecOverrides,
  inferSkeletonSpec,
  resolveElementTypeName,
} from "./skeletonInference.js";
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

describe("makeSkeletonDataUri", () => {
  const decode = (src) => decodeURIComponent(src.replace(/^data:image\/svg\+xml;utf8,/, ""));
  const countRects = (svg) => (svg.match(/<rect /g) || []).length;

  it("encodes valid SVG data URIs with default and custom fill", () => {
    const { src } = makeSkeletonDataUri();
    expect(src.startsWith("data:image/svg+xml")).toBe(true);
    expect(src).not.toMatch(/</);
    expect(decode(src)).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    expect(decode(src)).toContain(`fill="${SKELETON_FILL}"`);
    expect(decode(makeSkeletonDataUri({ fill: "#ABCDEF" }).src)).toContain('fill="#ABCDEF"');
  });

  it("maps width tokens and handles numeric / invalid widths", () => {
    expect(SKELETON_WIDTH_TOKENS).toEqual({ sm: 120, md: 240, lg: 360 });
    expect(makeSkeletonDataUri({ width: "sm" }).width).toBe(120);
    expect(makeSkeletonDataUri({ width: "md" }).width).toBe(240);
    expect(makeSkeletonDataUri({ width: "lg" }).width).toBe(360);
    expect(makeSkeletonDataUri({ width: 87 }).width).toBe(87);
    expect(makeSkeletonDataUri({ width: "xl" }).width).toBe(240);
    expect(makeSkeletonDataUri({ width: -5 }).width).toBe(240);
  });

  it("handles text lines, gaps, lastLineWidth fraction/px clamping, and radius", () => {
    const multi = makeSkeletonDataUri({ variant: "text", lines: 4, height: 10, gap: 6 });
    expect(countRects(decode(multi.src))).toBe(4);
    expect(multi.height).toBe(58);

    const defLast = decode(makeSkeletonDataUri({ variant: "text", lines: 2, width: 200 }).src);
    expect(defLast).toContain('width="200" height="12"');
    expect(defLast).toContain('width="120" height="12"');

    expect(decode(makeSkeletonDataUri({ variant: "text", lines: 2, width: 200, lastLineWidth: 0.25 }).src))
      .toContain('width="50" height="12"');
    expect(decode(makeSkeletonDataUri({ variant: "text", lines: 2, width: 200, lastLineWidth: 90 }).src))
      .toContain('width="90" height="12"');
    expect(decode(makeSkeletonDataUri({ variant: "text", lines: 2, width: 100, lastLineWidth: 500 }).src))
      .not.toContain('width="500"');
    expect(decode(makeSkeletonDataUri({ variant: "text", lines: 1, width: 100, lastLineWidth: 0.5 }).src))
      .not.toContain('width="50"');
    expect(decode(makeSkeletonDataUri({ variant: "text" }).src)).toContain('rx="3"');
    expect(decode(makeSkeletonDataUri({ variant: "text", radius: 0 }).src)).toContain('rx="0"');
  });

  it("handles box columns split and circle diameter fallback", () => {
    const cols = makeSkeletonDataUri({ variant: "box", width: 360, height: 16, columns: 3, columnGap: 20 });
    const svg = decode(cols.src);
    expect(countRects(svg)).toBe(3);
    const cellW = (360 - 40) / 3;
    expect(svg).toContain(`x="0" y="0" width="${cellW}"`);
    expect(svg).toContain(`x="${cellW + 20}" y="0"`);
    expect(svg).toContain(`x="${2 * (cellW + 20)}" y="0"`);

    const circle = makeSkeletonDataUri({ variant: "circle", height: 48 });
    expect(circle.width).toBe(48);
    expect(circle.height).toBe(48);
    expect(decode(circle.src)).toContain('<circle cx="24" cy="24" r="24"');
    expect(makeSkeletonDataUri({ variant: "circle", width: 32 }).width).toBe(32);
    expect(makeSkeletonDataUri({ variant: "circle", width: "sm" }).width).toBe(120);
    expect(makeSkeletonDataUri({ variant: "circle" }).width).toBe(40);
  });
});

describe("skeletonInference", () => {
  it("resolves string, displayName, function name, and null types", () => {
    expect(resolveElementTypeName("Table")).toBe("Table");
    const Fn = () => null;
    expect(resolveElementTypeName(Fn)).toBe("Fn");
    Fn.displayName = "Custom";
    expect(resolveElementTypeName(Fn)).toBe("Custom");
    expect(resolveElementTypeName(null)).toBe(null);
    expect(resolveElementTypeName({ displayName: "FormBuilder" })).toBe("FormBuilder");
  });

  it("infers hs-uix and native shapes (including v3 surfaces and tablePageSize)", () => {
    expect(inferSkeletonSpec("DataTable", { columns: [1, 2, 3], pageSize: 7 }))
      .toEqual({ kind: "table", rows: 7, columns: 3 });
    expect(inferSkeletonSpec("DataTable", { pageSize: 50, columns: Array(20) }).rows).toBe(10);
    expect(inferSkeletonSpec("CrmDataTable", { properties: ["a", "b"], tablePageSize: 8 }))
      .toEqual({ kind: "table", rows: 8, columns: 2 });
    expect(inferSkeletonSpec("CrmAssociationsDataTable", { properties: ["a", "b"], pageSize: 6 }))
      .toEqual({ kind: "table", rows: 6, columns: 2 });
    expect(inferSkeletonSpec("Kanban", { stages: [1, 2, 3, 4] }))
      .toEqual({ kind: "board", columns: 4, cardsPerColumn: 3 });
    expect(inferSkeletonSpec("Feed", { pageSize: 6 })).toEqual({ kind: "list", rows: 6 });
    expect(inferSkeletonSpec("FormBuilder", { fields: Array(5) })).toEqual({ kind: "form", rows: 5 });
    expect(inferSkeletonSpec("KeyValueList", { items: Array(2) })).toEqual({ kind: "keyvalue", rows: 2 });
    expect(inferSkeletonSpec("Calendar", {})).toEqual({ kind: "block", height: 320 });

    expect(inferSkeletonSpec("Table", {})).toEqual({ kind: "table", rows: 4, columns: 3 });
    expect(inferSkeletonSpec("FileUpload", {})).toEqual({ kind: "block", height: 120 });
    expect(inferSkeletonSpec("FileViewer", { fileIds: [1, 2] })).toEqual({ kind: "list", rows: 2 });
    expect(inferSkeletonSpec("SideNav", { children: [1, 2, 3, 4] })).toEqual({ kind: "list", rows: 4 });
    expect(inferSkeletonSpec("ScoreCircle", {})).toEqual({ kind: "block", height: 96 });
    expect(inferSkeletonSpec("CrmPropertyList", { properties: ["a", "b", "c"] })).toEqual({ kind: "keyvalue", rows: 3 });

    expect(inferSkeletonSpec("CrmChart", { height: 180 })).toEqual({ kind: "block", height: 180 });
    expect(inferSkeletonSpec("CrmMetricBar", { metrics: [1, 2, 3, 4] })).toEqual({ kind: "stats", columns: 4 });
    expect(inferSkeletonSpec("CrmMetricBar", { metrics: Array(12) }).columns).toBe(6);
    expect(inferSkeletonSpec("MasterDetailPage", { items: [1, 2, 3] })).toEqual({ kind: "split", rows: 3 });
    expect(inferSkeletonSpec("SettingsPage", { sections: [1, 2, 3, 4] })).toEqual({ kind: "split", rows: 4 });
    expect(inferSkeletonSpec("SettingsPage", {})).toEqual({ kind: "form", rows: 4 });
    expect(inferSkeletonSpec("BulkActionRunner", { previewColumns: [1, 2], previewPageSize: 8 }))
      .toEqual({ kind: "table", rows: 8, columns: 2 });
    expect(inferSkeletonSpec("PageHeader", {})).toEqual({ kind: "chip" });
    expect(inferSkeletonSpec("PageBreadcrumbs", {})).toEqual({ kind: "text", lines: 1, height: 10 });
    expect(inferSkeletonSpec("SettingsView", { children: [1, 2] })).toEqual({ kind: "form", rows: 2 });
    expect(inferSkeletonSpec("SomethingElse", {})).toEqual({ kind: "text", lines: 3 });
  });

  it("applies variant and sizing overrides", () => {
    const spec = inferSkeletonSpec("DataTable", {});
    expect(applySpecOverrides(spec, { rows: 2 })).toEqual({ kind: "table", rows: 2, columns: 4 });
    expect(applySpecOverrides(spec, { variant: "text", lines: 5 }).kind).toBe("text");
    expect(applySpecOverrides(spec, {})).toEqual(spec);
  });
});
