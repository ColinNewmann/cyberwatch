# How to read the experiment

## Sampling and split

The [pipeline](../ml/train.py) reads eight CSV files and explicitly selects 14 numeric fields. It strips leading spaces and label whitespace, rejects non-finite values and negative counts, durations and length statistics. Initial TCP window fields retain their sentinel values. Of 2,830,743 input rows, 2,227 are outside the label list and 115 more fail validation.

A fixed seed of 75016 assigns random row priorities. Select up to 60,000 benign records and 10,000 per remaining original label without replacement. This leaves 127,096 rows including 1,966 Bot rows reserved for a separate closed-set probe. The sampling policy changes class proportions.

A pandas hash of the entire 14-column float32 vector, excluding labels, determines the partition by remainder modulo 100. Remainders 0–69 train, 70–84 validate and 85–99 test. The counts are 87,267 / 18,658 / 19,205. Repeated full vectors remain in one split. Reduced feature sets can still share projected vectors across splits. The data do not support independent campaign, host or session splits here. Same-environment performance can be optimistic.

## Model

The four targets combine BENIGN, DDoS plus four DoS subtypes, PortScan, and FTP/SSH Patator respectively. Each forest has 36 trees, maximum depth 14, at most 100 leaves per tree and minimum leaf size 3. The nine runs include the baseline, three feature ablations and five leave-one-variant-out experiments. A held variant is excluded from both fitting and threshold selection. All runs share the test set. Training set sizes vary by variant.

The [browser evaluator](../src/core.ts) compares float32 features to exported thresholds and averages the four leaf probabilities over trees. The chart of tree preferences separately shows each tree's argmax. Labels, scenario, replay indices and PCA coordinates are never arguments to predict. The baseline standardizer and PCA fit only training data. Other models use the same projection as visual context. Baseline TreeSHAP uses tree-path-dependent expectations. Contributions plus base reconstruct the winning probability and are checked at export.

## Reading the views

Matrix cells show the fraction of a subtype assigned to its mapped four-class target. F1 is the unweighted mean over those four targets. The confusion matrix counts flows. Reliability bins group top-label probabilities into tenths and ECE weights each absolute confidence gap by its sample fraction. Multiclass Brier sums squared class errors before averaging over flows. The fixed classifier maps all 1,966 Bot rows to Normal on the baseline run. This is an example of a closed-set limitation.

The replay uses a fixed stratified sample from the test set. Features are shown on log10(1+x) axes. The selected-vs-rest comparison ranks features by the maximum absolute difference between empirical CDFs. This is descriptive and does not test significance.

For the simulator, alert when 1 − P(Normal) ≥ t, independently of the argmax used for replay. Expected true and false alerts are NπTPR and N(1−π)FPR, with N the hypothetical flow count and π the attack prevalence. Cost is FP + weight × FN. The suggested threshold minimizes this cost on the validation grid in 0.01 steps, with ties resolved toward lower thresholds. The displayed counts use the test set. Review capacity only affects backlog. Interactive threshold exploration is descriptive. Fixed error rates can fail under distribution shift.

## Further reading

- [Original attack schedule and dataset citation](https://www.unb.ca/cic/datasets/ids-2017.html)
- [Engelen et al., WTMC 2021](https://intrusion-detection.distrinet-research.be/WTMC2021/extended_doc.html) documents TCP flow splitting, labels and Hulk simulation issues. These exports use original-style CSV data with those limitations.
- [Liu et al., IEEE CNS 2022](https://intrusion-detection.distrinet-research.be/CNS2022/index.html) provides a separate, reconstructed dataset.
- [Arp et al., USENIX Security 2022](https://www.usenix.org/conference/usenixsecurity22/presentation/arp) discusses evaluation pitfalls in applied security ML.
- [Axelsson on the base-rate fallacy](https://people.scs.carleton.ca/~soma/id-2007w/readings/axelsson-base-rate.pdf) motivates the alert simulator.
