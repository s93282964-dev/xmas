/* 动物塑测试 · 界面逻辑 */
(function () {
  'use strict';

  var app = document.getElementById('app');
  var answers = new Array(VQUESTIONS.length).fill(-1);
  var cursor = 0;
  var finalResult = null;

  /* 固定种子打乱题目顺序 */
  var order = VQUESTIONS.map(function (_, i) { return i; });
  (function (a) {
    var s = QSEED;
    function rnd() { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
  })(order);

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function scrollTop() { window.scrollTo(0, 0); }

  /* ---------------- 首页 ---------------- */
  function renderIntro() {
    app.innerHTML = '';
    var box = el('div', 'fade');
    box.appendChild(el('div', 'res-en', 'ANIMAL PERSONA'));
    var h = el('header');
    h.innerHTML = '<h1>动物塑测试</h1><div class="sub">80 道题 · 10 个维度 · 48 种动物塑</div>';
    box.appendChild(h);

    var intro = el('div', 'intro', ''
      + '<p><b>怎么测：</b>每题一句描述，选最接近你自己的程度。没有对错，按第一反应选。</p>'
      + '<p><b>怎么算：</b>你的答案会折成 10 个维度上的位置，再和 48 种动物塑的画像做对比，距离最近的就是你。</p>'
      + '<p><em>本测试为自编娱乐向工具，未做信效度检验。当作一个认识自己的话题看，不用当结论。</em></p>');
    box.appendChild(intro);

    var btn = el('button', 'btn', '开始测试');
    btn.onclick = function () { cursor = 0; renderQuiz(); };
    box.appendChild(btn);
    app.appendChild(box);
  }

  /* ---------------- 答题 ---------------- */
  function renderQuiz() {
    app.innerHTML = '';

    var bar = el('div', 'bar');
    var t = el('div', 't');
    t.innerHTML = '<span>' + (cursor + 1) + ' / ' + VQUESTIONS.length + '</span><span>' + Math.round(cursor / VQUESTIONS.length * 100) + '%</span>';
    bar.appendChild(t);
    var k = el('div', 'k');
    var i = el('i');
    i.style.width = (cursor / VQUESTIONS.length * 100) + '%';
    k.appendChild(i);
    bar.appendChild(k);
    app.appendChild(bar);

    var qi = order[cursor];
    var q = VQUESTIONS[qi];
    var box = el('div', 'fade');
    box.appendChild(el('div', 'qn', 'QUESTION ' + (cursor + 1)));
    box.appendChild(el('div', 'q', q.q));

    var opts = el('div', 'opts');
    AOPTIONS.forEach(function (label, idx) {
      var b = el('button', 'opt' + (answers[qi] === idx ? ' sel' : ''),
        '<span>' + label + '</span><span class="kk">' + 'ABCDE'[idx] + '</span>');
      b.onclick = function () {
        answers[qi] = idx;
        if (cursor < VQUESTIONS.length - 1) { cursor++; renderQuiz(); scrollTop(); }
        else finish();
      };
      opts.appendChild(b);
    });
    box.appendChild(opts);

    var nav = el('div', 'nav');
    var back = el('button', 'btn ghost', '上一题');
    back.disabled = cursor === 0;
    back.style.opacity = cursor === 0 ? '.3' : '1';
    back.style.flex = '1';
    back.onclick = function () { if (cursor > 0) { cursor--; renderQuiz(); scrollTop(); } };
    nav.appendChild(back);

    if (cursor === VQUESTIONS.length - 1) {
      var done = el('button', 'btn', '看结果');
      done.style.flex = '1';
      done.onclick = finish;
      nav.appendChild(done);
    } else {
      var skip = el('button', 'btn ghost', '下一题');
      skip.style.flex = '1';
      skip.onclick = function () { cursor++; renderQuiz(); scrollTop(); };
      nav.appendChild(skip);
    }
    box.appendChild(nav);
    app.appendChild(box);
  }

  function finish() {
    finalResult = result(answers);
    renderResult();
    scrollTop();
  }

  /* ---------------- 结果 ---------------- */
  function renderResult() {
    app.innerHTML = '';
    var r = finalResult;
    var main = r.top[0];
    var a = main.a;
    var color = { main: '#B5654F', beast: '#6B5B4A', cute: '#C0713D', cool: '#4E6E8C' }[a.c] || '#4E6E8C';

    var box = el('div', 'fade');
    box.appendChild(el('div', 'res-en', '你的动物塑'));
    var nm = el('div', 'res-name', a.name);
    nm.style.color = color;
    box.appendChild(nm);
    box.appendChild(el('div', 'res-sim', (r.tie ? '最接近 · 与前几名非常接近 · ' : '') + Math.round(main.sim) + '% 匹配'));

    /* 主卡片 */
    var hero = el('div', 'hero-card');
    var ico = el('div', 'ico');
    ico.innerHTML = '<svg viewBox="0 0 64 64" stroke="' + color + '">' + (ICONS[a.id] || '') + '</svg>';
    var say = el('div', 'say', '<b>' + a.short + '</b><br>' + a.traits);
    hero.appendChild(ico); hero.appendChild(say);
    box.appendChild(hero);

    /* 反差 */
    var flip = el('div', 'card');
    flip.appendChild(el('h3', null, '反差'));
    flip.appendChild(el('p', null, a.flip));
    box.appendChild(flip);

    /* 相处 */
    var fit = el('div', 'card');
    fit.appendChild(el('h3', null, '相处'));
    fit.appendChild(el('p', null, a.fit));
    box.appendChild(fit);

    /* 也接近的 */
    var near = el('div', 'card');
    near.appendChild(el('h3', null, '也很接近'));
    r.top.slice(1, 5).forEach(function (t) {
      var row = el('div', 'near');
      var mini = el('div', 'mini');
      mini.innerHTML = '<svg viewBox="0 0 64 64" stroke="' + ({ main: '#B5654F', beast: '#6B5B4A', cute: '#C0713D', cool: '#4E6E8C' }[t.a.c] || '#4E6E8C') + '">' + (ICONS[t.a.id] || '') + '</svg>';
      var n = el('div', 'nm', t.a.name + '<span>' + t.a.short + '</span>');
      var p = el('div', 'pct', Math.round(t.sim) + '%');
      row.appendChild(mini); row.appendChild(nm); row.appendChild(p);
      near.appendChild(row);
    });
    box.appendChild(near);

    /* 十个维度 */
    var dims = el('div', 'card dims');
    dims.appendChild(el('h3', null, '你的十个维度'));
    VORDER.forEach(function (k) {
      var v = Math.round(r.pct[k]);
      var d = el('div', 'dim');
      d.innerHTML = '<div class="l"><b>' + VDIM[k].name + '</b><span>' + v + '%</span></div>'
        + '<div class="tr"><i style="width:0%;background:' + color + '"></i></div>';
      dims.appendChild(d);
      setTimeout(function () { d.querySelector('i').style.width = v + '%'; }, 60);
    });
    box.appendChild(dims);

    var again = el('button', 'btn ghost', '重新测一次');
    again.style.marginTop = '20px';
    again.onclick = function () {
      answers = new Array(VQUESTIONS.length).fill(-1);
      cursor = 0;
      renderIntro();
      scrollTop();
    };
    box.appendChild(again);

    box.appendChild(el('footer', null,
      '结果由你的作答与 48 种动物塑的画像距离计算得出<br>'
      + '本测试为自编娱乐向工具，未做信效度检验，仅供自我参照'));
    app.appendChild(box);
  }

  /* 未答完就点结果时，补问确认 */
  window.addEventListener('beforeunload', function (e) {
    if (!finalResult && answers.some(function (x) { return x >= 0; })) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  renderIntro();
})();
