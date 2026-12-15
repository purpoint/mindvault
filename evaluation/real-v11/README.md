# Receipt recall experiment: rejected

A quantity stroke repair recovered one development row by interpreting a weak leading `I` as quantity 1 only beside a recognized uppercase name and another aligned digit quantity. Original source text and evidence stay intact. Production remains at 9a616f1; this candidate is evaluation-only.

Development: 74 previously inspected CORD v2 receipts from v8 development, four variants each. Saved unchanged OCR traces are reused; previously rejected OCR cases retain all reference rows/cells in denominators. Baseline is a snapshot of the current production table extractor, including accepted v10 changes and production safety guard. All source dependencies, candidate, runner, decoder, noise recipe and scorer were hashed before fresh decoding in freeze.json.

Fresh held out: **train700–707**, eight independent receipts and 32 correlated original/noisy/90°/7° cases. The fourth public Parquet shard was cached previously; only train600–631 had been decoded before this experiment. Selected rows700–707 were not inspected before freeze. The decoder verifies the published shard size/hash provenance from ../real-v10/parquet-source.json and selects rows100–107 within it. Whole-shard decoding is not evidence that unselected rows were inspected; no unselected image or annotation is used by inference or scoring. Source dataset: [NAVER Clova CORD v2](https://huggingface.co/datasets/naver-clova-ix/cord-v2), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Both methods consume identical OCR; acceptance thresholds and rejections cannot change. Acceptance requires strictly higher fresh aggregate exact-row recall and no per-case exact-row/cell loss, or aggregate/per-variant precision, recall or cell regression. Receipt type is supplied; quantities, unit prices, modifiers and classification are unscored. This small cohort cannot establish broad generalization.

| Partition | Exact rows baseline → candidate | Precision | Exact cells | OCR rejected |
|---|---|---|---|---|
| Development | 149/728 → 150/728 | 149/533 → 150/533 | 447/1456 → 448/1456 | 42/296 unchanged |
| Fresh held out | 24/116 → 24/116 | 24/57 → 24/57 | 65/232 → 65/232 | 4/32 unchanged |

No per-case or variant regression was measured, but no fresh recall gain was demonstrated. The candidate is rejected. The full predictions and frozen decision are committed. Images, OCR caches and Parquet stay ignored. CER/WER is identical by construction, not separately recomputed here; timing is unmeasured. No paid APIs, merge or deployment.

Reproduce using backend dependencies and PyArrow: `node evaluation/real-v11/run.js development` (requires prior v8 cached traces); `/private/tmp/mindvault-evaluation-env/bin/python evaluation/real-v11/decode.py` (or another PyArrow Python); `node evaluation/real-v11/run.js heldOut`; `node evaluation/real-v11/report.js`; `node evaluation/real-v11/check.js`. Production extraction is unchanged, so existing integration checks remain applicable.
