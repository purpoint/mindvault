# No held-out noisy gain (iteration 8; not accepted)

74 development receipts (previous58 plus promoted train0–15) and 16 fresh held-out receipts (train200–215). Four correlated variants each: original, seeded noise/JPEG, 90° rotation and 7° skew. Baseline is 47264d4; scorer and perturbations are unchanged. [Method, attribution and limitations](README.md).

| Split | Variant | Method | Exact / predicted rows | Reference rows | Precision | Recall | Exact cells | Rejected / cases |
|---|---|---|---:|---:|---:|---:|---:|---:|
| development | all | baseline | 131/542 | 728 | 24.2% | 18.0% | 427/1456 (29.3%) | 42/296 |
| development | original | baseline | 40/160 | 182 | 25.0% | 22.0% | 127/364 (34.9%) | 9/74 |
| development | noise | baseline | 12/74 | 182 | 16.2% | 6.6% | 50/364 (13.7%) | 18/74 |
| development | rotated90 | baseline | 40/131 | 182 | 30.5% | 22.0% | 122/364 (33.5%) | 10/74 |
| development | skew7 | baseline | 39/177 | 182 | 22.0% | 21.4% | 128/364 (35.2%) | 5/74 |
| development | all | improved | 146/540 | 728 | 27.0% | 20.1% | 444/1456 (30.5%) | 42/296 |
| development | original | improved | 43/160 | 182 | 26.9% | 23.6% | 131/364 (36.0%) | 9/74 |
| development | noise | improved | 17/72 | 182 | 23.6% | 9.3% | 56/364 (15.4%) | 18/74 |
| development | rotated90 | improved | 45/131 | 182 | 34.4% | 24.7% | 127/364 (34.9%) | 10/74 |
| development | skew7 | improved | 41/177 | 182 | 23.2% | 22.5% | 130/364 (35.7%) | 5/74 |
| heldOut | all | baseline | 12/134 | 184 | 9.0% | 6.5% | 79/368 (21.5%) | 10/64 |
| heldOut | original | baseline | 2/31 | 46 | 6.5% | 4.3% | 19/92 (20.7%) | 1/16 |
| heldOut | noise | baseline | 0/33 | 46 | 0.0% | 0.0% | 15/92 (16.3%) | 5/16 |
| heldOut | rotated90 | baseline | 3/34 | 46 | 8.8% | 6.5% | 21/92 (22.8%) | 2/16 |
| heldOut | skew7 | baseline | 7/36 | 46 | 19.4% | 15.2% | 24/92 (26.1%) | 2/16 |
| heldOut | all | improved | 12/134 | 184 | 9.0% | 6.5% | 79/368 (21.5%) | 10/64 |
| heldOut | original | improved | 2/31 | 46 | 6.5% | 4.3% | 19/92 (20.7%) | 1/16 |
| heldOut | noise | improved | 0/33 | 46 | 0.0% | 0.0% | 15/92 (16.3%) | 5/16 |
| heldOut | rotated90 | improved | 3/34 | 46 | 8.8% | 6.5% | 21/92 (22.8%) | 2/16 |
| heldOut | skew7 | improved | 7/36 | 46 | 19.4% | 15.2% | 24/92 (26.1%) | 2/16 |

## Primary noisy-receipt precision

development: 16.2% → 23.6% (12/74 → 17/72 exact/predicted noisy rows).

heldOut: 0.0% → 0.0% (0/33 → 0/33 exact/predicted noisy rows).

## Gains, regressions and unresolved errors

development: precision 24.2% → 27.0%; recall 18.0% → 20.1%; cells 29.3% → 30.5%.

heldOut: precision 9.0% → 9.0%; recall 6.5% → 6.5%; cells 21.5% → 21.5%.

No per-case exact-row/cell loss or per-variant table quality regression measured.

OCR CER/WER, result hashes and rejections are identical by construction: both table methods consume one shared OCR pass. No threshold or OCR recovery code changed. This is not an OCR improvement claim. On the original eight validation receipts, exact cells recover 64/128 → 68/128, exceeding the pre-regression 65/128. The original skewed receipt 55 still has its historical amount-only alignment loss relative to 4501100; additional grounded cells elsewhere restore the aggregate. See check.js. Removing financial rows is retained; no footer is restored to earn amount-only alignment credit.

All missed and extra rows remain in denominators. Rejected cases retain all reference cells and rows. Tables require exact normalized description and line total using the unchanged ordered scorer; quantities, unit prices, modifier hierarchy and classification are unmeasured. No held-out outcome was used to tune inference. Inspect partition-method JSON for every prediction, exclusion, warning, error and timing.

Local timings are warm OCR plus table inference; OCR time is shared and some development OCR is reused from hash-verified identical traces. Table-only time is measured separately. They are not a controlled throughput comparison. Small independent sample counts and artificial corruption limit generalization; source review remains necessary.
