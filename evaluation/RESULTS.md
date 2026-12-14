# Synthetic text evaluation

Generated 2026-12-14T14:32:15.912Z. Node v25.2.1, darwin/arm64, 10 logical CPUs.

This measures deterministic classification and extraction on generated text. It does **not** measure OCR or production document accuracy. Public dataset results are reported separately in PUBLIC_RESULTS.md.

| Metric | Development (n=92) | Held out (n=28) |
|---|---:|---:|
| classificationAccuracy | 0.946 | 0.964 |
| classificationMacroF1 | 0.945 | 0.964 |
| fieldExactMatch | 0.915 | 0.932 |
| extractionPrecision | 1.000 | 1.000 |
| extractionRecall | 0.911 | 0.929 |
| evidenceAccuracy | 1.000 | 1.000 |
| lineItemCountAccuracy | 1.000 | 1.000 |
| meanLatencyMs | 0.034 | 0.009 |
| failures | 0.000 | 0.000 |

Field, evidence and line item denominators and confusion matrices are in [results.json](results.json). Synthetic patterns resemble the extractor's supported labels, so this is a regression benchmark rather than external validity evidence.
