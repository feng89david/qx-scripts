// qdgao.logger.js — 记录 qdgaoshanyun 接口的请求/响应到 QX 日志并通知
// 配合 qdgao-rewrite.list 使用，只打印，不改写

const req = $request;
const resp = $response;

let log = [];
log.push("[qdgao] " + req.method + " " + req.url);
log.push("[qdgao] 请求头: " + JSON.stringify(req.headers));
if (req.body) {
  log.push("[qdgao] 请求体: " + req.body);
}
log.push("[qdgao] 响应状态: " + resp.status);
if (resp.body) {
  log.push("[qdgao] 响应体: " + resp.body);
}
console.log(log.join("\n"));

const path = req.url.replace(/^https?:\/\/[^/]+/, "");
$notify("qdgao 抓包", req.method + " " + path, "响应 " + resp.status + "：" + (resp.body || "").slice(0, 100));

$done({});
