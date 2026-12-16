# Crop consensus: rejected for unchanged noisy and quarter-turn recall

| Partition / variant | Exact-row precision | Exact-row recall | Exact description/total cells | Primary OCR rejections |
|---|---|---|---|---|
| Fresh64 receipts / all256 cases |85/407 →87/407|85/528 →87/528|297/1056 →299/1056|31/256 →31/256|
| Fresh noise |13/69 →13/69|13/132 →13/132|46/264 →46/264|14/64 →14/64|
| Fresh90° |27/103 →27/103|27/132 →27/132|83/264 →83/264|6/64 →6/64|
| Fresh7° |17/108 →18/108|17/132 →18/132|70/264 →71/264|5/64 →5/64|

Development126 receipts/504 correlated cases gains five exact rows: two noise, two90° and one7°. No per-case or per-variant table loss occurs. Fresh gains are one original row and one7° row; the required noise and90° gains are absent. The unchanged frozen gate rejects this candidate, and it is not integrated into production. Source, predictions, failures and hashes are preserved. The accepted v17 hybrid remains the comparator and production method.

Both methods share primary OCR text/regions, fields and rejection gate. Full-text CER/WER and rejection counts are therefore unchanged by construction; cropped text is not substituted for full-page OCR. Quantities and unit prices are unscored. Receipt type is supplied. Four transformations of each image are correlated;64 independent fresh receipts are not256 independent samples.

After this rejection, train432–495 is explicitly promoted to development for a separate candidate. It is never relabeled as a new fresh success. Future fresh selections must exclude these IDs and image hashes, as well as earlier cohorts and reserved shards. The next method uses a different neural recognition architecture; no v18 inference rule or scorer is edited after this result.
