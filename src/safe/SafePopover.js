// ════════════════════════════════════════════════════════════════════════════
// SafePopover — a compatibility overlay backed by HubSpot's native Modal.
//
// Older SDK packages exported an experimental Popover even after the current
// HubSpot renderer stopped accepting that component. Export detection is
// therefore not a reliable capability check: a locally installed 0.14.x SDK
// can produce an "Unsupported component: Popover" runtime failure. HubSpot's
// supported Button overlay contract is Modal or Panel, so this wrapper always
// emits a Modal while preserving the existing SafePopover API.
// ════════════════════════════════════════════════════════════════════════════

import React from "react";
import { Modal, ModalBody } from "@hubspot/ui-extensions";

export const SafePopover = (props) => {
  const {
    children,
    fallbackTitle = "Details",
    fallbackWidth = "small",
    placement,
    variant,
    showCloseButton,
    arrowSize,
    ...sharedProps
  } = props || {};

  const {
    id,
    onOpen,
    onClose,
    "aria-label": ariaLabel,
  } = sharedProps;

  return React.createElement(
    Modal,
    {
      id,
      title: fallbackTitle,
      width: fallbackWidth,
      onOpen,
      onClose,
      "aria-label": ariaLabel,
    },
    React.createElement(ModalBody, null, children)
  );
};
SafePopover.displayName = "SafePopover";
