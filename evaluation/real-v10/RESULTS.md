# Accepted: small fresh noisy-precision gain

The final candidate was frozen before decoding train600–631. The 122-receipt development partition contains previously inspected data, including the rejected v9 cohort promoted after its decision. Four variants per receipt share one OCR pass between baseline and candidate. Baseline is the production extractor at 47264d4. [Protocol, source and limitations](README.md).

| Partition | Variant | Baseline exact / predicted | Candidate exact / predicted | Recall baseline → candidate | Exact cells baseline → candidate | OCR failures |
|---|---|---:|---:|---:|---:|---:|
| Development (122 receipts) | Noise | 16/158 (10.1%) | 22/145 (15.2%) | 16/317 → 22/317 | 96/634 → 104/634 | 31/122 |
| Development (122 receipts) | All | 205/1004 (20.4%) | 225/977 (23.0%) | 205/1268 → 225/1268 | 742/2536 → 765/2536 | 61/488 |
| Fresh held out (32 receipts) | Noise | 8/34 (23.5%) | 8/33 (24.2%) | 8/91 → 8/91 | 31/182 → 31/182 | 9/32 |
| Fresh held out (32 receipts) | All | 76/246 (30.9%) | 76/241 (31.5%) | 76/364 → 76/364 | 231/728 → 231/728 | 18/128 |

The held-out noisy gain is **one fewer false predicted row** on receipt 603. Across four variants it removes five false predictions from the same receipt. No individual case lost an exact row or cell. Aggregate and variant precision, recall and cell accuracy did not regress; OCR acceptance, text and CER/WER are identical because both methods use the same OCR output. The small improvement is a positive gate result, not a claim of broad production accuracy or lower OCR rejection. Nine of 32 noisy held-out cases still fail OCR; 83 of 91 reference rows are not exactly recovered. Quantity, unit price, modifier hierarchy and classification were not scored. Source review remains essential.

The accepted production table code is checked against the [frozen composition](production/tables.service.js) and 254 saved development OCR traces. The [paired result file](results.json) contains per-case deltas and the full prediction files preserve excluded rows and source evidence. A prior word-join-only candidate failed its independent [fresh cohort](../real-v9/RESULTS.md) and was not promoted on its own.

After acceptance, a production-only guard prevents common standalone two-letter words from being joined as fragments. The frozen fresh cohort had no word joins, and the production pipeline matches the accepted candidate on 254 saved development OCR traces. This narrows behavior outside the measured fresh cohort; it does not add a benchmark gain claim.
