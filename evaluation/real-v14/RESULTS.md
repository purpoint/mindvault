# Rejected: stronger OCR improved recall but lost precision

| Partition | Exact rows / references | Exact rows / predictions | Exact cells | OCR rejected |
|---|---:|---:|---:|---:|
| Development baseline | 149/728 | 149/533 | 447/1456 | 42/296 |
| Development candidate | 174/728 | 174/567 | 503/1456 | 42/296 |
| Fresh held-out baseline | 80/264 | 80/183 | 208/528 | 9/64 |
| Fresh held-out candidate | 82/264 | 82/195 | 219/528 | 9/64 |

Fresh precision regressed43.7%→42.1%, including noise/rotation/skew variants. Train750 noise lost one exact cell because of baseline row reordering. The candidate is rejected despite aggregate recall/cell and raw OCR gains. Native character errors improved5383→2937/11448 and word errors1610→1044/2280 on fresh data; individual OCR regressions are listed in results.json. [Protocol, attribution and limits](README.md).
