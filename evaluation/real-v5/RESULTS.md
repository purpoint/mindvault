# Receipt table evidence evaluation (iteration 5)

40 development receipts (validation 50–65 and previous test 76–99 promoted to development) and 16 fresh held-out receipts (validation 66–81). Four correlated variants each: original, seeded noise/JPEG, 90° rotation and 7° skew. Baseline is f666c87; scorer and perturbations are unchanged. [Method, attribution and limitations](README.md).

| Split | Variant | Method | Exact / predicted rows | Reference rows | Precision | Recall | Exact cells | Rejected / cases |
|---|---|---|---:|---:|---:|---:|---:|---:|
| development | all | baseline | 79/278 | 364 | 28.4% | 21.7% | 242/728 (33.2%) | 17/160 |
| development | original | baseline | 25/72 | 91 | 34.7% | 27.5% | 67/182 (36.8%) | 4/40 |
| development | noise | baseline | 8/45 | 91 | 17.8% | 8.8% | 33/182 (18.1%) | 10/40 |
| development | rotated90 | baseline | 26/72 | 91 | 36.1% | 28.6% | 75/182 (41.2%) | 2/40 |
| development | skew7 | baseline | 20/89 | 91 | 22.5% | 22.0% | 67/182 (36.8%) | 1/40 |
| development | all | improved | 96/279 | 364 | 34.4% | 26.4% | 268/728 (36.8%) | 17/160 |
| development | original | improved | 29/74 | 91 | 39.2% | 31.9% | 74/182 (40.7%) | 4/40 |
| development | noise | improved | 10/47 | 91 | 21.3% | 11.0% | 37/182 (20.3%) | 10/40 |
| development | rotated90 | improved | 30/72 | 91 | 41.7% | 33.0% | 80/182 (44.0%) | 2/40 |
| development | skew7 | improved | 27/86 | 91 | 31.4% | 29.7% | 77/182 (42.3%) | 1/40 |
| heldOut | all | baseline | 39/125 | 156 | 31.2% | 25.0% | 112/312 (35.9%) | 6/64 |
| heldOut | original | baseline | 13/35 | 39 | 37.1% | 33.3% | 36/78 (46.2%) | 2/16 |
| heldOut | noise | baseline | 1/12 | 39 | 8.3% | 2.6% | 7/78 (9.0%) | 3/16 |
| heldOut | rotated90 | baseline | 15/46 | 39 | 32.6% | 38.5% | 43/78 (55.1%) | 0/16 |
| heldOut | skew7 | baseline | 10/32 | 39 | 31.3% | 25.6% | 26/78 (33.3%) | 1/16 |
| heldOut | all | improved | 40/126 | 156 | 31.7% | 25.6% | 114/312 (36.5%) | 6/64 |
| heldOut | original | improved | 13/35 | 39 | 37.1% | 33.3% | 36/78 (46.2%) | 2/16 |
| heldOut | noise | improved | 1/12 | 39 | 8.3% | 2.6% | 7/78 (9.0%) | 3/16 |
| heldOut | rotated90 | improved | 16/47 | 39 | 34.0% | 41.0% | 45/78 (57.7%) | 0/16 |
| heldOut | skew7 | improved | 10/32 | 39 | 31.3% | 25.6% | 26/78 (33.3%) | 1/16 |

## Gains, regressions and unresolved errors

development: precision 28.4% → 34.4%; recall 21.7% → 26.4%; cells 33.2% → 36.8%.

heldOut: precision 31.2% → 31.7%; recall 25.0% → 25.6%; cells 35.9% → 36.5%.

No per-case exact-row/cell loss or per-variant table quality regression measured.

OCR CER/WER, result hashes and rejections are identical by construction: both table methods consume one shared OCR pass. No threshold or OCR recovery code changed. This is not an OCR improvement claim. On the original eight validation receipts, exact cells recover 64/128 → 67/128, exceeding the pre-regression 65/128. The original skewed receipt 55 still has its historical amount-only alignment loss relative to 4501100; additional grounded cells elsewhere restore the aggregate. See check.js. Removing financial rows is retained; no footer is restored to earn amount-only alignment credit.

All missed and extra rows remain in denominators. Rejected cases retain all reference cells and rows. Tables require exact normalized description and line total using the unchanged ordered scorer; quantities, unit prices, modifier hierarchy and classification are unmeasured. No held-out outcome was used to tune inference. Inspect partition-method JSON for every prediction, exclusion, warning, error and timing.

Local timings are warm OCR plus table inference; OCR time is shared and some development OCR is reused from hash-verified identical traces. Table-only time is measured separately. They are not a controlled throughput comparison. Small independent sample counts and artificial corruption limit generalization; source review remains necessary.
