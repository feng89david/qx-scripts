// 中山工会抓 Token + Sign 合并版 - Quantumult X 版
// 一个脚本抓两种东西, 按请求地址和类型分流:
//   loginByOpenId (响应体) -> Token, 存 zsgh_token, 有效期 7 天
//   goods/page (请求头) -> Sign, 存 zsgh_goods_sign, 给查库存脚本用
// 之前两个脚本的逻辑原样保留。
//
// rewrite 两条都要开, 都指向这一个文件:
//   ^https://zhgh\.zszgh\.com/api/base/weixinUser/loginByOpenId url script-response-body zsgh-catch.js
//   ^https://zhgh\.zszgh\.com/api/member-mall/mall/goods/page url script-request-header zsgh-catch.js
// [mitm]
// hostname = zhgh.zszgh.com

// ---- 抓 Token (loginByOpenId 响应体, token 在顶层) ----
function catchToken() {
  try {
    const body = JSON.parse($response.body);
    const token = body && body.token;
    if (token) {
      const old = $prefs.valueForKey('zsgh_token');
      $prefs.setValueForKey(token, 'zsgh_token');
      if (old !== token) {
        $notify('中山工会', 'Token 已保存', '有效期 7 天, 下次登录会自动更新');
      }
    }
  } catch (e) {}
}

// ---- 抓 Sign (goods/page 请求头, 32 位 hex) ----
// sign 跟时间戳无关只跟 body 有关, 同一个 body 抓一次就能一直用,
// Token 换了才可能失效(Token 到 2026-12-11 08:01)。
function catchSign() {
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

// ---- 按请求分流 ----
try {
  const url = $request.url || '';
  if (url.indexOf('loginByOpenId') !== -1 && typeof $response !== 'undefined' && $response.body) {
    catchToken();
  } else if (url.indexOf('/api/member-mall/mall/goods/page') !== -1) {
    catchSign();
  }
} catch (e) {}
$done({});
