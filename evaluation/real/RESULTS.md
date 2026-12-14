# Real public receipt image evaluation

16 independent CORD receipts (8 development, 8 held out); 4 correlated variants per receipt and method. [Method, attribution and limitations](README.md). No inference uses annotations. Frozen code hashes and per-image hashes are included in JSON.

| Split | Variant | Method | Cases | CER | WER | Exact row precision | Exact row recall | Cell accuracy | Failed cases | Mean ms |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| development | original | baseline | 8 | 0.345 | 0.517 | 0.000 | 0.000 | 0.000 | 0 | 344 |
| development | noise | baseline | 8 | 0.722 | 1.069 | 0.000 | 0.000 | 0.000 | 0 | 985 |
| development | rotated90 | baseline | 8 | 1.076 | 1.945 | 0.000 | 0.000 | 0.000 | 0 | 720 |
| development | skew7 | baseline | 8 | 0.738 | 0.890 | 0.000 | 0.000 | 0.000 | 0 | 196 |
| development | original | improved | 8 | 0.192 | 0.448 | 0.182 | 0.125 | 0.281 | 0 | 3600 |
| development | noise | improved | 8 | 0.895 | 0.917 | 0.000 | 0.000 | 0.000 | 7 | 19364 |
| development | rotated90 | improved | 8 | 0.209 | 0.379 | 0.400 | 0.250 | 0.344 | 0 | 3148 |
| development | skew7 | improved | 8 | 0.221 | 0.407 | 0.200 | 0.125 | 0.250 | 0 | 2596 |
| heldOut | original | baseline | 8 | 0.471 | 0.687 | 0.000 | 0.000 | 0.000 | 0 | 292 |
| heldOut | noise | baseline | 8 | 0.878 | 1.419 | 0.000 | 0.000 | 0.000 | 0 | 1404 |
| heldOut | rotated90 | baseline | 8 | 1.356 | 2.279 | 0.000 | 0.000 | 0.000 | 0 | 674 |
| heldOut | skew7 | baseline | 8 | 0.703 | 0.810 | 0.000 | 0.000 | 0.000 | 2 | 188 |
| heldOut | original | improved | 8 | 0.431 | 0.564 | 0.250 | 0.125 | 0.188 | 3 | 6251 |
| heldOut | noise | improved | 8 | 0.802 | 0.905 | 0.250 | 0.063 | 0.094 | 6 | 11512 |
| heldOut | rotated90 | improved | 8 | 0.415 | 0.564 | 0.333 | 0.188 | 0.281 | 2 | 2734 |
| heldOut | skew7 | improved | 8 | 0.641 | 0.989 | 0.200 | 0.125 | 0.156 | 0 | 2176 |

OCR rates are micro-aggregated edits over annotated-line reference counts. CER/WER can exceed 1 because insertions count. Unannotated image regions are excluded. Tables measure exact descriptions and line totals using ordered DP alignment. Quantity and unit-price accuracy are not claimed. Failure cases retain all reference denominators. See results.json for totals/denominators and partition-method JSON files for every prediction, error and latency. Latency is warm-worker local wall time including scoring and trace writes, under concurrent benchmark processes; it excludes worker initialization, model download and corruption generation. It is not a controlled production speed comparison. Receipt type is supplied to the table stage; classification is unmeasured. Independent sample count is eight per partition, so no production/generalization accuracy is claimed. Noise and rotation are artificial perturbations of real images; outcomes on naturally degraded scans may differ.

## Regressions and availability

- development noise cer: 0.722 → 0.895
- development rejected/failed cases: 0/32 → 7/32
- heldOut skew7 wer: 0.810 → 0.989
- heldOut rejected/failed cases: 2/32 → 11/32

Low strict item recall and increased rejection rates require human review. No parameter was changed using the held-out outcomes.
