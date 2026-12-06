// 待ち画面の設定。Render の URL などはこのファイルだけに書く。
window.OMIKUJI_CONFIG = {
  // 起こしに行く Render のサービス
  renderUrl: 'https://cal-ics-generator.onrender.com',

  // 起動したら移動する先（renderUrl からのパス）
  targetPath: '/cal_ics_generator',

  // 起動確認に読み込む画像（renderUrl からのパス）。画像として読めたら起動済みとみなす
  pingPath: '/ping.png',

  // 起動を確かめる間隔
  checkIntervalMs: 3000,

  // 起動を待つ上限。超えたら確認をやめて「もう一度試す」を出す
  giveUpMs: 120000,

  // 起動にかかるおおよその時間（進み具合の表示に使う）
  expectedStartupMs: 60000,

  // すぐに起動済みとわかっても、演出をこの時間は見せる
  minShowMs: 1500,

  // 「準備ができました」を見せてから移動するまでの時間
  redirectDelayMs: 1400,
};
