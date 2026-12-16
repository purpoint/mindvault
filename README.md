# MindVault

MindVault extracts text and structured fields from PDFs and images, highlights OCR evidence, and answers questions with cited passages.

**[Try the guest demo](https://mindvault-pink.vercel.app/demo)** · [Open your own vault](https://mindvault-pink.vercel.app/)

## Receipt OCR demo

This 14-second recording from the document intelligence feature branch shows a receipt upload, the extracted line items, and the matching row highlighted on the source receipt.

![MindVault demo showing a receipt upload, the extracted Paper and Folders line items, and the Folders row highlighted on the source receipt](docs/media/receipt-ocr-demo.gif)

## Try the workshop guide

Open the guest demo and ask **What should I bring?** The answer quotes the equipment list and links to page 1 of the [sample PDF](client/public/samples/atlas-workshop.pdf). You can also ask about the schedule, lunch, or guest Wi-Fi. The demo searches a small set of prepared passages in your browser and needs no account or API key.

## Architecture

```mermaid
flowchart LR
  React[React workspace] --> Express[Express API]
  Express --> Mongo[(MongoDB: users, documents, reviews)]
  Express --> Parse[PDF text / image OCR]
  Parse --> Extract[Classification + typed extraction]
  Parse --> Embed[MiniLM 384-d vectors]
  Embed --> Pinecone[(Pinecone)]
  Express --> Groq[Groq chat, optional]
```

Uploads are signature-checked and constrained to 10 MB by default. The parser extracts each PDF page's embedded text. Pages with fewer than 24 characters are rendered with Poppler and recognized by Tesseract.js in **local OCR mode**. PNG and JPEG files use Tesseract.js directly. A missing renderer causes an explicit failure for scanned PDF pages. OCR text and page references are stored separately from extracted values and user corrections. Native PDF text does not currently have reliable bounding boxes. OCR field citations and table rows can be highlighted in an authenticated aligned preview reconstructed from the stored crop, resize and rotation. Exact, unique field text matches use word boxes; ambiguous or invalid coordinates fall back to page text.

The deterministic classifier returns `invoice`, `receipt`, `purchase_order`, `general`, or `unknown` from explicit keywords. Conflicting keywords return `unknown`. Extraction supports labeled fields from these three schemas, explicit nulls, normalized ISO dates and numeric amounts, page evidence, and warnings for invalid or inconsistent totals. Simple whitespace-aligned line-item tables are supported. There is no statistical confidence score. Groq remains used for document Q&A and can be enabled explicitly for structured extraction.

RAG chunks now retain page numbers and user/document metadata. A document can finish extraction even if optional RAG indexing fails; its `ragStatus` and reason show this. Queries verify document ownership and filter retrieved vectors by user and selected document. Answers may still contain model errors and should be checked against the source.

## Run locally

Node.js 22 or later, npm, and MongoDB are required for the signed-in workspace. For scanned PDFs install Poppler (`pdftoppm`) on the backend host. Tesseract.js downloads its English language assets on first OCR use and caches them in the system temporary directory. Pinecone and Groq are optional for extraction and required for document chat.

```sh
cd server && npm ci && npm run dev
cd client && npm ci && npm run dev
```

Set `server/.env` (never commit it):

```dotenv
PORT=5000
MONGO_URI=
JWT_SECRET=
PINECONE_API_KEY=
PINECONE_INDEX=
GROQ_API_KEY=
GROQ_MODEL=
MAX_UPLOAD_MB=10
MAX_DOCUMENT_PAGES=20
MAX_IMAGE_PIXELS=12000000
MAX_CONCURRENT_JOBS=2
PROCESS_TIMEOUT_MS=120000
OCR_DPI=150
```

Set `VITE_API_URL=http://localhost:5000` in `client/.env`. The Pinecone index must use cosine distance and 384 dimensions for `Xenova/all-MiniLM-L6-v2` via `@huggingface/transformers` 4.x. Hosted lightweight mode can process native PDFs and images if Tesseract assets are available; scanned PDFs need Poppler.

For extraction-only lightweight mode, install the server with `npm ci --omit=optional` and leave Pinecone/Groq variables unset. This omits the local embedding runtime and optional native image binaries, so use it for native-text PDFs only. OCR now requires a full `npm ci` with Sharp platform binaries. The earlier measured install sizes predate the direct Sharp dependency. Full `npm ci` retains OCR and chat support. The MongoDB queue persists jobs across restarts; uploaded files require a persistent shared volume. Files are stored on local disk and require persistent storage on the backend host.

## API

All document endpoints require `Authorization: Bearer <token>` and use the existing `/api/upload` prefix. `POST /api/upload` accepts multipart field `pdf` for compatibility, including image files. `GET /api/upload` lists document metadata; `GET /api/upload/:id` returns full extracted data; `GET /api/upload/:id/file` streams the private original. `GET /api/upload/:id/pages/:page/preview` returns a private, non-cacheable PNG in normalized OCR coordinates, or 409 when alignment cannot be verified. `PATCH /api/upload/:id/review` accepts `{key,value}`, `{itemIndex,itemField,value}`, or `{reviewStatus}`; corrections stay separate from original extraction. `GET /api/upload/:id/export/json` and `/csv` export reviewed fields and line items. `DELETE /api/upload/:id` removes the file, record, and known vectors, or keeps the record if vector cleanup fails. `GET /health` checks the HTTP process; `GET /ready` checks MongoDB. Existing `/api/auth` and `/api/query` routes remain.

## Evaluation and tests

Run `cd server && npm test`, `cd client && npm test`, `cd client && npm run lint && npm run build`, and `node evaluation/run.js` from the root. With Poppler, Tesseract English assets, and the MiniLM model available, run `cd server && RUN_OCR_TESTS=1 RUN_EMBEDDING_TESTS=1 npm test` and `node evaluation/run-ocr.js` from the root. [Synthetic text results](evaluation/RESULTS.md) cover 120 generated documents, split into 92 development and 28 held-out examples. The held-out split is reserved by document index; it is not tuned on. The test patterns resemble the supported extraction grammar, so the results are a regression signal, not a production accuracy estimate. [Synthetic OCR results](evaluation/OCR_RESULTS.md) use one generated invoice image via PNG, scanned PDF, and a mixed PDF page. A separate real-image experiment is linked below; production generalization and multi-page table accuracy remain unmeasured. The evaluation page displays recorded public and synthetic results in separate sections.

[CORD v2](https://huggingface.co/datasets/naver-clova-ix/cord-v2) was assessed as a potential receipt benchmark. Its official dataset is CC BY 4.0, has 1,000 rows and 2.31 GB of files; the expanded evaluation uses 100 annotation records without downloading images. Public annotated-text results are linked below. SROIE license and annotation compatibility require further verification before use.

## Known limitations

- Label-based extraction misses unlabeled, multilingual, or complex layouts. Explicit four-column tables with repeated headers are reconstructed across pages; OCR-derived columns require review.
- Native PDF pages have text-only evidence. Legacy OCR pages without complete, valid transform metadata cannot provide aligned previews; use the original source and page text. OCR overlays locate recognized evidence, not proof that the extraction is correct.
- Tesseract.js and Poppler can exceed free-tier hosting limits. The MongoDB queue persists jobs and retries workers, but reliable hosted processing also requires a persistent shared upload store; worker timeouts are best-effort during initialization.
- Optional Groq extraction validates schema and source quotes with two bounded attempts. Generated values still require review.
- CSV includes scalar fields and a separate line-item section. Review edits have original-versus-current values but no per-edit audit history.
- The public guest demo remains a prepared PDF search sample, distinct from the live signed-in pipeline. This branch has not been deployed.
- The backend now uses the maintained Transformers.js package. The latest npm audits reported zero known advisories in both dependency trees. This is a snapshot of the registry advisories, not a security guarantee.

## Additional processing modes

Uploads now persist as `uploaded` jobs in MongoDB. Atomic claims set a unique lease token and increment an attempt counter. A pool of at most four isolated Node processes executes jobs; each process enforces `JOB_TIMEOUT_MS` (default 300000). Expired leases are recovered after the timeout plus a 30-second grace period. Failed jobs retry up to three times. Completion updates require the lease token. Keep uploaded files on a persistent volume shared by every worker host; MongoDB preserves jobs, while file durability depends on that volume. Processing is at least once; vector IDs are deterministic for retry upserts. Queue database failures are retried. Do not run this on an ephemeral serverless filesystem.

Optional Groq extraction requires `ENABLE_GROQ_EXTRACTION=true`, `GROQ_API_KEY`, and optionally `GROQ_EXTRACTION_MODEL`. Select Groq on upload or submit multipart `extractionMode=groq`. It uses JSON output, exact field schema validation and source quote/value checks, with at most two attempts and a 20-second provider timeout. Invalid output fails the job visibly. Default uploads remain offline. Tests mock the provider; no live or paid Groq request was made during this upgrade. Source quote checks reduce unsupported values but cannot prove that a model interpreted a document correctly.

Table extraction supports four explicit columns (description, quantity, unit price, amount) separated by tabs, pipes or multiple spaces, with a matching header on every page. Repeated headers allow continuation across pages. Malformed rows produce warnings instead of silently disappearing. OCR tables use word-coordinate columns when available and otherwise show a review warning. Complex merged cells, headerless continuation and wrapped descriptions require manual review.

[Public CORD benchmark](evaluation/PUBLIC_RESULTS.md): separate 50-document development and held-out subsets, measured from annotated text with supplied receipt type. Run `node evaluation/run-public.js`; annotation snapshots are CC BY 4.0 with NAVER Clova attribution. No public receipt images or model weights are committed.

Run real queue tests using a disposable MongoDB database: `QUEUE_TEST_URI=mongodb://127.0.0.1:27017/mindvault_test RUN_OCR_TESTS=1 RUN_EMBEDDING_TESTS=1 npm test` inside `server`. Use a test database with no user documents; integration tests exercise job claims and create/delete synthetic fixture records. CI provides a dedicated MongoDB 7 service.

## Expanded receipt and OCR table evaluation

The expanded [CORD report](evaluation/PUBLIC_RESULTS.md) uses 50 validation receipts for development and 50 previously unseen test receipts for held-out evaluation; test rows 0–9 used in the earlier benchmark are excluded. Before the held-out download, the parsing rules and geometry reconstruction were frozen and hashed. On the same annotated-word inputs and corrected numeric references, held-out total/tax accuracy increased from 58% for the frozen old extractor to 85%; development accuracy is 99%. This is post-OCR extraction with supplied receipt type. It does not measure OCR recognition or classification. The earlier 35% score had a faulty currency/reference normalizer and is superseded by the paired comparison. Every prediction and error remains in the JSON report.

Receipt extraction now recognizes Indonesian tax labels, distinguishes monetary grouping from decimal separators, rejects conflicting totals and avoids confusing cash/change with total due. Word quadrilaterals support slope correction when provided; standard OCR rectangles have no slope information. The public benchmark uses annotated quadrilaterals, so its geometry is more reliable than live OCR boxes.

Tesseract block output is now explicitly enabled and flattened into word regions. OCR table rows are grouped from those boxes and assigned to four header-defined columns, with source row bounding boxes and validation warnings. Coordinates and an unambiguous header are required; text-only fallback continues to flag OCR tables for review. Each new page needs a repeated header. Wrapped descriptions, merged cells, rotation, strong skew and irregular layouts remain unsupported.

[OCR table results](evaluation/TABLE_RESULTS.md) evaluate six generated PNGs, three development and three held out, with six rows and 24 cells per split. Both splits achieved 100% exact cells and rows. These clean fixtures share one layout; they are pipeline checks and do not establish real receipt table accuracy. Run `node evaluation/run-tables.js` with cached English assets or network access; fixture generation requires Poppler. Public and synthetic results are displayed separately in the evaluation dashboard.

## Real receipt images and degraded variants

[Recorded real-image results](evaluation/real/RESULTS.md) use 16 previously unused CORD receipt photos: validation 50–57 for development, test 60–67 held out. Every original and its seeded-noise/JPEG, clockwise-90° and clockwise-7° versions remain in the same partition. There are 8 independent receipts per split, 32 correlated cases per method/split, and 128 total method-case runs. Image hashes, code freezes, annotations, predictions, errors and denominators are retained; image bytes stay outside Git. CC BY 4.0/NAVER Clova provenance and reproduction steps are in [the experiment README](evaluation/real/README.md).

On held-out cases, annotation-region CER fell from 0.852 to 0.572 and WER from 1.299 to 0.756. On unmodified photos alone, CER changed from 0.471 to 0.431. Strict item-row recall increased from zero to 12.5% and precision to 25.8%; exact description/line-total cell accuracy was 18.0%. These low table scores require source review. Quantity and unit-price accuracy are not measured; missing unit prices stay null. Receipt type is supplied to this component benchmark, so live classifier errors are not included.

The improved method rejected 11/32 held-out cases (including 6/8 heavily noisy variants), versus 2 baseline failures. All rejections remain in metric denominators. Skewed-case WER regressed (0.810 to 0.989); development noisy-case CER also worsened. These are reported failures rather than claimed wins. Latency increased: held-out mean warm-case time was about 5.7 seconds versus 0.6 seconds under concurrent local benchmark jobs, including scoring/trace writes. It is not a controlled hosting throughput estimate.

Processing now tries bounded coarse orientation probes (0/90/180/270/±7 degrees), then full-resolution grayscale and illumination-normalized recognition. Quality gates use uncalibrated OCR quality signals and reject unreadable output. This is a fixed bounded search, not universal orientation/skew correction. A conservative receipt-row fallback handles headerless rows with descriptions and right-aligned amounts, preserves OCR line groups and stops at payment/total summaries. Wrapped rows, modifiers, ambiguous columns and severe blur remain weak. Source-image bytes are preserved. OCR evidence boxes refer to normalized images; crop/rotation/dimension metadata and review warnings are stored, and the UI does not overlay those boxes on the original.

Normal CI checks the frozen experiment and committed result integrity without downloading public images. A manual workflow dispatch with `real_images=true` reruns the bounded image experiment. No paid provider calls were made.

## Receipt recovery on fresh held-out images

The [second real-image experiment](evaluation/real-v2/RESULTS.md) compares this version against the immediately preceding `ab918af` pipeline on identical pixels. Development reuses validation receipts 50–57; fresh held out uses test 68–75, acquired only after the final source/scorer freeze. Earlier test receipts are excluded. Each original/noisy/90°/7° version stays with its source image. There are eight independent receipts per partition and 32 correlated cases per method/partition. The prior experiment remains separate with its archived source; its earlier percentages are not a paired baseline for the new receipts.

On fresh held-out cases, exact top-level item-row recall increased **9.6% → 13.5%** (10 → 14 exact rows out of 104), while rejections fell **9/32 → 3/32**. CER improved **0.628 → 0.533**, WER **0.860 → 0.820**, and exact description/line-total cell accuracy **16.3% → 26.0%**. All rejected cases stay in every denominator. The existing OCR confidence gate was unchanged; additional segmentation and denoising recover readable text rather than merely relaxing the threshold.

**Regression:** row precision fell **25.6% → 18.4%**, with 76 top-level predictions versus 39 previously. This method favors recovery and requires human review of extra rows. Slight held-out skewed-image OCR regressions and larger development original-photo regressions are reported, with every case retained. Mean held-out warm benchmark-case time increased about **6.5 → 6.8 seconds** under concurrent local runs; it is not controlled production throughput. The eight-receipt sample does not establish generalization.

Row assembly now handles trailing OCR borders, distant background fragments, split thousands, constrained numeric zero-confusion and adjacent wrapped descriptions. Original source tokens and bounding boxes remain available; numeric normalization raises a review warning. Marked modifiers are preserved under the preceding item in JSON and are not treated as top-level purchases. Modifier hierarchy and quantity/unit-price accuracy remain unmeasured, and the review UI/CSV still focus on top-level rows. OCR recovery uses alternate sparse/automatic segmentation and the nearest quarter-turn when the main result is weak, within the existing deadline. Missing values are not calculated or invented.

Reproduction, licensing, source/data hashes and scorer details are in [the experiment README](evaluation/real-v2/README.md). Normal CI verifies both frozen experiments and runs pixel regressions; optional `real_images=true` dispatch reruns the latest bounded experiment. No paid provider calls were made.

## Receipt precision with fixed OCR

The [third real-image experiment](evaluation/real-v3/RESULTS.md) compares a financial-row filter with the preceding `4501100` table extractor. Development uses validation 50–57; fresh held out uses test 76–83, acquired after the source/scorer freeze. Both methods consume a single shared OCR pass per variant, and OCR plus its recovery dependencies are byte-identical to baseline. This isolates table precision; it does not claim OCR improvement.

Development precision improves **37.7% → 43.4%** by removing eight financial rows misidentified as purchases, preserving all 23 exact rows (recall **35.9%**). Fresh held-out precision stays **20.0%**, recall stays **12.5%** (8/64), and rejected cases stay **4/32**. The filter excludes no rows on that subset, so **there is no measured held-out improvement**. CER/WER and held-out cell accuracy are unchanged. **Regression:** development exact cell accuracy falls **50.8% → 50.0%** (65 → 64/128 cells), on skewed receipt 55: removing a payment row removes an amount-only match under the frozen ordered scorer. Per-case exact-row recall is unchanged; remaining OCR/description errors still require source review. These eight-receipt subsets do not establish generalization.

The filter runs after OCR selection, excludes recognizable financial summaries behind short scanner-border fragments and percentage payment rows/standalone EDC, and records review warnings. Source OCR remains available; excluded row evidence is included in benchmark JSON. Product names and free items are not excluded merely for containing a payment word, percentage or zero price. [Method and reproduction](evaluation/real-v3/README.md) document paired inputs, exclusions, timings and limitations. CI validates all three frozen experiments, recomputes table scores/aggregates and enforces no loss of exact rows or change in OCR acceptance. The optional image workflow reruns iteration 3. No merge, deployment or paid API calls are part of this work.

## Rejected confidence-filter experiment

The [fourth real-image experiment](evaluation/real-v4/RESULTS.md) was rejected and is not shipped: two held-out cases lost amount-only cells under confidence filtering, despite aggregate gains. It compares table-only evidence refinement against the immediately preceding `f666c87` pipeline. Development now includes validation 50–65 and the previous test 76–83 receipts explicitly promoted to development (24 independent receipts). Fresh held out uses test 84–99 (16 receipts), acquired after source/scorer freeze. Four correlated variants stay with each source image. Historical held-out percentages are kept separate and are not compared as paired gains.

Refinement handles distant low-confidence digits after clear prices, constrained split grouped amounts, quantity strokes supported by adjacent columns, and Nx suffixes corroborated by explicit unit price and total. Short description fragments lacking any credible name word are excluded only without quantity/modifier support. Original OCR pages and images remain unchanged, and normalizations/exclusions raise review warnings. Longer uncertain names and missing confidences remain available for review. Both methods share identical OCR output, and OCR/recovery dependencies are byte-identical to baseline; no rejections are reduced by lowering a threshold.

The [method and reproduction guide](evaluation/real-v4/README.md) records development OCR reuse provenance, the fresh split, frozen hashes, limitations and acceptance checks. Exact row and cell scores use the unchanged scorer. Missing quantities/unit prices are not invented, and their accuracy is not claimed. Normal CI preserves this rejected result and validates the final method separately. Full public-image replay is an optional manual workflow; the bounded image experiment was run locally. No paid APIs, merges or deployments are required.

## Final receipt repairs on untouched validation images

The [final repair experiment](evaluation/real-v5/RESULTS.md) retains uncertain item names and applies only source-backed price/quantity repairs. The confidence-filter candidate above is archived as rejected and is not used in production. Development is now 40 receipts (validation 50–65 and previous test 76–99 promoted to development). The fresh held-out set is **validation 66–81**, acquired after the final inference/scorer freeze. Official dataset split names are distinct from the logical development/held-out partition; no images or annotations overlap.

Development precision improves **28.4% → 34.4%**, recall **21.7% → 26.4%**, and cell accuracy **33.2% → 36.8%**, with rejections unchanged at **17/160** correlated cases. On the original eight validation receipts, the prior cell regression is recovered: **64/128 → 67/128** exact cells (**50.0% → 52.3%**), exceeding the pre-regression 65/128. The old skewed receipt 55 still loses an amount-only alignment credit relative to 4501100; no financial footer is restored to earn that credit. Grounded improvements elsewhere restore aggregate cell accuracy.

[Reproduction and limitations](evaluation/real-v5/README.md) include immutable source hashes, OCR reuse provenance, full predictions and the rejected experiment. The final checks require no per-case loss of exact rows or cells and no increase in OCR rejection counts on either partition. Source review is still necessary; quantity/unit-price/modifier accuracy and production generalization are not claimed. Both table methods consume identical OCR, so this is not an OCR-improvement claim.

On the final **fresh validation 66–81** receipts, precision improves **31.2% → 31.7%** (39/125 → 40/126 exact/predicted rows), recall **25.0% → 25.6%** (39 → 40 out of 156 reference rows), and cell accuracy **35.9% → 36.5%** (112 → 114/312). OCR rejections remain **6/64**. No individual case loses an exact row or cell relative to f666c87. This is a small measured gain on 16 independent receipts, not evidence of production generalization; many misses and false rows remain. OCR CER/WER and rejection counts are identical by construction. The rejected confidence-filter result is preserved separately rather than represented as a shipped improvement.

## Historical noisy-receipt attempts

Three separately frozen candidates were tested on untouched noisy cohorts: [validation82–99](evaluation/real-v6/RESULTS.md), [train0–15](evaluation/real-v7/RESULTS.md), and [train200–215](evaluation/real-v8/RESULTS.md). Noisy exact-row precision stayed **0/13**, **2/14**, and **0/33**, respectively. Recall, cells and OCR rejections did not regress, but the required improvement was not demonstrated. Development gains are not presented as held-out wins.

**At iteration 8, production extraction remained unchanged at 47264d4.** Those candidate column, punctuation and wrapping repairs were preserved as frozen evaluation-only prototypes. [Final decision, provenance and reproduction](evaluation/real-v8/README.md) document the failed primary endpoint. That iteration’s strict acceptance gate remains failing; CI audits the neutral historical outcome and verifies its frozen sources. Final noisy rejection remains5/16 and exact cells15/92; all-variant rejection10/64 and cells79/368 are unchanged. High noisy OCR name errors remain the main limitation. That historical iteration involved no merge, deployment or paid provider calls.


## Accepted noisy-receipt precision update

The [frozen v10 experiment](evaluation/real-v10/RESULTS.md) compares the previously shipped extractor with a table-only pipeline that uses corroborated layout repairs, joins one tightly constrained adjacent word fragment, and excludes explicit financial or item-count summaries when another item survives. Development includes 122 previously inspected CORD v2 receipts. After code, scorer, image variants and acceptance criteria were frozen, train600–631 provided 32 fresh held-out receipts. Both methods share one OCR pass, so OCR text and rejection decisions are identical.

On noisy held-out images, exact-row precision increases **8/34 (23.5%) → 8/33 (24.2%)** by removing one false row. Recall stays **8/91**, exact cells stay **31/182**, and OCR rejections stay **9/32**. Across all four variants, precision rises **76/246 (30.9%) → 76/241 (31.5%)** with unchanged recall **76/364**, cells **231/728**, and rejection **18/128**. No per-case exact-row or cell loss was measured. A production safety guard keeps common standalone two-letter words from being joined; it cannot change the recorded fresh-cohort results because that cohort triggered no joins. The preceding [v9 word-join experiment](evaluation/real-v9/RESULTS.md) failed its own fresh noisy gate and is preserved as rejected evidence.

This is a small held-out precision gain, not a solution to low receipt recall or OCR failures. Eighty-three of 91 noisy reference rows are still missed or not exact. The benchmark supplies receipt type and does not score classification, quantities, unit prices or modifier hierarchy. Review extracted values against the source. Live Groq/Pinecone calls were not made; the configured search path is tested with local adapters and optional Groq mode now fails before queueing if its key is absent.

## Authenticated browser tests

Install full server/client dependencies, Poppler and Chromium (`cd client && npx playwright install chromium`). Start a disposable MongoDB 7 locally, then run:

```sh
cd client
E2E_MONGO_URI=mongodb://127.0.0.1:27028/mindvault_e2e_local npm run test:e2e
```

Playwright starts Express on 5051 and Vite on 5188 and refuses to reuse existing servers. The test harness never loads `.env`, disables external providers, uses temporary file storage and only accepts a localhost database named `mindvault_e2e_*`. **That database is erased at startup and shutdown.** Tests register disposable users through the actual UI and use real JWTs, MongoDB leases, child workers, Tesseract and Poppler. They cover login/logout, OCR/image and mixed-PDF previews, rotated evidence, responsive rectangles, corrections, JSON/CSV downloads, deletion, two-user document/chat ownership and same-browser account switching. Invalid authentication and guessed IDs are tested at the HTTP boundary. CI runs these tests on each branch push; failure traces stay in ignored `client/test-results/` and contain only test-account sessions.

The offline chat path explicitly reports unavailability with no source claims. These tests do not validate live Groq answers or Pinecone retrieval. Browser chat caches are scoped by user and cleared on login/logout. Historical benchmark partitions remain frozen; page numbers are restored from source order before processing persists citations.

## Recall follow-up: fresh gain not demonstrated

The [v11 recall experiment](evaluation/real-v11/README.md) recovered one development exact row (149/728 → 150/728), but fresh train700–707 recall stayed 24/116. Precision24/57, cells65/232 and OCR rejection4/32 were unchanged. The frozen candidate was rejected and production remains at the accepted v10 method. Separate development and fresh data, full predictions and no per-case/variant regression checks are preserved.

The [v12 prefix-repair follow-up](evaluation/real-v12/README.md) recovered two development rows (149/728→151/728), but fresh train708–723 exact-row recall stayed22/184, precision22/152, cells96/368 and OCR rejection12/64 unchanged. It was also rejected; no production recall gain is claimed.

## OCR recognition follow-up: fresh gain not demonstrated

The [v13 OCR experiment](evaluation/real-v13/RESULTS.md) rereads uncertain item words from original aligned pixels using two preprocessing variants. An unrestricted substitution prototype regressed a development row and was rejected. A frozen insertion-only rule recovered two development rows (149/728→151/728) and reduced character/word errors, but on24 fresh train724–747 receipts exact-row recall stayed58/220, precision58/149, cells176/440 and rejection12/96 unchanged. Fresh CER/WER also stayed unchanged; zero word repairs met the rule. The candidate was rejected and production remains unchanged. A larger English-model probe hit a pinned runtime compatibility failure, recorded separately without an accuracy claim.

## Optional native receipt OCR recovery

The [frozen native-engine experiment](evaluation/real-v17/RESULTS.md) uses full-precision Tesseract best English/Indonesian models on106 development receipts and20 fresh held-out receipts, kept separate before source/model/scorer freeze. Fresh exact-row recall increases36/176→37/176, precision36/106→37/107 and description/total cells112/352→114/352; OCR rejection stays13/80. No per-case or per-variant table regression occurs. Noisy/rotated recall is unchanged. Raw native word error rate worsens61.7%→66.7%, so this is a selective table recovery pass; original OCR text, regions and extracted fields remain unchanged. Earlier [Vision v14](evaluation/real-v14/RESULTS.md) and [v15](evaluation/real-v15/RESULTS.md) candidates failed precision safeguards; [v16](evaluation/real-v16/README.md) stopped at a local runtime blocker.

Recovery is **off by default**. Install native Tesseract5.5.5, then run `node server/scripts/acquire-native-ocr.cjs` to fetch and verify the pinned Apache2.0 models. Configure `ENABLE_NATIVE_RECEIPT_OCR=true`, optionally `NATIVE_TESSERACT_PATH` (default `tesseract`) and `NATIVE_TESSDATA_DIR` (default `server/ocr-models`). The service refuses different model hashes or an unsupported CLI version and retains baseline output with a warning. It runs only for classified receipts and accepted OCR pages; the benchmark supplies receipt type, so end-to-end classification recall is unmeasured. No API credits are used.

Recovered rows keep aligned source boxes and engine provenance; word repairs retain previous descriptions/quotes. Helpers have20-second timeouts with a30-second document recovery budget for starting additional pages. Remaining pages retain baseline tables. Multi-page recovery and throughput are unmeasured; the queue's overall execution limit still applies. Test the local native path with `NATIVE_TESSDATA_DIR=<absolute-model-directory> RUN_NATIVE_OCR_TESTS=1 node --test server/tests/native-ocr-recovery.test.js` and `RUN_NATIVE_OCR_TESTS=1 node --test evaluation/tests/native-ocr.test.js` (the latter defaults to the evaluation model cache). Runtime/model metadata and exact reproduction commands are in the [experiment protocol](evaluation/real-v17/README.md).

## Optional neural receipt recovery

The [neural experiment](evaluation/real-v19/RESULTS.md) improves the accepted native hybrid on64 fresh receipts, held apart from190 development receipts. Fresh noisy exact-row recall rises10/139→13/139, precision10/77→13/80 and description/total cells46/278→51/278. On90° scans, recall rises44/139→58/139, precision44/101→58/108 and cells119/278→139/278. Skewed recall also improves38/139→55/139. No case or variant loses measured table precision/recall/cells; primary rejection remains44/256. The preceding [crop-only experiment](evaluation/real-v18/RESULTS.md) was rejected because noisy and90° recall stayed unchanged.

This mode is **off by default**. It uses local PP-OCRv6 and PP-OCRv5 Latin recognizers with pinned assets and ONNX Runtime, and requires the native Tesseract5.5.5 baseline setup above. It leaves primary page text/regions, fields, classification and RAG indexing unchanged. Receipt type is supplied in the benchmark; classification, quantities, unit prices and modifiers are unscored. The recognizers share a detector; upstream pretraining overlap and performance across other receipts are unmeasured. Noisy recall remains limited.

Provision the optional environment from the repository root:

```sh
python3.14 -m venv server/.neural-ocr-env
server/.neural-ocr-env/bin/python -m pip install --only-binary=:all: -r server/native/requirements.txt
NEURAL_OCR_PYTHON=server/.neural-ocr-env/bin/python node server/scripts/acquire-neural-ocr.cjs
server/.neural-ocr-env/bin/python server/native/neural-ocr.py --check
```

Set `ENABLE_NEURAL_RECEIPT_OCR=true` and an **absolute** `NEURAL_OCR_PYTHON` path in the server runtime configuration. This also enables the native baseline. Optional `NEURAL_OCR_MODEL_DIR` chooses an absolute asset directory; the default is `server/ocr-models/neural`. Every model and the validated runtime are checked before use; inference receives explicit local model paths and needs no model downloads or paid provider. The helper receives a limited environment and is closed after processing.

Neural enrichment runs after native extraction and RAG, preserving their processing opportunities. It has an additional20-second document budget, with30 seconds reserved from the queue's overall timeout. Unavailable assets/runtime, helper errors, exhausted budget and optional persistence failure retain baseline extraction. Recovered evidence keeps source-frame rectangles, previous values and both model citations. Multi-page recall, memory requirements and throughput are unmeasured. See the [frozen protocol](evaluation/real-v19/README.md) for exact sources, models, data isolation and reproduction. Confidence thresholds are heuristics, not calibrated probabilities.

To exercise the configured browser path, use the documented disposable local MongoDB and set `E2E_NEURAL_OCR=1`, `NATIVE_TESSDATA_DIR`, `NEURAL_OCR_PYTHON` and `NEURAL_OCR_MODEL_DIR` when running `cd client && npm run test:e2e`. This includes an authenticated neural receipt queue job and owner-only evidence access. CI installs the pinned optional runtime/assets and builds native Tesseract5.5.5 from verified source before running this path. No merge or deployment is performed by these instructions.
