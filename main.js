(() => {
  'use strict';

  const C = window.OMIKUJI_CONFIG;

  // 動作確認用: ?demo=slow（15秒で起動した扱い）/ ?demo=timeout（起動せず10秒であきらめる）
  // demo のときは Render にリクエストを送らず、移動もしない
  const demo = new URLSearchParams(location.search).get('demo');
  const giveUpMs = demo === 'timeout' ? 10000 : C.giveUpMs;

  const MESSAGES = [
    [0, 'おみくじ筒を振っています…'],
    [8000, '神さまをお呼びしています…'],
    [20000, '筆と墨を用意しています…'],
    [35000, '今日の言葉を選んでいます…'],
    [50000, 'もうすぐです…'],
    [75000, 'いつもより時間がかかっています…'],
  ];

  const $ = (id) => document.getElementById(id);
  const stage = document.querySelector('.stage');
  const message = $('message');
  const progress = $('progress');
  const bar = $('progress-bar');
  const retry = $('retry');
  const stickNo = $('stick-no');

  let run = 0;            // 「もう一度試す」で増やす。古い確認の結果を無視するため
  let startedAt = 0;
  let checkTimer = null;
  let giveUpTimer = null;
  let progressTimer = null;
  let succeeded = false;

  function toKanji(n) {
    const d = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
    if (n === 100) return '百';
    const tens = Math.floor(n / 10);
    const ones = n % 10;
    return (tens === 0 ? '' : tens === 1 ? '十' : d[tens] + '十') + d[ones];
  }

  function setMessage(text) {
    if (message.textContent === text) return;
    message.classList.add('is-changing');
    setTimeout(() => {
      message.textContent = text;
      message.classList.remove('is-changing');
    }, 300);
  }

  function setProgress(percent) {
    const p = Math.round(percent);
    bar.style.width = p + '%';
    progress.setAttribute('aria-valuenow', String(p));
  }

  // 起動にかかるおおよその時間で約9割に達し、その後は 99% に向かってゆっくり伸びる
  function tickProgress() {
    const elapsed = Date.now() - startedAt;
    setProgress(99 * (1 - Math.exp(-elapsed / (C.expectedStartupMs / 2.3))));
    const current = MESSAGES.filter(([at]) => elapsed >= at).pop();
    setMessage(current[1]);
  }

  function clearTimers() {
    clearTimeout(checkTimer);
    clearTimeout(giveUpTimer);
    clearInterval(progressTimer);
  }

  function scheduleCheck(myRun) {
    checkTimer = setTimeout(() => check(myRun), C.checkIntervalMs);
  }

  // 画像として読めたら起動済み。Render の読み込み画面やエラー画面は HTML なので onerror になる
  function check(myRun) {
    if (myRun !== run || succeeded) return;

    if (demo) {
      const up = demo === 'slow' && Date.now() - startedAt >= 15000;
      up ? succeed(myRun) : scheduleCheck(myRun);
      return;
    }

    const img = new Image();
    img.onload = () => succeed(myRun);
    img.onerror = () => {
      if (myRun === run && stage.dataset.state === 'waiting') scheduleCheck(myRun);
    };
    img.src = C.renderUrl + C.pingPath + '?t=' + Date.now(); // ?t= でキャッシュを避ける
  }

  function succeed(myRun) {
    // あきらめた後に応答が返ってきた場合も、起動したのなら移動してよい
    if (myRun !== run || succeeded) return;
    succeeded = true;

    const wait = Math.max(0, C.minShowMs - (Date.now() - startedAt));
    setTimeout(() => {
      clearTimers();
      stage.dataset.state = 'ready';
      retry.hidden = true;
      setProgress(100);
      setMessage('準備が整いました');

      setTimeout(() => {
        if (demo) {
          setMessage('（demo）ここで移動します');
          return;
        }
        location.assign(C.renderUrl + C.targetPath);
      }, C.redirectDelayMs);
    }, wait);
  }

  function giveUp() {
    if (succeeded) return;
    clearTimers();
    stage.dataset.state = 'timeout';
    setMessage('準備が整いませんでした');
    retry.hidden = false;
    $('retry-button').focus();
  }

  function start() {
    run += 1;
    succeeded = false;
    clearTimers();
    startedAt = Date.now();

    stage.dataset.state = 'waiting';
    retry.hidden = true;
    stickNo.textContent = '第' + toKanji(1 + Math.floor(Math.random() * 100)) + '番';
    setProgress(0);
    tickProgress();

    progressTimer = setInterval(tickProgress, 500);
    giveUpTimer = setTimeout(giveUp, giveUpMs);
    check(run); // 1回目のリクエストが Render を起こすきっかけになる
  }

  $('retry-button').addEventListener('click', start);

  // 移動先から「戻る」で戻ってきたとき（ページがキャッシュから復元されたとき）は、最初からやり直す
  window.addEventListener('pageshow', (e) => { if (e.persisted) start(); });

  if (demo) {
    const badge = $('demo-badge');
    badge.textContent = 'demo=' + demo + '（Render には接続しません）';
    badge.hidden = false;
  }

  start();
})();
