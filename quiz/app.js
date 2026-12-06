/* 情感人设测评 · 主逻辑 */
(function () {
  'use strict';

  var app = document.getElementById('app');
  var answers = new Array(QUESTIONS.length).fill(-1);
  var cursor = 0;
  var screen = 'intro';   // intro | quiz | done
  var result = null;

  /* 打乱题目顺序：保留每题的维度信息，只重排展示顺序 */
  var order = QUESTIONS.map(function (_, i) { return i; });
  // 固定种子打乱，保证每次打开顺序一致（方便回访对比）
  (function shuffle(a) {
    var s = 20261205;
    function rnd() { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
  })(order);

  /* ---------------- 计分 ----------------
     每题：0~4 分，反向题取 4 - x
     维度原始分 = 该维度所有题得分之和 / 满分
     百分比 = raw / max * 100
     一致性：同一维度正反题平均分差异超过阈值视为不一致
  */
  function score() {
    var sum = {}, cnt = {}, pos = {}, rev = {};
    ORDER.forEach(function (k) { sum[k] = 0; cnt[k] = 0; pos[k] = []; rev[k] = []; });

    for (var i = 0; i < QUESTIONS.length; i++) {
      var q = QUESTIONS[i];
      var a = answers[i];
      if (a < 0) a = 2;                 // 漏答按“一半一半”
      var v = q.rev ? 4 - a : a;
      sum[q.d] += v;
      cnt[q.d] += 1;
      (q.rev ? rev : pos)[q.d].push(v);
    }

    var pct = {};
    ORDER.forEach(function (k) {
      pct[k] = cnt[k] ? Math.round(sum[k] / (cnt[k] * 4) * 100) : 50;
    });

    // 一致性：正反题均值差异大 → 作答前后矛盾
    var flags = [];
    ORDER.forEach(function (k) {
      if (!pos[k].length || !rev[k].length) return;
      var avgP = pos[k].reduce(function (x, y) { return x + y; }, 0) / pos[k].length;
      var avgR = rev[k].reduce(function (x, y) { return x + y; }, 0) / rev[k].length;
      if (Math.abs(avgP - avgR) >= 1.45) flags.push({ k: k, diff: Math.abs(avgP - avgR) });
    });
    flags.sort(function (x, y) { return y.diff - x.diff; });

    return { pct: pct, flags: flags };
  }

  /* 归档函数 classify 位于 data.js */

  /* ---------------- 渲染 ---------------- */
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function renderIntro() {
    app.innerHTML = '';
    var box = el('div', 'fade');
    box.appendChild(el('h1', null, '情感人设测评'));
    box.appendChild(el('div', 'lead', '48 道题，8 个维度。看清自己在关系里怎么思考、怎么反应。'));

    var meta = el('div', 'meta');
    meta.innerHTML = '· 大约需要 5–7 分钟，没有对错<br>'
      + '· 每题 5 档，请按第一反应作答<br>'
      + '· 结果用于自我参照，不代表心理诊断';
    box.appendChild(meta);

    var btn = el('button', 'btn', '开始测评');
    btn.onclick = function () { screen = 'quiz'; cursor = 0; renderQuiz(); };
    box.appendChild(btn);

    box.appendChild(el('div', 'foot',
      '本量表为自编娱乐性工具，题目与计分独立设计，未经信效度检验，不构成任何专业评估。'));

    app.appendChild(box);
  }

  function renderQuiz() {
    app.innerHTML = '';
    var qi = order[cursor];
    var q = QUESTIONS[qi];

    /* 进度条 */
    var bar = el('div', 'bar');
    var top = el('div', 'top');
    top.appendChild(el('span', null, '第 ' + (cursor + 1) + ' / ' + QUESTIONS.length + ' 题'));
    top.appendChild(el('span', null, Math.round((cursor / QUESTIONS.length) * 100) + '%'));
    bar.appendChild(top);
    var track = el('div', 'track');
    var fill = el('div', 'fill');
    fill.style.width = ((cursor / QUESTIONS.length) * 100) + '%';
    track.appendChild(fill);
    bar.appendChild(track);
    app.appendChild(bar);

    var box = el('div', 'fade');
    box.appendChild(el('div', 'qn', 'DIMENSION ' + (qi + 1)));
    box.appendChild(el('div', 'q', q.q));

    var opts = el('div', 'opts');
    OPTIONS.forEach(function (label, idx) {
      var b = el('button', 'opt' + (answers[qi] === idx ? ' sel' : ''),
        '<span>' + label + '</span><span class="k">' + 'ABCDE'[idx] + '</span>');
      b.onclick = function () {
        answers[qi] = idx;
        // 自动前进
        if (cursor < QUESTIONS.length - 1) {
          cursor++;
          renderQuiz();
        } else {
          finish();
        }
      };
      opts.appendChild(b);
    });
    box.appendChild(opts);

    var nav = el('div', 'nav');
    var back = el('button', 'btn ghost', '上一题');
    back.style.opacity = cursor === 0 ? '.35' : '1';
    back.disabled = cursor === 0;
    back.onclick = function () { if (cursor > 0) { cursor--; renderQuiz(); } };
    nav.appendChild(back);

    if (cursor === QUESTIONS.length - 1) {
      var done = el('button', 'btn', '看结果');
      done.onclick = finish;
      nav.appendChild(done);
    } else {
      var skip = el('button', 'btn ghost', '下一题');
      skip.onclick = function () { cursor++; renderQuiz(); };
      nav.appendChild(skip);
    }
    box.appendChild(nav);
    app.appendChild(box);
  }

  function finish() {
    result = score();
    screen = 'done';
    renderResult();
    window.scrollTo(0, 0);
  }

  function renderResult() {
    app.innerHTML = '';
    var pct = result.pct;
    var profile = classify(pct);

    var box = el('div', 'fade');
    box.appendChild(el('div', 'result-sub', '你的情感人设'));
    var title = el('div', 'result-title', profile.name);
    title.style.color = profile.color;
    box.appendChild(title);

    var main = el('div', 'card');
    main.appendChild(el('h3', null, '整体印象'));
    main.appendChild(el('p', null, profile.desc));
    box.appendChild(main);

    var tip = el('div', 'card tip');
    tip.appendChild(el('h3', null, '可以试着这样做'));
    tip.appendChild(el('p', null, profile.tip));
    box.appendChild(tip);

    /* 适配 / 不适配 */
    if (profile.fit) {
      var fitCard = el('div', 'card fit');
      fitCard.appendChild(el('h3', null, '最适配'));
      fitCard.appendChild(el('p', null, profile.fit.replace(/^最适合：/, '')));
      box.appendChild(fitCard);
    }
    if (profile.unfit) {
      var unCard = el('div', 'card unfit');
      unCard.appendChild(el('h3', null, '最不适配'));
      unCard.appendChild(el('p', null, profile.unfit.replace(/^最不适合：/, '')));
      box.appendChild(unCard);
    }

    /* 维度条形图 */
    var dims = el('div', 'dims');
    dims.appendChild(el('h3', null, '八个维度'));
    var sorted = ORDER.slice().sort(function (a, b) { return pct[b] - pct[a]; });
    sorted.forEach(function (k) {
      var d = DIMS[k];
      var v = pct[k];
      var row = el('div', 'dim');
      var line = el('div', 'l');
      line.appendChild(el('b', null, d.name));
      line.appendChild(el('span', null, v + '%'));
      row.appendChild(line);
      var t = el('div', 't');
      var i = el('i');
      i.style.background = d.color;
      i.style.width = '0%';
      t.appendChild(i);
      row.appendChild(t);
      dims.appendChild(row);
      setTimeout(function () { i.style.width = v + '%'; }, 40);
    });
    box.appendChild(dims);

    /* 最高 / 最低 */
    var hi = sorted[0], lo = sorted[sorted.length - 1];
    var detail = el('div', 'card');
    detail.appendChild(el('h3', null, '最突出的：' + DIMS[hi].name));
    detail.appendChild(el('p', null, DIMS[hi].high));
    box.appendChild(detail);

    var detail2 = el('div', 'card');
    detail2.appendChild(el('h3', null, '最不典型的：' + DIMS[lo].name));
    detail2.appendChild(el('p', null, DIMS[lo].low));
    box.appendChild(detail2);

    /* 一致性提示 */
    if (result.flags.length >= 3) {
      var w = el('div', 'warn');
      w.innerHTML = '作答里有 ' + result.flags.length + ' 处前后不太一致（涉及 '
        + result.flags.slice(0, 3).map(function (f) { return DIMS[f.k].name; }).join('、')
        + ' 等维度）。可能是题目理解有出入，也可能是你在这几方面本来就有矛盾。<br>'
        + '这种情况下，结果的参考价值会打折扣，建议当作一个话题而不是一个结论。';
      box.appendChild(w);
    } else if (result.flags.length > 0) {
      var w2 = el('div', 'warn');
      w2.innerHTML = '在 ' + DIMS[result.flags[0].k].name + ' 这个维度上，你的作答略有前后矛盾。'
        + '这很常见——人在同一件事上本来就可能不同时候不同答案。';
      box.appendChild(w2);
    }

    var again = el('button', 'btn', '重新测一次');
    again.style.marginTop = '22px';
    again.onclick = function () {
      answers.fill(-1);
      cursor = 0;
      screen = 'intro';
      renderIntro();
      window.scrollTo(0, 0);
    };
    box.appendChild(again);

    box.appendChild(el('div', 'foot',
      '本量表为自编娱乐性工具，未做信效度检验，结果只供自我参照，不能替代专业评估。'));
    app.appendChild(box);
  }

  renderIntro();
})();
