import React from "react";
import { describe, expect, it, vi } from "vitest";
import { createRenderer } from "@hubspot/ui-extensions/testing";
import { Button, Select, Tab, Tabs, Tag, Text } from "@hubspot/ui-extensions";

import { Feed } from "./Feed.jsx";

const items = [
  { id: "1", type: "Note", title: "First note", outcome: "all", timestamp: "2026-08-01T10:00:00Z" },
  { id: "2", type: "Call", title: "Discovery call", outcome: "complete", timestamp: "2026-08-01T11:00:00Z" },
];

const filters = [{
  name: "outcome",
  label: "Outcome",
  type: "select",
  options: [
    { label: "All audiences", value: "all" },
    { label: "Complete", value: "complete" },
  ],
}];

const renderItem = (item) => <Text>{item.title}</Text>;
const findText = (renderer, text) => renderer.maybeFind(Text, (node) => node.text === text);

describe("Feed tabs", () => {
  it("defaults to the all tab and forwards tabFill and tooltipPlacement", () => {
    const renderer = createRenderer("crm.record.tab");
    const onTabChange = vi.fn();

    renderer.render(
      <Feed
        items={items}
        renderItem={renderItem}
        tabFill
        onTabChange={onTabChange}
        tabs={[
          { label: "All", value: "all" },
          { label: "Notes", value: "Note", tooltip: "Only notes", tooltipPlacement: "bottom" },
          { label: "Calls", value: "Call", tooltip: "Only calls", tooltipPlacement: "top" },
        ]}
      />
    );

    const tabs = renderer.find(Tabs);
    expect(tabs.props.fill).toBe(true);
    expect(tabs.props.selected).toBe("all");
    expect(findText(renderer, "First note")).not.toBeNull();
    expect(findText(renderer, "Discovery call")).not.toBeNull();

    const tabNodes = renderer.findAll(Tab);
    expect(tabNodes).toHaveLength(3);
    expect(tabNodes[1].props.tooltip).toBe("Only notes");
    expect(tabNodes[1].props.tooltipPlacement).toBe("bottom");
    expect(tabNodes[2].props.tooltipPlacement).toBe("top");

    tabs.trigger("onSelectedChange", "Note");
    expect(onTabChange).toHaveBeenLastCalledWith("Note");
    expect(findText(renderer, "First note")).not.toBeNull();
    expect(findText(renderer, "Discovery call")).toBeNull();

    renderer.find(Tabs).trigger("onSelectedChange", "all");
    expect(renderer.find(Tabs).props.selected).toBe("all");
    expect(findText(renderer, "Discovery call")).not.toBeNull();
  });
});

describe("Feed select filters", () => {
  it("uses an empty string for its unselected option, including controlled values", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.render(
      <Feed
        items={items}
        filters={filters}
        filterValues={{ outcome: "" }}
        renderItem={renderItem}
      />
    );

    const select = renderer.find(Select);
    expect(select.props.value).toBe("");
    expect(select.props.options.map(({ value }) => value)).toEqual(["", "all", "complete"]);
    expect(findText(renderer, "First note")).not.toBeNull();
    expect(findText(renderer, "Discovery call")).not.toBeNull();
    expect(renderer.findAll(Tag)).toHaveLength(0);
  });

  it("filters by all as a regular value and resets active filters to an empty string", () => {
    const renderer = createRenderer("crm.record.tab");
    const onFilterChange = vi.fn();
    const onParamsChange = vi.fn();
    renderer.render(
      <Feed
        items={items}
        filters={filters}
        onFilterChange={onFilterChange}
        onParamsChange={onParamsChange}
        renderItem={renderItem}
      />
    );

    expect(renderer.find(Select).props.value).toBe("");
    renderer.find(Select).trigger("onChange", "all");
    expect(onFilterChange).toHaveBeenLastCalledWith({ outcome: "all" });
    expect(onParamsChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ tab: "all", filters: { outcome: "all" } })
    );
    expect(findText(renderer, "First note")).not.toBeNull();
    expect(findText(renderer, "Discovery call")).toBeNull();

    renderer.find(Tag, (node) => node.text === "Outcome: All audiences").trigger("onDelete");
    expect(onFilterChange).toHaveBeenLastCalledWith({ outcome: "" });
    expect(renderer.find(Select).props.value).toBe("");
    expect(findText(renderer, "Discovery call")).not.toBeNull();
    expect(renderer.findAll(Tag)).toHaveLength(0);

    renderer.find(Select).trigger("onChange", "complete");
    expect(findText(renderer, "First note")).toBeNull();
    expect(findText(renderer, "Discovery call")).not.toBeNull();
    renderer.find(Button, (node) => node.text === "Clear all").trigger("onClick");
    expect(onFilterChange).toHaveBeenLastCalledWith({ outcome: "" });
    expect(renderer.find(Select).props.value).toBe("");
    expect(findText(renderer, "First note")).not.toBeNull();
    expect(renderer.findAll(Tag)).toHaveLength(0);
  });
});
