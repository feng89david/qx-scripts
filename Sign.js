// 中山工会抓 Sign(重写脚本, 请求头版)
// 匹配: ^https://zhgh\.zszgh\.com/api/member-mall/mall/goods/page
// 用法: 在 QX [rewrite_local] 加下面这条, 再把 zhgh.zszgh.com 加进 [mitm] hostname
//   ^https://zhgh\.zszgh\.com/api/member-mall/mall/goods/page url script-request-header zsgh-中山工会抓Sign.js
// 打开中山工会小程序进一次积分商城, 真实请求的 sign 会自动存到 $prefs(zsgh_goods_sign)
// 为什么要抓: 2026-12-04 HAR 实测, goods/page 真实请求带的 sign 是算出来的 32 位 hex,
// 空 sign 只在 body 为 {} 的接口(查余额 summary)上能用; 查库存脚本读到存过的 sign 才会带上
// HAR 实测: 空 body 的两个不同接口、不同 timestamp 用的是同一个 sign, 说明 sign 跟时间戳无关,
// 只跟 body 有关 —— 同一个 body 抓一次就能一直用, Token 换了才可能失效(Token 到 2026-12-11 08:01)
const url = $request.url;
if (url.indexOf('/api/member-mall/mall/goods/page') !== -1) {
  try {
    const headers = $request.headers || {};
    let sign = '';
    for (const k in headers) {
      if (String(k).toLowerCase() === 'sign') { sign = headers[k]; break; }
    }
    const body = $request.body || '';
    if (sign) {
      const old = $prefs.valueForKey('zsgh_goods_sign');
      $prefs.setValueForKey(sign, 'zsgh_goods_sign');
      $prefs.setValueForKey(body, 'zsgh_goods_sign_body');
      if (old !== sign) {
        $notify('中山工会', 'Sign 已保存', '查库存脚本下次会带上这个 sign');
      }
    }
  } catch (e) {}
}
$done({});
