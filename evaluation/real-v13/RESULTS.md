# Rejected: no fresh OCR or receipt recall gain

| Partition | Metric | Baseline | Candidate |
|---|---|---:|---:|
| Development,74 receipts/296 cases | Exact rows / references | 149/728 | 151/728 |
| Development | Exact rows / predictions | 149/533 | 151/532 |
| Development | Exact cells | 447/1456 | 449/1456 |
| Development | Character errors | 16456/37240 | 16449/37240 |
| Development | Word errors | 4999/7492 | 4994/7492 |
| Development | OCR rejected | 42/296 | 42/296 |
| Fresh held out,24 receipts/96 cases | Exact rows / references | 58/220 | 58/220 |
| Fresh held out | Exact rows / predictions | 58/149 | 58/149 |
| Fresh held out | Exact cells | 176/440 | 176/440 |
| Fresh held out | Character errors | 5428/11568 | 5428/11568 |
| Fresh held out | Word errors | 1497/2240 | 1497/2240 |
| Fresh held out | OCR rejected | 12/96 | 12/96 |

Development gains did not transfer to fresh train724–747. The frozen rule accepted no word repairs on fresh data. No per-case or per-variant precision/recall/cell regression or extra rejection occurred. The candidate is rejected and production is unchanged. A development-only substitution prototype lost one exact row/cell; the larger-model compatibility probe aborted before accuracy evaluation. [Protocol, attribution, reproduction and limitations](README.md), [full paired metrics](results.json), [model compatibility](model-compatibility.json).
