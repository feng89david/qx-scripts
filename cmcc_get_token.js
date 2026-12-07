// 调试版：每次运行都弹窗，用来定位“没有通知”的原因，测完换回正常版。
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
    $notify("中国移动", "脚本已运行", r_token === old ? "r-token 没变" : "r-token 已更新");
    console.log("✅调试：r-token=" + r_token);
} else {
    $notify("中国移动", "脚本已运行", "没抓到 r-token");
    console.log("调试：响应头里没有 r-token");
}
$done({});
