# Release — hs-uix@3.1.0

Status: published (`v3.1.0` on npm `latest` and GitHub Releases)

Release type: `minor` (3.0.0 → 3.1.0)

3.1.0 adds `SafeScoreCircle` to `hs-uix/safe` (and root `hs-uix`), adds `ExpandableSection` to `hs-uix/experimental`, fixes `PieChart` label clipping on `CrmChart`, and adds pre-aggregated `rows` support to `CrmChart` and `CrmMetricBar` so analytics components work on Free/Starter portals where `useRecordAggregation` is unavailable.

## GitHub release notes

```md
## hs-uix v3.1.0

![hs-uix v3.1 gallery](https://raw.githubusercontent.com/05bmckay/hs-uix/main/docs/assets/hs-uix-gallery.png)

### Added

- **`SafeScoreCircle`** (`hs-uix/safe` and root `hs-uix`): drop-in wrapper around HubSpot's stable `ScoreCircle` that coerces numeric CRM strings (`"84"`), falls back cleanly on `null` / `undefined` / `""` (`fallback`, default `0`), clamps out-of-range numbers to `0..100` with a one-time warning, and guards `NaN` / non-numeric values.
- **`ExpandableSection`** (`hs-uix/experimental`): height-clamped container built on HubSpot's experimental `ExpandableText` (`maxHeight`, `expandLabel`, `collapseLabel`, optional controlled `expanded`, `title` / `description`, and `container="tile"` framing).
- **Pre-aggregated `rows` fallback on `CrmChart` and `CrmMetricBar`** (`hs-uix/experimental`): pass `rows` (plus optional `labels`, `loading`, `error`) directly to bypass `useRecordAggregation` on Free/Starter portals or display custom computed series.

### Fixed

- **`CrmChart` (`type="pie"`):** `showDataLabels` now defaults to `false` (overridable via `showDataLabels={true}`), preventing HubSpot's SVG pie chart from clipping wide left-edge callout labels alongside the legend.

Full details: [CHANGELOG.md](https://github.com/05bmckay/hs-uix/blob/main/CHANGELOG.md)
```
