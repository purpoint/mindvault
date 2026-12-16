# Corrected Apple Vision candidate: rejected

| Partition | Exact-row precision | Exact-row recall | Exact cells | OCR rejections |
|---|---|---|---|---|
| Development,90 receipts/360 variants |229/716 →254/752|229/992 →254/992|655/1984 →713/1984|51/360 →51/360|
| Fresh held out,16 receipts/64 variants |34/98 →38/109|34/180 →38/180|100/360 →114/360|9/64 →9/64|

Aggregate held-out precision increases slightly, but original and rotated90 precision decrease. The frozen gate rejects the candidate. No per-case exact-row, exact-cell or precision loss was observed. Rejections are preserved by construction; rejected pages are not rescued. The source ordering fix remains isolated to this experiment and does not modify production.

Raw held-out OCR character errors fall5402→3660/9664 and word errors1318→912/1924. There are51 development/fresh cases with a character or word regression, listed in `results.json`; averages do not imply every receipt improves. Table cells measure description and line total only. Receipt type is supplied. The16 independent fresh receipts are a small cohort, and four variants per receipt are correlated.

Native and baseline failures retain full reference denominators. Complete paired predictions, failures, runtime, hashes and rejection decision are committed. The engine is macOS-only; later local Vision calls stalled, as recorded separately in v16. Production remains unchanged.
