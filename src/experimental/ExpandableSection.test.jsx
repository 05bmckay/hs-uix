import React from "react";
import { describe, expect, it } from "vitest";
import { createRenderer } from "@hubspot/ui-extensions/testing";
import { Text, Tile } from "@hubspot/ui-extensions";
import { ExpandableText } from "@hubspot/ui-extensions/experimental";
import { ExpandableSection } from "./ExpandableSection.jsx";

describe("ExpandableSection", () => {
  it("wraps children in ExpandableText with sensible defaults", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.render(
      <ExpandableSection>
        <Text>Long content block</Text>
      </ExpandableSection>
    );

    const exp = renderer.find(ExpandableText);
    expect(exp.props.maxHeight).toBe(200);
    expect(exp.props.expandButtonText).toBe("Show more");
    expect(exp.props.collapseButtonText).toBe("Show less");
    expect(exp.props.expanded).toBeUndefined();
    expect(renderer.find(Text).text).toBe("Long content block");
  });

  it("forwards custom height, labels, controlled expanded, title/description, and tile framing", () => {
    const renderer = createRenderer("crm.record.tab");
    renderer.render(
      <ExpandableSection
        title="Recent thread"
        description="10 messages"
        maxHeight={280}
        expandLabel="Show all messages"
        collapseLabel="Hide messages"
        expanded={true}
        container="tile"
        tileProps={{ compact: true }}
      >
        <Text>Body</Text>
      </ExpandableSection>
    );

    const tile = renderer.find(Tile);
    expect(tile.props.compact).toBe(true);
    const exp = renderer.find(ExpandableText);
    expect(exp.props.maxHeight).toBe(280);
    expect(exp.props.expandButtonText).toBe("Show all messages");
    expect(exp.props.collapseButtonText).toBe("Hide messages");
    expect(exp.props.expanded).toBe(true);
    expect(renderer.findAll(Text).map((t) => t.text)).toEqual([
      "Recent thread",
      "10 messages",
      "Body",
    ]);
  });
});
