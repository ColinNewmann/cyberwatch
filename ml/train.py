"""Build the static research bundle from an offline MachineLearningCSV archive."""
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile

import numpy as np
import pandas as pd
from sklearn.decomposition import PCA
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import confusion_matrix, f1_score
from sklearn.preprocessing import StandardScaler

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public"
SEED = 75016
FIELDS = ["Destination Port", "Flow Duration", "Total Fwd Packets",
          "Total Backward Packets", "Total Length of Fwd Packets",
          "Total Length of Bwd Packets", "Fwd Packet Length Max",
          "Bwd Packet Length Max", "Flow IAT Mean", "Flow IAT Std",
          "Packet Length Mean", "Packet Length Std",
          "Init_Win_bytes_forward", "Init_Win_bytes_backward"]
LABELS = ["BENIGN", "DDoS", "DoS Hulk", "DoS GoldenEye", "DoS slowloris",
          "DoS Slowhttptest", "PortScan", "FTP-Patator", "SSH-Patator", "Bot"]
TARGET = [0, 1, 1, 1, 1, 1, 2, 3, 3, -1]


def save(name, obj):
    (OUT / name).write_text(json.dumps(obj, separators=(",", ":"), allow_nan=False),
                            encoding="utf8")


def read():
    archive = ROOT / "data" / "cic.zip"
    with archive.open("rb") as f:
        digest = hashlib.file_digest(f, "sha256").hexdigest()
    parts, raw, invalid = [], 0, 0
    rng = np.random.default_rng(SEED)
    with ZipFile(archive) as z:
        for name in sorted(z.namelist()):
            if not name.lower().endswith(".csv") or "__MACOSX" in name:
                continue
            print("Reading", name, flush=True)
            with z.open(name) as f:
                for df in pd.read_csv(f, encoding="latin1", skipinitialspace=True,
                                      usecols=FIELDS + ["Label"], chunksize=100000):
                    raw += len(df)
                    df["Label"] = df.Label.str.strip()
                    df = df[df.Label.isin(LABELS)].copy()
                    x = df[FIELDS].apply(pd.to_numeric, errors="coerce").astype("float32")
                    ok = np.isfinite(x).all(axis=1) & (x[FIELDS[:12]] >= 0).all(axis=1)
                    invalid += int((~ok).sum())
                    x = x.loc[ok].copy()
                    x["tag"] = df.loc[ok, "Label"].map(LABELS.index)
                    x["priority"] = rng.random(len(x))
                    parts.append(x)
    rows = pd.concat(parts, ignore_index=True)
    counts = [int((rows.tag == i).sum()) for i in range(len(LABELS))]
    # Random priority per row implements stratified sampling without replacement.
    data = pd.concat([g.nsmallest(60000 if i == 0 else 10000, "priority")
                      for i, g in rows.groupby("tag")], ignore_index=True)
    audit = dict(sha256=digest, raw=raw, excluded=raw-invalid-len(rows),
                 invalid=invalid, eligible=counts, sampled=len(data))
    return data, audit


def export_tree(est, columns):
    t = est.tree_
    return [[columns[f], float(t.threshold[i]), int(t.children_left[i]), int(t.children_right[i])]
            if f >= 0 else [-1, *t.value[i, 0].tolist()] for i, f in enumerate(t.feature)]


def metrics(y, p, tags):
    pred = p.argmax(axis=1)
    score = 1 - p[:, 0]
    sweep = []
    for threshold in range(101):
        alert = score >= threshold / 100
        sweep.append([int(sum(alert & (y != 0))), int(sum(alert & (y == 0)))])
    confidence = p.max(axis=1)
    bins = np.minimum(9, (confidence*10).astype(int))
    reliability = []
    for b in range(10):
        mask = bins == b
        if mask.any():
            reliability.append([int(mask.sum()), float(confidence[mask].mean()),
                                float((pred[mask] == y[mask]).mean())])
    return dict(cm=confusion_matrix(y, pred, labels=range(4)).tolist(),
                f1=float(f1_score(y, pred, average="macro")), sweep=sweep,
                reliability=reliability,
                brier=float(np.square(p-np.eye(4)[y]).sum(axis=1).mean()),
                variants=[np.bincount(pred[tags == j], minlength=4).tolist() for j in range(9)])


