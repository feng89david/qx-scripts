/*
 * 转载来源：Todd-Zhangt 的 Gist
 * https://gist.github.com/Todd-Zhangt/a6ae064829d5e8ee823d52b10d34d373
 * 原作者：Copilot（见下方原注释）
 * 复刻日期：2026-12-07
 * 说明：脚本逻辑未改动，仅把 QX 配置里的脚本地址换成了本仓库地址。
 */

/*
@Name: 中国移动 自动签到领奖
@Author: Copilot

======= QX 配置 =======
[rewrite_local]
^https?:\/\/wx\.10086\.cn\/qwhdhub\/ url script-request-header https://raw.githubusercontent.com/feng89david/qx-scripts/main/chinamobile_signin.js

[task_local]
35 8 * * * https://raw.githubusercontent.com/feng89david/qx-scripts/main/chinamobile_signin.js, tag=中国移动签到, enabled=true

[MITM]
hostname = wx.10086.cn
========================
*/

const NAME = '中国移动签到';
const STORE_KEY = 'cmcc_cookie_v1';
const BASE = 'https://wx.10086.cn/qwhdhub/api/mark/mark31';
const REFERER = 'https://wx.10086.cn/qwhdhub/qwhdmark/1021122301' +
  '?channelId=P00000109876';
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ' +
  'AppleWebKit/605.1.15 (KHTML, like Gecko) ' +
  'Mobile/15E148/wkwebview leadeon/12.0.6/CMCCIT';

function getToday() {
  var d = new Date();
  var y = d.getFullYear();
  var m = ('0' + (d.getMonth() + 1)).slice(-2);
  var day = ('0' + d.getDate()).slice(-2);
  return '' + y + m + day;
}

function makeHeaders(cookie) {
  return {
    'Host': 'wx.10086.cn',
    'Accept': '*/*',
    'Content-Type': 'application/json;charset=UTF-8',
    'Origin': 'https://wx.10086.cn',
    'Referer': REFERER,
    'login-check': '1',
    'x-requested-with': 'XMLHttpRequest',
    'User-Agent': UA,
    'Cookie': cookie
  };
}

// ---- 模式1：rewrite 抓包时自动保存 Cookie ----
if (typeof $request !== 'undefined' && $request) {
  var hdrs = $request.headers || {};
  var ck = '';
  Object.keys(hdrs).forEach(function(k) {
    if (k.toLowerCase() === 'cookie') ck = hdrs[k];
  });
  if (ck && ck.indexOf('QWHD_SESSION_TOKEN') !== -1) {
    $prefs.setValueForKey(ck, STORE_KEY);
    $notify(NAME, 'Cookie 已保存', '下次任务运行将自动签到');
  }
  $done({});
}

// ---- 模式2：task 定时运行签到 ----
var cookie = $prefs.valueForKey(STORE_KEY) || '';
if (!cookie) {
  $notify(NAME, '请先抓包', '打开移动 App 进入签到页面触发一次请求');
  $done();
} else {
  var today = getToday();
  $task.fetch({
    url: BASE + '/domark',
    method: 'POST',
    headers: makeHeaders(cookie),
    body: JSON.stringify({ date: today })
  }).then(function(res) {
    var d = JSON.parse(res.body);
    if (!d.success && d.code !== 'SUCCESS') {
      $notify(NAME, '签到失败', d.msg || d.code || '');
      $done();
      return;
    }
    var awards = (d.data && d.data.taskAwardChance) || [];
    if (awards.length === 0) {
      $notify(NAME, '签到成功', d.msg || '已签到');
      $done();
      return;
    }
    var awardId = awards[0].id;
    return $task.fetch({
      url: BASE + '/taskAward/' + awardId,
      method: 'POST',
      headers: makeHeaders(cookie),
      body: '{}'
    });
  }).then(function(res) {
    if (!res) return;
    try {
      var r = JSON.parse(res.body);
      if (r.success) {
        var prize = (r.data && r.data.prizeName) || '奖励已领取';
        $notify(NAME, '签到+领奖成功', prize);
      } else {
        $notify(NAME, '签到成功，领奖失败', r.msg || '');
      }
    } catch(e) {
      $notify(NAME, '签到成功', '');
    }
    $done();
  }, function(err) {
    $notify(NAME, '网络错误', err.error || '');
    $done();
  });
}
