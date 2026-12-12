// AES-256-ECB 纯 JS 实现（S盒程序生成，无外部依赖）
var AES = (function () {
  var sbox = [], invSbox = [], rcon = [0x01,0x02,0x04,0x08,0x10,0x20,0x40];
  function gfMul(a, b) {
    var r = 0;
    while (b) {
      if (b & 1) r ^= a;
      a = (a << 1) ^ ((a & 0x80) ? 0x11b : 0);
      b >>= 1;
    }
    return r & 0xff;
  }
  function gfInv(a) {
    if (a === 0) return 0;
    var r = 1, base = a, e = 254;
    while (e) {
      if (e & 1) r = gfMul(r, base);
      base = gfMul(base, base);
      e >>= 1;
    }
    return r;
  }
  for (var i = 0; i < 256; i++) {
    var inv = gfInv(i), s = inv;
    s ^= (inv << 1 | inv >> 7) & 0xff;
    s ^= (inv << 2 | inv >> 6) & 0xff;
    s ^= (inv << 3 | inv >> 5) & 0xff;
    s ^= (inv << 4 | inv >> 4) & 0xff;
    s ^= 0x63;
    sbox[i] = s & 0xff;
    invSbox[sbox[i]] = i;
  }
  function expandKey(key) {
    var Nk = key.length / 4, Nr = Nk + 6, w = key.slice();
    for (var i = Nk; i < 4 * (Nr + 1); i++) {
      var t = w.slice((i - 1) * 4, i * 4);
      if (i % Nk === 0) {
        t = [sbox[t[1]] ^ rcon[i / Nk - 1], sbox[t[2]], sbox[t[3]], sbox[t[0]]];
      } else if (Nk > 6 && i % Nk === 4) {
        t = [sbox[t[0]], sbox[t[1]], sbox[t[2]], sbox[t[3]]];
      }
      for (var j = 0; j < 4; j++) w.push(w[(i - Nk) * 4 + j] ^ t[j]);
    }
    return { w: w, Nr: Nr };
  }
  function addRoundKey(s, w, round) {
    for (var i = 0; i < 16; i++) s[i] ^= w[round * 16 + i];
  }
  function subBytes(s, box) { for (var i = 0; i < 16; i++) s[i] = box[s[i]]; }
  function shiftRows(s) {
    var t = s.slice();
    for (var r = 0; r < 4; r++)
      for (var c = 0; c < 4; c++)
        s[c * 4 + r] = t[((c + r) % 4) * 4 + r];
  }
  function invShiftRows(s) {
    var t = s.slice();
    for (var r = 0; r < 4; r++)
      for (var c = 0; c < 4; c++)
        s[c * 4 + r] = t[((c - r + 4) % 4) * 4 + r];
  }
  function mixColumns(s) {
    for (var c = 0; c < 4; c++) {
      var a = s.slice(c * 4, c * 4 + 4);
      s[c*4]   = gfMul(a[0],2) ^ gfMul(a[1],3) ^ a[2] ^ a[3];
      s[c*4+1] = a[0] ^ gfMul(a[1],2) ^ gfMul(a[2],3) ^ a[3];
      s[c*4+2] = a[0] ^ a[1] ^ gfMul(a[2],2) ^ gfMul(a[3],3);
      s[c*4+3] = gfMul(a[0],3) ^ a[1] ^ a[2] ^ gfMul(a[3],2);
    }
  }
  function invMixColumns(s) {
    for (var c = 0; c < 4; c++) {
      var a = s.slice(c * 4, c * 4 + 4);
      s[c*4]   = gfMul(a[0],14) ^ gfMul(a[1],11) ^ gfMul(a[2],13) ^ gfMul(a[3],9);
      s[c*4+1] = gfMul(a[0],9) ^ gfMul(a[1],14) ^ gfMul(a[2],11) ^ gfMul(a[3],13);
      s[c*4+2] = gfMul(a[0],13) ^ gfMul(a[1],9) ^ gfMul(a[2],14) ^ gfMul(a[3],11);
      s[c*4+3] = gfMul(a[0],11) ^ gfMul(a[1],13) ^ gfMul(a[2],9) ^ gfMul(a[3],14);
    }
  }
  function encryptBlock(block, ek) {
    var s = block.slice();
    addRoundKey(s, ek.w, 0);
    for (var round = 1; round < ek.Nr; round++) {
      subBytes(s, sbox); shiftRows(s); mixColumns(s); addRoundKey(s, ek.w, round);
    }
    subBytes(s, sbox); shiftRows(s); addRoundKey(s, ek.w, ek.Nr);
    return s;
  }
  function decryptBlock(block, ek) {
    var s = block.slice();
    addRoundKey(s, ek.w, ek.Nr);
    for (var round = ek.Nr - 1; round >= 1; round--) {
      invShiftRows(s); subBytes(s, invSbox); addRoundKey(s, ek.w, round); invMixColumns(s);
    }
    invShiftRows(s); subBytes(s, invSbox); addRoundKey(s, ek.w, 0);
    return s;
  }
  function strToBytes(str) {
    var utf8 = unescape(encodeURIComponent(str)), arr = [];
    for (var i = 0; i < utf8.length; i++) arr.push(utf8.charCodeAt(i));
    return arr;
  }
  function bytesToStr(arr) {
    var s = '';
    for (var i = 0; i < arr.length; i++) s += String.fromCharCode(arr[i]);
    return decodeURIComponent(escape(s));
  }
  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function bytesToB64(arr) {
    var out = '';
    for (var i = 0; i < arr.length; i += 3) {
      var a = arr[i], b = arr[i+1], c = arr[i+2];
      out += B64[a >> 2] + B64[((a & 3) << 4) | (b >> 4)];
      out += (b === undefined) ? '=' : B64[((b & 15) << 2) | (c >> 6)];
      out += (c === undefined) ? '=' : B64[c & 63];
    }
    return out;
  }
  function b64ToBytes(b64) {
    var rev = {}, arr = [];
    for (var i = 0; i < 64; i++) rev[B64[i]] = i;
    var clean = b64.replace(/=+$/, '');
    for (var j = 0; j < clean.length; j += 4) {
      var a = rev[clean[j]], b = rev[clean[j+1]], c = rev[clean[j+2]], d = rev[clean[j+3]];
      arr.push((a << 2) | (b >> 4));
      if (c !== undefined) arr.push(((b & 15) << 4) | (c >> 2));
      if (d !== undefined) arr.push(((c & 3) << 6) | d);
    }
    return arr;
  }
  function encryptECB(plainStr, keyStr) {
    var ek = expandKey(strToBytes(keyStr));
    var data = strToBytes(plainStr);
    var pad = 16 - (data.length % 16);
    for (var i = 0; i < pad; i++) data.push(pad);
    var out = [];
    for (var j = 0; j < data.length; j += 16)
      out = out.concat(encryptBlock(data.slice(j, j + 16), ek));
    return bytesToB64(out);
  }
  function decryptECB(b64, keyStr) {
    var ek = expandKey(strToBytes(keyStr));
    var data = b64ToBytes(b64), out = [];
    for (var j = 0; j < data.length; j += 16)
      out = out.concat(decryptBlock(data.slice(j, j + 16), ek));
    var pad = out[out.length - 1];
    if (pad > 0 && pad <= 16) out = out.slice(0, out.length - pad);
    return bytesToStr(out);
  }
  return { encryptECB: encryptECB, decryptECB: decryptECB };
})();

