# Shared test cases

The web app tests against these cases. The back end will test against the same ones, so the two cannot drift apart.

| File | What it checks |
|---|---|
| `twelve-hour-clock-display.json` | A 24-hour time shown on a 12-hour clock |
| `worked-hours-display.json` | Minutes shown as hours and minutes, and as decimal hours |
| `worked-time-totals.json` | Day minutes added into a total |
| `day-entry-validation.json` | The errors and worked minutes for one day |
| `shift-length-warnings.json` | Warnings for very short and very long shifts |

- Minutes are exact whole minutes.
- Decimal hours are hundredths, rounded half-up as `(minutes * 100 + 30) div 60`.
- Times are 24-hour `HH:mm` and dates are `YYYY-MM-DD`.
