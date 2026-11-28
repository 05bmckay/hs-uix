import type { ReactElement } from "react";
import { expectAssignable, expectError, expectType } from "tsd";
import { Calendar, type CalendarNormalizedEvent, type CalendarOverlayMode } from "../calendar";

interface Meeting {
  id: number;
  subject: string;
  startsAt: Date;
  owner: string;
}

const meeting: Meeting = { id: 7, subject: "Review", startsAt: new Date(), owner: "Sam" };

expectAssignable<CalendarOverlayMode>("modal");
expectAssignable<CalendarOverlayMode>("panel");
expectAssignable<CalendarOverlayMode>("none");
expectType<ReactElement | null>(Calendar({
  events: [meeting],
  eventFields: { title: (event) => event.subject, start: (event) => event.startsAt },
  view: "resource",
  resourceField: (event) => event.owner,
  overlayMode: "modal",
  onEventClick: (raw, event) => {
    expectType<Meeting>(raw);
    expectType<CalendarNormalizedEvent<Meeting>>(event);
  },
  onEventReschedule: (raw, range) => {
    expectType<Meeting>(raw);
    expectType<Date>(range.start);
  },
}));
expectError(Calendar({ events: [meeting], overlayMode: "popover" }));
