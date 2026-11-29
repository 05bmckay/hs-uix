import type { ComponentProps, ReactNode } from "react";
import { expectAssignable, expectError, expectType } from "tsd";
import * as safe from "../safe";

expectType<ReadonlySet<string>>(safe.NATIVE_ICON_NAMES);
expectAssignable<ComponentProps<typeof safe.SafeIcon>>({ name: "unrecognized" });
expectAssignable<ComponentProps<typeof safe.SafeScoreCircle>>({ score: "84", fallback: 50 });
expectAssignable<ComponentProps<typeof safe.SafeScoreCircle>>({ score: null });
expectAssignable<ComponentProps<typeof safe.SafeSelect>>({ options: null });
expectAssignable<ComponentProps<typeof safe.SafeFormBuilder>>({ fields: null, onSubmit: () => {} });
expectType<ReactNode>(safe.SafeDataTable({ data: null, columns: undefined }));
expectType<ReactNode>(safe.SafeCalendar({ events: null, overlayMode: "modal" }));
expectError(safe.SafeCalendar({ events: null, overlayMode: "popover" }));
expectError(safe.SafePopover);
