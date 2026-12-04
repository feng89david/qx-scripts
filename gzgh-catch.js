// 广州工会抓 Token 合并版 - Quantumult X 版
// 一个脚本抓两种 Token, 按请求地址分流:
//   memberInfoByTicket -> App-Auth + Cookie (活动页存 gzgh_tokenid, 商城版存 gzgh_tokenid_mall)
//   wx-login -> 微信登录 access_token + dept_id (做任务用, 存 gzgh_access_token / gzgh_deptid)
// 两个 key 各存各的, 互不覆盖, 之前两个脚本的逻辑原样保留。
//
// rewrite 两条都要开, 都指向这一个文件:
//   ^https://zh\.gzgh\.org\.cn/szqy/appnew/ticket/sz/memberInfoByTicket url script-response-body gzgh-catch.js
//   ^https://zh\.gzgh\.org\.cn/szgh/appnew/v2/wx-login url script-response-body gzgh-catch.js
// [mitm]
// hostname = zh.gzgh.org.cn
// 前提: QX 的重写开关和 MITM 都要开, QX 的根证书要在 iOS 设置里装好并信任。

// ---- 抓 App-Auth + Cookie (memberInfoByTicket 返回) ----
function catchAppAuth(body) {
  var obj = JSON.parse(body);
  var orgDomain = "";
  try { orgDomain = $request.headers["Org-Domain"] || $request.headers["org-domain"] || ""; } catch (e0) {}

  var referer = "";
  try { referer = $request.headers["Referer"] || $request.headers["referer"] || ""; } catch (e1) {}

  // 分分兑活动页: 抢券用的金标准, 存 gzgh_tokenid
  var isActivity = (orgDomain === "trade.grgbanking.com" && referer.indexOf("/szqy/h5qy/app/index.html") !== -1);
  // 商城/积分页: 查余额能用, 存 gzgh_tokenid_mall, 不覆盖 gzgh_tokenid
  var isMall = (orgDomain === "zh.gzgh.org.cn" && referer.indexOf("/szqy/sgmall/index.html") !== -1);

  if (!isActivity && !isMall) {
    console.log("gzgh: 这次不是活动页/商城的调用(Org-Domain " + orgDomain + ", Referer " + referer + "), 不保存、不弹通知。");
    return;
  }

  var tokenKey = isActivity ? "gzgh_tokenid" : "gzgh_tokenid_mall";
  var tag = isActivity ? "活动页" : "商城版";
  var savedAuth = false;
  var savedCookie = false;
  if (obj.success && obj.data && obj.data.access_token) {
    var appAuth = obj.data.access_token;
    $prefs.setValueForKey(appAuth, tokenKey);
    // 顺便记下抓取时间, 能算出这个 Token 抓了多久
    $prefs.setValueForKey(String(Date.now()), tokenKey + "_time");
    savedAuth = true;
    console.log("gzgh App-Auth 已保存到 " + tokenKey + "（" + tag + "), 长度 " + appAuth.length);
  } else {
    console.log("穗工惠: 这次返回里没有 access_token, 没保存。");
  }
  // 顺便把请求里的 Cookie (SESSION) 也存下来, 结算接口要带它
  try {
    var cookie = ($request.headers["Cookie"] || $request.headers["cookie"] || "").trim();
    if (!cookie) {
      // 请求里没带 Cookie 就从响应 Set-Cookie 里取 SESSION
      var setCookie = $response.headers["Set-Cookie"] || $response.headers["set-cookie"] || "";
      if (setCookie && typeof setCookie !== "string") setCookie = setCookie.join("; ");
      var m = /(?:^|,)\s*SESSION=([^;,\s]+)/.exec(setCookie || "");
      if (m) cookie = "SESSION=" + m[1];
    }
    if (cookie) {
      $prefs.setValueForKey(cookie, "suihui_cookie");
      savedCookie = true;
      console.log("gzgh Cookie 已保存, 长度 " + cookie.length);
    } else {
      console.log("gzgh Cookie 为空, 没保存。");
    }
  } catch (e2) {
    console.log("gzgh Cookie 没抓到: " + e2.message);
  }
  // 按实际抓到的情况通知, 不把 Token 的值写进通知里
  if (savedAuth && savedCookie) {
    if (isActivity) {
      $notify("穗工惠", "App-Auth 和 Cookie 已保存", "已存到 QX 本地, 兑换脚本可以直接用了。");
    } else {
      $notify("穗工惠", "App-Auth 和 Cookie 已保存（商城版）", "查积分可以用；周三抢券前再进一次分分兑活动页抓一次。");
    }
  } else if (savedAuth) {
    $notify("穗工惠", "只抓到 App-Auth, Cookie 没抓到", "兑换可能报 500, 检查 QX 日志。");
  } else {
    $notify("穗工惠", "都没抓到", "这次返回里没有 access_token。");
  }
}

// ---- 抓微信登录 Token (wx-login 返回) ----
// 只保存非空的值, 空的不覆盖之前存好的; 不碰 gzgh_tokenid。
function catchWxLogin(body) {
  var obj = JSON.parse(body);
  if (obj && obj.success && obj.data && obj.data.loginInfoList && obj.data.loginInfoList.length > 0) {
    var item = obj.data.loginInfoList[0];
    var saved = [];
    if (item.access_token) {
      $prefs.setValueForKey(item.access_token, "gzgh_access_token");
      $prefs.setValueForKey(String(Date.now()), "gzgh_token_time");
      saved.push("access_token");
    }
    if (item.userInfo && item.userInfo.dept_id) {
      $prefs.setValueForKey(item.userInfo.dept_id, "gzgh_deptid");
      saved.push("dept_id");
    }
    if (saved.length > 0) {
      // 每天只弹一次通知: 第一次抓到 token 时弹, 同一天内再抓到就不弹了
      var now = new Date();
      var today = now.getFullYear() + "-" + (now.getMonth() + 1) + "-" + now.getDate();
      var lastNotify = "";
      try { lastNotify = $prefs.valueForKey("gzgh_token_notify_date") || ""; } catch (e) {}
      if (lastNotify !== today) {
        $prefs.setValueForKey(today, "gzgh_token_notify_date");
        console.log("gzgh 微信登录: 已保存 " + saved.join("、") + ", 今天第一次, 弹通知");
        $notify("广州工会", "Token 已保存", "做任务的 Token 已保存, 可以做任务了。");
      } else {
        console.log("gzgh 微信登录: 已保存 " + saved.join("、") + ", 今天已经提示过了, 不再弹");
      }
    } else {
      console.log("gzgh 微信登录: 返回里没有可用的 token, 不保存");
    }
  } else {
    console.log("gzgh 微信登录: 这次登录没返回 token, 不保存");
  }
}

// ---- 按请求地址分流, 只调一次 $done ----
try {
  var url = $request.url || "";
  var respBody = $response.body;
  if (url.indexOf("memberInfoByTicket") !== -1) {
    catchAppAuth(respBody);
  } else if (url.indexOf("wx-login") !== -1) {
    catchWxLogin(respBody);
  } else {
    console.log("gzgh: 未知请求, 不处理: " + url);
  }
  $done({ body: respBody });
} catch (err) {
  console.log("gzgh 合并抓取异常: " + err.message);
  $done({ body: $response.body });
}
