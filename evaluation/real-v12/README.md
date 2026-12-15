# Receipt recall follow-up: weak prefix repair

This is a separate experiment after rejected v11. The candidate removes one weak one-letter or uppercase two-letter fragment from an existing extracted item description only when OCR source geometry aligns that fragment with another recognized digit quantity elsewhere on the page, and a recognized alphabetic word provides confidence support. Mixed-case two-letter words and confident prefixes are preserved. It changes no OCR text, acceptance, source evidence or amount.

Development: 74 previously inspected v8 development receipts, 296 correlated variants. Baseline is the v11 snapshot of production at 9a616f1, including v10 table repairs. Prior OCR traces are reused with all prior rejections retained in denominators. Candidate development changes recover two exact rows/cells without a measured per-case loss. Scoring supplies receipt type; quantity and modifier accuracy are not measured.

Fresh held out: **train708–723**, 16 independent receipts and 64 correlated original/noisy/90°/7° variants. The fourth official Parquet shard was cached before this experiment, but only train600–631 and700–707 were decoded or inspected earlier. Selected rows were not inspected before the inference, runner, decoder, scorer and perturbations were hash-frozen. The decoder validates the cached shard's SHA256 using v10 provenance and selects only rows108–123 within that shard. Annotations are used solely for scoring.

Acceptance requires strict fresh aggregate exact-row recall improvement and no per-case exact-row/cell loss, aggregate or per-variant precision/recall/cell decrease. Both methods share one unchanged OCR pass, so no new rejection is possible. Full predictions, annotations, hashes and decision are committed; source images, Parquet and raw OCR remain ignored. Results on a small cohort cannot establish production generalization. CER/WER is identical by construction and not independently recomputed; latency is unmeasured.

Attribution: [CORD v2, NAVER Clova](https://huggingface.co/datasets/naver-clova-ix/cord-v2), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Reproduce with backend dependencies and PyArrow: `node evaluation/real-v12/run.js development` (requires prior cached v8 traces), a PyArrow Python running `evaluation/real-v12/decode.py` (requires cached official fourth shard), `node evaluation/real-v12/run.js heldOut`, `node evaluation/real-v12/report.js`, and `node evaluation/real-v12/check.js`. No paid API calls, merges or deployments.

## Result: rejected

Development exact-row recall rose from **149/728 to151/728**, precision149/533→151/533 and exact cells447/1456→449/1456. Fresh held-out recall stayed **22/184**, precision22/152, cells96/368 and OCR rejection12/64 unchanged. No per-case or variant regression was measured. The strict recall gate failed. Production remains unchanged; this candidate is evaluation-only.
