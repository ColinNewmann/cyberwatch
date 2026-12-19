# CyberWatch

[Open CyberWatch](https://colinnewmann.github.io/cyberwatch/) · [繁體中文](README.zh-TW.md) · [Experiment design](docs/methodology.md) · [Data source](data/README.md)

A bilingual, browser-based lab for exploring network flow classification on CIC-IDS2017. Follow a prediction down to the leaf of a decision tree, then replay the same record with an attack variant withheld from training.

![CyberWatch flow workspace](docs/workspace.png)

## Slowhttptest holdout experiment

Removing Slowhttptest from training produced **568 additional misses** on the same 881 Slowhttptest flows.

| Training set | Four-class macro F1 | Classified as DDoS / DoS | Classified as normal (misses) | Slowhttptest recall |
|---|---:|---:|---:|---:|
| Baseline | 99.80% | 877 | 4 | 99.55% |
| Slowhttptest held out | 97.86% | 309 | 572 | 35.07% |

Macro F1 averages the four class F1 scores across 19,205 test records. Slowhttptest recall is the fraction of the 881 Slowhttptest flows classified as DDoS / DoS.

Open **Experiments**, click the outlined **35.1%** cell in the last row, and filter to **FN**. Select a flow to compare both models in the inspector. The workspace draws from a stratified sample of 2,860 test flows.

![Holdout matrix and calibration](docs/experiments.png)

## Run

Node.js 24 and npm are sufficient for the committed demo. Choose **EN** in the top right to switch languages.

```sh
npm ci
npm run dev
```

Build the Pages site and a portable HTML file that can be opened locally, including offline.

```sh
npm run build
npm run offline
```

The site is in `dist/`. The portable build is `dist/CyberWatch.html`. It embeds the fonts, nine forests, 2,860 sampled test vectors, labels, baseline explanations and aggregate metrics. Public site files can be inspected by visitors. The label toggle is a teaching aid.

## Explore

- **Workspace** — play batches, brush a group, inspect the largest distribution gaps, zoom, click any point or track, reveal labels and inspect errors. Reset loads the first batch at the chosen size.
- **Inspector** — each colored square represents the preferred class of one tree. Click one to follow the exact branch path. Baseline TreeSHAP contributions explain the winning class.
- **Experiments** — choose a row to inspect the confusion matrix and reliability bins, or select a cell to replay a subtype. The simulator uses the model active in the workspace.
- **Simulator** — vary prevalence, threshold, volume, error costs and review capacity. The suggested threshold minimizes cost on validation data.

## Verify

```sh
npm test
npm run build
npx playwright install chromium
npm run e2e
```

The browser test serves the production bundle under `/cyberwatch/` and checks desktop and mobile interaction. The Python parity check runs after a local retrain, when `data/parity.json` exists. The other tests work with just the repository. See [data preparation](data/README.md) for instructions.

## Deployment

The [workflow](.github/workflows/pages.yml) builds and tests pull requests. With **Settings → Pages → Source → GitHub Actions** enabled, each successful push to main publishes the static site.

## Replay and data source

The browser classifies stored flow records in a fixed shuffled order. The horizontal axis tracks replay position. Each track shows the number of flows assigned to that class per interval.

Dataset credit — Iman Sharafaldin, Arash Habibi Lashkari and Ali A. Ghorbani, “Toward Generating a New Intrusion Detection Dataset and Intrusion Traffic Characterization,” ICISSP 2018. [UNB CIC-IDS2017](https://www.unb.ca/cic/datasets/ids-2017.html) · [Known issues](https://intrusion-detection.distrinet-research.be/WTMC2021/extended_doc.html) · [Dependency notices](public/notices.txt).
