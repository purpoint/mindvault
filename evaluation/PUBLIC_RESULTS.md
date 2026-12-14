# Public CORD extraction benchmark

CORD v2 test rows 0–9, fixed subset, CC BY 4.0. Credit: NAVER Clova and Park et al., CORD: A Consolidated Receipt Dataset for Post-OCR Parsing. [Source](https://huggingface.co/datasets/naver-clova-ix/cord-v2).

10 receipts; 20 total/tax comparisons; exact normalized numeric accuracy 0.35. Receipt type is supplied. Annotated text is reconstructed using geometry without semantic labels; semantic labels provide the reference. Indonesian monetary normalization applies to reference values only. No parameters were tuned on these cases. OCR, classification, other fields and table accuracy are unmeasured. These results are separate from synthetic results.

Failures and per-field predictions are retained in public-results.json. Snapshot SHA256: e7a051610703bb831e031097aeeae79c9404b15eafe8e17fdb2c5f38025edc8e.
