# Rejected receipt table experiment (iteration 4)

Not shipped: two per-case cell losses failed the frozen acceptance gate despite aggregate gains. See decision.json.

24 development receipts (validation 50–65 and previous test 76–83 promoted to development) and 16 fresh held-out receipts (test 84–99). Four correlated variants each: original, seeded noise/JPEG, 90° rotation and 7° skew. Baseline is f666c87; scorer and perturbations are unchanged. [Method, attribution and limitations](README.md).

| Split | Variant | Method | Exact / predicted rows | Reference rows | Precision | Recall | Exact cells | Rejected / cases |
|---|---|---|---:|---:|---:|---:|---:|---:|
| development | all | baseline | 34/142 | 212 | 23.9% | 16.0% | 120/424 (28.3%) | 9/96 |
| development | original | baseline | 12/35 | 53 | 34.3% | 22.6% | 33/106 (31.1%) | 2/24 |
| development | noise | baseline | 1/23 | 53 | 4.3% | 1.9% | 14/106 (13.2%) | 4/24 |
| development | rotated90 | baseline | 13/35 | 53 | 37.1% | 24.5% | 41/106 (38.7%) | 2/24 |
| development | skew7 | baseline | 8/49 | 53 | 16.3% | 15.1% | 32/106 (30.2%) | 1/24 |
| development | all | improved | 48/131 | 212 | 36.6% | 22.6% | 141/424 (33.3%) | 9/96 |
| development | original | improved | 15/33 | 53 | 45.5% | 28.3% | 37/106 (34.9%) | 2/24 |
| development | noise | improved | 3/22 | 53 | 13.6% | 5.7% | 18/106 (17.0%) | 4/24 |
| development | rotated90 | improved | 16/34 | 53 | 47.1% | 30.2% | 45/106 (42.5%) | 2/24 |
| development | skew7 | improved | 14/42 | 53 | 33.3% | 26.4% | 41/106 (38.7%) | 1/24 |
| heldOut | all | baseline | 45/136 | 152 | 33.1% | 29.6% | 122/304 (40.1%) | 8/64 |
| heldOut | original | baseline | 13/37 | 38 | 35.1% | 34.2% | 34/76 (44.7%) | 2/16 |
| heldOut | noise | baseline | 7/22 | 38 | 31.8% | 18.4% | 19/76 (25.0%) | 6/16 |
| heldOut | rotated90 | baseline | 13/37 | 38 | 35.1% | 34.2% | 34/76 (44.7%) | 0/16 |
| heldOut | skew7 | baseline | 12/40 | 38 | 30.0% | 31.6% | 35/76 (46.1%) | 0/16 |
| heldOut | all | improved | 48/129 | 152 | 37.2% | 31.6% | 125/304 (41.1%) | 8/64 |
| heldOut | original | improved | 14/37 | 38 | 37.8% | 36.8% | 37/76 (48.7%) | 2/16 |
| heldOut | noise | improved | 7/20 | 38 | 35.0% | 18.4% | 18/76 (23.7%) | 6/16 |
| heldOut | rotated90 | improved | 14/34 | 38 | 41.2% | 36.8% | 34/76 (44.7%) | 0/16 |
| heldOut | skew7 | improved | 13/38 | 38 | 34.2% | 34.2% | 36/76 (47.4%) | 0/16 |

## Gains, regressions and unresolved errors

development: precision 23.9% → 36.6%; recall 16.0% → 22.6%; cells 28.3% → 33.3%.

heldOut: precision 33.1% → 37.2%; recall 29.6% → 31.6%; cells 40.1% → 41.1%.

- heldOut 84 rotated90 exactCellDelta: -1
- heldOut 93 noise exactCellDelta: -1
- heldOut noise cellAccuracy: 0.250 → 0.237

OCR CER/WER, result hashes and rejections are identical by construction: both table methods consume one shared OCR pass. No threshold or OCR recovery code changed. This is not an OCR improvement claim. The earlier development cell-score regression is checked on the original eight validation receipts against both f666c87 and 4501100; see the regression check in check.js. Removing financial rows is retained; no footer is restored to earn amount-only alignment credit.

All missed and extra rows remain in denominators. Rejected cases retain all reference cells and rows. Tables require exact normalized description and line total using the unchanged ordered scorer; quantities, unit prices, modifier hierarchy and classification are unmeasured. No held-out outcome was used to tune inference. Inspect partition-method JSON for every prediction, exclusion, warning, error and timing.

Local timings are warm OCR plus table inference; OCR time is shared and some development OCR is reused from hash-verified identical traces. Table-only time is measured separately. They are not a controlled throughput comparison. Small independent sample counts and artificial corruption limit generalization; source review remains necessary.
