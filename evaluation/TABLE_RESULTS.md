# Synthetic OCR table evaluation

Tesseract.js 7 English + word-coordinate columns; six synthetic PNGs, 3 development and 3 held-out fixtures; no public table accuracy claim. Page reading order and row index, exact description and numeric cell comparison. Missing rows score zero, extra rows count as false positives.

| Split | Documents | Rows | Row precision | Row recall | Cell accuracy | Processing failures |
|---|---:|---:|---:|---:|---:|---:|
| development | 3 | 6 | 1.000 | 1.000 | 1.000 | 0 |
| heldOut | 3 | 6 | 1.000 | 1.000 | 1.000 | 0 |

These six clean images vary descriptions and numeric values but share one layout. No claim is made for noisy, rotated, merged-cell or real receipt tables. All predictions, warnings, word-region counts and latencies are in table-results.json. Regenerate images with node evaluation/generate-table-fixtures.js (requires Poppler).
