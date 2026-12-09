# BOM spreadsheet verification (03_BREEZE_Bill_of_Materials.xlsx)

Date: 2026-12-09. Application: Microsoft Excel 16.0 (desktop, Windows), driven through its COM interface. Each workbook was opened read-only, fully recalculated (`CalculateFull`) and every cell's displayed value and formula was read back. Nothing was saved from Excel.

## Defect found and fixed

The 1.2.0 exporter passed ZIP and XML checks, and the seed workbook opened in Excel. A test workspace exposed three problems:

1. **Excel refused to open the file** ("Unable to get the Open property", also with repair enabled) when a subsystem name contained a double quote. The name was pasted into a `SUMIF` criterion as a quoted literal, which made the formula invalid. Names with `*`, `?` or a leading `<`, `>` or `=` would also have been read as wildcards or comparisons.
2. **Currencies were added together**: the subsystem cost column and the "Total" row summed line totals in every currency.
3. **Rules differed from the app** (`componentTotals` in `lib/calc.ts`): negative quantities were multiplied, a priced line with no currency was counted in the cost total, shipping was absent, and "estimated" lines were counted even when unpriced.

Fix (in `scripts/export-submission.ts`): summary formulas use `SUMPRODUCT` comparisons against the label cell (`$A3`), never a literal; cost appears only per currency and per subsystem–currency pair; a line is priced only when quantity is a number ≥ 0, unit price is a number and a currency is given (trimmed, case-insensitive), matching the app; shipping is summed for priced lines only. A regression test (`tests/export.test.ts`) checks that no Summary formula contains a name or currency literal and that no cross-currency total exists.

## Test workbook and hand-derived expectations

Nine lines, built to hit each edge case. Expected values were worked out by hand before opening Excel.

| ID | Subsystem | Qty | Unit price | Currency | Shipping | Unit mass (g) | Unit power (W) | Expected line total | Expected line mass |
|---|---|---|---|---|---|---|---|---|---|
| T1 | Thermal | 2 | 10.50 | USD | — | 50 | 1.2 | 21.00 | 100 |
| T2 | Thermal | 1 | blank | USD | — | 30 | — | blank (no price) | 30 |
| T3 | Electrical | 0 | 99.00 | EUR | — | 10 | — | 0.00 (zero quantity is priced) | 0 |
| T4 | Thermal | −1 | 5.00 | USD | — | — | — | blank (invalid quantity) | blank |
| T5 | Electrical | 3 | 2.25 | " usd " | 4.00 | — | — | 6.75 (currency trimmed, case ignored) | blank |
| T6 | Thermal | 1 | 7.00 | blank | — | — | — | blank (no currency) | blank |
| T7 | Thermal | 4 | 1.50 (estimated) | EUR | 2.50 | — | — | 6.00 | blank |
| T8 | Thermal "A"* | 1 | 3.00 | USD | — | 5 | — | 3.00 | 5 |
| T9 | Thermal | blank | 8.00 | USD | — | — | — | blank (no quantity) | blank |

## Results: Excel versus hand calculation

| Quantity | Hand-derived | Excel (after fix) | App `componentTotals` |
|---|---|---|---|
| USD cost / shipping / priced lines | 21 + 6.75 + 3 = 30.75 / 4.00 / 3 | 30.75 / 4 / 3 | 30.75 / 4.00 / 3 |
| EUR cost / shipping / priced lines | 0 + 6 = 6.00 / 2.50 / 2 | 6 / 2.5 / 2 | 6.00 / 2.50 / 2 |
| Thermal–USD, Thermal–EUR, Electrical–USD, Electrical–EUR, Thermal "A"*–USD | 21, 6, 6.75, 0, 3 | 21, 6, 6.75, 0, 3 | — |
| Mass total; Thermal; Electrical; Thermal "A"* | 135; 130; 0; 5 g | 135; 130; 0; 5 | 135 g |
| Power total | 2.4 W | 2.4 | 2.40 W |
| Lines without a usable price (T2, T4, T6, T9) | 4 | 4 | 4 |
| Priced lines with an estimated price (T7) | 1 | 1 | 1 |
| Lines with a missing or negative quantity (T4, T9) | 2 | 2 | 2 |
| Lines without a mass / without power | 5 / 8 | 5 / 8 | 5 / 8 |

Every line total, line mass and line power cell also matched the "expected" columns above. The seed workbook (five unpriced placeholder lines) opens and shows "No priced lines", 5 lines without a price and 0 g mass.

## Not verified

- LibreOffice and Google Sheets were not tested.
- Formatting was read as cell text only; the layout was not inspected visually in Excel.
- The workbook stores no cached values (it relies on recalculation on open). A viewer that does not recalculate, such as some previewers, will show empty formula cells.
