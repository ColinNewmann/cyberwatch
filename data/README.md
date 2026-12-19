# Reproduce the data bundle

Sharafaldin, Lashkari & Ghorbani introduced [UNB CIC-IDS2017](https://www.unb.ca/cic/datasets/ids-2017.html) at ICISSP 2018. This experiment uses eight CSV files from the [Chethan H N mirror](https://www.kaggle.com/datasets/chethuhn/network-intrusion-dataset). The checksum below identifies the mirror archive used for training.

Place that archive at `data/cic.zip`. Its SHA-256 for this build was `51c868a526d3ad493ca0cdd6630d9cb608b6818c19a5bb883c017bf3ad48b666`. Keep the raw archive outside version control.

From the repository root in a Python 3.11 virtual environment, run

```sh
python -m pip install -r ml/requirements.txt
python ml/train.py
npm test
npm run build
npm run offline
```

Training updates the JSON exports in `public/` and writes Python reference predictions to `data/parity.json`. The parity test checks each class score with an absolute tolerance of 1e−10. Check class counts, screenshots and test results before committing the exports together. Record the input digest when changing archives. The reference predictions and ZIP stay local.
