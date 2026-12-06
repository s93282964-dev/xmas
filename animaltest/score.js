/* 计分与匹配
 * 1. 每题 0~4 分，反向题取 4-x
 * 2. 每维度 8 题，原始分归一到 0~100
 * 3. 与 48 种动物的画像做加权距离，距离越近越像
 * 4. 输出前 5 名及相似度百分比
 */

function vScore(answers) {
  var sum = {}, n = {};
  VORDER.forEach(function (k) { sum[k] = 0; n[k] = 0; });
  for (var i = 0; i < VQUESTIONS.length; i++) {
    var q = VQUESTIONS[i];
    var a = answers[i] == null || answers[i] < 0 ? 2 : answers[i];
    sum[q.d] += q.rev ? 4 - a : a;
    n[q.d] += 1;
  }
  var pct = {};
  VORDER.forEach(function (k) { pct[k] = n[k] ? (sum[k] / (n[k] * 4)) * 100 : 50; });
  return pct;
}

/* 维度权重：区分度高的维度给更高权重 */
var VWEIGHT = {
  soc: 1.0, close: 1.1, open: 1.0, dom: 1.15, guard: 0.95, care: 1.0,
  pace: 1.0, cool: 1.0, alert: 1.0, fringe: 1.0,
};

function matchAnimals(pct) {
  var wsum = 0;
  VORDER.forEach(function (k) { wsum += VWEIGHT[k]; });

  var scored = ANIMALS.map(function (a) {
    var v = VECTOR[a.id];
    if (!v) return null;
    var d = 0, maxd = 0;
    for (var i = 0; i < VORDER.length; i++) {
      var k = VORDER[i];
      var diff = pct[k] - v[i];
      d += diff * diff * VWEIGHT[k];
      maxd += 100 * 100 * VWEIGHT[k];
    }
    var rmse = Math.sqrt(d / wsum);           // 0~100 之间的平均偏差
    var sim = Math.max(0, 100 - rmse * 1.75); // 映射成相似度
    return { a: a, rmse: rmse, sim: sim, vec: v };
  }).filter(Boolean);

  scored.sort(function (x, y) { return y.sim - x.sim; });
  return scored;
}

function result(answers) {
  var pct = vScore(answers);
  var ranked = matchAnimals(pct);
  var top = ranked.slice(0, 5);

  // 主结果与第二名差距太小 → 标记为并列
  var tie = top.length > 1 && (top[0].sim - top[1].sim) < 2.5;

  // 找出与画像差异最大的两个维度，用于结果页的"偏差说明"
  var devs = VORDER.map(function (k, i) {
    return { k: k, d: pct[k] - top[0].vec[i] };
  }).sort(function (x, y) { return Math.abs(y.d) - Math.abs(x.d); });

  return { pct: pct, ranked: ranked, top: top, tie: tie, devs: devs.slice(0, 2) };
}

if (typeof module !== 'undefined') {
  module.exports = { vScore: vScore, matchAnimals: matchAnimals, result: result };
}
