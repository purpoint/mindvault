# Public CORD extraction evaluation

CORD v2, CC BY 4.0. Credit NAVER Clova and Park et al., CORD: A Consolidated Receipt Dataset for Post-OCR Parsing. [Source](https://huggingface.co/datasets/naver-clova-ix/cord-v2).

Development: validation indices 0–49. Held out: test indices 10–59. Previously inspected test indices 0–9 are excluded. Scalar inference files were hashed before downloading held-out annotations; their hashes are checked. The archived table hash is excluded because this benchmark scores scalar fields only. No tuning on held-out outcomes.

Both methods receive identical text reconstructed from annotated word geometry, with median quadrilateral slope correction. Receipt type is supplied. The frozen 4cd329d baseline and improved extractor are measured against the same corrected references: three-digit separators group thousands, two-digit suffixes denote decimals. The old 35% result used a faulty reference currency normalization and is superseded.

| Partition | Documents | Field comparisons | Baseline accuracy | Improved accuracy | Improved precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|---:|---:|
| development | 50 | 100 | 0.610 | 0.990 | 1.000 | 0.986 | 0.993 |
| heldOut | 50 | 100 | 0.580 | 0.850 | 0.965 | 0.797 | 0.873 |

Exact numeric total/tax comparisons include missing-field nulls. Precision counts correct present values / all predicted present values; recall counts correct present values / reference present values. Predictions, failures, missing-field denominators and snapshot hashes are in public-results.json. Annotation geometry is oracle input; these scores do not measure OCR, classification, merchant/date extraction or public receipt tables. Synthetic OCR tables are evaluated separately. Small fixed subsets and annotation quality limit generalization.
