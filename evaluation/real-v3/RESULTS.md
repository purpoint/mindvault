# Real receipt precision evaluation (iteration 3)

Eight existing development CORD receipts and eight fresh held-out receipts (test 76–83); 4 correlated variants per receipt and method. [Method, attribution and limitations](README.md). Baseline is the immediately preceding 4501100 table extractor. Both methods consume one identical OCR pass per variant; OCR and all its recovery dependencies are unchanged. No inference uses annotations. Frozen code hashes and per-image hashes are included in JSON.

| Split | Variant | Method | Cases | CER | WER | Exact row precision | Exact row recall | Cell accuracy | Failed cases | Mean ms |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| development | original | baseline | 8 | 0.297 | 0.510 | 0.615 | 0.500 | 0.594 | 0 | 3678 |
| development | noise | baseline | 8 | 0.494 | 0.703 | 0.000 | 0.000 | 0.188 | 1 | 16825 |
| development | rotated90 | baseline | 8 | 0.176 | 0.331 | 0.667 | 0.625 | 0.750 | 0 | 3241 |
| development | skew7 | baseline | 8 | 0.169 | 0.372 | 0.227 | 0.313 | 0.500 | 0 | 2862 |
| development | original | improved | 8 | 0.297 | 0.510 | 0.667 | 0.500 | 0.594 | 0 | 3678 |
| development | noise | improved | 8 | 0.494 | 0.703 | 0.000 | 0.000 | 0.188 | 1 | 16825 |
| development | rotated90 | improved | 8 | 0.176 | 0.331 | 0.714 | 0.625 | 0.750 | 0 | 3241 |
| development | skew7 | improved | 8 | 0.169 | 0.372 | 0.294 | 0.313 | 0.469 | 0 | 2862 |
| heldOut | original | baseline | 8 | 0.222 | 0.477 | 0.273 | 0.188 | 0.344 | 0 | 2393 |
| heldOut | noise | baseline | 8 | 0.425 | 0.654 | 0.111 | 0.063 | 0.188 | 2 | 7793 |
| heldOut | rotated90 | baseline | 8 | 0.292 | 0.431 | 0.222 | 0.125 | 0.281 | 1 | 2510 |
| heldOut | skew7 | baseline | 8 | 0.361 | 0.660 | 0.182 | 0.125 | 0.281 | 1 | 2127 |
| heldOut | original | improved | 8 | 0.222 | 0.477 | 0.273 | 0.188 | 0.344 | 0 | 2393 |
| heldOut | noise | improved | 8 | 0.425 | 0.654 | 0.111 | 0.063 | 0.188 | 2 | 7793 |
| heldOut | rotated90 | improved | 8 | 0.292 | 0.431 | 0.222 | 0.125 | 0.281 | 1 | 2510 |
| heldOut | skew7 | improved | 8 | 0.361 | 0.660 | 0.182 | 0.125 | 0.281 | 1 | 2127 |

OCR rates are micro-aggregated edits over annotated-line reference counts. CER/WER can exceed 1 because insertions count. Unannotated image regions are excluded. Tables measure exact descriptions and line totals using ordered DP alignment. Quantity and unit-price accuracy are not claimed. Failure cases retain all reference denominators. See results.json for totals/denominators and partition-method JSON files for every prediction, error and latency. Latency is warm-worker local wall time including scoring and trace writes, using one shared OCR pass per case; it excludes worker initialization, model download and corruption generation. Table-only timings are recorded separately. It is not a controlled production speed comparison. Receipt type is supplied to the table stage; classification is unmeasured. Independent sample count is eight per partition, so no production/generalization accuracy is claimed. Noise and rotation are artificial perturbations of real images; outcomes on naturally degraded scans may differ.

## Overall gains and unchanged outcomes

| Split | Method | Exact / predicted rows | Reference rows | Precision | Recall | Failures |
|---|---|---:|---:|---:|---:|---:|
| development | baseline | 23/61 | 64 | 37.7% | 35.9% | 1/32 |
| development | improved | 23/53 | 64 | 43.4% | 35.9% | 1/32 |
| heldOut | baseline | 8/40 | 64 | 20.0% | 12.5% | 4/32 |
| heldOut | improved | 8/40 | 64 | 20.0% | 12.5% | 4/32 |

Development removes eight false-positive financial rows while preserving all exact rows. The fresh held-out subset has no excluded rows and no measured improvement. OCR metrics and rejection counts are identical by construction; per-case exact-row recall is unchanged. Development exact cell accuracy regresses 50.8% → 50.0% (65 → 64/128 cells), entirely on skewed receipt 55: removing a payment row removes an amount-only match under the unchanged ordered scorer. Held-out cell accuracy is unchanged. Remaining false predictions and misses are retained, not hidden or reclassified as successful results.

## Regressions and availability

- development skew7 cellAccuracy: 0.500 → 0.469
- development overall cellAccuracy: 0.508 → 0.500

Remaining misses, extra rows and any regressions require human review. No parameter was changed using the held-out outcomes.
