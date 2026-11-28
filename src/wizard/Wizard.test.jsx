import React from "react";
import { describe, expect, it, vi } from "vitest";
import { createRenderer } from "@hubspot/ui-extensions/testing";
import { Link, SideNav, SideNavItem } from "@hubspot/ui-extensions";

import { Wizard } from "./Wizard.jsx";

const STEPS = [
  { id: "basics", title: "Basics", render: () => "Step 1" },
  { id: "details", title: "Details", optional: true, render: () => "Step 2" },
  { id: "review", title: "Review", render: () => "Step 3" },
];

describe("Wizard vertical SideNav support", () => {
  it("renders native SideNav and SideNavItem by default in vertical mode", () => {
    const renderer = createRenderer("crm.record.tab");
    const onStepChange = vi.fn();

    renderer.render(
      <Wizard
        steps={STEPS}
        allowJumpAhead
        onStepChange={onStepChange}
        sideNavProps={{ headingText: "Setup" }}
      />
    );

    const sideNav = renderer.find(SideNav);
    expect(sideNav.props.value).toBe("basics");
    expect(sideNav.props.headingText).toBe("Setup");

    const items = renderer.findAll(SideNavItem);
    expect(items).toHaveLength(3);
    expect(items[0].props.active).toBe(true);
    expect(items[0].props.statusDot).toBe("info");
    expect(items[1].props.count).toBe("Optional");

    items[2].trigger("onClick");
    expect(onStepChange).toHaveBeenCalledWith("review", 2);
  });

  it("supports navVariant='list' legacy fallback", () => {
    const renderer = createRenderer("crm.record.tab");

    renderer.render(
      <Wizard steps={STEPS} allowJumpAhead navVariant="list" />
    );

    expect(renderer.maybeFind(SideNav)).toBeNull();
    expect(renderer.findAll(Link).length).toBeGreaterThan(0);
  });
});
