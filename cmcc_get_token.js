// 根据 2026-12-07 17:58 的 HAR 编写：
// 中国移动 APP 几乎每个接口的响应头都带 r-token（每次轮换），请求头带 x-token。
// 匹配 client.app.coc.10086.cn 的所有响应，抓到新的 r-token 就存到 cmcc_rtoken。
// 不弹窗：token 每次响应都变，弹通知会刷屏，静默保存即可。
let headers = $response.headers || {};
let r_token = "";
for (let k in headers) {
    if (k.toLowerCase() === "r-token") {
        r_token = headers[k];
        break;
    }
}
if (r_token) {
    $prefs.setValueForKey(r_token, "cmcc_rtoken");
    console.log("✅捕获移动APP r-token：" + r_token);
}
$done({});
