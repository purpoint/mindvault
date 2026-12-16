# Rejected: no fresh noisy precision gain

| Partition | Variant | Baseline exact / predicted | Candidate exact / predicted | Baseline cells | Candidate cells | OCR failures |
|---|---|---:|---:|---:|---:|---:|
| Development (90 receipts) | Noise | 12/107 (11.2%) | 18/105 (17.1%) | 65/456 | 72/456 | 23/90 |
| Development (90 receipts) | All | 143/676 (21.2%) | 161/674 (23.9%) | 506/1824 | 526/1824 | 52/360 |
| Fresh held out (32 receipts) | Noise | 4/51 (7.8%) | 4/51 (7.8%) | 31/178 | 31/178 | 8/32 |
| Fresh held out (32 receipts) | All | 62/328 (18.9%) | 64/328 (19.5%) | 236/712 | 238/712 | 9/128 |

No per-case exact-row or cell regression was measured. OCR was shared, so CER/WER and rejection counts were identical by construction. The noisy precision acceptance gate failed; no extraction code was promoted. [Protocol and attribution](README.md).