// ===== 西海岸工惠 工分面板（只读查询）=====
// 重写模式: 进小程序时自动抓 UnionId 存 $prefs
// 定时模式: 查工分余额/等级/今日任务并通知
// 用法: 订阅 qdgao-panel-rewrite.list 抓 UnionId;
//       定时任务加: 0 9 * * * <本脚本链接>, tag=西海岸工惠工分, enabled=true

var QDGAO_KEY = 'ShDSLRd3JqM1PqeszpvkTnDTe8iDHcac';
var QDGAO_BASE = 'https://www.qdgaoshanyun.com:9012/HM_PCClient/XhaGh/';
var LEVELS = [
  { lv: 0, start: 0, end: 10 },
  { lv: 1, start: 10, end: 500 },
  { lv: 2, start: 500, end: 1000 },
  { lv: 3, start: 1000, end: 5000 },
  { lv: 4, start: 5000, end: 10000 },
  { lv: 5, start: 10000, end: 9999999 }
];

function qdgaoEncrypt(param) {
  return JSON.stringify({ data: AES.encryptECB(JSON.stringify({ ticket: QDGAO_KEY, param: param }), QDGAO_KEY) });
}
function qdgaoDecrypt(body) {
  var obj = JSON.parse(body);
  if (typeof obj.data === 'string' && obj.data.length > 20) {
    return JSON.parse(AES.decryptECB(obj.data, QDGAO_KEY)).param;
  }
  return obj.data;
}
function qdgaoPost(path, param) {
  return $task.fetch({
    url: QDGAO_BASE + path,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: qdgaoEncrypt(param)
  }).then(function (resp) { return qdgaoDecrypt(resp.body); });
}

if (typeof $request !== 'undefined' && $request.body) {
  // 重写模式：抓 UnionId
  try {
    var reqObj = JSON.parse($request.body);
    if (reqObj.data) {
      var plain = JSON.parse(AES.decryptECB(reqObj.data, QDGAO_KEY));
      var uid = plain.param && plain.param.UnionId;
      if (uid && $prefs.valueForKey('qdgao_unionid') !== uid) {
        $prefs.setValueForKey(uid, 'qdgao_unionid');
        $notify('西海岸工惠', 'UnionId 已保存', '可以跑工分查询了');
      }
    }
  } catch (e) { console.log('[qdgao-panel] 抓取失败: ' + e); }
  $done({});
} else {
  // 定时模式：查余额/等级/任务
  var unionId = $prefs.valueForKey('qdgao_unionid');
  if (!unionId) {
    $notify('西海岸工惠', '还没抓到 UnionId', '先订阅重写并打开一次小程序');
    $done();
  } else {
    Promise.all([
      qdgaoPost('GetMemberInfo', { UnionId: unionId }),
      qdgaoPost('GetDoByPid', { UnionId: unionId })
    ]).then(function (res) {
      var info = res[0], tasks = res[1];
      var now = parseInt(info.NowNum, 10);
      var lv = LEVELS[0];
      for (var i = 0; i < LEVELS.length; i++) {
        if (now >= LEVELS[i].start) lv = LEVELS[i];
      }
      var next = LEVELS[lv.lv + 1];
      var lines = [];
      lines.push('工分 ' + now + '，等级 ' + lv.lv + ' 级（' + lv.start + '–' + (lv.end >= 9999999 ? '∞' : lv.end) + '）');
      if (next) lines.push('距 ' + next.lv + ' 级还差 ' + (next.start - now) + ' 工分');
      if (Array.isArray(tasks)) {
        var t = tasks.map(function (x) {
          return x.pointtype + ' ' + x.num + '/' + x.point;
        }).join('，');
        lines.push('今日任务：' + t);
      }
      $notify('西海岸工惠工分', '余额 ' + now + '，' + lv.lv + ' 级', lines.join('\n'));
      $done();
    }).catch(function (err) {
      $notify('西海岸工惠', '查询失败', String(err).slice(0, 100));
      $done();
    });
  }
}