def main():
    data, audit = read()
    tags = data.tag.to_numpy()
    y = np.array(TARGET)[tags]
    x = data[FIELDS].to_numpy(dtype=np.float32)
    # Same exact float32 vector must always go to the same fold, irrespective of label.
    keys = pd.util.hash_pandas_object(data[FIELDS], index=False).to_numpy()
    fold = keys % 100
    train = (fold < 70) & (y >= 0)
    val = (fold >= 70) & (fold < 85) & (y >= 0)
    test = (fold >= 85) & (y >= 0)
    assert not set(keys[train]) & set(keys[test])
    audit["split"] = [int(m.sum()) for m in (train, val, test)]
    audit["supports"] = [np.bincount(tags[m], minlength=9).tolist() for m in (train, val, test)]
    print(audit, flush=True)
    rng = np.random.default_rng(SEED)
    ids = np.concatenate([rng.permutation(np.flatnonzero(test & (tags == j)))[:cap]
                          for j, cap in enumerate([1400, 180, 180, 130, 130, 130, 370, 170, 170])])
    rng.shuffle(ids)
    scaler = StandardScaler().fit(x[train])
    pca = PCA(n_components=2).fit(scaler.transform(x[train]))
    xy = pca.transform(scaler.transform(x[ids]))
    save("flows.json", [dict(x=x[i].tolist(), tag=int(tags[i]), pc=xy[k].round(5).tolist())
                        for k, i in enumerate(ids)])
    audit["pca"] = pca.explained_variance_ratio_.tolist()
    full = list(range(len(FIELDS)))
    runs = [("baseline", full, -1), ("no-port", full[1:], -1),
            ("port-only", [0], -1), ("no-window", full[:-2], -1)]
    runs += [("hold-" + str(j), full, j) for j in range(1, 6)]
    reports, parity = [], {}
    for name, cols, held in runs:
        print("Training", name, flush=True)
        use = train & (tags != held)
        model = RandomForestClassifier(n_estimators=36, max_depth=14, max_leaf_nodes=100,
                                       min_samples_leaf=3, n_jobs=3, random_state=SEED)
        model.fit(x[use][:, cols], y[use])
        assert model.classes_.tolist() == [0, 1, 2, 3]
        save(name+".json", [export_tree(e, cols) for e in model.estimators_])
        def score(m):
            return model.predict_proba(x[m][:, cols])
        p = score(ids)
        parity[name] = p.tolist()
        r = metrics(y[test], score(test), tags[test])
        tune = val & (tags != held)
        v = metrics(y[tune], score(tune), tags[tune])
        bot = score(tags == 9)
        reports.append(dict(name=name, columns=cols, held=held, n=int(use.sum()),
                            test=r, validation=v, bot=np.bincount(bot.argmax(1), minlength=4).tolist()))
        if name == "baseline":
            primary = model
    save("report.json", dict(audit=audit, fields=FIELDS, labels=LABELS,
                             target=TARGET, models=reports, seed=SEED))
    (ROOT/"data"/"parity.json").write_text(json.dumps(parity))
    print("TreeSHAP", flush=True)
    import shap
    exp = shap.TreeExplainer(primary, feature_perturbation="tree_path_dependent")
    sv = exp.shap_values(x[ids])
    base = exp.expected_value
    probs = np.array(parity["baseline"])
    assert np.allclose(base + sv.sum(axis=1), probs, atol=1e-6)
    save("explain.json", dict(base=base.tolist(),
                              values=[sv[i, :, j].round(7).tolist()
                                      for i, j in enumerate(probs.argmax(1))]))
    print("Done", flush=True)


if __name__ == "__main__":
    main()
