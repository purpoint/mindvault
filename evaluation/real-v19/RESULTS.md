# Neural receipt recovery: accepted on the frozen fresh cohort

The paired comparator is the accepted v17 native hybrid. Development and fresh data remain separate; v18's failed fresh cohort was promoted only after its recorded rejection. The final neural source, models and scorer were frozen before train496–559 images/annotations were selected. No inference rule changed after inspecting these fresh results.

| Partition / variant | Exact-row precision | Exact-row recall | Exact description/total cells | Primary OCR rejections |
|---|---|---|---|---|
| Development190 receipts /760 cases |390/1330 →491/1380|390/1876 →491/1876|1173/3752 →1325/3752|104/760 →104/760|
| Fresh64 receipts /256 cases |135/414 →175/430|135/556 →175/556|395/1112 →449/1112|44/256 →44/256|
| Fresh noise |10/77 (12.99%) →13/80 (16.25%)|10/139 (7.19%) →13/139 (9.35%)|46/278 (16.55%) →51/278 (18.35%)|20/64 →20/64|
| Fresh90° |44/101 (43.56%) →58/108 (53.70%)|44/139 (31.65%) →58/139 (41.73%)|119/278 (42.81%) →139/278 (50.00%)|8/64 →8/64|
| Fresh7° |38/112 (33.93%) →55/117 (47.01%)|38/139 (27.34%) →55/139 (39.57%)|112/278 (40.29%) →134/278 (48.20%)|9/64 →9/64|

The strict gate passes. Both development and fresh noise/90° groups gain exact-row recall. No individual case loses measured precision, exact rows or exact cells. No variant loses aggregate precision, recall or cells. The fresh original group also gains six exact rows. Overall fresh gain is40 exact rows and54 exact cells; this is not40 independent receipt successes because the four variants are correlated.

No measured table regression occurred. The earlier crop-only candidate failed its target endpoints and remains rejected. Eight neural development helper failures are included as comparator fallbacks; no neural helper failed in the fresh run. Primary OCR rejections stay unchanged by construction: rejected pages are never rescued or excluded from denominators. Primary OCR text/regions and extracted fields remain unchanged, so full-text CER/WER is not a claimed neural gain. Quantities, unit prices, classification and modifier hierarchy are unscored; receipt type is supplied. Upstream pretrained-model overlap with these public receipts is unmeasured. Noisy recall remains low despite the gain.

Production exposes the method through explicit `ENABLE_NEURAL_RECEIPT_OCR=true`, off by default, using the same frozen inference implementation. This enables the existing native baseline first. Neural work follows native processing and RAG, with at most20 seconds additionally available and30 seconds reserved for job completion. Missing/modified models, unsupported runtime, helper errors, exhausted budget and optional result-persistence errors retain available baseline extraction; neural failure does not fail the job. Original fields and page text are retained. Evidence stores aligned source boxes, previous values/quotes and a matching citation from each recognizer. Multi-page quality, memory requirements and throughput are unmeasured.

Local validation covers both real neural models on noisy/quarter-turn pixels, detector-line association, word-position protection, uncertain-price safeguards, exact model hashes/runtime, helper failure/closure, baseline priority, job budget, persistence fallback and byte-identical frozen/production inference. Authenticated Chromium tests enable the actual models through a MongoDB queue receipt job and verify source evidence and owner isolation. CI builds the pinned native CLI and runs the configured neural path as well as the existing regression suites. No paid API calls, merge or deployment are part of this work.
