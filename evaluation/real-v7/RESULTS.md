# No held-out noisy gain (iteration 7; not accepted)

58 development receipts (validation 50–65, test 76–99, promoted validation 82–99) and 16 fresh held-out receipts (train 0–15). Four correlated variants each: original, seeded noise/JPEG, 90° rotation and 7° skew. Baseline is 47264d4; scorer and perturbations are unchanged. [Method, attribution and limitations](README.md).

| Split | Variant | Method | Exact / predicted rows | Reference rows | Precision | Recall | Exact cells | Rejected / cases |
|---|---|---|---:|---:|---:|---:|---:|---:|
| development | all | baseline | 98/383 | 460 | 25.6% | 21.3% | 300/920 (32.6%) | 26/232 |
| development | original | baseline | 29/104 | 115 | 27.9% | 25.2% | 83/230 (36.1%) | 5/58 |
| development | noise | baseline | 10/60 | 115 | 16.7% | 8.7% | 40/230 (17.4%) | 14/58 |
| development | rotated90 | baseline | 30/98 | 115 | 30.6% | 26.1% | 88/230 (38.3%) | 4/58 |
| development | skew7 | baseline | 29/121 | 115 | 24.0% | 25.2% | 89/230 (38.7%) | 3/58 |
| development | all | improved | 106/381 | 460 | 27.8% | 23.0% | 310/920 (33.7%) | 26/232 |
| development | original | improved | 30/104 | 115 | 28.8% | 26.1% | 85/230 (37.0%) | 5/58 |
| development | noise | improved | 14/58 | 115 | 24.1% | 12.2% | 45/230 (19.6%) | 14/58 |
| development | rotated90 | improved | 33/98 | 115 | 33.7% | 28.7% | 91/230 (39.6%) | 4/58 |
| development | skew7 | improved | 29/121 | 115 | 24.0% | 25.2% | 89/230 (38.7%) | 3/58 |
| heldOut | all | baseline | 33/159 | 268 | 20.8% | 12.3% | 127/536 (23.7%) | 16/64 |
| heldOut | original | baseline | 11/56 | 67 | 19.6% | 16.4% | 44/134 (32.8%) | 4/16 |
| heldOut | noise | baseline | 2/14 | 67 | 14.3% | 3.0% | 10/134 (7.5%) | 4/16 |
| heldOut | rotated90 | baseline | 10/33 | 67 | 30.3% | 14.9% | 34/134 (25.4%) | 6/16 |
| heldOut | skew7 | baseline | 10/56 | 67 | 17.9% | 14.9% | 39/134 (29.1%) | 2/16 |
| heldOut | all | improved | 33/159 | 268 | 20.8% | 12.3% | 127/536 (23.7%) | 16/64 |
| heldOut | original | improved | 11/56 | 67 | 19.6% | 16.4% | 44/134 (32.8%) | 4/16 |
| heldOut | noise | improved | 2/14 | 67 | 14.3% | 3.0% | 10/134 (7.5%) | 4/16 |
| heldOut | rotated90 | improved | 10/33 | 67 | 30.3% | 14.9% | 34/134 (25.4%) | 6/16 |
| heldOut | skew7 | improved | 10/56 | 67 | 17.9% | 14.9% | 39/134 (29.1%) | 2/16 |

## Primary noisy-receipt precision

development: 16.7% → 24.1% (10/60 → 14/58 exact/predicted noisy rows).

heldOut: 14.3% → 14.3% (2/14 → 2/14 exact/predicted noisy rows).

## Gains, regressions and unresolved errors

development: precision 25.6% → 27.8%; recall 21.3% → 23.0%; cells 32.6% → 33.7%.

heldOut: precision 20.8% → 20.8%; recall 12.3% → 12.3%; cells 23.7% → 23.7%.

No per-case exact-row/cell loss or per-variant table quality regression measured.

OCR CER/WER, result hashes and rejections are identical by construction: both table methods consume one shared OCR pass. No threshold or OCR recovery code changed. This is not an OCR improvement claim. On the original eight validation receipts, exact cells recover 64/128 → 68/128, exceeding the pre-regression 65/128. The original skewed receipt 55 still has its historical amount-only alignment loss relative to 4501100; additional grounded cells elsewhere restore the aggregate. See check.js. Removing financial rows is retained; no footer is restored to earn amount-only alignment credit.

All missed and extra rows remain in denominators. Rejected cases retain all reference cells and rows. Tables require exact normalized description and line total using the unchanged ordered scorer; quantities, unit prices, modifier hierarchy and classification are unmeasured. No held-out outcome was used to tune inference. Inspect partition-method JSON for every prediction, exclusion, warning, error and timing.

Local timings are warm OCR plus table inference; OCR time is shared and some development OCR is reused from hash-verified identical traces. Table-only time is measured separately. They are not a controlled throughput comparison. Small independent sample counts and artificial corruption limit generalization; source review remains necessary.
