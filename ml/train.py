"""Fit deterministic forests, evaluate independent simulated runs and export browser inference."""
import json
from pathlib import Path

import numpy as np
from sklearn.ensemble import IsolationForest, RandomForestClassifier
from sklearn.metrics import precision_score, recall_score

ROOT = Path(__file__).resolve().parent
WINDOW = 10
HORIZON = 5


def simulate(seed):
    rng = np.random.default_rng(seed)
    length = 65
    minute = np.arange(length)
    center = rng.integers(30, 50)
    mode = rng.choice(["quiet", "transient", "gradual", "sudden"])
    duration = rng.integers(5, 16)
    pressure = np.clip((minute - center + duration) / duration, 0, 1)
    if mode == "transient":
        pressure *= np.exp(-np.maximum(minute - center, 0) / 3)
    if mode in ("quiet", "sudden"):
        pressure *= 0
    latency = np.maximum(10, rng.uniform(85, 300) + rng.normal(0, 20, length)
                         + rng.uniform(120, 450) * pressure)
    errors = np.clip(rng.normal(.2, .18, length) + rng.uniform(1, 6) * pressure, 0, 100)
    outage = center if mode in ("gradual", "sudden") else None
    # The run ends at outage onset. A label requires a fully observable outcome.
    end = outage if outage is not None else length - HORIZON
    records = []
    for t in range(WINDOW - 1, end):
        start = t + 1 - WINDOW
        lat, err = latency[start:t+1], errors[start:t+1]
        features = [lat[-1], err[-1], lat.mean(), err.mean(),
                    lat[-3:].mean() - lat[:3].mean(), err[-3:].mean() - err[:3].mean()]
        records.append((t, features, outage is not None and outage-t <= HORIZON,
                        pressure[t] >= .4, mode == "quiet"))
    return outage, records


def export_tree(tree, isolation):
    """Nested [feature, threshold, left, right]; scalar leaves hold scores/paths."""
    def visit(node, depth):
        left = tree.children_left[node]
        if left < 0:
            if isolation:
                n = tree.n_node_samples[node]
                return depth + average_path(n)
            counts = tree.value[node, 0]
            return float(counts[1] / counts.sum())
        return [int(tree.feature[node]), float(tree.threshold[node]),
                visit(left, depth+1), visit(tree.children_right[node], depth+1)]
    return visit(0, 0)


def average_path(n):
    if n <= 2:
        return float(max(n-1, 0))
    return float(2*(np.log(n-1) + np.euler_gamma) - 2*(n-1)/n)


def evaluate(runs, forest, detector):
    truth, detected = [], []
    summaries = {}
    for method in ("randomForest", "latencyBaseline"):
        events = hits = false_alarms = 0
        leads = []
        for onset, records in runs:
            x = np.array([r[1] for r in records])
            alarms = forest.predict_proba(x)[:,1] >= .6 if method == "randomForest" else x[:,0] >= 400
            events += onset is not None
            # One alert per uninterrupted episode. A warning is timely if it starts
            # within the five-minute horizon before onset.
            starts = [records[i][0] for i, active in enumerate(alarms)
                      if active and (i == 0 or not alarms[i-1])]
            timely = [onset-t for t in starts if onset is not None and 0 < onset-t <= HORIZON]
            if timely:
                hits += 1
                leads.append(max(timely))
            false_alarms += len(starts)-len(timely)
        summaries[method] = dict(outages=int(events), warned=hits, falseAlertEpisodes=false_alarms,
                                 medianLeadMinutes=float(np.median(leads)) if leads else None)
    for _, records in runs:
        truth.extend(r[3] for r in records)
        detected.extend(detector.predict([r[1] for r in records]) == -1)
    summaries["isolationForest"] = dict(precision=round(float(precision_score(truth, detected)),3),
                                         recall=round(float(recall_score(truth, detected)),3))
    return summaries


def main():
    train = [r for seed in range(160) for r in simulate(seed)[1]]
    x = np.array([r[1] for r in train])
    forest = RandomForestClassifier(n_estimators=40, max_depth=6, min_samples_leaf=8,
                                    class_weight="balanced", random_state=17)
    forest.fit(x, [r[2] for r in train])
    detector = IsolationForest(n_estimators=40, max_samples=128, contamination=.03, random_state=17)
    detector.fit(x[[r[4] for r in train]])
    models = dict(classifier=[export_tree(t.tree_, False) for t in forest.estimators_],
                  detector=[export_tree(t.tree_, True) for t in detector.estimators_],
                  normalizer=average_path(detector.max_samples_), anomalyThreshold=-detector.offset_)
    (ROOT/"forests.js").write_text("const fittedForests = "+json.dumps(models,separators=(",",":"))+";\n")
    results = evaluate([simulate(seed) for seed in range(160,220)], forest, detector)
    (ROOT/"evaluation.json").write_text(json.dumps(results, indent=2)+"\n")
    # Cross-language inference fixtures include only independent test observations.
    holdout = [r for seed in range(160,165) for r in simulate(seed)[1]][::8]
    hx = np.array([r[1] for r in holdout])
    expected = [dict(features=row.tolist(), risk=float(risk), anomaly=float(anomaly))
                for row,risk,anomaly in zip(hx,forest.predict_proba(hx)[:,1],-detector.score_samples(hx))]
    (ROOT/"parity.json").write_text(json.dumps(expected, indent=2)+"\n")
    print(json.dumps(results,indent=2))


if __name__ == "__main__":
    main()
