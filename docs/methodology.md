# How to read the experiment

## Sampling and split

The [pipeline](../ml/train.py) reads eight CSV files and explicitly selects 14 numeric fields. It strips leading spaces and label whitespace, rejects non-finite values and negative counts, durations and length statistics. Initial TCP window fields retain their sentinel values. Of 2,830,743 input rows, 2,227 are outside the label list and 115 more fail validation.

A fixed seed of 75016 assigns random row priorities. Select up to 60,000 benign records and 10,000 per remaining original label without replacement. This leaves 127,096 rows including 1,966 Bot rows reserved for a separate closed-set probe. The sampling policy changes class proportions.

The pipeline hashes each 14-column float32 feature vector with pandas and takes the remainder modulo 100. Remainders 0–69 assign 87,267 rows to training, 70–84 assign 18,658 to validation, and 85–99 assign 19,205 to testing.

The split groups identical 14-feature vectors. The ablation runs reuse these assignments, so dropping features can produce matching reduced vectors across splits. Records from the same host, session or campaign can also span splits. The experiment measures classification within the CIC-IDS2017 capture environment.

## Model

The four targets combine BENIGN, DDoS plus four DoS subtypes, PortScan, and FTP/SSH Patator respectively. Each forest has 36 trees, maximum depth 14, at most 100 leaves per tree and minimum leaf size 3. The nine runs include the baseline, three feature ablations and five leave-one-variant-out experiments. A held variant is excluded from both fitting and threshold selection. All runs share the test set. Training set sizes vary by variant.

The [browser evaluator](../src/core.ts) takes a forest and a numeric feature vector. Each tree compares float32 values with its split thresholds. The forest averages the resulting leaf probabilities for each class. The tree chart shows each tree's highest-scoring class.

The replay controller uses the scenario and dataset labels to select records. All views share a projection fitted on the baseline training set with standardization followed by PCA. Baseline TreeSHAP uses tree-path-dependent expectations. At export, the pipeline checks that the base value plus all feature contributions equals the winning class score.

## Reading the views

Each matrix cell shows the fraction of a subtype assigned to its target class. Macro F1 averages the four class F1 scores with equal weights. The confusion matrix counts flows. In a separate test of 1,966 Bot flows, the baseline classified all 1,966 as Normal.

The reliability table groups raw top-class scores into ten equal-width bins. Each row compares the mean score with the observed accuracy. ECE weights each absolute gap by its share of test flows. The multiclass Brier score sums the squared errors across classes and averages that sum over flows.

The replay uses a fixed stratified sample from the test set. The scatterplot displays duration and total bytes on log10(1+x) axes. Brushing a group ranks features by the Kolmogorov–Smirnov distance between the selected flows and the remaining flows. This distance measures the largest absolute gap between their empirical cumulative distributions.

The workspace displays the highest-scoring class. The simulator triggers an alert when 1 − P(Normal) ≥ t. For each threshold it holds test TPR and FPR fixed as daily volume N and attack prevalence π change. Expected true alerts equal NπTPR and expected false alerts equal N(1−π)FPR.

Cost equals FP + weight × FN. The simulator evaluates thresholds in 0.01 steps on the validation set and suggests the lowest threshold attaining the minimum cost. The daily backlog equals the number of alerts above review capacity.

## Further reading

- [Original attack schedule and dataset citation](https://www.unb.ca/cic/datasets/ids-2017.html)
- [Engelen et al., WTMC 2021](https://intrusion-detection.distrinet-research.be/WTMC2021/extended_doc.html) describes how TCP flow splitting and the DoS Hulk simulation affected the original records.
- [Liu et al., IEEE CNS 2022](https://intrusion-detection.distrinet-research.be/CNS2022/index.html) provides a separate, reconstructed dataset.
- [Arp et al., USENIX Security 2022](https://www.usenix.org/conference/usenixsecurity22/presentation/arp) discusses evaluation pitfalls in applied security ML.
- [Axelsson on the base-rate fallacy](https://people.scs.carleton.ca/~soma/id-2007w/readings/axelsson-base-rate.pdf) motivates the alert simulator.
