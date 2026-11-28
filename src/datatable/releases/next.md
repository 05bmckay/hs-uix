# Next Release (unreleased)

## Changes
- Add a `density` prop (`"default"`, `"condensed"`, or `"compact"`) that forwards to HubSpot's native `Table` component.
- Fix `@hubspot/ui-extensions@1.2.0` compatibility: pass `currency` (replacing removed `currencyCode`, while still accepting `currencyCode` in `editProps`) to `CurrencyInput`, drop unsupported `onInput` from numeric editors (`NumberInput`, `CurrencyInput`, `StepperInput`), and remove invalid `inline` from header `<Link>`.

## Docs
- Document `density`, `currency` in `editProps`, and `useRecordAssociationsCurrent` / `CrmAssociationsDataTable`.
