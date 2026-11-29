// HubSpot UI Extensions default font/color configuration. Used by SvgText and
// AvatarStack so inline SVGs (rendered via <Image>) visually match the rest of
// the UI. Override per-component via props when needed.

export const HS_FONT_FAMILY = '"Lexend Deca", Helvetica, Arial, sans-serif';
export const HS_TEXT_COLOR = "#333333";           // primary body text (HubSpot 2026)
export const HS_SUBTLE_BG = "#EBEBEB";            // Tag default bg (HubSpot 2026)
export const HS_MUTED_TEXT = "#767676";           // secondary / microcopy
export const HS_NEUTRAL_CHIP = "#CBD6E2";         // neutral chip background (e.g. "+N" overflow)
export const SKELETON_FILL = "#DFE3EB";           // Skeleton placeholder gray (HubSpot light border gray)
export const HS_TAG_SUBTLE_BORDER = "#8A8A8A";    // Tag default border (HubSpot 2026)
export const HS_TAG_TEXT_COLOR = HS_TEXT_COLOR;   // Tag text
export const HS_TAG_FONT_SIZE = 12;               // Tag font size
export const HS_TAG_LINE_HEIGHT = 24;             // Tag line-height / height
export const HS_TAG_PADDING_X = 8;                // Tag inline padding
export const HS_TAG_PADDING_Y = 0;                // Tag block padding
export const HS_TAG_BORDER_RADIUS = 6;            // Tag corner radius (HubSpot 2026)
export const HS_TAG_BORDER_WIDTH = 1;             // Tag border width

// SVG's <text> alignment-baseline="central" needs compensating for the way
// the glyph metrics land in the canvas. Exporting as a constant so SvgText
// and AvatarStack stay consistent.
export const DEFAULT_SVG_FONT_WEIGHT = 600;
