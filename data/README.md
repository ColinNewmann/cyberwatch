# Reproduce the data bundle

The original [UNB CIC-IDS2017](https://www.unb.ca/cic/datasets/ids-2017.html) distribution is credited to Sharafaldin, Lashkari & Ghorbani (ICISSP 2018). The checked-in experiment was generated from the [Chethan H N CSV mirror](https://www.kaggle.com/datasets/chethuhn/network-intrusion-dataset), with eight original-style CSV names. The archive was not independently matched against a UNB checksum.

Place that archive at `data/cic.zip`. Its SHA-256 for this build was `51c868a526d3ad493ca0cdd6630d9cb608b6818c19a5bb883c017bf3ad48b666`. Keep the raw archive outside version control.

From the repository root in a Python 3.11 virtual environment, run

```sh
python -m pip install -r ml/requirements.txt
python ml/train.py
npm test
npm run build
npm run offline
```

Training replaces the generated JSON files in public and regenerates the local parity oracle. Commit updated exports together after checking class counts, screenshots and tests. Record the input digest when changing archives. The comparison oracle and ZIP stay local. Floating-point last digits may vary across platforms.
