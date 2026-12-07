// 根据 2026-12-07 17:58 的 HAR 编写：
// 中国移动 APP 几乎每个接口的响应头都带 r-token（每次轮换），请求头带 x-token。
// 匹配 client.app.coc.10086.cn 的所有响应，抓到新的 r-token 就存到 cmcc_rtoken，
// 只有 token 变化时才弹窗，避免每次请求都通知刷屏。
let headers = $response.headers || {};
let r_token = "";
for (let k in headers) {
    if (k.toLowerCase() === "r-token") {
        r_token = headers[k];
        break;
    }
}
if (r_token) {
    let old = $prefs.valueForKey("cmcc_rtoken") || "";
    $prefs.setValueForKey(r_token, "cmcc_rtoken");
    if (r_token !== old) {
        $notify("中国移动", "r-token 已更新", "已保存到 cmcc_rtoken");
    }
    console.log("✅捕获移动APP r-token：" + r_token);
}
$done({});
