import type { ReactNode } from "react";

// ---------------------------------------------------------------------------
// Skeleton loading placeholders (hs-uix/common-components)
//
// Gray rounded-rect SVG data URIs rendered through the native <Image> — there
// is no native skeleton primitive and UI Extensions forbid custom CSS.
// ---------------------------------------------------------------------------

/** Composite placeholder shapes (drawn from several primitives). */
export type SkeletonShape =
  | "table"
  | "board"
  | "list"
  | "form"
  | "keyvalue"
  | "stats"
  | "input"
  | "chip"
  | "block"
  | "split";

/** Single-image primitives plus every composite shape. */
export type SkeletonVariant = "text" | "box" | "circle" | SkeletonShape;

/** Pixel number or a width token: sm = 120, md = 240, lg = 360. */
export type SkeletonWidth = number | "sm" | "md" | "lg";

/** Href accepted by the native `<Image>`. */
export type SkeletonHref = string | { url: string; external?: boolean };

/**
 * Native `<Image>` props a primitive skeleton forwards. Composite shapes and
 * wrapper mode ignore them (they render several images).
 */
export interface SkeletonImageProps {
  /**
   * Accessible label. Default `"Loading"`. Composite shapes put it on their
   * first image only and mark the rest decorative (`alt=""`), so a placeholder
   * is announced once rather than once per bar.
   */
  alt?: string;
  /** Makes the placeholder a link (rarely needed; primitives only). */
  href?: SkeletonHref;
  /** Click handler on the underlying image (primitives only). */
  onClick?: () => void;
  /** Test hook forwarded to the native component. */
  testId?: string;
}

/** Sizing shared by the primitive placeholders. */
export interface SkeletonSizingProps {
  /** Width in px or a token. Default "md" (240) for text/box. */
  width?: SkeletonWidth;
  /** Per-line height for "text" (default 12), block height for "box" (default 96), diameter for "circle" (default 40). */
  height?: number;
  /** "text": number of stacked lines (default 1). Composite "text" shapes: line count. */
  lines?: number;
  /** "text" only: final-line width when lines > 1. (0, 1] = fraction of width; > 1 = px; tokens allowed. Default 0.6. */
  lastLineWidth?: SkeletonWidth;
  /** "text" only: px between lines. Default 8. */
  gap?: number;
  /** Corner radius px (ignored for "circle"). Default 3. */
  radius?: number;
  /** "box": split the block into N equal cells. Composite shapes: column count. */
  columns?: number;
  /** "box" only: px between cells. Default 16. */
  columnGap?: number;
  /** Placeholder color. Default the library's skeleton gray. */
  fill?: string;
}

export interface SkeletonProps extends SkeletonSizingProps, SkeletonImageProps {
  /**
   * Static mode: the shape to draw (default "text").
   * Wrapper mode: overrides the shape inferred from the children.
   */
  variant?: SkeletonVariant;
  /**
   * Wrapper mode: while `true`, children are replaced by shape-matched
   * placeholders; when `false` (default) children render untouched.
   */
  loading?: boolean;
  /** Wrapper mode: your own placeholder node(s); skips auto-inference. */
  skeleton?: ReactNode;
  /**
   * Wrapper mode: the content gated by `loading`. Recognized hs-uix and native
   * components get placeholders sized from their own props (e.g. DataTable
   * `columns` × `pageSize`); anything else falls back to a text block.
   */
  children?: ReactNode;
  /** Composite shapes: row count (table rows, list items, form fields, …). */
  rows?: number;
}

export interface SkeletonTextProps extends Omit<SkeletonProps, "variant"> {
  /** Default 3. */
  lines?: number;
  /** Default "md" (240). */
  width?: SkeletonWidth;
}

export interface SkeletonBoxProps extends Omit<SkeletonProps, "variant"> {
  /** Default "md" (240). */
  width?: SkeletonWidth;
  /** Default 96. */
  height?: number;
}

export interface SkeletonCircleProps extends Omit<SkeletonProps, "variant" | "width" | "height"> {
  /** Diameter px. Default 40 (the avatar "md" size). */
  size?: number;
}

export interface SkeletonTableProps {
  /** Default 4. */
  rows?: number;
  /** Cells per row. Default 3. */
  columns?: number;
  /** Total row width: px or token. Default "lg" (360). */
  width?: SkeletonWidth;
  /** Px height of each row's cells. Default 16. */
  rowHeight?: number;
  /** Px between cells within a row. Default 16. */
  columnGap?: number;
  /** Flex gap token between rows. Default "sm". */
  gap?: "flush" | "xs" | "sm" | "md" | "lg" | "xl";
  /** Cell corner radius px. Default 3. */
  radius?: number;
  fill?: string;
  /** Accessible label on the first row image (default "Loading table"); later rows are decorative. */
  alt?: string;
  /** Cross-axis alignment of the wrapping Flex. */
  align?: "start" | "center" | "baseline" | "end" | "stretch";
  alignSelf?: "start" | "center" | "baseline" | "end" | "stretch";
  testId?: string;
}

/**
 * Loading placeholder. Static mode draws a shape; wrapper mode
 * (`<Skeleton loading>{children}</Skeleton>`) swaps children for an inferred,
 * same-footprint placeholder while loading.
 */
export declare function Skeleton(props: SkeletonProps): ReactNode;
/** Paragraph placeholder: stacked lines with a shorter final line. */
export declare function SkeletonText(props: SkeletonTextProps): ReactNode;
/** Solid block placeholder for images, charts, and tiles. */
export declare function SkeletonBox(props: SkeletonBoxProps): ReactNode;
/** Disc placeholder for avatars and icon slots. */
export declare function SkeletonCircle(props: SkeletonCircleProps): ReactNode;
/** Rows of equal cells approximating a table. */
export declare function SkeletonTable(props: SkeletonTableProps): ReactNode;
