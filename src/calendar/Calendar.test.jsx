import React from "react";
import { describe, expect, it, vi } from "vitest";
import { Button, Link, Modal, ModalBody, Panel, PanelBody, Text } from "@hubspot/ui-extensions";
import { createRenderer } from "@hubspot/ui-extensions/testing";

import { Calendar } from "./Calendar.jsx";

const date = new Date(2026, 7, 12);
const event = { id: "1", title: "Deal review", start: date };

describe("Calendar overlays", () => {
  it.each([
    ["the default mode", undefined, Modal, ModalBody],
    ["modal mode", "modal", Modal, ModalBody],
    ["panel mode", "panel", Panel, PanelBody],
  ])("opens native event details in %s", (_label, overlayMode, Overlay, Body) => {
    const renderer = createRenderer("crm.record.tab");
    renderer.render(
      <Calendar
        events={[event]}
        defaultFocusedDate={date}
        defaultView="agenda"
        overlayMode={overlayMode}
        renderEventDetail={({ raw }) => <Text>Details for {raw.title}</Text>}
      />
    );

    const trigger = renderer.find(Link, (node) => node.text === event.title);
    const overlay = trigger.props.overlay.find(Overlay);
    expect(overlay.props.title).toBe(event.title);
    expect(overlay.find(Body).find(Text).text).toBe("Details for Deal review");
  });

  it("omits the event detail overlay in none mode and still calls onEventClick", () => {
    const renderer = createRenderer("crm.record.tab");
    const onEventClick = vi.fn();
    const renderEventDetail = vi.fn();
    renderer.render(
      <Calendar
        events={[event]}
        defaultFocusedDate={date}
        defaultView="agenda"
        overlayMode="none"
        onEventClick={onEventClick}
        renderEventDetail={renderEventDetail}
      />
    );

    const trigger = renderer.find(Link, (node) => node.text === event.title);
    expect(trigger.props.overlay.childNodes).toHaveLength(0);
    expect(renderEventDetail).not.toHaveBeenCalled();
    trigger.trigger("onClick");
    expect(onEventClick).toHaveBeenCalledWith(event, expect.objectContaining({ raw: event }));
  });

  it("lists all events for the day in a native overflow modal", () => {
    const renderer = createRenderer("crm.record.tab");
    const events = [
      event,
      { id: "2", title: "Team sync", start: date },
      { id: "3", title: "Customer call", start: date },
    ];
    renderer.render(
      <Calendar events={events} defaultFocusedDate={date} maxEventsPerDay={1} overlayMode="none" />
    );

    const trigger = renderer.find(Link, (node) => node.text === "+2 more");
    const modal = trigger.props.overlay.find(Modal);
    expect(modal.props.title).toBe("3 events on this date");
    const eventButtons = modal.find(ModalBody).findAll(Button);
    expect(eventButtons.map((button) => button.text)).toEqual(events.map(({ title }) => title));
    for (const button of eventButtons) {
      expect(button.props.overlay.childNodes).toHaveLength(0);
    }
  });
});
