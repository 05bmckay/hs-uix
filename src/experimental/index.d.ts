export * from "./crmAnalytics";
export * from "./BulkActionRunner";
export * from "./ExpandableSection";
import type { SkeletonWidth } from "../common-components/Skeleton";

export type { SkeletonWidth };

export interface SkeletonDataUriOptions {
  variant?: "text" | "box" | "circle";
  width?: SkeletonWidth;
  height?: number;
  lines?: number;
  lastLineWidth?: SkeletonWidth;
  gap?: number;
  radius?: number;
  columns?: number;
  columnGap?: number;
  fill?: string;
}

export interface SkeletonDataUriResult {
  src: string;
  width: number;
  height: number;
}

export declare function makeSkeletonDataUri(
  options?: SkeletonDataUriOptions
): SkeletonDataUriResult;
/** Width tokens accepted anywhere a skeleton takes a `width` (sm/md/lg → px). */
export declare const SKELETON_WIDTH_TOKENS: { sm: number; md: number; lg: number };
