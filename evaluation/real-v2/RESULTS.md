# Real receipt recovery evaluation (iteration 2)

Eight existing development CORD receipts and eight fresh held-out receipts (test 68–75); 4 correlated variants per receipt and method. [Method, attribution and limitations](README.md). Baseline is the immediately preceding ab918af version, rerun on the same fresh held-out pixels. No inference uses annotations. Frozen code hashes and per-image hashes are included in JSON.

| Split | Variant | Method | Cases | CER | WER | Exact row precision | Exact row recall | Cell accuracy | Failed cases | Mean ms |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| development | original | baseline | 8 | 0.192 | 0.448 | 0.182 | 0.125 | 0.281 | 0 | 3600 |
| development | noise | baseline | 8 | 0.895 | 0.917 | 0.000 | 0.000 | 0.000 | 7 | 19364 |
| development | rotated90 | baseline | 8 | 0.209 | 0.379 | 0.400 | 0.250 | 0.344 | 0 | 3148 |
| development | skew7 | baseline | 8 | 0.221 | 0.407 | 0.200 | 0.125 | 0.250 | 0 | 2596 |
| development | original | improved | 8 | 0.297 | 0.510 | 0.615 | 0.500 | 0.594 | 0 | 3441 |
| development | noise | improved | 8 | 0.494 | 0.703 | 0.000 | 0.000 | 0.188 | 1 | 15955 |
| development | rotated90 | improved | 8 | 0.176 | 0.331 | 0.667 | 0.625 | 0.750 | 0 | 3098 |
| development | skew7 | improved | 8 | 0.169 | 0.372 | 0.227 | 0.313 | 0.500 | 0 | 2780 |
| heldOut | original | baseline | 8 | 0.366 | 0.577 | 0.286 | 0.154 | 0.250 | 0 | 3895 |
| heldOut | noise | baseline | 8 | 1.000 | 1.000 | 0.000 | 0.000 | 0.000 | 8 | 15290 |
| heldOut | rotated90 | baseline | 8 | 0.386 | 0.568 | 0.294 | 0.192 | 0.327 | 1 | 3571 |
| heldOut | skew7 | baseline | 8 | 0.762 | 1.297 | 0.125 | 0.038 | 0.077 | 0 | 3388 |
| heldOut | original | improved | 8 | 0.364 | 0.572 | 0.238 | 0.192 | 0.346 | 0 | 3882 |
| heldOut | noise | improved | 8 | 0.635 | 0.842 | 0.111 | 0.038 | 0.115 | 3 | 16079 |
| heldOut | rotated90 | improved | 8 | 0.357 | 0.563 | 0.250 | 0.231 | 0.404 | 0 | 3796 |
| heldOut | skew7 | improved | 8 | 0.775 | 1.302 | 0.091 | 0.077 | 0.173 | 0 | 3535 |

OCR rates are micro-aggregated edits over annotated-line reference counts. CER/WER can exceed 1 because insertions count. Unannotated image regions are excluded. Tables measure exact descriptions and line totals using ordered DP alignment. Quantity and unit-price accuracy are not claimed. Failure cases retain all reference denominators. See results.json for totals/denominators and partition-method JSON files for every prediction, error and latency. Latency is warm-worker local wall time including scoring and trace writes, under concurrent benchmark processes; it excludes worker initialization, model download and corruption generation. It is not a controlled production speed comparison. Receipt type is supplied to the table stage; classification is unmeasured. Independent sample count is eight per partition, so no production/generalization accuracy is claimed. Noise and rotation are artificial perturbations of real images; outcomes on naturally degraded scans may differ.

## Regressions and availability

- development original cer: 0.192 → 0.297
- development original wer: 0.448 → 0.510
- heldOut skew7 cer: 0.762 → 0.775
- heldOut skew7 wer: 1.297 → 1.302
- heldOut overall rowPrecision: 0.256 → 0.184

Remaining misses, extra rows and any regressions require human review. No parameter was changed using the held-out outcomes.
