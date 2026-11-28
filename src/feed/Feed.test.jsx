import React from "react";
import { describe, expect, it } from "vitest";
import { createRenderer } from "@hubspot/ui-extensions/testing";
import { Tab, Tabs } from "@hubspot/ui-extensions";

import { Feed } from "./Feed.jsx";

describe("Feed 1.2.0 tab props", () => {
  it("forwards tabFill to Tabs and tooltipPlacement to Tab", () => {
    const renderer = createRenderer("crm.record.tab");

    renderer.render(
      <Feed
        items={[
          { id: "1", type: "Note", title: "First note", timestamp: "2026-08-01T10:00:00Z" },
          { id: "2", type: "Call", title: "Discovery call", timestamp: "2026-08-01T11:00:00Z" },
        ]}
        tabFill
        tabs={[
          { label: "All", value: "all" },
          { label: "Notes", value: "Note", tooltip: "Only notes", tooltipPlacement: "bottom" },
          { label: "Calls", value: "Call", tooltip: "Only calls", tooltipPlacement: "top" },
        ]}
      />
    );

    const tabs = renderer.find(Tabs);
    expect(tabs.props.fill).toBe(true);

    const tabNodes = renderer.findAll(Tab);
    expect(tabNodes).toHaveLength(3);
    expect(tabNodes[1].props.tooltip).toBe("Only notes");
    expect(tabNodes[1].props.tooltipPlacement).toBe("bottom");
    expect(tabNodes[2].props.tooltipPlacement).toBe("top");
  });
});
