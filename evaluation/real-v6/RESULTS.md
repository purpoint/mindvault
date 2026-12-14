# No held-out noisy gain (iteration 6; not accepted)

40 development receipts (validation 50–65 and previous test 76–99 promoted to development) and 18 fresh held-out receipts (validation 82–99). Four correlated variants each: original, seeded noise/JPEG, 90° rotation and 7° skew. Baseline is 47264d4; scorer and perturbations are unchanged. [Method, attribution and limitations](README.md).

| Split | Variant | Method | Exact / predicted rows | Reference rows | Precision | Recall | Exact cells | Rejected / cases |
|---|---|---|---:|---:|---:|---:|---:|---:|
| development | all | baseline | 96/279 | 364 | 34.4% | 26.4% | 268/728 (36.8%) | 17/160 |
| development | original | baseline | 29/74 | 91 | 39.2% | 31.9% | 74/182 (40.7%) | 4/40 |
| development | noise | baseline | 10/47 | 91 | 21.3% | 11.0% | 37/182 (20.3%) | 10/40 |
| development | rotated90 | baseline | 30/72 | 91 | 41.7% | 33.0% | 80/182 (44.0%) | 2/40 |
| development | skew7 | baseline | 27/86 | 91 | 31.4% | 29.7% | 77/182 (42.3%) | 1/40 |
| development | all | improved | 98/277 | 364 | 35.4% | 26.9% | 270/728 (37.1%) | 17/160 |
| development | original | improved | 29/74 | 91 | 39.2% | 31.9% | 74/182 (40.7%) | 4/40 |
| development | noise | improved | 12/45 | 91 | 26.7% | 13.2% | 39/182 (21.4%) | 10/40 |
| development | rotated90 | improved | 30/72 | 91 | 41.7% | 33.0% | 80/182 (44.0%) | 2/40 |
| development | skew7 | improved | 27/86 | 91 | 31.4% | 29.7% | 77/182 (42.3%) | 1/40 |
| heldOut | all | baseline | 2/104 | 96 | 1.9% | 2.1% | 32/192 (16.7%) | 9/72 |
| heldOut | original | baseline | 0/30 | 24 | 0.0% | 0.0% | 9/48 (18.8%) | 1/18 |
| heldOut | noise | baseline | 0/13 | 24 | 0.0% | 0.0% | 3/48 (6.3%) | 4/18 |
| heldOut | rotated90 | baseline | 0/26 | 24 | 0.0% | 0.0% | 8/48 (16.7%) | 2/18 |
| heldOut | skew7 | baseline | 2/35 | 24 | 5.7% | 8.3% | 12/48 (25.0%) | 2/18 |
| heldOut | all | improved | 2/104 | 96 | 1.9% | 2.1% | 32/192 (16.7%) | 9/72 |
| heldOut | original | improved | 0/30 | 24 | 0.0% | 0.0% | 9/48 (18.8%) | 1/18 |
| heldOut | noise | improved | 0/13 | 24 | 0.0% | 0.0% | 3/48 (6.3%) | 4/18 |
| heldOut | rotated90 | improved | 0/26 | 24 | 0.0% | 0.0% | 8/48 (16.7%) | 2/18 |
| heldOut | skew7 | improved | 2/35 | 24 | 5.7% | 8.3% | 12/48 (25.0%) | 2/18 |

## Primary noisy-receipt precision

development: 21.3% → 26.7% (10/47 → 12/45 exact/predicted noisy rows).

heldOut: 0.0% → 0.0% (0/13 → 0/13 exact/predicted noisy rows).

## Gains, regressions and unresolved errors

development: precision 34.4% → 35.4%; recall 26.4% → 26.9%; cells 36.8% → 37.1%.

heldOut: precision 1.9% → 1.9%; recall 2.1% → 2.1%; cells 16.7% → 16.7%.

No per-case exact-row/cell loss or per-variant table quality regression measured.

OCR CER/WER, result hashes and rejections are identical by construction: both table methods consume one shared OCR pass. No threshold or OCR recovery code changed. This is not an OCR improvement claim. On the original eight validation receipts, exact cells recover 64/128 → 68/128, exceeding the pre-regression 65/128. The original skewed receipt 55 still has its historical amount-only alignment loss relative to 4501100; additional grounded cells elsewhere restore the aggregate. See check.js. Removing financial rows is retained; no footer is restored to earn amount-only alignment credit.

All missed and extra rows remain in denominators. Rejected cases retain all reference cells and rows. Tables require exact normalized description and line total using the unchanged ordered scorer; quantities, unit prices, modifier hierarchy and classification are unmeasured. No held-out outcome was used to tune inference. Inspect partition-method JSON for every prediction, exclusion, warning, error and timing.

Local timings are warm OCR plus table inference; OCR time is shared and some development OCR is reused from hash-verified identical traces. Table-only time is measured separately. They are not a controlled throughput comparison. Small independent sample counts and artificial corruption limit generalization; source review remains necessary.
