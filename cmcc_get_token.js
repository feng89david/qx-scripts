let respHeader = $response.headers;
let r_token = respHeader["r-token"] || respHeader["R-token"];
if(r_token){
    $prefs.setValueForKey(r_token,"cmcc_rtoken");
    console.log("✅捕获移动APP r-token："+r_token);
}
$done({});
