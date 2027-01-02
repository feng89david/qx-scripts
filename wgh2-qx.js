// qx_run_records_hook_v1: 通知时把今日运行记录写进本机 qx_run_records（只记标题/副标题/正文/时间，不记请求头/Cookie；重写抓CK时不记）
(function(){try{if(typeof $notify!=="function"||$notify.__qxRunHook)return;var _origNotify=$notify;var _sid="wgh2-qx";var _wrapped=function(title,subtitle,body){try{if(typeof $request==="undefined"){var _now=new Date();var _pad=function(n){return (n<10?"0":"")+n;};var _date=_now.getFullYear()+"-"+_pad(_now.getMonth()+1)+"-"+_pad(_now.getDate());var _all={};try{_all=JSON.parse($prefs.valueForKey("qx_run_records")||"{}");}catch(e){_all={};}if(!_all||typeof _all!=="object")_all={};_all[_sid]={scriptId:_sid,date:_date,time:_now.toISOString(),title:String(title||""),subtitle:String(subtitle||""),body:String(body||"").slice(0,3000)};$prefs.setValueForKey(JSON.stringify(_all),"qx_run_records");}}catch(e){}return _origNotify(title,subtitle,body);};_wrapped.__qxRunHook=true;$notify=_wrapped;}catch(e){}})();
// 安徽皖工会抽奖「大事记抽奖」Quantumult X 版，双模式：重写抓 CK，定时每天12:01自动抽奖
// [mitm]
// hostname = wgh-gonghui.shangbanzugroup.com
// [rewrite_local]
// ^https://wgh-gonghui\.shangbanzugroup\.com/front/v1/ url script-request-header https://raw.githubusercontent.com/feng89david/qx-scripts/main/wgh-qx.js
// [task_local]
// 1 12 * * * https://raw.githubusercontent.com/feng89david/qx-scripts/main/wgh-qx.js, tag=安徽工会抽奖, enabled=true
var BASE="https://wgh-gonghui.shangbanzugroup.com/front/v1", LOTTERY_ID=114;
function log(s){console.log("[工会抽奖] "+s);}
function notify(t,b){log(t+" "+b);$notify("工会抽奖",t,b);}
function req(method,path,body,st){
  return new Promise(function(resolve){
    var opt={url:BASE+path,headers:{"content-type":"application/json","Authorization":st.auth,"User-Agent":st.ua||"","Referer":st.referer||""}};
    if(body!==undefined) opt.body=JSON.stringify(body);
    opt.method=method.toUpperCase();
    $task.fetch(opt).then(function(resp){
      var json=null;try{json=JSON.parse(resp.body||"");}catch(e){}
      resolve({status:resp.statusCode||resp.status||0,json:json});
    },function(err){resolve({status:0,json:null});});
  });
}
(async function(){
  if(typeof $request!=="undefined"&&$request){
    var hh=$request.headers||{}, auth=hh.Authorization||hh.authorization;
    if(auth&&auth.length>50){
      var old={};try{old=JSON.parse($prefs.valueForKey("wgh_data")||"{}");}catch(e){}
      var data={auth:auth,ua:hh["User-Agent"]||hh["user-agent"]||"",referer:hh.Referer||hh.referer||"",at:Date.now(),notifiedAt:old.notifiedAt||0};
      if(Date.now()-(old.notifiedAt||0)>3600000){data.notifiedAt=Date.now();
        $notify("工会抽奖","CK 已更新","每天12:01自动抽奖");}
      $prefs.setValueForKey(JSON.stringify(data),"wgh_data");
    }
    $done({});return;
  }
  var st=null;try{st=JSON.parse($prefs.valueForKey("wgh_data")||"null");}catch(e){}
  if(!st||!st.auth){notify("没抓到 CK","先打开工会抽奖活动页一次");$done();return;}
  var info=await req("get","/lottery/"+LOTTERY_ID,undefined,st);
  var d=info.json&&info.json.data;
  if(!d){notify("查询失败","HTTP "+info.status+" "+JSON.stringify(info.json).slice(0,120));$done();return;}
  var stats=d.frontDrawStats||{};
  log(d.title+" 可抽 "+(stats.remainingDailyDrawCount)+" 今日可中 "+(stats.remainingDailyAwardCount));
  (d.lotteryPrizes||[]).forEach(function(p){log(p.title+" 库存 "+p.stock);});
  if(stats.remainingTotalDrawCount===0){
    notify("活动总次数已用完","整个活动每人1次，已用完；继续每天12:01检查，规则改回再抽");$done();return;
  }
  if(!d.can_attend||stats.remainingDailyAwardCount===0&&stats.remainingDailyDrawCount===0){
    notify("今日已抽过","明天12点刷新后再抽");$done();return;
  }
  var r=await req("post","/lottery/draw",{lotteryId:LOTTERY_ID},st);
  var rd=r.json&&r.json.data;
  if(rd&&rd.msg) notify("抽奖结果",rd.msg);
  else notify("抽奖返回","HTTP "+r.status+" "+JSON.stringify(r.json).slice(0,150));
  $done();
})();
