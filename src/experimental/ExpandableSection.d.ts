import type { ReactNode } from "react";
import type { TileProps } from "@hubspot/ui-extensions";

export interface ExpandableSectionProps {
  /** Content to clamp — accepts arbitrary ReactNode trees, not just plain strings. */
  children: ReactNode;
  /** Maximum collapsed height in pixels. Default 200. */
  maxHeight?: number;
  /** Toggle button label while collapsed. Default "Show more". */
  expandLabel?: string;
  /** Toggle button label while expanded. Default "Show less". */
  collapseLabel?: string;
  /** Optional controlled expanded state passed to HubSpot's ExpandableText. */
  expanded?: boolean;
  /** Optional section heading rendered above the clamped region. */
  title?: ReactNode;
  /** Optional microcopy description rendered under `title`. */
  description?: ReactNode;
  /** `"tile"` (or `true`) wraps the section in a native `Tile`. Default `"none"`. */
  container?: "tile" | "none" | boolean;
  /** Extra props forwarded to `Tile` when `container` is `"tile"` / `true`. */
  tileProps?: Partial<Omit<TileProps, "children">>;
}

export declare function ExpandableSection(props: ExpandableSectionProps): ReactNode;
