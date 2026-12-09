// Ten consecutive one-minute observations ending at the sample snapshot (14:25 UTC).
const sampleWindows = {
  payments: [[234,.12],[251,.24],[227,.19],[265,.41],[307,.67],[333,.91],[389,1.16],[447,1.63],[528,2.22],[612,2.84]],
  inventory: [[174,.11],[182,.08],[168,.09],[173,.07],[181,.11],[184,.12],[193,.14],[187,.09],[195,.12],[198,.1]],
  auth: [[128,.09],[119,.11],[125,.08],[131,.15],[121,.10],[130,.12],[133,.09],[124,.08],[122,.11],[124,.1]],
  users: [[149,.10],[145,.08],[155,.11],[150,.12],[143,.09],[141,.13],[152,.08],[150,.12],[147,.09],[146,.1]],
  search: [[245,.11],[229,.14],[241,.07],[232,.13],[246,.10],[237,.08],[231,.09],[243,.11],[239,.09],[235,.1]]
};

function windowFeatures(samples) {
  if (samples.length !== 10 || samples.some(row => row.length !== 2 || !row.every(Number.isFinite))) return null;
  const mean = (rows, column) => rows.reduce((sum,row)=>sum+row[column],0)/rows.length;
  return [...samples[9],mean(samples,0),mean(samples,1),
    mean(samples.slice(-3),0)-mean(samples.slice(0,3),0),
    mean(samples.slice(-3),1)-mean(samples.slice(0,3),1)];
}

function scoreForests(features) {
  // scikit-learn uses float32 feature values when traversing its fitted trees.
  const values = features.map(Math.fround);
  function leaf(node) {
    while (Array.isArray(node)) {
      const [feature, threshold, left, right] = node;
      node = values[feature] <= threshold ? left : right;
    }
    return node;
  }
  const meanLeaf = trees => trees.reduce((sum,tree)=>sum+leaf(tree),0)/trees.length;
  const anomaly = 2 ** (-meanLeaf(fittedForests.detector)/fittedForests.normalizer);
  return {risk:meanLeaf(fittedForests.classifier), anomaly, unusual:anomaly>fittedForests.anomalyThreshold};
}
