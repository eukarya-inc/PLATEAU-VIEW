var oe = typeof global < "u" ? global : typeof self < "u" ? self : typeof window < "u" ? window : {}, P = [], D = [], Xt = typeof Uint8Array < "u" ? Uint8Array : Array, Ve = !1;
function ct() {
  Ve = !0;
  for (var t = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", e = 0, r = t.length; e < r; ++e)
    P[e] = t[e], D[t.charCodeAt(e)] = e;
  D[45] = 62, D[95] = 63;
}
function Kt(t) {
  Ve || ct();
  var e, r, i, n, o, s, f = t.length;
  if (f % 4 > 0)
    throw new Error("Invalid string. Length must be a multiple of 4");
  o = t[f - 2] === "=" ? 2 : t[f - 1] === "=" ? 1 : 0, s = new Xt(f * 3 / 4 - o), i = o > 0 ? f - 4 : f;
  var l = 0;
  for (e = 0, r = 0; e < i; e += 4, r += 3)
    n = D[t.charCodeAt(e)] << 18 | D[t.charCodeAt(e + 1)] << 12 | D[t.charCodeAt(e + 2)] << 6 | D[t.charCodeAt(e + 3)], s[l++] = n >> 16 & 255, s[l++] = n >> 8 & 255, s[l++] = n & 255;
  return o === 2 ? (n = D[t.charCodeAt(e)] << 2 | D[t.charCodeAt(e + 1)] >> 4, s[l++] = n & 255) : o === 1 && (n = D[t.charCodeAt(e)] << 10 | D[t.charCodeAt(e + 1)] << 4 | D[t.charCodeAt(e + 2)] >> 2, s[l++] = n >> 8 & 255, s[l++] = n & 255), s;
}
function er(t) {
  return P[t >> 18 & 63] + P[t >> 12 & 63] + P[t >> 6 & 63] + P[t & 63];
}
function tr(t, e, r) {
  for (var i, n = [], o = e; o < r; o += 3)
    i = (t[o] << 16) + (t[o + 1] << 8) + t[o + 2], n.push(er(i));
  return n.join("");
}
function Ke(t) {
  Ve || ct();
  for (var e, r = t.length, i = r % 3, n = "", o = [], s = 16383, f = 0, l = r - i; f < l; f += s)
    o.push(tr(t, f, f + s > l ? l : f + s));
  return i === 1 ? (e = t[r - 1], n += P[e >> 2], n += P[e << 4 & 63], n += "==") : i === 2 && (e = (t[r - 2] << 8) + t[r - 1], n += P[e >> 10], n += P[e >> 4 & 63], n += P[e << 2 & 63], n += "="), o.push(n), o.join("");
}
function Ee(t, e, r, i, n) {
  var o, s, f = n * 8 - i - 1, l = (1 << f) - 1, u = l >> 1, h = -7, c = r ? n - 1 : 0, b = r ? -1 : 1, w = t[e + c];
  for (c += b, o = w & (1 << -h) - 1, w >>= -h, h += f; h > 0; o = o * 256 + t[e + c], c += b, h -= 8)
    ;
  for (s = o & (1 << -h) - 1, o >>= -h, h += i; h > 0; s = s * 256 + t[e + c], c += b, h -= 8)
    ;
  if (o === 0)
    o = 1 - u;
  else {
    if (o === l)
      return s ? NaN : (w ? -1 : 1) * (1 / 0);
    s = s + Math.pow(2, i), o = o - u;
  }
  return (w ? -1 : 1) * s * Math.pow(2, o - i);
}
function dt(t, e, r, i, n, o) {
  var s, f, l, u = o * 8 - n - 1, h = (1 << u) - 1, c = h >> 1, b = n === 23 ? Math.pow(2, -24) - Math.pow(2, -77) : 0, w = i ? 0 : o - 1, T = i ? 1 : -1, E = e < 0 || e === 0 && 1 / e < 0 ? 1 : 0;
  for (e = Math.abs(e), isNaN(e) || e === 1 / 0 ? (f = isNaN(e) ? 1 : 0, s = h) : (s = Math.floor(Math.log(e) / Math.LN2), e * (l = Math.pow(2, -s)) < 1 && (s--, l *= 2), s + c >= 1 ? e += b / l : e += b * Math.pow(2, 1 - c), e * l >= 2 && (s++, l /= 2), s + c >= h ? (f = 0, s = h) : s + c >= 1 ? (f = (e * l - 1) * Math.pow(2, n), s = s + c) : (f = e * Math.pow(2, c - 1) * Math.pow(2, n), s = 0)); n >= 8; t[r + w] = f & 255, w += T, f /= 256, n -= 8)
    ;
  for (s = s << n | f, u += n; u > 0; t[r + w] = s & 255, w += T, s /= 256, u -= 8)
    ;
  t[r + w - T] |= E * 128;
}
var rr = {}.toString, pt = Array.isArray || function(t) {
  return rr.call(t) == "[object Array]";
}, ir = 50;
a.TYPED_ARRAY_SUPPORT = oe.TYPED_ARRAY_SUPPORT !== void 0 ? oe.TYPED_ARRAY_SUPPORT : !0;
ye();
function ye() {
  return a.TYPED_ARRAY_SUPPORT ? 2147483647 : 1073741823;
}
function z(t, e) {
  if (ye() < e)
    throw new RangeError("Invalid typed array length");
  return a.TYPED_ARRAY_SUPPORT ? (t = new Uint8Array(e), t.__proto__ = a.prototype) : (t === null && (t = new a(e)), t.length = e), t;
}
function a(t, e, r) {
  if (!a.TYPED_ARRAY_SUPPORT && !(this instanceof a))
    return new a(t, e, r);
  if (typeof t == "number") {
    if (typeof e == "string")
      throw new Error(
        "If encoding is specified then the first argument must be a string"
      );
    return Je(this, t);
  }
  return mt(this, t, e, r);
}
a.poolSize = 8192;
a._augment = function(t) {
  return t.__proto__ = a.prototype, t;
};
function mt(t, e, r, i) {
  if (typeof e == "number")
    throw new TypeError('"value" argument must not be a number');
  return typeof ArrayBuffer < "u" && e instanceof ArrayBuffer ? sr(t, e, r, i) : typeof e == "string" ? or(t, e, r) : fr(t, e);
}
a.from = function(t, e, r) {
  return mt(null, t, e, r);
};
a.TYPED_ARRAY_SUPPORT && (a.prototype.__proto__ = Uint8Array.prototype, a.__proto__ = Uint8Array, typeof Symbol < "u" && Symbol.species && a[Symbol.species]);
function _t(t) {
  if (typeof t != "number")
    throw new TypeError('"size" argument must be a number');
  if (t < 0)
    throw new RangeError('"size" argument must not be negative');
}
function nr(t, e, r, i) {
  return _t(e), e <= 0 ? z(t, e) : r !== void 0 ? typeof i == "string" ? z(t, e).fill(r, i) : z(t, e).fill(r) : z(t, e);
}
a.alloc = function(t, e, r) {
  return nr(null, t, e, r);
};
function Je(t, e) {
  if (_t(e), t = z(t, e < 0 ? 0 : Ye(e) | 0), !a.TYPED_ARRAY_SUPPORT)
    for (var r = 0; r < e; ++r)
      t[r] = 0;
  return t;
}
a.allocUnsafe = function(t) {
  return Je(null, t);
};
a.allocUnsafeSlow = function(t) {
  return Je(null, t);
};
function or(t, e, r) {
  if ((typeof r != "string" || r === "") && (r = "utf8"), !a.isEncoding(r))
    throw new TypeError('"encoding" must be a valid string encoding');
  var i = gt(e, r) | 0;
  t = z(t, i);
  var n = t.write(e, r);
  return n !== i && (t = t.slice(0, n)), t;
}
function Pe(t, e) {
  var r = e.length < 0 ? 0 : Ye(e.length) | 0;
  t = z(t, r);
  for (var i = 0; i < r; i += 1)
    t[i] = e[i] & 255;
  return t;
}
function sr(t, e, r, i) {
  if (e.byteLength, r < 0 || e.byteLength < r)
    throw new RangeError("'offset' is out of bounds");
  if (e.byteLength < r + (i || 0))
    throw new RangeError("'length' is out of bounds");
  return r === void 0 && i === void 0 ? e = new Uint8Array(e) : i === void 0 ? e = new Uint8Array(e, r) : e = new Uint8Array(e, r, i), a.TYPED_ARRAY_SUPPORT ? (t = e, t.__proto__ = a.prototype) : t = Pe(t, e), t;
}
function fr(t, e) {
  if (j(e)) {
    var r = Ye(e.length) | 0;
    return t = z(t, r), t.length === 0 || e.copy(t, 0, 0, r), t;
  }
  if (e) {
    if (typeof ArrayBuffer < "u" && e.buffer instanceof ArrayBuffer || "length" in e)
      return typeof e.length != "number" || Rr(e.length) ? z(t, 0) : Pe(t, e);
    if (e.type === "Buffer" && pt(e.data))
      return Pe(t, e.data);
  }
  throw new TypeError("First argument must be a string, Buffer, ArrayBuffer, Array, or array-like object.");
}
function Ye(t) {
  if (t >= ye())
    throw new RangeError("Attempt to allocate Buffer larger than maximum size: 0x" + ye().toString(16) + " bytes");
  return t | 0;
}
a.isBuffer = A;
function j(t) {
  return !!(t != null && t._isBuffer);
}
a.compare = function(e, r) {
  if (!j(e) || !j(r))
    throw new TypeError("Arguments must be Buffers");
  if (e === r) return 0;
  for (var i = e.length, n = r.length, o = 0, s = Math.min(i, n); o < s; ++o)
    if (e[o] !== r[o]) {
      i = e[o], n = r[o];
      break;
    }
  return i < n ? -1 : n < i ? 1 : 0;
};
a.isEncoding = function(e) {
  switch (String(e).toLowerCase()) {
    case "hex":
    case "utf8":
    case "utf-8":
    case "ascii":
    case "latin1":
    case "binary":
    case "base64":
    case "ucs2":
    case "ucs-2":
    case "utf16le":
    case "utf-16le":
      return !0;
    default:
      return !1;
  }
};
a.concat = function(e, r) {
  if (!pt(e))
    throw new TypeError('"list" argument must be an Array of Buffers');
  if (e.length === 0)
    return a.alloc(0);
  var i;
  if (r === void 0)
    for (r = 0, i = 0; i < e.length; ++i)
      r += e[i].length;
  var n = a.allocUnsafe(r), o = 0;
  for (i = 0; i < e.length; ++i) {
    var s = e[i];
    if (!j(s))
      throw new TypeError('"list" argument must be an Array of Buffers');
    s.copy(n, o), o += s.length;
  }
  return n;
};
function gt(t, e) {
  if (j(t))
    return t.length;
  if (typeof ArrayBuffer < "u" && typeof ArrayBuffer.isView == "function" && (ArrayBuffer.isView(t) || t instanceof ArrayBuffer))
    return t.byteLength;
  typeof t != "string" && (t = "" + t);
  var r = t.length;
  if (r === 0) return 0;
  for (var i = !1; ; )
    switch (e) {
      case "ascii":
      case "latin1":
      case "binary":
        return r;
      case "utf8":
      case "utf-8":
      case void 0:
        return be(t).length;
      case "ucs2":
      case "ucs-2":
      case "utf16le":
      case "utf-16le":
        return r * 2;
      case "hex":
        return r >>> 1;
      case "base64":
        return St(t).length;
      default:
        if (i) return be(t).length;
        e = ("" + e).toLowerCase(), i = !0;
    }
}
a.byteLength = gt;
function ar(t, e, r) {
  var i = !1;
  if ((e === void 0 || e < 0) && (e = 0), e > this.length || ((r === void 0 || r > this.length) && (r = this.length), r <= 0) || (r >>>= 0, e >>>= 0, r <= e))
    return "";
  for (t || (t = "utf8"); ; )
    switch (t) {
      case "hex":
        return wr(this, e, r);
      case "utf8":
      case "utf-8":
        return bt(this, e, r);
      case "ascii":
        return _r(this, e, r);
      case "latin1":
      case "binary":
        return gr(this, e, r);
      case "base64":
        return pr(this, e, r);
      case "ucs2":
      case "ucs-2":
      case "utf16le":
      case "utf-16le":
        return yr(this, e, r);
      default:
        if (i) throw new TypeError("Unknown encoding: " + t);
        t = (t + "").toLowerCase(), i = !0;
    }
}
a.prototype._isBuffer = !0;
function ee(t, e, r) {
  var i = t[e];
  t[e] = t[r], t[r] = i;
}
a.prototype.swap16 = function() {
  var e = this.length;
  if (e % 2 !== 0)
    throw new RangeError("Buffer size must be a multiple of 16-bits");
  for (var r = 0; r < e; r += 2)
    ee(this, r, r + 1);
  return this;
};
a.prototype.swap32 = function() {
  var e = this.length;
  if (e % 4 !== 0)
    throw new RangeError("Buffer size must be a multiple of 32-bits");
  for (var r = 0; r < e; r += 4)
    ee(this, r, r + 3), ee(this, r + 1, r + 2);
  return this;
};
a.prototype.swap64 = function() {
  var e = this.length;
  if (e % 8 !== 0)
    throw new RangeError("Buffer size must be a multiple of 64-bits");
  for (var r = 0; r < e; r += 8)
    ee(this, r, r + 7), ee(this, r + 1, r + 6), ee(this, r + 2, r + 5), ee(this, r + 3, r + 4);
  return this;
};
a.prototype.toString = function() {
  var e = this.length | 0;
  return e === 0 ? "" : arguments.length === 0 ? bt(this, 0, e) : ar.apply(this, arguments);
};
a.prototype.equals = function(e) {
  if (!j(e)) throw new TypeError("Argument must be a Buffer");
  return this === e ? !0 : a.compare(this, e) === 0;
};
a.prototype.inspect = function() {
  var e = "", r = ir;
  return this.length > 0 && (e = this.toString("hex", 0, r).match(/.{2}/g).join(" "), this.length > r && (e += " ... ")), "<Buffer " + e + ">";
};
a.prototype.compare = function(e, r, i, n, o) {
  if (!j(e))
    throw new TypeError("Argument must be a Buffer");
  if (r === void 0 && (r = 0), i === void 0 && (i = e ? e.length : 0), n === void 0 && (n = 0), o === void 0 && (o = this.length), r < 0 || i > e.length || n < 0 || o > this.length)
    throw new RangeError("out of range index");
  if (n >= o && r >= i)
    return 0;
  if (n >= o)
    return -1;
  if (r >= i)
    return 1;
  if (r >>>= 0, i >>>= 0, n >>>= 0, o >>>= 0, this === e) return 0;
  for (var s = o - n, f = i - r, l = Math.min(s, f), u = this.slice(n, o), h = e.slice(r, i), c = 0; c < l; ++c)
    if (u[c] !== h[c]) {
      s = u[c], f = h[c];
      break;
    }
  return s < f ? -1 : f < s ? 1 : 0;
};
function wt(t, e, r, i, n) {
  if (t.length === 0) return -1;
  if (typeof r == "string" ? (i = r, r = 0) : r > 2147483647 ? r = 2147483647 : r < -2147483648 && (r = -2147483648), r = +r, isNaN(r) && (r = n ? 0 : t.length - 1), r < 0 && (r = t.length + r), r >= t.length) {
    if (n) return -1;
    r = t.length - 1;
  } else if (r < 0)
    if (n) r = 0;
    else return -1;
  if (typeof e == "string" && (e = a.from(e, i)), j(e))
    return e.length === 0 ? -1 : et(t, e, r, i, n);
  if (typeof e == "number")
    return e = e & 255, a.TYPED_ARRAY_SUPPORT && typeof Uint8Array.prototype.indexOf == "function" ? n ? Uint8Array.prototype.indexOf.call(t, e, r) : Uint8Array.prototype.lastIndexOf.call(t, e, r) : et(t, [e], r, i, n);
  throw new TypeError("val must be string, number or Buffer");
}
function et(t, e, r, i, n) {
  var o = 1, s = t.length, f = e.length;
  if (i !== void 0 && (i = String(i).toLowerCase(), i === "ucs2" || i === "ucs-2" || i === "utf16le" || i === "utf-16le")) {
    if (t.length < 2 || e.length < 2)
      return -1;
    o = 2, s /= 2, f /= 2, r /= 2;
  }
  function l(w, T) {
    return o === 1 ? w[T] : w.readUInt16BE(T * o);
  }
  var u;
  if (n) {
    var h = -1;
    for (u = r; u < s; u++)
      if (l(t, u) === l(e, h === -1 ? 0 : u - h)) {
        if (h === -1 && (h = u), u - h + 1 === f) return h * o;
      } else
        h !== -1 && (u -= u - h), h = -1;
  } else
    for (r + f > s && (r = s - f), u = r; u >= 0; u--) {
      for (var c = !0, b = 0; b < f; b++)
        if (l(t, u + b) !== l(e, b)) {
          c = !1;
          break;
        }
      if (c) return u;
    }
  return -1;
}
a.prototype.includes = function(e, r, i) {
  return this.indexOf(e, r, i) !== -1;
};
a.prototype.indexOf = function(e, r, i) {
  return wt(this, e, r, i, !0);
};
a.prototype.lastIndexOf = function(e, r, i) {
  return wt(this, e, r, i, !1);
};
function lr(t, e, r, i) {
  r = Number(r) || 0;
  var n = t.length - r;
  i ? (i = Number(i), i > n && (i = n)) : i = n;
  var o = e.length;
  if (o % 2 !== 0) throw new TypeError("Invalid hex string");
  i > o / 2 && (i = o / 2);
  for (var s = 0; s < i; ++s) {
    var f = parseInt(e.substr(s * 2, 2), 16);
    if (isNaN(f)) return s;
    t[r + s] = f;
  }
  return s;
}
function ur(t, e, r, i) {
  return Re(be(e, t.length - r), t, r, i);
}
function yt(t, e, r, i) {
  return Re(Sr(e), t, r, i);
}
function hr(t, e, r, i) {
  return yt(t, e, r, i);
}
function cr(t, e, r, i) {
  return Re(St(e), t, r, i);
}
function dr(t, e, r, i) {
  return Re(Ir(e, t.length - r), t, r, i);
}
a.prototype.write = function(e, r, i, n) {
  if (r === void 0)
    n = "utf8", i = this.length, r = 0;
  else if (i === void 0 && typeof r == "string")
    n = r, i = this.length, r = 0;
  else if (isFinite(r))
    r = r | 0, isFinite(i) ? (i = i | 0, n === void 0 && (n = "utf8")) : (n = i, i = void 0);
  else
    throw new Error(
      "Buffer.write(string, encoding, offset[, length]) is no longer supported"
    );
  var o = this.length - r;
  if ((i === void 0 || i > o) && (i = o), e.length > 0 && (i < 0 || r < 0) || r > this.length)
    throw new RangeError("Attempt to write outside buffer bounds");
  n || (n = "utf8");
  for (var s = !1; ; )
    switch (n) {
      case "hex":
        return lr(this, e, r, i);
      case "utf8":
      case "utf-8":
        return ur(this, e, r, i);
      case "ascii":
        return yt(this, e, r, i);
      case "latin1":
      case "binary":
        return hr(this, e, r, i);
      case "base64":
        return cr(this, e, r, i);
      case "ucs2":
      case "ucs-2":
      case "utf16le":
      case "utf-16le":
        return dr(this, e, r, i);
      default:
        if (s) throw new TypeError("Unknown encoding: " + n);
        n = ("" + n).toLowerCase(), s = !0;
    }
};
a.prototype.toJSON = function() {
  return {
    type: "Buffer",
    data: Array.prototype.slice.call(this._arr || this, 0)
  };
};
function pr(t, e, r) {
  return e === 0 && r === t.length ? Ke(t) : Ke(t.slice(e, r));
}
function bt(t, e, r) {
  r = Math.min(t.length, r);
  for (var i = [], n = e; n < r; ) {
    var o = t[n], s = null, f = o > 239 ? 4 : o > 223 ? 3 : o > 191 ? 2 : 1;
    if (n + f <= r) {
      var l, u, h, c;
      switch (f) {
        case 1:
          o < 128 && (s = o);
          break;
        case 2:
          l = t[n + 1], (l & 192) === 128 && (c = (o & 31) << 6 | l & 63, c > 127 && (s = c));
          break;
        case 3:
          l = t[n + 1], u = t[n + 2], (l & 192) === 128 && (u & 192) === 128 && (c = (o & 15) << 12 | (l & 63) << 6 | u & 63, c > 2047 && (c < 55296 || c > 57343) && (s = c));
          break;
        case 4:
          l = t[n + 1], u = t[n + 2], h = t[n + 3], (l & 192) === 128 && (u & 192) === 128 && (h & 192) === 128 && (c = (o & 15) << 18 | (l & 63) << 12 | (u & 63) << 6 | h & 63, c > 65535 && c < 1114112 && (s = c));
      }
    }
    s === null ? (s = 65533, f = 1) : s > 65535 && (s -= 65536, i.push(s >>> 10 & 1023 | 55296), s = 56320 | s & 1023), i.push(s), n += f;
  }
  return mr(i);
}
var tt = 4096;
function mr(t) {
  var e = t.length;
  if (e <= tt)
    return String.fromCharCode.apply(String, t);
  for (var r = "", i = 0; i < e; )
    r += String.fromCharCode.apply(
      String,
      t.slice(i, i += tt)
    );
  return r;
}
function _r(t, e, r) {
  var i = "";
  r = Math.min(t.length, r);
  for (var n = e; n < r; ++n)
    i += String.fromCharCode(t[n] & 127);
  return i;
}
function gr(t, e, r) {
  var i = "";
  r = Math.min(t.length, r);
  for (var n = e; n < r; ++n)
    i += String.fromCharCode(t[n]);
  return i;
}
function wr(t, e, r) {
  var i = t.length;
  (!e || e < 0) && (e = 0), (!r || r < 0 || r > i) && (r = i);
  for (var n = "", o = e; o < r; ++o)
    n += Er(t[o]);
  return n;
}
function yr(t, e, r) {
  for (var i = t.slice(e, r), n = "", o = 0; o < i.length; o += 2)
    n += String.fromCharCode(i[o] + i[o + 1] * 256);
  return n;
}
a.prototype.slice = function(e, r) {
  var i = this.length;
  e = ~~e, r = r === void 0 ? i : ~~r, e < 0 ? (e += i, e < 0 && (e = 0)) : e > i && (e = i), r < 0 ? (r += i, r < 0 && (r = 0)) : r > i && (r = i), r < e && (r = e);
  var n;
  if (a.TYPED_ARRAY_SUPPORT)
    n = this.subarray(e, r), n.__proto__ = a.prototype;
  else {
    var o = r - e;
    n = new a(o, void 0);
    for (var s = 0; s < o; ++s)
      n[s] = this[s + e];
  }
  return n;
};
function O(t, e, r) {
  if (t % 1 !== 0 || t < 0) throw new RangeError("offset is not uint");
  if (t + e > r) throw new RangeError("Trying to access beyond buffer length");
}
a.prototype.readUIntLE = function(e, r, i) {
  e = e | 0, r = r | 0, i || O(e, r, this.length);
  for (var n = this[e], o = 1, s = 0; ++s < r && (o *= 256); )
    n += this[e + s] * o;
  return n;
};
a.prototype.readUIntBE = function(e, r, i) {
  e = e | 0, r = r | 0, i || O(e, r, this.length);
  for (var n = this[e + --r], o = 1; r > 0 && (o *= 256); )
    n += this[e + --r] * o;
  return n;
};
a.prototype.readUInt8 = function(e, r) {
  return r || O(e, 1, this.length), this[e];
};
a.prototype.readUInt16LE = function(e, r) {
  return r || O(e, 2, this.length), this[e] | this[e + 1] << 8;
};
a.prototype.readUInt16BE = function(e, r) {
  return r || O(e, 2, this.length), this[e] << 8 | this[e + 1];
};
a.prototype.readUInt32LE = function(e, r) {
  return r || O(e, 4, this.length), (this[e] | this[e + 1] << 8 | this[e + 2] << 16) + this[e + 3] * 16777216;
};
a.prototype.readUInt32BE = function(e, r) {
  return r || O(e, 4, this.length), this[e] * 16777216 + (this[e + 1] << 16 | this[e + 2] << 8 | this[e + 3]);
};
a.prototype.readIntLE = function(e, r, i) {
  e = e | 0, r = r | 0, i || O(e, r, this.length);
  for (var n = this[e], o = 1, s = 0; ++s < r && (o *= 256); )
    n += this[e + s] * o;
  return o *= 128, n >= o && (n -= Math.pow(2, 8 * r)), n;
};
a.prototype.readIntBE = function(e, r, i) {
  e = e | 0, r = r | 0, i || O(e, r, this.length);
  for (var n = r, o = 1, s = this[e + --n]; n > 0 && (o *= 256); )
    s += this[e + --n] * o;
  return o *= 128, s >= o && (s -= Math.pow(2, 8 * r)), s;
};
a.prototype.readInt8 = function(e, r) {
  return r || O(e, 1, this.length), this[e] & 128 ? (255 - this[e] + 1) * -1 : this[e];
};
a.prototype.readInt16LE = function(e, r) {
  r || O(e, 2, this.length);
  var i = this[e] | this[e + 1] << 8;
  return i & 32768 ? i | 4294901760 : i;
};
a.prototype.readInt16BE = function(e, r) {
  r || O(e, 2, this.length);
  var i = this[e + 1] | this[e] << 8;
  return i & 32768 ? i | 4294901760 : i;
};
a.prototype.readInt32LE = function(e, r) {
  return r || O(e, 4, this.length), this[e] | this[e + 1] << 8 | this[e + 2] << 16 | this[e + 3] << 24;
};
a.prototype.readInt32BE = function(e, r) {
  return r || O(e, 4, this.length), this[e] << 24 | this[e + 1] << 16 | this[e + 2] << 8 | this[e + 3];
};
a.prototype.readFloatLE = function(e, r) {
  return r || O(e, 4, this.length), Ee(this, e, !0, 23, 4);
};
a.prototype.readFloatBE = function(e, r) {
  return r || O(e, 4, this.length), Ee(this, e, !1, 23, 4);
};
a.prototype.readDoubleLE = function(e, r) {
  return r || O(e, 8, this.length), Ee(this, e, !0, 52, 8);
};
a.prototype.readDoubleBE = function(e, r) {
  return r || O(e, 8, this.length), Ee(this, e, !1, 52, 8);
};
function L(t, e, r, i, n, o) {
  if (!j(t)) throw new TypeError('"buffer" argument must be a Buffer instance');
  if (e > n || e < o) throw new RangeError('"value" argument is out of bounds');
  if (r + i > t.length) throw new RangeError("Index out of range");
}
a.prototype.writeUIntLE = function(e, r, i, n) {
  if (e = +e, r = r | 0, i = i | 0, !n) {
    var o = Math.pow(2, 8 * i) - 1;
    L(this, e, r, i, o, 0);
  }
  var s = 1, f = 0;
  for (this[r] = e & 255; ++f < i && (s *= 256); )
    this[r + f] = e / s & 255;
  return r + i;
};
a.prototype.writeUIntBE = function(e, r, i, n) {
  if (e = +e, r = r | 0, i = i | 0, !n) {
    var o = Math.pow(2, 8 * i) - 1;
    L(this, e, r, i, o, 0);
  }
  var s = i - 1, f = 1;
  for (this[r + s] = e & 255; --s >= 0 && (f *= 256); )
    this[r + s] = e / f & 255;
  return r + i;
};
a.prototype.writeUInt8 = function(e, r, i) {
  return e = +e, r = r | 0, i || L(this, e, r, 1, 255, 0), a.TYPED_ARRAY_SUPPORT || (e = Math.floor(e)), this[r] = e & 255, r + 1;
};
function Se(t, e, r, i) {
  e < 0 && (e = 65535 + e + 1);
  for (var n = 0, o = Math.min(t.length - r, 2); n < o; ++n)
    t[r + n] = (e & 255 << 8 * (i ? n : 1 - n)) >>> (i ? n : 1 - n) * 8;
}
a.prototype.writeUInt16LE = function(e, r, i) {
  return e = +e, r = r | 0, i || L(this, e, r, 2, 65535, 0), a.TYPED_ARRAY_SUPPORT ? (this[r] = e & 255, this[r + 1] = e >>> 8) : Se(this, e, r, !0), r + 2;
};
a.prototype.writeUInt16BE = function(e, r, i) {
  return e = +e, r = r | 0, i || L(this, e, r, 2, 65535, 0), a.TYPED_ARRAY_SUPPORT ? (this[r] = e >>> 8, this[r + 1] = e & 255) : Se(this, e, r, !1), r + 2;
};
function Ie(t, e, r, i) {
  e < 0 && (e = 4294967295 + e + 1);
  for (var n = 0, o = Math.min(t.length - r, 4); n < o; ++n)
    t[r + n] = e >>> (i ? n : 3 - n) * 8 & 255;
}
a.prototype.writeUInt32LE = function(e, r, i) {
  return e = +e, r = r | 0, i || L(this, e, r, 4, 4294967295, 0), a.TYPED_ARRAY_SUPPORT ? (this[r + 3] = e >>> 24, this[r + 2] = e >>> 16, this[r + 1] = e >>> 8, this[r] = e & 255) : Ie(this, e, r, !0), r + 4;
};
a.prototype.writeUInt32BE = function(e, r, i) {
  return e = +e, r = r | 0, i || L(this, e, r, 4, 4294967295, 0), a.TYPED_ARRAY_SUPPORT ? (this[r] = e >>> 24, this[r + 1] = e >>> 16, this[r + 2] = e >>> 8, this[r + 3] = e & 255) : Ie(this, e, r, !1), r + 4;
};
a.prototype.writeIntLE = function(e, r, i, n) {
  if (e = +e, r = r | 0, !n) {
    var o = Math.pow(2, 8 * i - 1);
    L(this, e, r, i, o - 1, -o);
  }
  var s = 0, f = 1, l = 0;
  for (this[r] = e & 255; ++s < i && (f *= 256); )
    e < 0 && l === 0 && this[r + s - 1] !== 0 && (l = 1), this[r + s] = (e / f >> 0) - l & 255;
  return r + i;
};
a.prototype.writeIntBE = function(e, r, i, n) {
  if (e = +e, r = r | 0, !n) {
    var o = Math.pow(2, 8 * i - 1);
    L(this, e, r, i, o - 1, -o);
  }
  var s = i - 1, f = 1, l = 0;
  for (this[r + s] = e & 255; --s >= 0 && (f *= 256); )
    e < 0 && l === 0 && this[r + s + 1] !== 0 && (l = 1), this[r + s] = (e / f >> 0) - l & 255;
  return r + i;
};
a.prototype.writeInt8 = function(e, r, i) {
  return e = +e, r = r | 0, i || L(this, e, r, 1, 127, -128), a.TYPED_ARRAY_SUPPORT || (e = Math.floor(e)), e < 0 && (e = 255 + e + 1), this[r] = e & 255, r + 1;
};
a.prototype.writeInt16LE = function(e, r, i) {
  return e = +e, r = r | 0, i || L(this, e, r, 2, 32767, -32768), a.TYPED_ARRAY_SUPPORT ? (this[r] = e & 255, this[r + 1] = e >>> 8) : Se(this, e, r, !0), r + 2;
};
a.prototype.writeInt16BE = function(e, r, i) {
  return e = +e, r = r | 0, i || L(this, e, r, 2, 32767, -32768), a.TYPED_ARRAY_SUPPORT ? (this[r] = e >>> 8, this[r + 1] = e & 255) : Se(this, e, r, !1), r + 2;
};
a.prototype.writeInt32LE = function(e, r, i) {
  return e = +e, r = r | 0, i || L(this, e, r, 4, 2147483647, -2147483648), a.TYPED_ARRAY_SUPPORT ? (this[r] = e & 255, this[r + 1] = e >>> 8, this[r + 2] = e >>> 16, this[r + 3] = e >>> 24) : Ie(this, e, r, !0), r + 4;
};
a.prototype.writeInt32BE = function(e, r, i) {
  return e = +e, r = r | 0, i || L(this, e, r, 4, 2147483647, -2147483648), e < 0 && (e = 4294967295 + e + 1), a.TYPED_ARRAY_SUPPORT ? (this[r] = e >>> 24, this[r + 1] = e >>> 16, this[r + 2] = e >>> 8, this[r + 3] = e & 255) : Ie(this, e, r, !1), r + 4;
};
function vt(t, e, r, i, n, o) {
  if (r + i > t.length) throw new RangeError("Index out of range");
  if (r < 0) throw new RangeError("Index out of range");
}
function xt(t, e, r, i, n) {
  return n || vt(t, e, r, 4), dt(t, e, r, i, 23, 4), r + 4;
}
a.prototype.writeFloatLE = function(e, r, i) {
  return xt(this, e, r, !0, i);
};
a.prototype.writeFloatBE = function(e, r, i) {
  return xt(this, e, r, !1, i);
};
function Et(t, e, r, i, n) {
  return n || vt(t, e, r, 8), dt(t, e, r, i, 52, 8), r + 8;
}
a.prototype.writeDoubleLE = function(e, r, i) {
  return Et(this, e, r, !0, i);
};
a.prototype.writeDoubleBE = function(e, r, i) {
  return Et(this, e, r, !1, i);
};
a.prototype.copy = function(e, r, i, n) {
  if (i || (i = 0), !n && n !== 0 && (n = this.length), r >= e.length && (r = e.length), r || (r = 0), n > 0 && n < i && (n = i), n === i || e.length === 0 || this.length === 0) return 0;
  if (r < 0)
    throw new RangeError("targetStart out of bounds");
  if (i < 0 || i >= this.length) throw new RangeError("sourceStart out of bounds");
  if (n < 0) throw new RangeError("sourceEnd out of bounds");
  n > this.length && (n = this.length), e.length - r < n - i && (n = e.length - r + i);
  var o = n - i, s;
  if (this === e && i < r && r < n)
    for (s = o - 1; s >= 0; --s)
      e[s + r] = this[s + i];
  else if (o < 1e3 || !a.TYPED_ARRAY_SUPPORT)
    for (s = 0; s < o; ++s)
      e[s + r] = this[s + i];
  else
    Uint8Array.prototype.set.call(
      e,
      this.subarray(i, i + o),
      r
    );
  return o;
};
a.prototype.fill = function(e, r, i, n) {
  if (typeof e == "string") {
    if (typeof r == "string" ? (n = r, r = 0, i = this.length) : typeof i == "string" && (n = i, i = this.length), e.length === 1) {
      var o = e.charCodeAt(0);
      o < 256 && (e = o);
    }
    if (n !== void 0 && typeof n != "string")
      throw new TypeError("encoding must be a string");
    if (typeof n == "string" && !a.isEncoding(n))
      throw new TypeError("Unknown encoding: " + n);
  } else typeof e == "number" && (e = e & 255);
  if (r < 0 || this.length < r || this.length < i)
    throw new RangeError("Out of range index");
  if (i <= r)
    return this;
  r = r >>> 0, i = i === void 0 ? this.length : i >>> 0, e || (e = 0);
  var s;
  if (typeof e == "number")
    for (s = r; s < i; ++s)
      this[s] = e;
  else {
    var f = j(e) ? e : be(new a(e, n).toString()), l = f.length;
    for (s = 0; s < i - r; ++s)
      this[s + r] = f[s % l];
  }
  return this;
};
var br = /[^+\/0-9A-Za-z-_]/g;
function vr(t) {
  if (t = xr(t).replace(br, ""), t.length < 2) return "";
  for (; t.length % 4 !== 0; )
    t = t + "=";
  return t;
}
function xr(t) {
  return t.trim ? t.trim() : t.replace(/^\s+|\s+$/g, "");
}
function Er(t) {
  return t < 16 ? "0" + t.toString(16) : t.toString(16);
}
function be(t, e) {
  e = e || 1 / 0;
  for (var r, i = t.length, n = null, o = [], s = 0; s < i; ++s) {
    if (r = t.charCodeAt(s), r > 55295 && r < 57344) {
      if (!n) {
        if (r > 56319) {
          (e -= 3) > -1 && o.push(239, 191, 189);
          continue;
        } else if (s + 1 === i) {
          (e -= 3) > -1 && o.push(239, 191, 189);
          continue;
        }
        n = r;
        continue;
      }
      if (r < 56320) {
        (e -= 3) > -1 && o.push(239, 191, 189), n = r;
        continue;
      }
      r = (n - 55296 << 10 | r - 56320) + 65536;
    } else n && (e -= 3) > -1 && o.push(239, 191, 189);
    if (n = null, r < 128) {
      if ((e -= 1) < 0) break;
      o.push(r);
    } else if (r < 2048) {
      if ((e -= 2) < 0) break;
      o.push(
        r >> 6 | 192,
        r & 63 | 128
      );
    } else if (r < 65536) {
      if ((e -= 3) < 0) break;
      o.push(
        r >> 12 | 224,
        r >> 6 & 63 | 128,
        r & 63 | 128
      );
    } else if (r < 1114112) {
      if ((e -= 4) < 0) break;
      o.push(
        r >> 18 | 240,
        r >> 12 & 63 | 128,
        r >> 6 & 63 | 128,
        r & 63 | 128
      );
    } else
      throw new Error("Invalid code point");
  }
  return o;
}
function Sr(t) {
  for (var e = [], r = 0; r < t.length; ++r)
    e.push(t.charCodeAt(r) & 255);
  return e;
}
function Ir(t, e) {
  for (var r, i, n, o = [], s = 0; s < t.length && !((e -= 2) < 0); ++s)
    r = t.charCodeAt(s), i = r >> 8, n = r % 256, o.push(n), o.push(i);
  return o;
}
function St(t) {
  return Kt(vr(t));
}
function Re(t, e, r, i) {
  for (var n = 0; n < i && !(n + r >= e.length || n >= t.length); ++n)
    e[n + r] = t[n];
  return n;
}
function Rr(t) {
  return t !== t;
}
function A(t) {
  return t != null && (!!t._isBuffer || It(t) || Or(t));
}
function It(t) {
  return !!t.constructor && typeof t.constructor.isBuffer == "function" && t.constructor.isBuffer(t);
}
function Or(t) {
  return typeof t.readFloatLE == "function" && typeof t.slice == "function" && It(t.slice(0, 0));
}
var Te;
function G() {
}
G.prototype = /* @__PURE__ */ Object.create(null);
function m() {
  m.init.call(this);
}
m.EventEmitter = m;
m.usingDomains = !1;
m.prototype.domain = void 0;
m.prototype._events = void 0;
m.prototype._maxListeners = void 0;
m.defaultMaxListeners = 10;
m.init = function() {
  this.domain = null, m.usingDomains && Te.active && !(this instanceof Te.Domain) && (this.domain = Te.active), (!this._events || this._events === Object.getPrototypeOf(this)._events) && (this._events = new G(), this._eventsCount = 0), this._maxListeners = this._maxListeners || void 0;
};
m.prototype.setMaxListeners = function(e) {
  if (typeof e != "number" || e < 0 || isNaN(e))
    throw new TypeError('"n" argument must be a positive number');
  return this._maxListeners = e, this;
};
function Rt(t) {
  return t._maxListeners === void 0 ? m.defaultMaxListeners : t._maxListeners;
}
m.prototype.getMaxListeners = function() {
  return Rt(this);
};
function Cr(t, e, r) {
  if (e)
    t.call(r);
  else
    for (var i = t.length, n = le(t, i), o = 0; o < i; ++o)
      n[o].call(r);
}
function Ar(t, e, r, i) {
  if (e)
    t.call(r, i);
  else
    for (var n = t.length, o = le(t, n), s = 0; s < n; ++s)
      o[s].call(r, i);
}
function Tr(t, e, r, i, n) {
  if (e)
    t.call(r, i, n);
  else
    for (var o = t.length, s = le(t, o), f = 0; f < o; ++f)
      s[f].call(r, i, n);
}
function Nr(t, e, r, i, n, o) {
  if (e)
    t.call(r, i, n, o);
  else
    for (var s = t.length, f = le(t, s), l = 0; l < s; ++l)
      f[l].call(r, i, n, o);
}
function Lr(t, e, r, i) {
  if (e)
    t.apply(r, i);
  else
    for (var n = t.length, o = le(t, n), s = 0; s < n; ++s)
      o[s].apply(r, i);
}
m.prototype.emit = function(e) {
  var r, i, n, o, s, f, l, u = e === "error";
  if (f = this._events, f)
    u = u && f.error == null;
  else if (!u)
    return !1;
  if (l = this.domain, u) {
    if (r = arguments[1], l)
      r || (r = new Error('Uncaught, unspecified "error" event')), r.domainEmitter = this, r.domain = l, r.domainThrown = !1, l.emit("error", r);
    else {
      if (r instanceof Error)
        throw r;
      var h = new Error('Uncaught, unspecified "error" event. (' + r + ")");
      throw h.context = r, h;
    }
    return !1;
  }
  if (i = f[e], !i)
    return !1;
  var c = typeof i == "function";
  switch (n = arguments.length, n) {
    // fast cases
    case 1:
      Cr(i, c, this);
      break;
    case 2:
      Ar(i, c, this, arguments[1]);
      break;
    case 3:
      Tr(i, c, this, arguments[1], arguments[2]);
      break;
    case 4:
      Nr(i, c, this, arguments[1], arguments[2], arguments[3]);
      break;
    // slower
    default:
      for (o = new Array(n - 1), s = 1; s < n; s++)
        o[s - 1] = arguments[s];
      Lr(i, c, this, o);
  }
  return !0;
};
function Ot(t, e, r, i) {
  var n, o, s;
  if (typeof r != "function")
    throw new TypeError('"listener" argument must be a function');
  if (o = t._events, o ? (o.newListener && (t.emit(
    "newListener",
    e,
    r.listener ? r.listener : r
  ), o = t._events), s = o[e]) : (o = t._events = new G(), t._eventsCount = 0), !s)
    s = o[e] = r, ++t._eventsCount;
  else if (typeof s == "function" ? s = o[e] = i ? [r, s] : [s, r] : i ? s.unshift(r) : s.push(r), !s.warned && (n = Rt(t), n && n > 0 && s.length > n)) {
    s.warned = !0;
    var f = new Error("Possible EventEmitter memory leak detected. " + s.length + " " + e + " listeners added. Use emitter.setMaxListeners() to increase limit");
    f.name = "MaxListenersExceededWarning", f.emitter = t, f.type = e, f.count = s.length, Dr(f);
  }
  return t;
}
function Dr(t) {
  typeof console.warn == "function" ? console.warn(t) : console.log(t);
}
m.prototype.addListener = function(e, r) {
  return Ot(this, e, r, !1);
};
m.prototype.on = m.prototype.addListener;
m.prototype.prependListener = function(e, r) {
  return Ot(this, e, r, !0);
};
function Ct(t, e, r) {
  var i = !1;
  function n() {
    t.removeListener(e, n), i || (i = !0, r.apply(t, arguments));
  }
  return n.listener = r, n;
}
m.prototype.once = function(e, r) {
  if (typeof r != "function")
    throw new TypeError('"listener" argument must be a function');
  return this.on(e, Ct(this, e, r)), this;
};
m.prototype.prependOnceListener = function(e, r) {
  if (typeof r != "function")
    throw new TypeError('"listener" argument must be a function');
  return this.prependListener(e, Ct(this, e, r)), this;
};
m.prototype.removeListener = function(e, r) {
  var i, n, o, s, f;
  if (typeof r != "function")
    throw new TypeError('"listener" argument must be a function');
  if (n = this._events, !n)
    return this;
  if (i = n[e], !i)
    return this;
  if (i === r || i.listener && i.listener === r)
    --this._eventsCount === 0 ? this._events = new G() : (delete n[e], n.removeListener && this.emit("removeListener", e, i.listener || r));
  else if (typeof i != "function") {
    for (o = -1, s = i.length; s-- > 0; )
      if (i[s] === r || i[s].listener && i[s].listener === r) {
        f = i[s].listener, o = s;
        break;
      }
    if (o < 0)
      return this;
    if (i.length === 1) {
      if (i[0] = void 0, --this._eventsCount === 0)
        return this._events = new G(), this;
      delete n[e];
    } else
      Fr(i, o);
    n.removeListener && this.emit("removeListener", e, f || r);
  }
  return this;
};
m.prototype.removeAllListeners = function(e) {
  var r, i;
  if (i = this._events, !i)
    return this;
  if (!i.removeListener)
    return arguments.length === 0 ? (this._events = new G(), this._eventsCount = 0) : i[e] && (--this._eventsCount === 0 ? this._events = new G() : delete i[e]), this;
  if (arguments.length === 0) {
    for (var n = Object.keys(i), o = 0, s; o < n.length; ++o)
      s = n[o], s !== "removeListener" && this.removeAllListeners(s);
    return this.removeAllListeners("removeListener"), this._events = new G(), this._eventsCount = 0, this;
  }
  if (r = i[e], typeof r == "function")
    this.removeListener(e, r);
  else if (r)
    do
      this.removeListener(e, r[r.length - 1]);
    while (r[0]);
  return this;
};
m.prototype.listeners = function(e) {
  var r, i, n = this._events;
  return n ? (r = n[e], r ? typeof r == "function" ? i = [r.listener || r] : i = Mr(r) : i = []) : i = [], i;
};
m.listenerCount = function(t, e) {
  return typeof t.listenerCount == "function" ? t.listenerCount(e) : At.call(t, e);
};
m.prototype.listenerCount = At;
function At(t) {
  var e = this._events;
  if (e) {
    var r = e[t];
    if (typeof r == "function")
      return 1;
    if (r)
      return r.length;
  }
  return 0;
}
m.prototype.eventNames = function() {
  return this._eventsCount > 0 ? Reflect.ownKeys(this._events) : [];
};
function Fr(t, e) {
  for (var r = e, i = r + 1, n = t.length; i < n; r += 1, i += 1)
    t[r] = t[i];
  t.pop();
}
function le(t, e) {
  for (var r = new Array(e); e--; )
    r[e] = t[e];
  return r;
}
function Mr(t) {
  for (var e = new Array(t.length), r = 0; r < e.length; ++r)
    e[r] = t[r].listener || t[r];
  return e;
}
function Tt() {
  throw new Error("setTimeout has not been defined");
}
function Nt() {
  throw new Error("clearTimeout has not been defined");
}
var W = Tt, Q = Nt;
typeof oe.setTimeout == "function" && (W = setTimeout);
typeof oe.clearTimeout == "function" && (Q = clearTimeout);
function Lt(t) {
  if (W === setTimeout)
    return setTimeout(t, 0);
  if ((W === Tt || !W) && setTimeout)
    return W = setTimeout, setTimeout(t, 0);
  try {
    return W(t, 0);
  } catch {
    try {
      return W.call(null, t, 0);
    } catch {
      return W.call(this, t, 0);
    }
  }
}
function Br(t) {
  if (Q === clearTimeout)
    return clearTimeout(t);
  if ((Q === Nt || !Q) && clearTimeout)
    return Q = clearTimeout, clearTimeout(t);
  try {
    return Q(t);
  } catch {
    try {
      return Q.call(null, t);
    } catch {
      return Q.call(this, t);
    }
  }
}
var V = [], ne = !1, te, ge = -1;
function Ur() {
  !ne || !te || (ne = !1, te.length ? V = te.concat(V) : ge = -1, V.length && Dt());
}
function Dt() {
  if (!ne) {
    var t = Lt(Ur);
    ne = !0;
    for (var e = V.length; e; ) {
      for (te = V, V = []; ++ge < e; )
        te && te[ge].run();
      ge = -1, e = V.length;
    }
    te = null, ne = !1, Br(t);
  }
}
function M(t) {
  var e = new Array(arguments.length - 1);
  if (arguments.length > 1)
    for (var r = 1; r < arguments.length; r++)
      e[r - 1] = arguments[r];
  V.push(new Ft(t, e)), V.length === 1 && !ne && Lt(Dt);
}
function Ft(t, e) {
  this.fun = t, this.array = e;
}
Ft.prototype.run = function() {
  this.fun.apply(null, this.array);
};
var kr = {}, fe = oe.performance || {};
fe.now || fe.mozNow || fe.msNow || fe.oNow || fe.webkitNow;
var we = {
  env: kr
}, je;
typeof Object.create == "function" ? je = function(e, r) {
  e.super_ = r, e.prototype = Object.create(r.prototype, {
    constructor: {
      value: e,
      enumerable: !1,
      writable: !0,
      configurable: !0
    }
  });
} : je = function(e, r) {
  e.super_ = r;
  var i = function() {
  };
  i.prototype = r.prototype, e.prototype = new i(), e.prototype.constructor = e;
};
var se = je, Pr = /%[sdj%]/g;
function jr(t) {
  if (!Qe(t)) {
    for (var e = [], r = 0; r < arguments.length; r++)
      e.push(Z(arguments[r]));
    return e.join(" ");
  }
  for (var r = 1, i = arguments, n = i.length, o = String(t).replace(Pr, function(f) {
    if (f === "%%") return "%";
    if (r >= n) return f;
    switch (f) {
      case "%s":
        return String(i[r++]);
      case "%d":
        return Number(i[r++]);
      case "%j":
        try {
          return JSON.stringify(i[r++]);
        } catch {
          return "[Circular]";
        }
      default:
        return f;
    }
  }), s = i[r]; r < n; s = i[++r])
    We(s) || !ue(s) ? o += " " + s : o += " " + Z(s);
  return o;
}
function Mt(t, e) {
  if (H(oe.process))
    return function() {
      return Mt(t, e).apply(this, arguments);
    };
  if (we.noDeprecation === !0)
    return t;
  var r = !1;
  function i() {
    if (!r) {
      if (we.throwDeprecation)
        throw new Error(e);
      we.traceDeprecation ? console.trace(e) : console.error(e), r = !0;
    }
    return t.apply(this, arguments);
  }
  return i;
}
var _e = {}, Ne;
function $r(t) {
  if (H(Ne) && (Ne = we.env.NODE_DEBUG || ""), t = t.toUpperCase(), !_e[t])
    if (new RegExp("\\b" + t + "\\b", "i").test(Ne)) {
      var e = 0;
      _e[t] = function() {
        var r = jr.apply(null, arguments);
        console.error("%s %d: %s", t, e, r);
      };
    } else
      _e[t] = function() {
      };
  return _e[t];
}
function Z(t, e) {
  var r = {
    seen: [],
    stylize: zr
  };
  return arguments.length >= 3 && (r.depth = arguments[2]), arguments.length >= 4 && (r.colors = arguments[3]), Bt(e) ? r.showHidden = e : e && Gr(r, e), H(r.showHidden) && (r.showHidden = !1), H(r.depth) && (r.depth = 2), H(r.colors) && (r.colors = !1), H(r.customInspect) && (r.customInspect = !0), r.colors && (r.stylize = qr), ve(r, t, r.depth);
}
Z.colors = {
  bold: [1, 22],
  italic: [3, 23],
  underline: [4, 24],
  inverse: [7, 27],
  white: [37, 39],
  grey: [90, 39],
  black: [30, 39],
  blue: [34, 39],
  cyan: [36, 39],
  green: [32, 39],
  magenta: [35, 39],
  red: [31, 39],
  yellow: [33, 39]
};
Z.styles = {
  special: "cyan",
  number: "yellow",
  boolean: "yellow",
  undefined: "grey",
  null: "bold",
  string: "green",
  date: "magenta",
  // "name": intentionally not styling
  regexp: "red"
};
function qr(t, e) {
  var r = Z.styles[e];
  return r ? "\x1B[" + Z.colors[r][0] + "m" + t + "\x1B[" + Z.colors[r][1] + "m" : t;
}
function zr(t, e) {
  return t;
}
function Vr(t) {
  var e = {};
  return t.forEach(function(r, i) {
    e[r] = !0;
  }), e;
}
function ve(t, e, r) {
  if (t.customInspect && e && Me(e.inspect) && // Filter out the util module, it's inspect function is special
  e.inspect !== Z && // Also filter out any prototype objects using the circular check.
  !(e.constructor && e.constructor.prototype === e)) {
    var i = e.inspect(r, t);
    return Qe(i) || (i = ve(t, i, r)), i;
  }
  var n = Jr(t, e);
  if (n)
    return n;
  var o = Object.keys(e), s = Vr(o);
  if (t.showHidden && (o = Object.getOwnPropertyNames(e)), Fe(e) && (o.indexOf("message") >= 0 || o.indexOf("description") >= 0))
    return Le(e);
  if (o.length === 0) {
    if (Me(e)) {
      var f = e.name ? ": " + e.name : "";
      return t.stylize("[Function" + f + "]", "special");
    }
    if (De(e))
      return t.stylize(RegExp.prototype.toString.call(e), "regexp");
    if (rt(e))
      return t.stylize(Date.prototype.toString.call(e), "date");
    if (Fe(e))
      return Le(e);
  }
  var l = "", u = !1, h = ["{", "}"];
  if (Qr(e) && (u = !0, h = ["[", "]"]), Me(e)) {
    var c = e.name ? ": " + e.name : "";
    l = " [Function" + c + "]";
  }
  if (De(e) && (l = " " + RegExp.prototype.toString.call(e)), rt(e) && (l = " " + Date.prototype.toUTCString.call(e)), Fe(e) && (l = " " + Le(e)), o.length === 0 && (!u || e.length == 0))
    return h[0] + l + h[1];
  if (r < 0)
    return De(e) ? t.stylize(RegExp.prototype.toString.call(e), "regexp") : t.stylize("[Object]", "special");
  t.seen.push(e);
  var b;
  return u ? b = Yr(t, e, r, s, o) : b = o.map(function(w) {
    return $e(t, e, r, s, w, u);
  }), t.seen.pop(), Wr(b, l, h);
}
function Jr(t, e) {
  if (H(e))
    return t.stylize("undefined", "undefined");
  if (Qe(e)) {
    var r = "'" + JSON.stringify(e).replace(/^"|"$/g, "").replace(/'/g, "\\'").replace(/\\"/g, '"') + "'";
    return t.stylize(r, "string");
  }
  if (Hr(e))
    return t.stylize("" + e, "number");
  if (Bt(e))
    return t.stylize("" + e, "boolean");
  if (We(e))
    return t.stylize("null", "null");
}
function Le(t) {
  return "[" + Error.prototype.toString.call(t) + "]";
}
function Yr(t, e, r, i, n) {
  for (var o = [], s = 0, f = e.length; s < f; ++s)
    Ut(e, String(s)) ? o.push($e(
      t,
      e,
      r,
      i,
      String(s),
      !0
    )) : o.push("");
  return n.forEach(function(l) {
    l.match(/^\d+$/) || o.push($e(
      t,
      e,
      r,
      i,
      l,
      !0
    ));
  }), o;
}
function $e(t, e, r, i, n, o) {
  var s, f, l;
  if (l = Object.getOwnPropertyDescriptor(e, n) || { value: e[n] }, l.get ? l.set ? f = t.stylize("[Getter/Setter]", "special") : f = t.stylize("[Getter]", "special") : l.set && (f = t.stylize("[Setter]", "special")), Ut(i, n) || (s = "[" + n + "]"), f || (t.seen.indexOf(l.value) < 0 ? (We(r) ? f = ve(t, l.value, null) : f = ve(t, l.value, r - 1), f.indexOf(`
`) > -1 && (o ? f = f.split(`
`).map(function(u) {
    return "  " + u;
  }).join(`
`).substr(2) : f = `
` + f.split(`
`).map(function(u) {
    return "   " + u;
  }).join(`
`))) : f = t.stylize("[Circular]", "special")), H(s)) {
    if (o && n.match(/^\d+$/))
      return f;
    s = JSON.stringify("" + n), s.match(/^"([a-zA-Z_][a-zA-Z_0-9]*)"$/) ? (s = s.substr(1, s.length - 2), s = t.stylize(s, "name")) : (s = s.replace(/'/g, "\\'").replace(/\\"/g, '"').replace(/(^"|"$)/g, "'"), s = t.stylize(s, "string"));
  }
  return s + ": " + f;
}
function Wr(t, e, r) {
  var i = t.reduce(function(n, o) {
    return o.indexOf(`
`) >= 0, n + o.replace(/\u001b\[\d\d?m/g, "").length + 1;
  }, 0);
  return i > 60 ? r[0] + (e === "" ? "" : e + `
 `) + " " + t.join(`,
  `) + " " + r[1] : r[0] + e + " " + t.join(", ") + " " + r[1];
}
function Qr(t) {
  return Array.isArray(t);
}
function Bt(t) {
  return typeof t == "boolean";
}
function We(t) {
  return t === null;
}
function Hr(t) {
  return typeof t == "number";
}
function Qe(t) {
  return typeof t == "string";
}
function H(t) {
  return t === void 0;
}
function De(t) {
  return ue(t) && He(t) === "[object RegExp]";
}
function ue(t) {
  return typeof t == "object" && t !== null;
}
function rt(t) {
  return ue(t) && He(t) === "[object Date]";
}
function Fe(t) {
  return ue(t) && (He(t) === "[object Error]" || t instanceof Error);
}
function Me(t) {
  return typeof t == "function";
}
function He(t) {
  return Object.prototype.toString.call(t);
}
function Gr(t, e) {
  if (!e || !ue(e)) return t;
  for (var r = Object.keys(e), i = r.length; i--; )
    t[r[i]] = e[r[i]];
  return t;
}
function Ut(t, e) {
  return Object.prototype.hasOwnProperty.call(t, e);
}
function re() {
  this.head = null, this.tail = null, this.length = 0;
}
re.prototype.push = function(t) {
  var e = { data: t, next: null };
  this.length > 0 ? this.tail.next = e : this.head = e, this.tail = e, ++this.length;
};
re.prototype.unshift = function(t) {
  var e = { data: t, next: this.head };
  this.length === 0 && (this.tail = e), this.head = e, ++this.length;
};
re.prototype.shift = function() {
  if (this.length !== 0) {
    var t = this.head.data;
    return this.length === 1 ? this.head = this.tail = null : this.head = this.head.next, --this.length, t;
  }
};
re.prototype.clear = function() {
  this.head = this.tail = null, this.length = 0;
};
re.prototype.join = function(t) {
  if (this.length === 0) return "";
  for (var e = this.head, r = "" + e.data; e = e.next; )
    r += t + e.data;
  return r;
};
re.prototype.concat = function(t) {
  if (this.length === 0) return a.alloc(0);
  if (this.length === 1) return this.head.data;
  for (var e = a.allocUnsafe(t >>> 0), r = this.head, i = 0; r; )
    r.data.copy(e, i), i += r.data.length, r = r.next;
  return e;
};
var Zr = a.isEncoding || function(t) {
  switch (t && t.toLowerCase()) {
    case "hex":
    case "utf8":
    case "utf-8":
    case "ascii":
    case "binary":
    case "base64":
    case "ucs2":
    case "ucs-2":
    case "utf16le":
    case "utf-16le":
    case "raw":
      return !0;
    default:
      return !1;
  }
};
function Xr(t) {
  if (t && !Zr(t))
    throw new Error("Unknown encoding: " + t);
}
function he(t) {
  switch (this.encoding = (t || "utf8").toLowerCase().replace(/[-_]/, ""), Xr(t), this.encoding) {
    case "utf8":
      this.surrogateSize = 3;
      break;
    case "ucs2":
    case "utf16le":
      this.surrogateSize = 2, this.detectIncompleteChar = ei;
      break;
    case "base64":
      this.surrogateSize = 3, this.detectIncompleteChar = ti;
      break;
    default:
      this.write = Kr;
      return;
  }
  this.charBuffer = new a(6), this.charReceived = 0, this.charLength = 0;
}
he.prototype.write = function(t) {
  for (var e = ""; this.charLength; ) {
    var r = t.length >= this.charLength - this.charReceived ? this.charLength - this.charReceived : t.length;
    if (t.copy(this.charBuffer, this.charReceived, 0, r), this.charReceived += r, this.charReceived < this.charLength)
      return "";
    t = t.slice(r, t.length), e = this.charBuffer.slice(0, this.charLength).toString(this.encoding);
    var n = e.charCodeAt(e.length - 1);
    if (n >= 55296 && n <= 56319) {
      this.charLength += this.surrogateSize, e = "";
      continue;
    }
    if (this.charReceived = this.charLength = 0, t.length === 0)
      return e;
    break;
  }
  this.detectIncompleteChar(t);
  var i = t.length;
  this.charLength && (t.copy(this.charBuffer, 0, t.length - this.charReceived, i), i -= this.charReceived), e += t.toString(this.encoding, 0, i);
  var i = e.length - 1, n = e.charCodeAt(i);
  if (n >= 55296 && n <= 56319) {
    var o = this.surrogateSize;
    return this.charLength += o, this.charReceived += o, this.charBuffer.copy(this.charBuffer, o, 0, o), t.copy(this.charBuffer, 0, 0, o), e.substring(0, i);
  }
  return e;
};
he.prototype.detectIncompleteChar = function(t) {
  for (var e = t.length >= 3 ? 3 : t.length; e > 0; e--) {
    var r = t[t.length - e];
    if (e == 1 && r >> 5 == 6) {
      this.charLength = 2;
      break;
    }
    if (e <= 2 && r >> 4 == 14) {
      this.charLength = 3;
      break;
    }
    if (e <= 3 && r >> 3 == 30) {
      this.charLength = 4;
      break;
    }
  }
  this.charReceived = e;
};
he.prototype.end = function(t) {
  var e = "";
  if (t && t.length && (e = this.write(t)), this.charReceived) {
    var r = this.charReceived, i = this.charBuffer, n = this.encoding;
    e += i.slice(0, r).toString(n);
  }
  return e;
};
function Kr(t) {
  return t.toString(this.encoding);
}
function ei(t) {
  this.charReceived = t.length % 2, this.charLength = this.charReceived ? 2 : 0;
}
function ti(t) {
  this.charReceived = t.length % 3, this.charLength = this.charReceived ? 3 : 0;
}
S.ReadableState = kt;
var g = $r("stream");
se(S, m);
function ri(t, e, r) {
  if (typeof t.prependListener == "function")
    return t.prependListener(e, r);
  !t._events || !t._events[e] ? t.on(e, r) : Array.isArray(t._events[e]) ? t._events[e].unshift(r) : t._events[e] = [r, t._events[e]];
}
function ii(t, e) {
  return t.listeners(e).length;
}
function kt(t, e) {
  t = t || {}, this.objectMode = !!t.objectMode, e instanceof F && (this.objectMode = this.objectMode || !!t.readableObjectMode);
  var r = t.highWaterMark, i = this.objectMode ? 16 : 16 * 1024;
  this.highWaterMark = r || r === 0 ? r : i, this.highWaterMark = ~~this.highWaterMark, this.buffer = new re(), this.length = 0, this.pipes = null, this.pipesCount = 0, this.flowing = null, this.ended = !1, this.endEmitted = !1, this.reading = !1, this.sync = !0, this.needReadable = !1, this.emittedReadable = !1, this.readableListening = !1, this.resumeScheduled = !1, this.defaultEncoding = t.defaultEncoding || "utf8", this.ranOut = !1, this.awaitDrain = 0, this.readingMore = !1, this.decoder = null, this.encoding = null, t.encoding && (this.decoder = new he(t.encoding), this.encoding = t.encoding);
}
function S(t) {
  if (!(this instanceof S)) return new S(t);
  this._readableState = new kt(t, this), this.readable = !0, t && typeof t.read == "function" && (this._read = t.read), m.call(this);
}
S.prototype.push = function(t, e) {
  var r = this._readableState;
  return !r.objectMode && typeof t == "string" && (e = e || r.defaultEncoding, e !== r.encoding && (t = a.from(t, e), e = "")), Pt(this, r, t, e, !1);
};
S.prototype.unshift = function(t) {
  var e = this._readableState;
  return Pt(this, e, t, "", !0);
};
S.prototype.isPaused = function() {
  return this._readableState.flowing === !1;
};
function Pt(t, e, r, i, n) {
  var o = si(e, r);
  if (o)
    t.emit("error", o);
  else if (r === null)
    e.reading = !1, fi(t, e);
  else if (e.objectMode || r && r.length > 0)
    if (e.ended && !n) {
      var s = new Error("stream.push() after EOF");
      t.emit("error", s);
    } else if (e.endEmitted && n) {
      var f = new Error("stream.unshift() after end event");
      t.emit("error", f);
    } else {
      var l;
      e.decoder && !n && !i && (r = e.decoder.write(r), l = !e.objectMode && r.length === 0), n || (e.reading = !1), l || (e.flowing && e.length === 0 && !e.sync ? (t.emit("data", r), t.read(0)) : (e.length += e.objectMode ? 1 : r.length, n ? e.buffer.unshift(r) : e.buffer.push(r), e.needReadable && Oe(t))), ai(t, e);
    }
  else n || (e.reading = !1);
  return ni(e);
}
function ni(t) {
  return !t.ended && (t.needReadable || t.length < t.highWaterMark || t.length === 0);
}
S.prototype.setEncoding = function(t) {
  return this._readableState.decoder = new he(t), this._readableState.encoding = t, this;
};
var it = 8388608;
function oi(t) {
  return t >= it ? t = it : (t--, t |= t >>> 1, t |= t >>> 2, t |= t >>> 4, t |= t >>> 8, t |= t >>> 16, t++), t;
}
function nt(t, e) {
  return t <= 0 || e.length === 0 && e.ended ? 0 : e.objectMode ? 1 : t !== t ? e.flowing && e.length ? e.buffer.head.data.length : e.length : (t > e.highWaterMark && (e.highWaterMark = oi(t)), t <= e.length ? t : e.ended ? e.length : (e.needReadable = !0, 0));
}
S.prototype.read = function(t) {
  g("read", t), t = parseInt(t, 10);
  var e = this._readableState, r = t;
  if (t !== 0 && (e.emittedReadable = !1), t === 0 && e.needReadable && (e.length >= e.highWaterMark || e.ended))
    return g("read: emitReadable", e.length, e.ended), e.length === 0 && e.ended ? Be(this) : Oe(this), null;
  if (t = nt(t, e), t === 0 && e.ended)
    return e.length === 0 && Be(this), null;
  var i = e.needReadable;
  g("need readable", i), (e.length === 0 || e.length - t < e.highWaterMark) && (i = !0, g("length less than watermark", i)), e.ended || e.reading ? (i = !1, g("reading or ended", i)) : i && (g("do read"), e.reading = !0, e.sync = !0, e.length === 0 && (e.needReadable = !0), this._read(e.highWaterMark), e.sync = !1, e.reading || (t = nt(r, e)));
  var n;
  return t > 0 ? n = jt(t, e) : n = null, n === null ? (e.needReadable = !0, t = 0) : e.length -= t, e.length === 0 && (e.ended || (e.needReadable = !0), r !== t && e.ended && Be(this)), n !== null && this.emit("data", n), n;
};
function si(t, e) {
  var r = null;
  return !A(e) && typeof e != "string" && e !== null && e !== void 0 && !t.objectMode && (r = new TypeError("Invalid non-string/buffer chunk")), r;
}
function fi(t, e) {
  if (!e.ended) {
    if (e.decoder) {
      var r = e.decoder.end();
      r && r.length && (e.buffer.push(r), e.length += e.objectMode ? 1 : r.length);
    }
    e.ended = !0, Oe(t);
  }
}
function Oe(t) {
  var e = t._readableState;
  e.needReadable = !1, e.emittedReadable || (g("emitReadable", e.flowing), e.emittedReadable = !0, e.sync ? M(ot, t) : ot(t));
}
function ot(t) {
  g("emit readable"), t.emit("readable"), Ge(t);
}
function ai(t, e) {
  e.readingMore || (e.readingMore = !0, M(li, t, e));
}
function li(t, e) {
  for (var r = e.length; !e.reading && !e.flowing && !e.ended && e.length < e.highWaterMark && (g("maybeReadMore read 0"), t.read(0), r !== e.length); )
    r = e.length;
  e.readingMore = !1;
}
S.prototype._read = function(t) {
  this.emit("error", new Error("not implemented"));
};
S.prototype.pipe = function(t, e) {
  var r = this, i = this._readableState;
  switch (i.pipesCount) {
    case 0:
      i.pipes = t;
      break;
    case 1:
      i.pipes = [i.pipes, t];
      break;
    default:
      i.pipes.push(t);
      break;
  }
  i.pipesCount += 1, g("pipe count=%d opts=%j", i.pipesCount, e);
  var n = !e || e.end !== !1, o = n ? f : h;
  i.endEmitted ? M(o) : r.once("end", o), t.on("unpipe", s);
  function s(I) {
    g("onunpipe"), I === r && h();
  }
  function f() {
    g("onend"), t.end();
  }
  var l = ui(r);
  t.on("drain", l);
  var u = !1;
  function h() {
    g("cleanup"), t.removeListener("close", T), t.removeListener("finish", E), t.removeListener("drain", l), t.removeListener("error", w), t.removeListener("unpipe", s), r.removeListener("end", f), r.removeListener("end", h), r.removeListener("data", b), u = !0, i.awaitDrain && (!t._writableState || t._writableState.needDrain) && l();
  }
  var c = !1;
  r.on("data", b);
  function b(I) {
    g("ondata"), c = !1;
    var v = t.write(I);
    v === !1 && !c && ((i.pipesCount === 1 && i.pipes === t || i.pipesCount > 1 && $t(i.pipes, t) !== -1) && !u && (g("false write response, pause", r._readableState.awaitDrain), r._readableState.awaitDrain++, c = !0), r.pause());
  }
  function w(I) {
    g("onerror", I), N(), t.removeListener("error", w), ii(t, "error") === 0 && t.emit("error", I);
  }
  ri(t, "error", w);
  function T() {
    t.removeListener("finish", E), N();
  }
  t.once("close", T);
  function E() {
    g("onfinish"), t.removeListener("close", T), N();
  }
  t.once("finish", E);
  function N() {
    g("unpipe"), r.unpipe(t);
  }
  return t.emit("pipe", r), i.flowing || (g("pipe resume"), r.resume()), t;
};
function ui(t) {
  return function() {
    var e = t._readableState;
    g("pipeOnDrain", e.awaitDrain), e.awaitDrain && e.awaitDrain--, e.awaitDrain === 0 && t.listeners("data").length && (e.flowing = !0, Ge(t));
  };
}
S.prototype.unpipe = function(t) {
  var e = this._readableState;
  if (e.pipesCount === 0) return this;
  if (e.pipesCount === 1)
    return t && t !== e.pipes ? this : (t || (t = e.pipes), e.pipes = null, e.pipesCount = 0, e.flowing = !1, t && t.emit("unpipe", this), this);
  if (!t) {
    var r = e.pipes, i = e.pipesCount;
    e.pipes = null, e.pipesCount = 0, e.flowing = !1;
    for (var n = 0; n < i; n++)
      r[n].emit("unpipe", this);
    return this;
  }
  var o = $t(e.pipes, t);
  return o === -1 ? this : (e.pipes.splice(o, 1), e.pipesCount -= 1, e.pipesCount === 1 && (e.pipes = e.pipes[0]), t.emit("unpipe", this), this);
};
S.prototype.on = function(t, e) {
  var r = m.prototype.on.call(this, t, e);
  if (t === "data")
    this._readableState.flowing !== !1 && this.resume();
  else if (t === "readable") {
    var i = this._readableState;
    !i.endEmitted && !i.readableListening && (i.readableListening = i.needReadable = !0, i.emittedReadable = !1, i.reading ? i.length && Oe(this) : M(hi, this));
  }
  return r;
};
S.prototype.addListener = S.prototype.on;
function hi(t) {
  g("readable nexttick read 0"), t.read(0);
}
S.prototype.resume = function() {
  var t = this._readableState;
  return t.flowing || (g("resume"), t.flowing = !0, ci(this, t)), this;
};
function ci(t, e) {
  e.resumeScheduled || (e.resumeScheduled = !0, M(di, t, e));
}
function di(t, e) {
  e.reading || (g("resume read 0"), t.read(0)), e.resumeScheduled = !1, e.awaitDrain = 0, t.emit("resume"), Ge(t), e.flowing && !e.reading && t.read(0);
}
S.prototype.pause = function() {
  return g("call pause flowing=%j", this._readableState.flowing), this._readableState.flowing !== !1 && (g("pause"), this._readableState.flowing = !1, this.emit("pause")), this;
};
function Ge(t) {
  var e = t._readableState;
  for (g("flow", e.flowing); e.flowing && t.read() !== null; )
    ;
}
S.prototype.wrap = function(t) {
  var e = this._readableState, r = !1, i = this;
  t.on("end", function() {
    if (g("wrapped end"), e.decoder && !e.ended) {
      var s = e.decoder.end();
      s && s.length && i.push(s);
    }
    i.push(null);
  }), t.on("data", function(s) {
    if (g("wrapped data"), e.decoder && (s = e.decoder.write(s)), !(e.objectMode && s == null) && !(!e.objectMode && (!s || !s.length))) {
      var f = i.push(s);
      f || (r = !0, t.pause());
    }
  });
  for (var n in t)
    this[n] === void 0 && typeof t[n] == "function" && (this[n] = /* @__PURE__ */ (function(s) {
      return function() {
        return t[s].apply(t, arguments);
      };
    })(n));
  var o = ["error", "close", "destroy", "pause", "resume"];
  return wi(o, function(s) {
    t.on(s, i.emit.bind(i, s));
  }), i._read = function(s) {
    g("wrapped _read", s), r && (r = !1, t.resume());
  }, i;
};
S._fromList = jt;
function jt(t, e) {
  if (e.length === 0) return null;
  var r;
  return e.objectMode ? r = e.buffer.shift() : !t || t >= e.length ? (e.decoder ? r = e.buffer.join("") : e.buffer.length === 1 ? r = e.buffer.head.data : r = e.buffer.concat(e.length), e.buffer.clear()) : r = pi(t, e.buffer, e.decoder), r;
}
function pi(t, e, r) {
  var i;
  return t < e.head.data.length ? (i = e.head.data.slice(0, t), e.head.data = e.head.data.slice(t)) : t === e.head.data.length ? i = e.shift() : i = r ? mi(t, e) : _i(t, e), i;
}
function mi(t, e) {
  var r = e.head, i = 1, n = r.data;
  for (t -= n.length; r = r.next; ) {
    var o = r.data, s = t > o.length ? o.length : t;
    if (s === o.length ? n += o : n += o.slice(0, t), t -= s, t === 0) {
      s === o.length ? (++i, r.next ? e.head = r.next : e.head = e.tail = null) : (e.head = r, r.data = o.slice(s));
      break;
    }
    ++i;
  }
  return e.length -= i, n;
}
function _i(t, e) {
  var r = a.allocUnsafe(t), i = e.head, n = 1;
  for (i.data.copy(r), t -= i.data.length; i = i.next; ) {
    var o = i.data, s = t > o.length ? o.length : t;
    if (o.copy(r, r.length - t, 0, s), t -= s, t === 0) {
      s === o.length ? (++n, i.next ? e.head = i.next : e.head = e.tail = null) : (e.head = i, i.data = o.slice(s));
      break;
    }
    ++n;
  }
  return e.length -= n, r;
}
function Be(t) {
  var e = t._readableState;
  if (e.length > 0) throw new Error('"endReadable()" called on non-empty stream');
  e.endEmitted || (e.ended = !0, M(gi, e, t));
}
function gi(t, e) {
  !t.endEmitted && t.length === 0 && (t.endEmitted = !0, e.readable = !1, e.emit("end"));
}
function wi(t, e) {
  for (var r = 0, i = t.length; r < i; r++)
    e(t[r], r);
}
function $t(t, e) {
  for (var r = 0, i = t.length; r < i; r++)
    if (t[r] === e) return r;
  return -1;
}
C.WritableState = Ze;
se(C, m);
function yi() {
}
function bi(t, e, r) {
  this.chunk = t, this.encoding = e, this.callback = r, this.next = null;
}
function Ze(t, e) {
  Object.defineProperty(this, "buffer", {
    get: Mt(function() {
      return this.getBuffer();
    }, "_writableState.buffer is deprecated. Use _writableState.getBuffer instead.")
  }), t = t || {}, this.objectMode = !!t.objectMode, e instanceof F && (this.objectMode = this.objectMode || !!t.writableObjectMode);
  var r = t.highWaterMark, i = this.objectMode ? 16 : 16 * 1024;
  this.highWaterMark = r || r === 0 ? r : i, this.highWaterMark = ~~this.highWaterMark, this.needDrain = !1, this.ending = !1, this.ended = !1, this.finished = !1;
  var n = t.decodeStrings === !1;
  this.decodeStrings = !n, this.defaultEncoding = t.defaultEncoding || "utf8", this.length = 0, this.writing = !1, this.corked = 0, this.sync = !0, this.bufferProcessing = !1, this.onwrite = function(o) {
    Oi(e, o);
  }, this.writecb = null, this.writelen = 0, this.bufferedRequest = null, this.lastBufferedRequest = null, this.pendingcb = 0, this.prefinished = !1, this.errorEmitted = !1, this.bufferedRequestCount = 0, this.corkedRequestsFree = new Jt(this);
}
Ze.prototype.getBuffer = function() {
  for (var e = this.bufferedRequest, r = []; e; )
    r.push(e), e = e.next;
  return r;
};
function C(t) {
  if (!(this instanceof C) && !(this instanceof F)) return new C(t);
  this._writableState = new Ze(t, this), this.writable = !0, t && (typeof t.write == "function" && (this._write = t.write), typeof t.writev == "function" && (this._writev = t.writev)), m.call(this);
}
C.prototype.pipe = function() {
  this.emit("error", new Error("Cannot pipe, not readable"));
};
function vi(t, e) {
  var r = new Error("write after end");
  t.emit("error", r), M(e, r);
}
function xi(t, e, r, i) {
  var n = !0, o = !1;
  return r === null ? o = new TypeError("May not write null values to stream") : !a.isBuffer(r) && typeof r != "string" && r !== void 0 && !e.objectMode && (o = new TypeError("Invalid non-string/buffer chunk")), o && (t.emit("error", o), M(i, o), n = !1), n;
}
C.prototype.write = function(t, e, r) {
  var i = this._writableState, n = !1;
  return typeof e == "function" && (r = e, e = null), a.isBuffer(t) ? e = "buffer" : e || (e = i.defaultEncoding), typeof r != "function" && (r = yi), i.ended ? vi(this, r) : xi(this, i, t, r) && (i.pendingcb++, n = Si(this, i, t, e, r)), n;
};
C.prototype.cork = function() {
  var t = this._writableState;
  t.corked++;
};
C.prototype.uncork = function() {
  var t = this._writableState;
  t.corked && (t.corked--, !t.writing && !t.corked && !t.finished && !t.bufferProcessing && t.bufferedRequest && qt(this, t));
};
C.prototype.setDefaultEncoding = function(e) {
  if (typeof e == "string" && (e = e.toLowerCase()), !(["hex", "utf8", "utf-8", "ascii", "binary", "base64", "ucs2", "ucs-2", "utf16le", "utf-16le", "raw"].indexOf((e + "").toLowerCase()) > -1)) throw new TypeError("Unknown encoding: " + e);
  return this._writableState.defaultEncoding = e, this;
};
function Ei(t, e, r) {
  return !t.objectMode && t.decodeStrings !== !1 && typeof e == "string" && (e = a.from(e, r)), e;
}
function Si(t, e, r, i, n) {
  r = Ei(e, r, i), a.isBuffer(r) && (i = "buffer");
  var o = e.objectMode ? 1 : r.length;
  e.length += o;
  var s = e.length < e.highWaterMark;
  if (s || (e.needDrain = !0), e.writing || e.corked) {
    var f = e.lastBufferedRequest;
    e.lastBufferedRequest = new bi(r, i, n), f ? f.next = e.lastBufferedRequest : e.bufferedRequest = e.lastBufferedRequest, e.bufferedRequestCount += 1;
  } else
    qe(t, e, !1, o, r, i, n);
  return s;
}
function qe(t, e, r, i, n, o, s) {
  e.writelen = i, e.writecb = s, e.writing = !0, e.sync = !0, r ? t._writev(n, e.onwrite) : t._write(n, o, e.onwrite), e.sync = !1;
}
function Ii(t, e, r, i, n) {
  --e.pendingcb, r ? M(n, i) : n(i), t._writableState.errorEmitted = !0, t.emit("error", i);
}
function Ri(t) {
  t.writing = !1, t.writecb = null, t.length -= t.writelen, t.writelen = 0;
}
function Oi(t, e) {
  var r = t._writableState, i = r.sync, n = r.writecb;
  if (Ri(r), e) Ii(t, r, i, e, n);
  else {
    var o = zt(r);
    !o && !r.corked && !r.bufferProcessing && r.bufferedRequest && qt(t, r), i ? M(st, t, r, o, n) : st(t, r, o, n);
  }
}
function st(t, e, r, i) {
  r || Ci(t, e), e.pendingcb--, i(), Vt(t, e);
}
function Ci(t, e) {
  e.length === 0 && e.needDrain && (e.needDrain = !1, t.emit("drain"));
}
function qt(t, e) {
  e.bufferProcessing = !0;
  var r = e.bufferedRequest;
  if (t._writev && r && r.next) {
    var i = e.bufferedRequestCount, n = new Array(i), o = e.corkedRequestsFree;
    o.entry = r;
    for (var s = 0; r; )
      n[s] = r, r = r.next, s += 1;
    qe(t, e, !0, e.length, n, "", o.finish), e.pendingcb++, e.lastBufferedRequest = null, o.next ? (e.corkedRequestsFree = o.next, o.next = null) : e.corkedRequestsFree = new Jt(e);
  } else {
    for (; r; ) {
      var f = r.chunk, l = r.encoding, u = r.callback, h = e.objectMode ? 1 : f.length;
      if (qe(t, e, !1, h, f, l, u), r = r.next, e.writing)
        break;
    }
    r === null && (e.lastBufferedRequest = null);
  }
  e.bufferedRequestCount = 0, e.bufferedRequest = r, e.bufferProcessing = !1;
}
C.prototype._write = function(t, e, r) {
  r(new Error("not implemented"));
};
C.prototype._writev = null;
C.prototype.end = function(t, e, r) {
  var i = this._writableState;
  typeof t == "function" ? (r = t, t = null, e = null) : typeof e == "function" && (r = e, e = null), t != null && this.write(t, e), i.corked && (i.corked = 1, this.uncork()), !i.ending && !i.finished && Ai(this, i, r);
};
function zt(t) {
  return t.ending && t.length === 0 && t.bufferedRequest === null && !t.finished && !t.writing;
}
function ft(t, e) {
  e.prefinished || (e.prefinished = !0, t.emit("prefinish"));
}
function Vt(t, e) {
  var r = zt(e);
  return r && (e.pendingcb === 0 ? (ft(t, e), e.finished = !0, t.emit("finish")) : ft(t, e)), r;
}
function Ai(t, e, r) {
  e.ending = !0, Vt(t, e), r && (e.finished ? M(r) : t.once("finish", r)), e.ended = !0, t.writable = !1;
}
function Jt(t) {
  var e = this;
  this.next = null, this.entry = null, this.finish = function(r) {
    var i = e.entry;
    for (e.entry = null; i; ) {
      var n = i.callback;
      t.pendingcb--, n(r), i = i.next;
    }
    t.corkedRequestsFree ? t.corkedRequestsFree.next = e : t.corkedRequestsFree = e;
  };
}
se(F, S);
var at = Object.keys(C.prototype);
for (var Ue = 0; Ue < at.length; Ue++) {
  var ke = at[Ue];
  F.prototype[ke] || (F.prototype[ke] = C.prototype[ke]);
}
function F(t) {
  if (!(this instanceof F)) return new F(t);
  S.call(this, t), C.call(this, t), t && t.readable === !1 && (this.readable = !1), t && t.writable === !1 && (this.writable = !1), this.allowHalfOpen = !0, t && t.allowHalfOpen === !1 && (this.allowHalfOpen = !1), this.once("end", Ti);
}
function Ti() {
  this.allowHalfOpen || this._writableState.ended || M(Ni, this);
}
function Ni(t) {
  t.end();
}
se(U, F);
function Li(t) {
  this.afterTransform = function(e, r) {
    return Di(t, e, r);
  }, this.needTransform = !1, this.transforming = !1, this.writecb = null, this.writechunk = null, this.writeencoding = null;
}
function Di(t, e, r) {
  var i = t._transformState;
  i.transforming = !1;
  var n = i.writecb;
  if (!n) return t.emit("error", new Error("no writecb in Transform class"));
  i.writechunk = null, i.writecb = null, r != null && t.push(r), n(e);
  var o = t._readableState;
  o.reading = !1, (o.needReadable || o.length < o.highWaterMark) && t._read(o.highWaterMark);
}
function U(t) {
  if (!(this instanceof U)) return new U(t);
  F.call(this, t), this._transformState = new Li(this);
  var e = this;
  this._readableState.needReadable = !0, this._readableState.sync = !1, t && (typeof t.transform == "function" && (this._transform = t.transform), typeof t.flush == "function" && (this._flush = t.flush)), this.once("prefinish", function() {
    typeof this._flush == "function" ? this._flush(function(r) {
      lt(e, r);
    }) : lt(e);
  });
}
U.prototype.push = function(t, e) {
  return this._transformState.needTransform = !1, F.prototype.push.call(this, t, e);
};
U.prototype._transform = function(t, e, r) {
  throw new Error("Not implemented");
};
U.prototype._write = function(t, e, r) {
  var i = this._transformState;
  if (i.writecb = r, i.writechunk = t, i.writeencoding = e, !i.transforming) {
    var n = this._readableState;
    (i.needTransform || n.needReadable || n.length < n.highWaterMark) && this._read(n.highWaterMark);
  }
};
U.prototype._read = function(t) {
  var e = this._transformState;
  e.writechunk !== null && e.writecb && !e.transforming ? (e.transforming = !0, this._transform(e.writechunk, e.writeencoding, e.afterTransform)) : e.needTransform = !0;
};
function lt(t, e) {
  if (e) return t.emit("error", e);
  var r = t._writableState, i = t._transformState;
  if (r.length) throw new Error("Calling transform done when ws.length != 0");
  if (i.transforming) throw new Error("Calling transform done when still transforming");
  return t.push(null);
}
se(ae, U);
function ae(t) {
  if (!(this instanceof ae)) return new ae(t);
  U.call(this, t);
}
ae.prototype._transform = function(t, e, r) {
  r(null, t);
};
se(J, m);
J.Readable = S;
J.Writable = C;
J.Duplex = F;
J.Transform = U;
J.PassThrough = ae;
J.Stream = J;
function J() {
  m.call(this);
}
J.prototype.pipe = function(t, e) {
  var r = this;
  function i(h) {
    t.writable && t.write(h) === !1 && r.pause && r.pause();
  }
  r.on("data", i);
  function n() {
    r.readable && r.resume && r.resume();
  }
  t.on("drain", n), !t._isStdio && (!e || e.end !== !1) && (r.on("end", s), r.on("close", f));
  var o = !1;
  function s() {
    o || (o = !0, t.end());
  }
  function f() {
    o || (o = !0, typeof t.destroy == "function" && t.destroy());
  }
  function l(h) {
    if (u(), m.listenerCount(this, "error") === 0)
      throw h;
  }
  r.on("error", l), t.on("error", l);
  function u() {
    r.removeListener("data", i), t.removeListener("drain", n), r.removeListener("end", s), r.removeListener("close", f), r.removeListener("error", l), t.removeListener("error", l), r.removeListener("end", u), r.removeListener("close", u), t.removeListener("close", u);
  }
  return r.on("end", u), r.on("close", u), t.on("close", u), t.emit("pipe", r), t;
};
const xe = function(t) {
  return typeof t == "object" && t !== null && !Array.isArray(t);
};
class p extends Error {
  constructor(e, r, i, ...n) {
    Array.isArray(r) && (r = r.join(" ").trim()), super(r), Error.captureStackTrace !== void 0 && Error.captureStackTrace(this, p), this.code = e;
    for (const o of n)
      for (const s in o) {
        const f = o[s];
        this[s] = A(f) ? f.toString(i.encoding) : f == null ? f : JSON.parse(JSON.stringify(f));
      }
  }
}
const Yt = function(t) {
  const e = [];
  for (let r = 0, i = t.length; r < i; r++) {
    const n = t[r];
    if (n == null || n === !1)
      e[r] = { disabled: !0 };
    else if (typeof n == "string" || typeof n == "number")
      e[r] = { name: `${n}` };
    else if (xe(n)) {
      if (typeof n.name != "string")
        throw new p("CSV_OPTION_COLUMNS_MISSING_NAME", [
          "Option columns missing name:",
          `property "name" is required at position ${r}`,
          "when column is an object literal"
        ]);
      e[r] = n;
    } else
      throw new p("CSV_INVALID_COLUMN_DEFINITION", [
        "Invalid column definition:",
        "expect a string or a literal object,",
        `got ${JSON.stringify(n)} at position ${r}`
      ]);
  }
  return e;
};
class ut {
  constructor(e = 100) {
    this.size = e, this.length = 0, this.buf = a.allocUnsafe(e);
  }
  prepend(e) {
    if (A(e)) {
      const r = this.length + e.length;
      if (r >= this.size && (this.resize(), r >= this.size))
        throw Error("INVALID_BUFFER_STATE");
      const i = this.buf;
      this.buf = a.allocUnsafe(this.size), e.copy(this.buf, 0), i.copy(this.buf, e.length), this.length += e.length;
    } else {
      const r = this.length++;
      r === this.size && this.resize();
      const i = this.clone();
      this.buf[0] = e, i.copy(this.buf, 1, 0, r);
    }
  }
  append(e) {
    const r = this.length++;
    r === this.size && this.resize(), this.buf[r] = e;
  }
  clone() {
    return a.from(this.buf.slice(0, this.length));
  }
  resize() {
    const e = this.length;
    this.size = this.size * 2;
    const r = a.allocUnsafe(this.size);
    this.buf.copy(r, 0, 0, e), this.buf = r;
  }
  toString(e) {
    return e ? this.buf.toString(e, 0, this.length) : Uint8Array.prototype.slice.call(this.buf.slice(0, this.length));
  }
  toJSON() {
    return this.toString("utf8");
  }
  reset() {
    this.length = 0;
  }
}
const Fi = function(t) {
  const e = [
    // Basic Latin
    32,
    // [Space](https://www.fileformat.info/info/unicode/char/0020/index.htm)
    9,
    // [CHARACTER TABULATION (HT)](https://www.fileformat.info/info/unicode/char/0009/index.htm)
    10,
    // [LINE FEED (LF)](https://www.fileformat.info/info/unicode/char/000a/index.htm)
    13,
    // [CARRIAGE RETURN (CR)](https://www.fileformat.info/info/unicode/char/000d/index.htm)
    12,
    // [FORM FEED (FF)](https://www.fileformat.info/info/unicode/char/000c/index.htm)
    11,
    // [LINE TABULATION (VT)](https://www.fileformat.info/info/unicode/char/000b/index.htm)
    // Latin-1 Supplement
    160,
    // [NO-BREAK SPACE (NBSP)](https://www.fileformat.info/info/unicode/char/00a0/index.htm)
    // Ogham
    5760,
    // [OGHAM SPACE MARK](https://www.fileformat.info/info/unicode/char/1680/index.htm)
    // General Punctuation
    8192,
    // [EN QUAD](https://www.fileformat.info/info/unicode/char/2000/index.htm)
    8193,
    // [EM QUAD](https://www.fileformat.info/info/unicode/char/2001/index.htm)
    8194,
    // [EN SPACE](https://www.fileformat.info/info/unicode/char/2002/index.htm)
    8195,
    // [EM SPACE](https://www.fileformat.info/info/unicode/char/2003/index.htm)
    8196,
    // [THREE-PER-EM SPACE](https://www.fileformat.info/info/unicode/char/2004/index.htm)
    8197,
    // [FOUR-PER-EM SPACE](https://www.fileformat.info/info/unicode/char/2005/index.htm)
    8198,
    // [SIX-PER-EM SPACE](https://www.fileformat.info/info/unicode/char/2006/index.htm)
    8199,
    // [FIGURE SPACE](https://www.fileformat.info/info/unicode/char/2007/index.htm)
    8200,
    // [PUNCTUATION SPACE](https://www.fileformat.info/info/unicode/char/2008/index.htm)
    8201,
    // [THIN SPACE](https://www.fileformat.info/info/unicode/char/2009/index.htm)
    8202,
    // [HAIR SPACE](https://www.fileformat.info/info/unicode/char/200a/index.htm)
    8232,
    // [LINE SEPARATOR](https://www.fileformat.info/info/unicode/char/2028/index.htm)
    8233,
    // [PARAGRAPH SEPARATOR](https://www.fileformat.info/info/unicode/char/2029/index.htm)
    8239,
    // [NARROW NO-BREAK SPACE (NNBSP)](https://www.fileformat.info/info/unicode/char/202f/index.htm)
    8287,
    // [MEDIUM MATHEMATICAL SPACE (MMSP)](https://www.fileformat.info/info/unicode/char/205f/index.htm)
    12288,
    // [IDEOGRAPHIC SPACE](https://www.fileformat.info/info/unicode/char/3000/index.htm)
    65279
    // [ZERO WIDTH NO-BREAK SPACE (BOM)](https://www.fileformat.info/info/unicode/char/feff/index.htm)
  ].reduce((i, n) => {
    const o = a.from(
      String.fromCharCode(n),
      t.encoding
    );
    return n !== 63 && o.length === 1 && o[0] === 63 || i.push(o), i;
  }, []), r = new Uint8Array(256);
  for (const i of e) r[i[0]] = 1;
  return {
    bomSkipped: !1,
    bufBytesStart: 0,
    castField: t.cast_function,
    commenting: !1,
    delimiterBufPrevious: void 0,
    delimiterDiscovered: !1,
    // Current error encountered by a record
    error: void 0,
    enabled: t.from_line === 1,
    escaping: !1,
    escapeIsQuote: A(t.escape) && A(t.quote) && a.compare(t.escape, t.quote) === 0,
    // columns can be `false`, `true`, `Array`
    expectedRecordLength: Array.isArray(t.columns) ? t.columns.length : void 0,
    field: new ut(20),
    firstLineToHeaders: t.cast_first_line_to_header,
    needMoreDataSize: Math.max(
      // Skip if the remaining buffer smaller than comment
      t.comment !== null ? t.comment.length : 0,
      ...t.delimiter ? t.delimiter.map((i) => i.length) : [],
      // Auto discovery of delimiter is limited to 1 character
      t.delimiter_auto ? 1 : 0,
      // Skip if the remaining buffer can be escape sequence
      t.quote !== null ? t.quote.length : 0,
      ...e.map((i) => i.length)
    ),
    previousBuf: void 0,
    quoting: !1,
    stop: !1,
    rawBuffer: new ut(100),
    record: [],
    recordHasError: !1,
    record_length: 0,
    recordDelimiterMaxLength: t.record_delimiter.length === 0 ? 0 : Math.max(...t.record_delimiter.map((i) => i.length)),
    trimChars: [
      a.from(" ", t.encoding)[0],
      a.from("	", t.encoding)[0]
    ],
    wasQuoting: !1,
    wasRowDelimiter: !1,
    timchars: e,
    timcharFirstBytes: r
  };
}, Mi = function(t) {
  return t.replace(/([A-Z])/g, function(e, r) {
    return "_" + r.toLowerCase();
  });
}, ze = function(t) {
  const e = {};
  for (const i in t)
    e[Mi(i)] = t[i];
  if (e.encoding === void 0 || e.encoding === !0)
    e.encoding = "utf8";
  else if (e.encoding === null || e.encoding === !1)
    e.encoding = null;
  else if (typeof e.encoding != "string" && e.encoding !== null)
    throw new p(
      "CSV_INVALID_OPTION_ENCODING",
      [
        "Invalid option encoding:",
        "encoding must be a string or null to return a buffer,",
        `got ${JSON.stringify(e.encoding)}`
      ],
      e
    );
  if (e.bom === void 0 || e.bom === null || e.bom === !1)
    e.bom = !1;
  else if (e.bom !== !0)
    throw new p(
      "CSV_INVALID_OPTION_BOM",
      [
        "Invalid option bom:",
        "bom must be true,",
        `got ${JSON.stringify(e.bom)}`
      ],
      e
    );
  if (e.cast_function = null, e.cast === void 0 || e.cast === null || e.cast === !1 || e.cast === "")
    e.cast = void 0;
  else if (typeof e.cast == "function")
    e.cast_function = e.cast, e.cast = !0;
  else if (e.cast !== !0)
    throw new p(
      "CSV_INVALID_OPTION_CAST",
      [
        "Invalid option cast:",
        "cast must be true or a function,",
        `got ${JSON.stringify(e.cast)}`
      ],
      e
    );
  if (e.cast_date === void 0 || e.cast_date === null || e.cast_date === !1 || e.cast_date === "")
    e.cast_date = !1;
  else if (e.cast_date === !0)
    e.cast_date = function(i) {
      const n = Date.parse(i);
      return isNaN(n) ? i : new Date(n);
    };
  else if (typeof e.cast_date != "function")
    throw new p(
      "CSV_INVALID_OPTION_CAST_DATE",
      [
        "Invalid option cast_date:",
        "cast_date must be true or a function,",
        `got ${JSON.stringify(e.cast_date)}`
      ],
      e
    );
  if (e.cast_first_line_to_header = void 0, e.columns === !0)
    e.cast_first_line_to_header = void 0;
  else if (typeof e.columns == "function")
    e.cast_first_line_to_header = e.columns, e.columns = !0;
  else if (Array.isArray(e.columns))
    e.columns = Yt(e.columns);
  else if (e.columns === void 0 || e.columns === null || e.columns === !1)
    e.columns = !1;
  else
    throw new p(
      "CSV_INVALID_OPTION_COLUMNS",
      [
        "Invalid option columns:",
        "expect an array, a function or true,",
        `got ${JSON.stringify(e.columns)}`
      ],
      e
    );
  if (e.group_columns_by_name === void 0 || e.group_columns_by_name === null || e.group_columns_by_name === !1)
    e.group_columns_by_name = !1;
  else {
    if (e.group_columns_by_name !== !0)
      throw new p(
        "CSV_INVALID_OPTION_GROUP_COLUMNS_BY_NAME",
        [
          "Invalid option group_columns_by_name:",
          "expect an boolean,",
          `got ${JSON.stringify(e.group_columns_by_name)}`
        ],
        e
      );
    if (e.columns === !1)
      throw new p(
        "CSV_INVALID_OPTION_GROUP_COLUMNS_BY_NAME",
        [
          "Invalid option group_columns_by_name:",
          "the `columns` mode must be activated."
        ],
        e
      );
  }
  if (e.comment === void 0 || e.comment === null || e.comment === !1 || e.comment === "")
    e.comment = null;
  else if (typeof e.comment == "string" && (e.comment = a.from(e.comment, e.encoding)), !A(e.comment))
    throw new p(
      "CSV_INVALID_OPTION_COMMENT",
      [
        "Invalid option comment:",
        "comment must be a buffer or a string,",
        `got ${JSON.stringify(e.comment)}`
      ],
      e
    );
  if (e.comment_no_infix === void 0 || e.comment_no_infix === null || e.comment_no_infix === !1)
    e.comment_no_infix = !1;
  else if (e.comment_no_infix !== !0)
    throw new p(
      "CSV_INVALID_OPTION_COMMENT",
      [
        "Invalid option comment_no_infix:",
        "value must be a boolean,",
        `got ${JSON.stringify(e.comment_no_infix)}`
      ],
      e
    );
  if (e.delimiter_auto === void 0 || e.delimiter_auto === null || e.delimiter_auto === !1)
    e.delimiter_auto = !1;
  else if (e.delimiter_auto === !0)
    e.delimiter_auto = {};
  else if (!xe(e.delimiter_auto))
    throw new p(
      "CSV_INVALID_OPTION_DELIMITER_AUTO",
      [
        "Invalid option delimiter_auto:",
        "delimiter_auto must be a boolean or a configuration object,",
        `got ${JSON.stringify(e.delimiter_auto)}`
      ],
      e
    );
  if (e.delimiter_auto) {
    if (e.delimiter_auto.preferred === void 0)
      e.delimiter_auto.preferred = {
        44: 1.8,
        9: 1.8,
        59: 1.6,
        32: 1.6,
        58: 1.5,
        46: 1.4,
        47: 1.4
      };
    else if (!xe(e.delimiter_auto.preferred))
      throw new p(
        "CSV_INVALID_OPTION_DELIMITER_AUTO",
        [
          "Invalid option delimiter_auto:",
          "preferred must be an object,",
          `got ${JSON.stringify(e.delimiter_auto.preferred)}`
        ],
        e
      );
    if (e.delimiter_auto.score === void 0)
      e.delimiter_auto.score = (i, n) => (i.total - i.std) * (n.preferred[i.char_code] || 1);
    else if (typeof e.delimiter_auto.score != "function")
      throw new p(
        "CSV_INVALID_OPTION_DELIMITER_AUTO",
        [
          "Invalid option delimiter_auto:",
          "score must be a function,",
          `got ${JSON.stringify(e.delimiter_auto.score)}`
        ],
        e
      );
    if (e.delimiter_auto.size === void 0)
      e.delimiter_auto.size = 2048;
    else if (typeof e.delimiter_auto.size != "number")
      throw new p(
        "CSV_INVALID_OPTION_DELIMITER_AUTO",
        [
          "Invalid option delimiter_auto:",
          "size must be a number,",
          `got ${JSON.stringify(e.delimiter_auto.size)}`
        ],
        e
      );
  }
  const r = JSON.stringify(e.delimiter);
  if (e.delimiter_auto !== !1 && (e.delimiter = []), Array.isArray(e.delimiter) || ((e.delimiter === void 0 || e.delimiter === null || e.delimiter === !1) && (e.delimiter = a.from(",", e.encoding)), e.delimiter = [e.delimiter]), e.delimiter = e.delimiter.map(function(i) {
    if (typeof i == "string" && (i = a.from(i, e.encoding)), !A(i) || i.length === 0)
      throw new p(
        "CSV_INVALID_OPTION_DELIMITER",
        [
          "Invalid option delimiter:",
          "delimiter must be a non empty string or buffer or array of string|buffer,",
          `got ${r}`
        ],
        e
      );
    return i;
  }), e.escape === void 0 || e.escape === !0 ? e.escape = a.from('"', e.encoding) : typeof e.escape == "string" ? e.escape = a.from(e.escape, e.encoding) : (e.escape === null || e.escape === !1) && (e.escape = null), e.escape !== null && !A(e.escape))
    throw new Error(
      `Invalid Option: escape must be a buffer, a string or a boolean, got ${JSON.stringify(e.escape)}`
    );
  if (e.from === void 0 || e.from === null)
    e.from = 1;
  else if (typeof e.from == "string" && /\d+/.test(e.from) && (e.from = parseInt(e.from)), Number.isInteger(e.from)) {
    if (e.from < 0)
      throw new Error(
        `Invalid Option: from must be a positive integer, got ${JSON.stringify(t.from)}`
      );
  } else
    throw new Error(
      `Invalid Option: from must be an integer, got ${JSON.stringify(e.from)}`
    );
  if (e.from_line === void 0 || e.from_line === null)
    e.from_line = 1;
  else if (typeof e.from_line == "string" && /\d+/.test(e.from_line) && (e.from_line = parseInt(e.from_line)), Number.isInteger(e.from_line)) {
    if (e.from_line <= 0)
      throw new Error(
        `Invalid Option: from_line must be a positive integer greater than 0, got ${JSON.stringify(t.from_line)}`
      );
  } else
    throw new Error(
      `Invalid Option: from_line must be an integer, got ${JSON.stringify(t.from_line)}`
    );
  if (e.ignore_last_delimiters === void 0 || e.ignore_last_delimiters === null)
    e.ignore_last_delimiters = !1;
  else if (typeof e.ignore_last_delimiters == "number")
    e.ignore_last_delimiters = Math.floor(e.ignore_last_delimiters), e.ignore_last_delimiters === 0 && (e.ignore_last_delimiters = !1);
  else if (typeof e.ignore_last_delimiters != "boolean")
    throw new p(
      "CSV_INVALID_OPTION_IGNORE_LAST_DELIMITERS",
      [
        "Invalid option `ignore_last_delimiters`:",
        "the value must be a boolean value or an integer,",
        `got ${JSON.stringify(e.ignore_last_delimiters)}`
      ],
      e
    );
  if (e.ignore_last_delimiters === !0 && e.columns === !1)
    throw new p(
      "CSV_IGNORE_LAST_DELIMITERS_REQUIRES_COLUMNS",
      [
        "The option `ignore_last_delimiters`",
        "requires the activation of the `columns` option"
      ],
      e
    );
  if (e.info === void 0 || e.info === null || e.info === !1)
    e.info = !1;
  else if (e.info !== !0)
    throw new Error(
      `Invalid Option: info must be true, got ${JSON.stringify(e.info)}`
    );
  if (e.max_record_size === void 0 || e.max_record_size === null || e.max_record_size === !1)
    e.max_record_size = 0;
  else if (!(Number.isInteger(e.max_record_size) && e.max_record_size >= 0)) if (typeof e.max_record_size == "string" && /\d+/.test(e.max_record_size))
    e.max_record_size = parseInt(e.max_record_size);
  else
    throw new Error(
      `Invalid Option: max_record_size must be a positive integer, got ${JSON.stringify(e.max_record_size)}`
    );
  if (e.objname === void 0 || e.objname === null || e.objname === !1)
    e.objname = void 0;
  else if (A(e.objname)) {
    if (e.objname.length === 0)
      throw new Error("Invalid Option: objname must be a non empty buffer");
    e.encoding === null || (e.objname = e.objname.toString(e.encoding));
  } else if (typeof e.objname == "string") {
    if (e.objname.length === 0)
      throw new Error("Invalid Option: objname must be a non empty string");
  } else if (typeof e.objname != "number") throw new Error(
    `Invalid Option: objname must be a string or a buffer, got ${e.objname}`
  );
  if (e.objname !== void 0) {
    if (typeof e.objname == "number") {
      if (e.columns !== !1)
        throw Error(
          "Invalid Option: objname index cannot be combined with columns or be defined as a field"
        );
    } else if (e.columns === !1)
      throw Error(
        "Invalid Option: objname field must be combined with columns or be defined as an index"
      );
  }
  if (e.on_record === void 0 || e.on_record === null)
    e.on_record = void 0;
  else if (typeof e.on_record != "function")
    throw new p(
      "CSV_INVALID_OPTION_ON_RECORD",
      [
        "Invalid option `on_record`:",
        "expect a function,",
        `got ${JSON.stringify(e.on_record)}`
      ],
      e
    );
  if (e.on_skip !== void 0 && e.on_skip !== null && typeof e.on_skip != "function")
    throw new Error(
      `Invalid Option: on_skip must be a function, got ${JSON.stringify(e.on_skip)}`
    );
  if (e.quote === null || e.quote === !1 || e.quote === "")
    e.quote = null;
  else if (e.quote === void 0 || e.quote === !0 ? e.quote = a.from('"', e.encoding) : typeof e.quote == "string" && (e.quote = a.from(e.quote, e.encoding)), !A(e.quote))
    throw new Error(
      `Invalid Option: quote must be a buffer or a string, got ${JSON.stringify(e.quote)}`
    );
  if (e.raw === void 0 || e.raw === null || e.raw === !1)
    e.raw = !1;
  else if (e.raw !== !0)
    throw new Error(
      `Invalid Option: raw must be true, got ${JSON.stringify(e.raw)}`
    );
  if (e.record_delimiter === void 0)
    e.record_delimiter = [];
  else if (typeof e.record_delimiter == "string" || A(e.record_delimiter)) {
    if (e.record_delimiter.length === 0)
      throw new p(
        "CSV_INVALID_OPTION_RECORD_DELIMITER",
        [
          "Invalid option `record_delimiter`:",
          "value must be a non empty string or buffer,",
          `got ${JSON.stringify(e.record_delimiter)}`
        ],
        e
      );
    e.record_delimiter = [e.record_delimiter];
  } else if (!Array.isArray(e.record_delimiter))
    throw new p(
      "CSV_INVALID_OPTION_RECORD_DELIMITER",
      [
        "Invalid option `record_delimiter`:",
        "value must be a string, a buffer or array of string|buffer,",
        `got ${JSON.stringify(e.record_delimiter)}`
      ],
      e
    );
  if (e.record_delimiter = e.record_delimiter.map(function(i, n) {
    if (typeof i != "string" && !A(i))
      throw new p(
        "CSV_INVALID_OPTION_RECORD_DELIMITER",
        [
          "Invalid option `record_delimiter`:",
          "value must be a string, a buffer or array of string|buffer",
          `at index ${n},`,
          `got ${JSON.stringify(i)}`
        ],
        e
      );
    if (i.length === 0)
      throw new p(
        "CSV_INVALID_OPTION_RECORD_DELIMITER",
        [
          "Invalid option `record_delimiter`:",
          "value must be a non empty string or buffer",
          `at index ${n},`,
          `got ${JSON.stringify(i)}`
        ],
        e
      );
    return typeof i == "string" && (i = a.from(i, e.encoding)), i;
  }), typeof e.relax_column_count != "boolean") if (e.relax_column_count === void 0 || e.relax_column_count === null)
    e.relax_column_count = !1;
  else
    throw new Error(
      `Invalid Option: relax_column_count must be a boolean, got ${JSON.stringify(e.relax_column_count)}`
    );
  if (typeof e.relax_column_count_less != "boolean") if (e.relax_column_count_less === void 0 || e.relax_column_count_less === null)
    e.relax_column_count_less = !1;
  else
    throw new Error(
      `Invalid Option: relax_column_count_less must be a boolean, got ${JSON.stringify(e.relax_column_count_less)}`
    );
  if (typeof e.relax_column_count_more != "boolean") if (e.relax_column_count_more === void 0 || e.relax_column_count_more === null)
    e.relax_column_count_more = !1;
  else
    throw new Error(
      `Invalid Option: relax_column_count_more must be a boolean, got ${JSON.stringify(e.relax_column_count_more)}`
    );
  if (typeof e.relax_quotes != "boolean") if (e.relax_quotes === void 0 || e.relax_quotes === null)
    e.relax_quotes = !1;
  else
    throw new Error(
      `Invalid Option: relax_quotes must be a boolean, got ${JSON.stringify(e.relax_quotes)}`
    );
  if (typeof e.skip_empty_lines != "boolean") if (e.skip_empty_lines === void 0 || e.skip_empty_lines === null)
    e.skip_empty_lines = !1;
  else
    throw new Error(
      `Invalid Option: skip_empty_lines must be a boolean, got ${JSON.stringify(e.skip_empty_lines)}`
    );
  if (typeof e.skip_records_with_empty_values != "boolean") if (e.skip_records_with_empty_values === void 0 || e.skip_records_with_empty_values === null)
    e.skip_records_with_empty_values = !1;
  else
    throw new Error(
      `Invalid Option: skip_records_with_empty_values must be a boolean, got ${JSON.stringify(e.skip_records_with_empty_values)}`
    );
  if (typeof e.skip_records_with_error != "boolean") if (e.skip_records_with_error === void 0 || e.skip_records_with_error === null)
    e.skip_records_with_error = !1;
  else
    throw new Error(
      `Invalid Option: skip_records_with_error must be a boolean, got ${JSON.stringify(e.skip_records_with_error)}`
    );
  if (e.rtrim === void 0 || e.rtrim === null || e.rtrim === !1)
    e.rtrim = !1;
  else if (e.rtrim !== !0)
    throw new Error(
      `Invalid Option: rtrim must be a boolean, got ${JSON.stringify(e.rtrim)}`
    );
  if (e.ltrim === void 0 || e.ltrim === null || e.ltrim === !1)
    e.ltrim = !1;
  else if (e.ltrim !== !0)
    throw new Error(
      `Invalid Option: ltrim must be a boolean, got ${JSON.stringify(e.ltrim)}`
    );
  if (e.trim === void 0 || e.trim === null || e.trim === !1)
    e.trim = !1;
  else if (e.trim !== !0)
    throw new Error(
      `Invalid Option: trim must be a boolean, got ${JSON.stringify(e.trim)}`
    );
  if (e.trim === !0 && t.ltrim !== !1 ? e.ltrim = !0 : e.ltrim !== !0 && (e.ltrim = !1), e.trim === !0 && t.rtrim !== !1 ? e.rtrim = !0 : e.rtrim !== !0 && (e.rtrim = !1), e.to === void 0 || e.to === null)
    e.to = -1;
  else if (e.to !== -1)
    if (typeof e.to == "string" && /\d+/.test(e.to) && (e.to = parseInt(e.to)), Number.isInteger(e.to)) {
      if (e.to <= 0)
        throw new Error(
          `Invalid Option: to must be a positive integer greater than 0, got ${JSON.stringify(t.to)}`
        );
    } else
      throw new Error(
        `Invalid Option: to must be an integer, got ${JSON.stringify(t.to)}`
      );
  if (e.to_line === void 0 || e.to_line === null)
    e.to_line = -1;
  else if (e.to_line !== -1)
    if (typeof e.to_line == "string" && /\d+/.test(e.to_line) && (e.to_line = parseInt(e.to_line)), Number.isInteger(e.to_line)) {
      if (e.to_line <= 0)
        throw new Error(
          `Invalid Option: to_line must be a positive integer greater than 0, got ${JSON.stringify(t.to_line)}`
        );
    } else
      throw new Error(
        `Invalid Option: to_line must be an integer, got ${JSON.stringify(t.to_line)}`
      );
  return e;
}, Bi = function(t, e) {
  e || ({ delimiter_auto: e } = ze({ delimiter_auto: !0 })), typeof t == "string" && (t = a.from(t)), A(t) && (t = ((n) => {
    const o = [], s = Wt({ delimiter: [] }), f = (h) => o.push(h), l = () => {
    }, u = s.parse(n, !0, f, l);
    if (u !== void 0) throw u;
    return o;
  })(t));
  const r = Array(127).fill().map(() => ({ lines: [] }));
  t.map(([n], o) => {
    for (let s = 0, f = n.length; s < f; s++) {
      const l = n.charCodeAt(s);
      r[l].lines[o] === void 0 && (r[l].lines[o] = 0), r[l].lines[o]++;
    }
  }), r.map((n, o) => {
    n.char_code = o, n.std = Ui(n.lines), n.total = n.lines.reduce((s, f) => s + f, 0), n.preferred = !!e.preferred[o], n.score = e.score(n, e);
  });
  const i = r.reduce(
    (n, o) => n.score > o.score ? n : o,
    {}
  );
  return String.fromCharCode(i.char_code);
}, Ui = function(t) {
  const e = t.length;
  if (e === 0) return 0;
  const r = t.reduce((i, n) => i + n) / e;
  return Math.sqrt(
    t.map((i) => Math.pow(i - r, 2)).reduce((i, n) => i + n) / e
  );
}, ht = function(t) {
  return t.every(
    (e) => e == null || e.toString && e.toString().trim() === ""
  );
}, ki = 13, Pi = 10, ie = {
  // Note, the following are equals:
  // Buffer.from("\ufeff")
  // Buffer.from([239, 187, 191])
  // Buffer.from('EFBBBF', 'hex')
  utf8: a.from([239, 187, 191]),
  // Note, the following are equals:
  // Buffer.from "\ufeff", 'utf16le
  // Buffer.from([255, 254])
  utf16le: a.from([255, 254])
}, Wt = function(t = {}) {
  const e = {
    bytes: 0,
    bytes_records: 0,
    comment_lines: 0,
    empty_lines: 0,
    invalid_field_length: 0,
    lines: 1,
    records: 0
  }, r = ze(t);
  return {
    info: e,
    original_options: t,
    options: r,
    state: Fi(r),
    __needMoreData: function(i, n, o) {
      if (o) return !1;
      const { encoding: s, escape: f, quote: l } = this.options, { quoting: u, needMoreDataSize: h, recordDelimiterMaxLength: c } = this.state, b = n - i - 1, w = Math.max(
        h,
        // Skip if the remaining buffer smaller than record delimiter
        // If "record_delimiter" is yet to be discovered:
        // 1. It is equals to `[]` and "recordDelimiterMaxLength" equals `0`
        // 2. We set the length to windows line ending in the current encoding
        // Note, that encoding is known from user or bom discovery at that point
        // recordDelimiterMaxLength,
        c === 0 ? a.from(`\r
`, s).length : c,
        // Skip if remaining buffer can be an escaped quote
        u ? (f === null ? 0 : f.length) + l.length : 0,
        // Skip if remaining buffer can be record delimiter following the closing quote
        u ? l.length + c : 0
      );
      return b < w;
    },
    // Central parser implementation
    parse: function(i, n, o, s) {
      const {
        bom: f,
        comment_no_infix: l,
        delimiter_auto: u,
        encoding: h,
        from_line: c,
        ltrim: b,
        max_record_size: w,
        raw: T,
        relax_quotes: E,
        rtrim: N,
        skip_empty_lines: I,
        to: v,
        to_line: x
      } = this.options;
      let { comment: k, escape: $, quote: B, record_delimiter: Ce } = this.options;
      const {
        bomSkipped: Qt,
        delimiterDiscovered: Ht,
        delimiterBufPrevious: ce,
        rawBuffer: Gt,
        escapeIsQuote: Zt
      } = this.state;
      if (!Ht && u) {
        let y;
        if (ce === void 0 ? y = i : ce !== void 0 && i === void 0 ? y = ce : y = a.concat([ce, i]), i = void 0, n || y.length > u.size)
          this.options.delimiter = [
            a.from(
              Bi(y, this.options.delimiter_auto)
            )
          ], this.state.previousBuf = y, this.state.delimiterBufPrevious = void 0, this.state.delimiterDiscovered = !0;
        else {
          this.state.delimiterBufPrevious = y;
          return;
        }
      }
      const { previousBuf: de } = this.state;
      let _;
      if (de === void 0)
        if (i === void 0) {
          s();
          return;
        } else
          _ = i;
      else de !== void 0 && i === void 0 ? _ = de : _ = a.concat([de, i]);
      if (Qt === !1)
        if (f === !1)
          this.state.bomSkipped = !0;
        else if (_.length < 3) {
          if (n === !1) {
            this.state.previousBuf = _;
            return;
          }
        } else {
          for (const y in ie)
            if (ie[y].compare(_, 0, ie[y].length) === 0) {
              const Y = ie[y].length;
              this.state.bufBytesStart += Y, _ = _.slice(Y);
              const pe = ze({
                ...this.original_options,
                encoding: y
              });
              for (const R in pe)
                this.options[R] = pe[R];
              ({ comment: k, escape: $, quote: B } = this.options);
              break;
            }
          this.state.bomSkipped = !0;
        }
      const Ae = _.length;
      let d;
      for (d = 0; d < Ae && !this.__needMoreData(d, Ae, n); d++) {
        if (this.state.wasRowDelimiter === !0 && (this.info.lines++, this.state.wasRowDelimiter = !1), x !== -1 && this.info.lines > x) {
          this.state.stop = !0, s();
          return;
        }
        this.state.quoting === !1 && Ce.length === 0 && this.__autoDiscoverRecordDelimiter(
          _,
          d
        ) && (Ce = this.options.record_delimiter);
        const y = _[d];
        if (T === !0 && Gt.append(y), (y === ki || y === Pi) && this.state.wasRowDelimiter === !1 && (this.state.wasRowDelimiter = !0), this.state.escaping === !0)
          this.state.escaping = !1;
        else {
          if ($ !== null && this.state.quoting === !0 && this.__isEscape(_, d, y) && d + $.length < Ae)
            if (Zt) {
              if (this.__isQuote(_, d + $.length)) {
                this.state.escaping = !0, d += $.length - 1;
                continue;
              }
            } else {
              this.state.escaping = !0, d += $.length - 1;
              continue;
            }
          if (this.state.commenting === !1 && this.__isQuote(_, d))
            if (this.state.quoting === !0) {
              const R = _[d + B.length], X = N && this.__isCharTrimable(_, d + B.length), q = k !== null && this.__compareBytes(k, _, d + B.length, R), K = this.__isDelimiter(
                _,
                d + B.length,
                R
              ), me = Ce.length === 0 ? this.__autoDiscoverRecordDelimiter(_, d + B.length) : this.__isRecordDelimiter(R, _, d + B.length);
              if ($ !== null && this.__isEscape(_, d, y) && this.__isQuote(_, d + $.length))
                d += $.length - 1;
              else if (!R || K || me || q || X) {
                this.state.quoting = !1, this.state.wasQuoting = !0, d += B.length - 1;
                continue;
              } else if (E === !1) {
                const Xe = this.__error(
                  new p(
                    "CSV_INVALID_CLOSING_QUOTE",
                    [
                      "Invalid Closing Quote:",
                      `got "${String.fromCharCode(R)}"`,
                      `at line ${this.info.lines}`,
                      "instead of delimiter, record delimiter, trimable character",
                      "(if activated) or comment"
                    ],
                    this.options,
                    this.__infoField()
                  )
                );
                if (Xe !== void 0) return Xe;
              } else
                this.state.quoting = !1, this.state.wasQuoting = !0, this.state.field.prepend(B), d += B.length - 1;
            } else if (this.state.field.length !== 0) {
              if (E === !1) {
                const R = this.__infoField(), X = Object.keys(ie).map(
                  (K) => ie[K].equals(this.state.field.toString()) ? K : !1
                ).filter(Boolean)[0], q = this.__error(
                  new p(
                    "INVALID_OPENING_QUOTE",
                    [
                      "Invalid Opening Quote:",
                      `a quote is found on field ${JSON.stringify(R.column)} at line ${R.lines}, value is ${JSON.stringify(this.state.field.toString(h))}`,
                      X ? `(${X} bom)` : void 0
                    ],
                    this.options,
                    R,
                    {
                      field: this.state.field
                    }
                  )
                );
                if (q !== void 0) return q;
              }
            } else {
              this.state.quoting = !0, d += B.length - 1;
              continue;
            }
          if (this.state.quoting === !1) {
            const R = this.__isRecordDelimiter(
              y,
              _,
              d
            );
            if (R !== 0) {
              if (this.state.commenting && this.state.wasQuoting === !1 && this.state.record.length === 0 && this.state.field.length === 0)
                this.info.comment_lines++;
              else {
                if (this.state.enabled === !1 && this.info.lines + (this.state.wasRowDelimiter === !0 ? 1 : 0) >= c) {
                  this.state.enabled = !0, this.__resetField(), this.__resetRecord(), d += R - 1;
                  continue;
                }
                if (I === !0 && this.state.wasQuoting === !1 && this.state.record.length === 0 && this.state.field.length === 0) {
                  this.info.empty_lines++, d += R - 1;
                  continue;
                }
                this.info.bytes = this.state.bufBytesStart + d;
                const K = this.__onField();
                if (K !== void 0) return K;
                this.info.bytes = this.state.bufBytesStart + d + R;
                const me = this.__onRecord(o);
                if (me !== void 0) return me;
                if (v !== -1 && this.info.records >= v) {
                  this.state.stop = !0, s();
                  return;
                }
              }
              this.state.commenting = !1, d += R - 1;
              continue;
            }
            if (this.state.commenting)
              continue;
            if (k !== null && (l === !1 || this.state.record.length === 0 && this.state.field.length === 0) && this.__compareBytes(k, _, d, y) !== 0) {
              this.state.commenting = !0;
              continue;
            }
            const X = this.__isDelimiter(_, d, y);
            if (X !== 0) {
              this.info.bytes = this.state.bufBytesStart + d;
              const q = this.__onField();
              if (q !== void 0) return q;
              d += X - 1;
              continue;
            }
          }
        }
        if (this.state.commenting === !1 && w !== 0 && this.state.record_length + this.state.field.length > w)
          return this.__error(
            new p(
              "CSV_MAX_RECORD_SIZE",
              [
                "Max Record Size:",
                "record exceed the maximum number of tolerated bytes",
                `of ${w}`,
                `at line ${this.info.lines}`
              ],
              this.options,
              this.__infoField()
            )
          );
        const Y = b === !1 || this.state.quoting === !0 || this.state.field.length !== 0 || !this.__isCharTrimable(_, d), pe = N === !1 || this.state.wasQuoting === !1;
        if (Y === !0 && pe === !0)
          this.state.field.append(y);
        else {
          if (N === !0 && !this.__isCharTrimable(_, d))
            return this.__error(
              new p(
                "CSV_NON_TRIMABLE_CHAR_AFTER_CLOSING_QUOTE",
                [
                  "Invalid Closing Quote:",
                  "found non trimable byte after quote",
                  `at line ${this.info.lines}`
                ],
                this.options,
                this.__infoField()
              )
            );
          Y === !1 && (d += this.__isCharTrimable(_, d) - 1);
          continue;
        }
      }
      if (n === !0)
        if (this.state.quoting === !0) {
          const y = this.__error(
            new p(
              "CSV_QUOTE_NOT_CLOSED",
              [
                "Quote Not Closed:",
                `the parsing is finished with an opening quote at line ${this.info.lines}`
              ],
              this.options,
              this.__infoField()
            )
          );
          if (y !== void 0) return y;
        } else if (this.state.wasQuoting === !0 || this.state.record.length !== 0 || this.state.field.length !== 0) {
          this.info.bytes = this.state.bufBytesStart + d;
          const y = this.__onField();
          if (y !== void 0) return y;
          const Y = this.__onRecord(o);
          if (Y !== void 0) return Y;
        } else this.state.wasRowDelimiter === !0 ? this.info.empty_lines++ : this.state.commenting === !0 && this.info.comment_lines++;
      else
        this.state.bufBytesStart += d, this.state.previousBuf = _.slice(d);
      this.state.wasRowDelimiter === !0 && (this.info.lines++, this.state.wasRowDelimiter = !1);
    },
    __onRecord: function(i) {
      const {
        columns: n,
        group_columns_by_name: o,
        encoding: s,
        info: f,
        from: l,
        relax_column_count: u,
        relax_column_count_less: h,
        relax_column_count_more: c,
        raw: b,
        skip_records_with_empty_values: w
      } = this.options, { enabled: T, record: E } = this.state;
      if (T === !1)
        return this.__resetRecord();
      const N = E.length;
      if (n === !0) {
        if (w === !0 && ht(E)) {
          this.__resetRecord();
          return;
        }
        return this.__firstLineToColumns(E);
      }
      if (n === !1 && this.info.records === 0 && (this.state.expectedRecordLength = N), N !== this.state.expectedRecordLength) {
        const I = n === !1 ? new p(
          "CSV_RECORD_INCONSISTENT_FIELDS_LENGTH",
          [
            "Invalid Record Length:",
            `expect ${this.state.expectedRecordLength},`,
            `got ${N} on line ${this.info.lines}`
          ],
          this.options,
          this.__infoField(),
          {
            record: E
          }
        ) : new p(
          "CSV_RECORD_INCONSISTENT_COLUMNS",
          [
            "Invalid Record Length:",
            `columns length is ${n.length},`,
            // rename columns
            `got ${N} on line ${this.info.lines}`
          ],
          this.options,
          this.__infoField(),
          {
            record: E
          }
        );
        if (u === !0 || h === !0 && N < this.state.expectedRecordLength || c === !0 && N > this.state.expectedRecordLength)
          this.info.invalid_field_length++, this.state.error = I;
        else {
          const v = this.__error(I);
          if (v) return v;
        }
      }
      if (w === !0 && ht(E)) {
        this.__resetRecord();
        return;
      }
      if (this.state.recordHasError === !0) {
        this.__resetRecord(), this.state.recordHasError = !1;
        return;
      }
      if (this.info.records++, l === 1 || this.info.records >= l) {
        const { objname: I } = this.options;
        if (n !== !1) {
          const v = {};
          for (let x = 0, k = E.length; x < k; x++)
            n[x] === void 0 || n[x].disabled || (o === !0 && Object.hasOwn(v, n[x].name) ? Array.isArray(v[n[x].name]) ? v[n[x].name] = v[n[x].name].concat(E[x]) : v[n[x].name] = [v[n[x].name], E[x]] : Object.defineProperty(v, n[x].name, {
              value: E[x],
              enumerable: !0,
              writable: !0,
              configurable: !0
            }));
          if (b === !0 || f === !0) {
            const x = Object.assign(
              { record: v },
              b === !0 ? { raw: this.state.rawBuffer.toString(s) } : {},
              f === !0 ? { info: this.__infoRecord() } : {}
            ), k = this.__push(
              I === void 0 ? x : [v[I], x],
              i
            );
            if (k)
              return k;
          } else {
            const x = this.__push(
              I === void 0 ? v : [v[I], v],
              i
            );
            if (x)
              return x;
          }
        } else if (b === !0 || f === !0) {
          const v = Object.assign(
            { record: E },
            b === !0 ? { raw: this.state.rawBuffer.toString(s) } : {},
            f === !0 ? { info: this.__infoRecord() } : {}
          ), x = this.__push(
            I === void 0 ? v : [E[I], v],
            i
          );
          if (x)
            return x;
        } else {
          const v = this.__push(
            I === void 0 ? E : [E[I], E],
            i
          );
          if (v)
            return v;
        }
      }
      this.__resetRecord();
    },
    __firstLineToColumns: function(i) {
      const { firstLineToHeaders: n } = this.state;
      try {
        const o = n === void 0 ? i : n.call(null, i);
        if (!Array.isArray(o))
          return this.__error(
            new p(
              "CSV_INVALID_COLUMN_MAPPING",
              [
                "Invalid Column Mapping:",
                "expect an array from column function,",
                `got ${JSON.stringify(o)}`
              ],
              this.options,
              this.__infoField(),
              {
                headers: o
              }
            )
          );
        const s = Yt(o);
        this.state.expectedRecordLength = s.length, this.options.columns = s, this.__resetRecord();
        return;
      } catch (o) {
        return o;
      }
    },
    __resetRecord: function() {
      this.options.raw === !0 && this.state.rawBuffer.reset(), this.state.error = void 0, this.state.record = [], this.state.record_length = 0;
    },
    __onField: function() {
      const { cast: i, encoding: n, rtrim: o, max_record_size: s } = this.options, { enabled: f, wasQuoting: l } = this.state;
      if (f === !1)
        return this.__resetField();
      let u = this.state.field.toString(n);
      if (o === !0 && l === !1 && (u = u.trimRight()), i === !0) {
        const [h, c] = this.__cast(u);
        if (h !== void 0) return h;
        u = c;
      }
      this.state.record.push(u), s !== 0 && typeof u == "string" && (this.state.record_length += u.length), this.__resetField();
    },
    __resetField: function() {
      this.state.field.reset(), this.state.wasQuoting = !1;
    },
    __push: function(i, n) {
      const { on_record: o } = this.options;
      if (o !== void 0) {
        const s = this.__infoRecord();
        try {
          i = o.call(null, i, s);
        } catch (f) {
          return f;
        }
        if (i == null)
          return;
      }
      this.info.bytes_records += this.info.bytes, n(i);
    },
    // Return a tuple with the error and the casted value
    __cast: function(i) {
      const { columns: n, relax_column_count: o } = this.options;
      if (Array.isArray(n) === !0 && o && this.options.columns.length <= this.state.record.length)
        return [void 0, void 0];
      if (this.state.castField !== null)
        try {
          const f = this.__infoField();
          return [void 0, this.state.castField.call(null, i, f)];
        } catch (f) {
          return [f];
        }
      if (this.__isFloat(i))
        return [void 0, parseFloat(i)];
      if (this.options.cast_date !== !1) {
        const f = this.__infoField();
        return [void 0, this.options.cast_date.call(null, i, f)];
      }
      return [void 0, i];
    },
    __compareBytes: function(i, n, o, s) {
      if (i[0] !== s) return 0;
      const f = i.length;
      for (let l = 1; l < f; l++)
        if (i[l] !== n[o + l]) return 0;
      return f;
    },
    // Helper to test if a character is trimable
    __isCharTrimable: function(i, n) {
      const { timchars: o, timcharFirstBytes: s } = this.state, f = i[n];
      if (f === void 0 || s[f] === 0) return 0;
      e: for (let l = 0; l < o.length; l++) {
        const u = o[l];
        for (let h = 0; h < u.length; h++)
          if (u[h] !== i[n + h]) continue e;
        return u.length;
      }
      return 0;
    },
    __isDelimiter: function(i, n, o) {
      const { delimiter: s, ignore_last_delimiters: f } = this.options;
      if (f === !0 && this.state.record.length === this.options.columns.length - 1)
        return 0;
      if (f !== !1 && typeof f == "number" && this.state.record.length === f - 1)
        return 0;
      e: for (let l = 0; l < s.length; l++) {
        const u = s[l];
        if (u[0] === o) {
          for (let h = 1; h < u.length; h++)
            if (u[h] !== i[n + h]) continue e;
          return u.length;
        }
      }
      return 0;
    },
    __isEscape: function(i, n, o) {
      const { escape: s } = this.options;
      if (s === null) return !1;
      const f = s.length;
      if (s[0] === o) {
        for (let l = 0; l < f; l++)
          if (s[l] !== i[n + l])
            return !1;
        return !0;
      }
      return !1;
    },
    __isFloat: function(i) {
      return i - parseFloat(i) + 1 >= 0;
    },
    // Keep it in case we implement the `cast_int` option
    // __isInt(value){
    //   // return Number.isInteger(parseInt(value))
    //   // return !isNaN( parseInt( obj ) );
    //   return /^(\-|\+)?[1-9][0-9]*$/.test(value)
    // }
    __isQuote: function(i, n) {
      const { quote: o } = this.options;
      if (o === null) return !1;
      const s = o.length;
      for (let f = 0; f < s; f++)
        if (o[f] !== i[n + f])
          return !1;
      return !0;
    },
    __isRecordDelimiter: function(i, n, o) {
      const { record_delimiter: s } = this.options, f = s.length;
      e: for (let l = 0; l < f; l++) {
        const u = s[l], h = u.length;
        if (u[0] === i) {
          for (let c = 1; c < h; c++)
            if (u[c] !== n[o + c])
              continue e;
          return u.length;
        }
      }
      return 0;
    },
    __autoDiscoverRecordDelimiter: function(i, n) {
      const { encoding: o } = this.options, s = [
        // Important, the windows line ending must be before mac os 9
        a.from(`\r
`, o),
        a.from(`
`, o),
        a.from("\r", o)
      ];
      e: for (let f = 0; f < s.length; f++) {
        const l = s[f].length;
        for (let u = 0; u < l; u++)
          if (s[f][u] !== i[n + u])
            continue e;
        return this.options.record_delimiter.push(s[f]), this.state.recordDelimiterMaxLength = s[f].length, s[f].length;
      }
      return 0;
    },
    __error: function(i) {
      const { encoding: n, raw: o, skip_records_with_error: s } = this.options, f = typeof i == "string" ? new Error(i) : i;
      if (s) {
        if (this.state.recordHasError = !0, this.options.on_skip !== void 0)
          try {
            this.options.on_skip(
              f,
              o ? this.state.rawBuffer.toString(n) : void 0
            );
          } catch (l) {
            return l;
          }
        return;
      } else
        return f;
    },
    __infoDataSet: function() {
      return {
        ...this.info,
        columns: this.options.columns
      };
    },
    __infoRecord: function() {
      const { columns: i, raw: n, encoding: o } = this.options;
      return {
        ...this.__infoDataSet(),
        bytes_records: this.info.bytes,
        error: this.state.error,
        header: i === !0,
        index: this.state.record.length,
        raw: n ? this.state.rawBuffer.toString(o) : void 0
      };
    },
    __infoField: function() {
      const { columns: i } = this.options, n = Array.isArray(i), o = this.info.bytes_records;
      return {
        ...this.__infoRecord(),
        bytes_records: o,
        column: n === !0 ? i.length > this.state.record.length ? i[this.state.record.length].name : null : this.state.record.length,
        quoting: this.state.wasQuoting
      };
    }
  };
};
class ji extends U {
  constructor(e = {}) {
    super({ readableObjectMode: !0, ...e, encoding: null }), this.api = Wt({
      on_skip: (r, i) => {
        this.emit("skip", r, i);
      },
      ...e
    }), this.state = this.api.state, this.options = this.api.options, this.info = this.api.info;
  }
  // Implementation of `Transform._transform`
  _transform(e, r, i) {
    if (this.state.stop === !0)
      return;
    const n = this.api.parse(
      e,
      !1,
      (o) => {
        this.push(o);
      },
      () => {
        this.push(null), this.end(), this.on("end", this.destroy);
      }
    );
    n !== void 0 && (this.state.stop = !0), i(n);
  }
  // Implementation of `Transform._flush`
  _flush(e) {
    if (this.state.stop === !0)
      return;
    const r = this.api.parse(
      void 0,
      !0,
      (i) => {
        this.push(i);
      },
      () => {
        this.push(null), this.on("end", this.destroy);
      }
    );
    e(r);
  }
}
const $i = function() {
  let t, e, r;
  for (const n in arguments) {
    const o = arguments[n], s = typeof o;
    if (t === void 0 && (typeof o == "string" || A(o)))
      t = o;
    else if (e === void 0 && xe(o))
      e = o;
    else if (r === void 0 && s === "function")
      r = o;
    else
      throw new p(
        "CSV_INVALID_ARGUMENT",
        ["Invalid argument:", `got ${JSON.stringify(o)} at index ${n}`],
        e || {}
      );
  }
  const i = new ji(e);
  if (r) {
    const n = e === void 0 || e.objname === void 0 ? [] : /* @__PURE__ */ Object.create(null);
    i.on("readable", function() {
      let o;
      for (; (o = this.read()) !== null; )
        e === void 0 || e.objname === void 0 ? n.push(o) : Object.assign(n, {
          [o[0]]: o[1]
          // writable: true,
          // enumerable: true,
          // configurable: true
        });
    }), i.on("error", function(o) {
      r(o, void 0, i.api.__infoDataSet());
    }), i.on("end", function() {
      r(void 0, n, i.api.__infoDataSet());
    });
  }
  if (t !== void 0) {
    const n = function() {
      i.write(t), i.end();
    };
    typeof setImmediate == "function" ? setImmediate(n) : setTimeout(n, 0);
  }
  return i;
};
export {
  p as CsvError,
  ji as Parser,
  ze as normalize_options,
  $i as parse
};
