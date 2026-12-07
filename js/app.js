//#region src/lib/band.ts
var e = {
	min: .5,
	max: 5.5
}, t = e.max - e.min, n = .24, r = .8, i = .2, a = .02, o = .1, s = 13e-5, c = [
	{
		id: "identity",
		n: 1,
		pos: 1,
		title: {
			en: "IDENTITY",
			it: "IDENTITA"
		}
	},
	{
		id: "projects",
		n: 2,
		pos: 2,
		title: {
			en: "PROJECTS",
			it: "PROGETTI"
		}
	},
	{
		id: "lab",
		n: 3,
		pos: 3,
		title: {
			en: "LAB",
			it: "LAB"
		}
	},
	{
		id: "archive",
		n: 4,
		pos: 4,
		title: {
			en: "ARCHIVE",
			it: "ARCHIVIO"
		}
	},
	{
		id: "contact",
		n: 5,
		pos: 5,
		title: {
			en: "CONTACT",
			it: "CONTATTI"
		}
	}
];
function l(e) {
	return c.some((t) => t.id === e);
}
function u(e) {
	return c.find((t) => t.id === e);
}
function d(t) {
	return Math.min(e.max, Math.max(e.min, t));
}
function f(e) {
	return e.toFixed(2);
}
function p(e) {
	let t = c[0];
	for (let n of c) Math.abs(e - n.pos) < Math.abs(e - t.pos) && (t = n);
	let r = e - t.pos;
	return {
		channel: t,
		delta: r,
		strength: Math.exp(-((r / n) ** 2))
	};
}
function m(e) {
	return e.strength >= r;
}
function h(e) {
	let { channel: t, delta: n } = p(e), r = Math.abs(n);
	if (r >= .2) return e;
	let a = r / i;
	return t.pos + Math.sign(n) * i * a ** 3;
}
function g(e) {
	let { channel: t, delta: n } = p(e), r = Math.abs(n);
	return r >= .2 ? e : t.pos + Math.sign(n) * i * Math.cbrt(r / i);
}
function _(e, t) {
	let n = .02;
	return (t === 1 ? c : [...c].reverse()).find((r) => t === 1 ? r.pos > e + n : r.pos < e - n);
}
function v(n) {
	return d(e.min + Math.min(1, Math.max(0, n)) * t);
}
function y(e) {
	let t = Math.min(1, Math.max(0, e));
	return t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}
//#endregion
//#region src/lib/dom.ts
function b(e, t = document) {
	return t.querySelector(e);
}
function x(e, t = document) {
	return Array.from(t.querySelectorAll(e));
}
function S(e, t, n, r) {
	let i = n;
	return e.addEventListener(t, i, r), () => e.removeEventListener(t, i, r);
}
//#endregion
//#region src/lib/contact.ts
var C = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function w(e, t) {
	return e.name.trim().length === 0 || e.message.trim().length === 0 ? "required" : C.test(e.email.trim()) ? t ? null : "consent" : "email";
}
function T() {
	let e = b("[data-contact]");
	if (!e) return;
	let t = b("[data-contact-status]", e), n = b("button[type=\"submit\"]", e), r = (t) => {
		let n = document.documentElement.lang === "it" ? "It" : "En", r = `msg${t.charAt(0).toUpperCase()}${t.slice(1)}${n}`;
		return e.dataset[r] ?? "";
	}, i = (e, n) => {
		t && (t.textContent = r(e), n ? t.dataset.state = n : delete t.dataset.state);
	};
	S(e, "submit", async (t) => {
		t.preventDefault();
		let r = new FormData(e);
		if (String(r.get("_gotcha") ?? "").length > 0) {
			e.reset(), i("success", "success");
			return;
		}
		let a = b("input[name=\"consent\"]", e)?.checked ?? !1, o = w({
			name: String(r.get("name") ?? ""),
			email: String(r.get("email") ?? ""),
			message: String(r.get("message") ?? "")
		}, a);
		if (o) i(o, "error");
		else {
			n?.setAttribute("disabled", ""), i("sending", "");
			try {
				let t = await fetch(e.action, {
					method: "POST",
					headers: { Accept: "application/json" },
					body: r
				});
				if (!t.ok) throw Error(`Formspree responded with ${t.status}`);
				e.reset(), i("success", "success");
			} catch (e) {
				console.error("Contact form submission failed", e), i("error", "error");
			} finally {
				n?.removeAttribute("disabled");
			}
		}
	});
}
//#endregion
//#region src/lib/storage.ts
function E() {
	try {
		return window.localStorage;
	} catch {
		return null;
	}
}
function D(e, t, n) {
	try {
		e?.setItem(t, n);
	} catch {}
}
//#endregion
//#region src/lib/i18n.ts
var O = "mn:lang";
function k(e) {
	return e === "en" || e === "it";
}
function A(e) {
	try {
		let t = e?.getItem(O);
		return k(t) ? t : null;
	} catch {
		return null;
	}
}
function j(e) {
	let t = new URLSearchParams(e).get("lang");
	return k(t) ? t : null;
}
function M(e, t) {
	return j(e) ?? A(t) ?? "en";
}
function N(e, t) {
	let n = 0;
	for (let r of x("[data-en], [data-it]", e)) {
		let e = r.getAttribute(`data-${t}`);
		e !== null && (r.tagName === "TITLE" ? r.textContent = e : r.innerHTML = e, n += 1);
	}
	for (let [r, i] of [
		["content", "data-content"],
		["aria-label", "data-label"],
		["placeholder", "data-ph"]
	]) for (let a of x(`[${i}-en], [${i}-it]`, e)) {
		let e = a.getAttribute(`${i}-${t}`);
		e !== null && (a.setAttribute(r, e), n += 1);
	}
	return n;
}
function P() {
	let e = E(), t = j(window.location.search), n = M(window.location.search, e);
	t && D(e, O, t);
	let r = x("[data-set-lang]"), i = (e) => {
		document.documentElement.lang = e, N(document, e);
		for (let t of r) t.setAttribute("aria-pressed", String(t.dataset.setLang === e));
	};
	i(n);
	for (let t of r) S(t, "click", () => {
		let n = t.dataset.setLang;
		k(n) && n !== document.documentElement.lang && (D(e, O, n), i(n), document.dispatchEvent(new CustomEvent("mn:languagechange", { detail: n })));
	});
	return n;
}
//#endregion
//#region src/lib/field.ts
var F = " .,:;-=+*#%@|()^<>[]{}/\\_?$&~!01", ee = new Map([...F].map((e, t) => [e, t]));
function I(e) {
	return ee.get(e) ?? 0;
}
var L = [..."#%&@$?/\\<>[]{}|~!"].map(I);
function te(e) {
	let t = e.cols * e.rows;
	return {
		glyph: new Uint8Array(t),
		tone: new Uint8Array(t)
	};
}
function ne(e) {
	let t = e.cols * e.rows, n = Math.max(1, e.res);
	return {
		b: new Float32Array(t),
		g: new Int8Array(t),
		streak: q(e, ae / n, oe / n),
		burst: q(e, G / n, K / n),
		rowHum: new Float32Array(e.rows)
	};
}
function R(e, t, n) {
	let r = Math.imul(e | 0, 668265261) ^ Math.imul(t | 0, 374761393) ^ Math.imul(n | 0, 2246822507);
	return r = Math.imul(r ^ r >>> 15, 739982445), r = Math.imul(r ^ r >>> 12, 695872825), r ^= r >>> 15, (r >>> 0) / 4294967296;
}
function z(e) {
	return e * e * (3 - 2 * e);
}
function B(e, t, n) {
	return e + (t - e) * n;
}
function V(e, t, n) {
	let r = Math.floor(e), i = Math.floor(t), a = Math.floor(n), o = z(e - r), s = z(t - i), c = z(n - a), l = B(R(r, i, a), R(r + 1, i, a), o), u = B(R(r, i + 1, a), R(r + 1, i + 1, a), o), d = B(R(r, i, a + 1), R(r + 1, i, a + 1), o), f = B(R(r, i + 1, a + 1), R(r + 1, i + 1, a + 1), o);
	return B(B(l, u, s), B(d, f, s), c);
}
function H(e) {
	return e < 0 ? 0 : e > 1 ? 1 : e;
}
function U(e, t, n) {
	return z(H((n - e) / (t - e)));
}
function re(e) {
	return Math.min(11, Math.max(0, Math.floor(e * 12)));
}
function W(e, t) {
	return e > 1.5 ? 3 : Math.min(2, (e < .3 ? 0 : e < .62 ? 1 : 2) + t);
}
var ie = .08, ae = .028, oe = 1.15, G = .8, K = .035;
function q(e, t, n) {
	let r = Math.floor((e.cols - 1) * t) + 3, i = Math.floor((e.rows - 1) * n) + 3, a = new Int32Array(e.cols), o = new Float32Array(e.cols), s = new Int32Array(e.rows), c = new Float32Array(e.rows);
	for (let n = 0; n < e.cols; n += 1) {
		let e = n * t;
		a[n] = Math.floor(e), o[n] = z(e - Math.floor(e));
	}
	for (let t = 0; t < e.rows; t += 1) {
		let e = t * n;
		s[t] = Math.floor(e), c[t] = z(e - Math.floor(e));
	}
	return {
		sx: t,
		sy: n,
		w: r,
		h: i,
		v: new Float32Array(r * i),
		x0: a,
		fx: o,
		y0: s,
		fy: c
	};
}
function se(e, t, n) {
	let r = Math.floor(t), i = z(t - r);
	for (let t = 0; t < e.h; t += 1) for (let a = 0; a < e.w; a += 1) e.v[t * e.w + a] = B(R(a, t + n, r), R(a, t + n, r + 1), i);
}
function ce(e, t, n) {
	let r = e.x0[t] ?? 0, i = (e.y0[n] ?? 0) * e.w, a = e.fx[t] ?? 0, o = e.fy[n] ?? 0, s = e.v, c = (s[i + r] ?? 0) + ((s[i + r + 1] ?? 0) - (s[i + r] ?? 0)) * a, l = i + e.w + r;
	return c + ((s[l] ?? 0) + ((s[l + 1] ?? 0) - (s[l] ?? 0)) * a - c) * o;
}
function le(e, t, n, r) {
	let i = R(t, n, r) ** 4, a = Math.max(0, ce(e.streak, t, n) - .42) * 1.5, o = Math.max(0, ce(e.burst, t, n) - .6) * 1.8;
	return i * .7 + a * .85 + o * .7 + (e.rowHum[n] ?? 0);
}
function ue(e, t) {
	let n = e.rows / 2, r = Math.max(1, e.res);
	return {
		cols: e.cols,
		rows: e.rows,
		cx: e.cols / 2,
		cy: e.rows / 2,
		hx: n * e.aspect,
		hy: n,
		delta: t,
		res: r,
		unit: Math.round(r)
	};
}
function J(e, t, n, r, i, a = -1) {
	let o = Math.round(n), s = Math.round(r);
	if (o < 0 || s < 0 || o >= t.cols || s >= t.rows) return;
	let c = s * t.cols + o;
	i >= (e.b[c] ?? 0) && (e.b[c] = i, e.g[c] = a);
}
function de(e, t) {
	for (let n = 0; n < t.rows; n += 1) for (let r = 0; r < t.cols; r += 1) {
		let i = (r - t.cx) / t.hx, a = (n - t.cy) / t.hy, o = Math.hypot(i, a * 1.06);
		if (o > 1.05) continue;
		let s = Math.atan2(a, i), c = o * 11 + Math.min(o, .7) * 1.15 * Math.sin(2 * s + o * 3.2) + .25 * Math.sin(5 * s - o * 4) * o, l = (.5 + .5 * Math.cos(c * Math.PI * 2)) ** 3, u = H((1.02 - o) / .14), d = o < .045 ? 1 : l * u;
		if (d > .04) {
			let i = n * t.cols + r;
			e.b[i] = d, e.g[i] = -1;
		}
	}
}
function Y(e, t) {
	let n = t.unit, r = 13 * n, i = 4 * n;
	for (let a = 0; a < t.rows; a += 1) {
		let o = Math.floor(a / (i + 1)), s = a - o * (i + 1);
		if (s === i) continue;
		let c = (o & 1) == 1 ? Math.floor((r + 1) / 2) : 0;
		for (let l = 0; l < t.cols; l += 1) {
			let u = l + c, d = Math.floor(u / (r + 1)), f = u - d * (r + 1);
			if (f === r) continue;
			let p = a * t.cols + l, m = R(d, o, 9) > .92, h = f === 0 || f === r - 1, g = s === 0 || s === i - 1;
			h && g ? (e.b[p] = .9, e.g[p] = I("+")) : g ? (e.b[p] = .8, e.g[p] = I("-")) : h ? (e.b[p] = .8, e.g[p] = I("|")) : s <= n ? f <= (2 + Math.floor(R(d, o, 1) * 7)) * n && (e.b[p] = m ? .95 : .66, e.g[p] = I("=")) : R(d * 31 + f, o * 17 + s, 5) < (m ? .7 : .34) && (e.b[p] = .18 + R(d * 7 + f, o * 3 + s, 6) * (m ? .7 : .3));
		}
	}
}
function fe(e, t) {
	let n = 1.34 * t.hx, r = .9 * t.hy, i = Math.round(t.cx - n), a = Math.round(t.cx + n), o = Math.round(t.cy - r), s = Math.round(t.cy + r), c = .3 * t.hx, l = .3 * t.hy, u = /* @__PURE__ */ new Set(), d = /* @__PURE__ */ new Set();
	for (let e = -4; e <= 4; e += 1) u.add(Math.round(t.cx + e * c));
	for (let e = -3; e <= 3; e += 1) d.add(Math.round(t.cy + e * l));
	for (let n = o; n <= s; n += 1) for (let r = i; r <= a; r += 1) {
		let c = r === i || r === a, l = n === o || n === s;
		c && l ? J(e, t, r, n, .7, I("+")) : l ? J(e, t, r, n, .55, I("-")) : c ? J(e, t, r, n, .55, I("|")) : u.has(r) && d.has(n) ? J(e, t, r, n, .4, I("+")) : (u.has(r) || d.has(n)) && J(e, t, r, n, .2, I("."));
	}
	let f = t.delta * 5, p = /* @__PURE__ */ new Map(), m = 1600 * t.unit;
	for (let e = 0; e < m; e += 1) {
		let n = e / m * Math.PI * 2, r = 1.18 * Math.sin(3 * n + f), i = .8 * Math.sin(2 * n), a = Math.round(t.cx + r * t.hx), o = Math.round(t.cy + i * t.hy) * t.cols + a;
		p.set(o, (p.get(o) ?? 0) + 1);
	}
	for (let [n, r] of p) {
		let i = n % t.cols, a = Math.floor(n / t.cols);
		e.b[n] = 0, e.g[n] = -1, J(e, t, i, a, Math.min(1, .45 + r * .12));
	}
}
function pe(e, t) {
	let n = Math.round(t.cx - .64 * t.hx), r = Math.round(t.cx + .64 * t.hx), i = Math.round(t.cy - .94 * t.hy), a = Math.round(t.cy + .94 * t.hy), o = 3 * t.unit;
	for (let n = i + 1; n <= a + 1; n += 1) J(e, t, r + o, n, .3, I("|"));
	for (let i = n + o; i <= r + o; i += 1) J(e, t, i, a + 1, .3, I("-"));
	for (let o = n; o <= r; o += 1) J(e, t, o, i, .62, I("-")), J(e, t, o, a, .62, I("-"));
	for (let o = i; o <= a; o += 1) J(e, t, n, o, .62, I("|")), J(e, t, r, o, .62, I("|"));
	for (let [o, s] of [
		[n, i],
		[r, i],
		[n, a],
		[r, a]
	]) J(e, t, o, s, .8, I("+"));
	let s = n + 3 * t.unit, c = r - 3 * t.unit, l = 0, u = t.unit;
	for (let n = i + 2 * u; n < a - u; n += 2) {
		if (l === 0) {
			for (let r = 0; r < u; r += 1) for (let i = s; i < s + (c - s) * .58; i += 1) J(e, t, i, n + r, .9, I("#"));
			n += u - 1, l += 1;
			continue;
		}
		if (l > 1 && R(l, 3, 21) < .16) {
			l += 1;
			continue;
		}
		let r = R(l + 1, 3, 21) < .16 ? s + (c - s) * (.25 + R(l, 4, 5) * .5) : c, i = s, a = 0;
		for (; i < r;) {
			let o = Math.min(r - i, (2 + Math.floor(R(l, a, 22) * 7)) * u), s = I(R(l, a, 23) < .5 ? "=" : "-");
			for (let r = 0; r < o; r += 1) J(e, t, i + r, n, .52, s);
			i += o + u, a += 1;
		}
		l += 1;
	}
}
function me(e, t) {
	let n = t.cy + .12 * t.hy;
	for (let r = 0; r < t.rows; r += 1) for (let i = 0; i < t.cols; i += 1) {
		let a = (i - t.cx) / t.hx, o = (r - n) / t.hy, s = Math.hypot(a, o);
		if (s > 2.4) continue;
		let c = .5 + .5 * Math.cos((s / .17 - t.delta * 2.4) * Math.PI * 2);
		if (c < .88) continue;
		let l = Math.abs(Math.cos(Math.atan2(o, a))), u;
		u = l > .87 ? a > 0 ? ")" : "(" : l < .5 ? o > 0 ? "_" : "-" : a * o > 0 ? "\\" : "/";
		let d = r * t.cols + i;
		e.b[d] = c * H(1.25 - s * .45), e.g[d] = I(u);
	}
	let r = Math.round(t.cx), i = Math.round(n) * t.cols + r;
	e.b[i] = 2, e.g[i] = I("@");
}
function he(e, t, n) {
	switch (t.b.fill(0), t.g.fill(-1), e) {
		case "identity":
			de(t, n);
			break;
		case "projects":
			Y(t, n);
			break;
		case "lab":
			fe(t, n);
			break;
		case "archive":
			pe(t, n);
			break;
		case "contact": me(t, n);
	}
}
var X = 14;
function ge(e, t, n) {
	let { grid: r, f: i, strength: a, delta: o, title: s } = e, { cols: c, rows: l } = r, u = Math.floor(i * 40), d = i * 3.1, f = a >= .995, p = a > .02, m = U(.06, .9, a), h = ue(r, o);
	p && he(e.channel, n, h);
	let g = 1 / h.res, _ = h.unit;
	se(n.streak, d, 0), se(n.burst, d * 1.7 + 9, 1e3);
	for (let e = 0; e < l; e += 1) n.rowHum[e] = Math.max(0, Math.sin(e * .31 * g + d * 2.3) - .55) * .35;
	let v = s ? Math.floor((c - s.w) / 2) : 0, y = s ? Math.floor((l - s.h) / 2) : 0, b = U(.5, .97, a);
	for (let e = 0; e < l; e += 1) {
		let r = 0;
		if (p && !f) {
			let t = .6 + V(0, e * .25 * g, d) * .8;
			r = o * X * h.res * t;
			let n = Math.floor(e / _);
			R(n, u >> 1, 91) < .05 + .12 * (1 - a) && (r += (R(n, u >> 1, 92) - .5) * 40 * h.res * (1 - a));
		}
		let i = Math.round(r);
		for (let r = 0; r < c; r += 1) {
			let o = e * c + r;
			if (!(p && (f || R(r, e, 7) < m))) {
				let i = le(n, r, e, u);
				i < ie ? (t.glyph[o] = 0, t.tone[o] = 0) : (t.glyph[o] = re(i), t.tone[o] = W(i, 0));
				continue;
			}
			let l = r - i, d = 0, h = -1;
			if (l >= 0 && l < c) {
				let t = e * c + l;
				d = n.b[t] ?? 0, h = n.g[t] ?? -1;
			}
			if (s && r >= v - 2 * _ && r < v + s.w + 2 * _ && e >= y - _ && e <= y + s.h + _ - 1 && (f || R(r, e, 11) < b)) {
				let n = r - v, i = e - y;
				n >= 0 && n < s.w && i >= 0 && i < s.h && s.on[i * s.w + n] === 1 ? (t.glyph[o] = I("#"), t.tone[o] = 2) : (t.glyph[o] = 0, t.tone[o] = 0);
				continue;
			}
			if (d < .05) {
				t.glyph[o] = +(R(r, e, 13) < .012), t.tone[o] = 0;
				continue;
			}
			let g = h >= 0 ? h : re(d);
			!f && R(r, e, u + 5) < (1 - a) * .2 && (g = L[Math.floor(R(r, e, u + 6) * L.length)] ?? g), t.glyph[o] = g, t.tone[o] = W(d, 1);
		}
	}
}
//#endregion
//#region src/lib/atlas.ts
function _e(e) {
	let t = document.createElement("canvas"), n = [...F];
	t.width = n.length * e.cell.w, t.height = e.colors.length * e.cell.h;
	let r = t.getContext("2d");
	return r ? (r.textBaseline = "alphabetic", r.textAlign = "left", e.colors.forEach((t, i) => {
		r.fillStyle = t, r.font = Se(e, i), n.forEach((t, n) => {
			t !== " " && r.fillText(t, n * e.cell.w, i * e.cell.h + e.cell.h * xe);
		});
	}), t) : null;
}
function ve(e, t, n, r, i) {
	e.clearRect(0, 0, r.cols * i.w, r.rows * i.h);
	for (let a = 0; a < r.rows; a += 1) {
		let o = a * i.h;
		for (let s = 0; s < r.cols; s += 1) {
			let c = a * r.cols + s, l = n.glyph[c] ?? 0;
			if (l === 0) continue;
			let u = n.tone[c] ?? 0;
			e.drawImage(t, l * i.w, u * i.h, i.w, i.h, s * i.w, o, i.w, i.h);
		}
	}
}
var ye = new TextDecoder("utf-8"), Z = [];
function be(e, t, n, r = 4) {
	(Z.length !== r || Z[0]?.length !== t) && (Z = Array.from({ length: r }, () => new Uint8Array(t)));
	let i = Array(r).fill(!1);
	for (let e of Z) e.fill(32);
	let a = n * t;
	for (let n = 0; n < t; n += 1) {
		let t = e.glyph[a + n] ?? 0;
		if (t === 0) continue;
		let o = Math.min(r - 1, e.tone[a + n] ?? 0), s = Z[o];
		s && (s[n] = F.charCodeAt(t), i[o] = !0);
	}
	return Z.map((e, t) => i[t] ? ye.decode(e) : null);
}
var xe = .78;
function Se(e, t) {
	return `${t >= 2 ? 700 : 400} ${e.size * e.dpr}px ${e.family}`;
}
function Ce(e, t) {
	if (!("letterSpacing" in e)) return !1;
	for (let n = 0; n < t.colors.length; n += 1) {
		e.font = Se(t, n), e.letterSpacing = "0px";
		let r = e.measureText("M").width;
		if (!(r > 0)) return !1;
		e.letterSpacing = `${t.cell.w - r}px`;
		let i = e.measureText("M".repeat(48)).width;
		if (Math.abs(i - 48 * t.cell.w) > .5) return !1;
	}
	return !0;
}
function we(e, t) {
	if (e.textBaseline = "alphabetic", e.textAlign = "left", Ce(e, t)) {
		let n = t.colors.map((n, r) => (e.font = Se(t, r), e.letterSpacing = "0px", `${t.cell.w - e.measureText("M").width}px`));
		return {
			mode: "text",
			draw(r, i) {
				e.clearRect(0, 0, i.cols * t.cell.w, i.rows * t.cell.h);
				let a = t.colors.map((e, n) => Se(t, n)), o = Array.from({ length: i.rows }, (e, n) => be(r, i.cols, n, t.colors.length));
				t.colors.forEach((r, i) => {
					e.font = a[i] ?? a[0] ?? "", e.letterSpacing = n[i] ?? "0px", e.fillStyle = r, o.forEach((n, r) => {
						let a = n[i];
						a && e.fillText(a, 0, r * t.cell.h + t.cell.h * xe);
					});
				});
			}
		};
	}
	let n = _e(t);
	return n ? {
		mode: "atlas",
		draw(r, i) {
			ve(e, n, r, i, t.cell);
		}
	} : null;
}
function Te(e, t, n = 400) {
	let r = document.createElement("canvas").getContext("2d");
	if (!r) return t * .612;
	r.font = `${n} ${t}px ${e}`;
	let i = r.measureText("M").width;
	return i > 0 ? i : t * .612;
}
var Ee = 36e3, Q = "'Space Mono', ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace";
function De(e, t, n, r) {
	let i = Math.min(2, n || 1), a = e < 640, o = a ? 6 : 7, s = e * t / (.734 * o * o);
	s > 36e3 && (o = Math.round(o * Math.sqrt(s / Ee) * 10) / 10);
	let c = r(o), l = Math.round(o * 1.2), u = {
		w: Math.max(1, Math.round(c * i)),
		h: Math.max(1, Math.round(l * i))
	};
	return {
		fontSize: o,
		cell: u,
		cols: Math.max(8, Math.floor(e * i / u.w)),
		rows: Math.max(4, Math.floor(t * i / u.h)),
		dpr: i,
		res: (a ? 12 : 14) / o
	};
}
//#endregion
//#region src/lib/room.ts
var Oe = 96, ke = 20, Ae = 1.32;
function je(e, t) {
	let n = t > e, r = Math.max(120, t - Oe - ke), i = Math.max(96, Math.min(e * (n ? .74 : .46), r / Ae)), a = ke + (r - i * Ae) / 2 + i * .22, o = i * .68, s = (e - i) / 2, c = i * .64, l = c * .75, u = s + i * .07, d = a + i * .07, f = a + o + i * .035, p = i * .33, m = f + i * .055 + p, h = e * .8;
	return {
		viewport: {
			w: e,
			h: t
		},
		tw: i,
		body: {
			x: s,
			y: a,
			w: i,
			h: o,
			r: i * .07
		},
		bezel: {
			x: u - i * .03,
			y: d - i * .03,
			w: c + i * .06,
			h: l + i * .06,
			r: c * .13
		},
		hole: {
			x: u,
			y: d,
			w: c,
			h: l,
			r: c * .1
		},
		slab: {
			x: (e - i * 1.3) / 2,
			y: f,
			w: i * 1.3,
			h: i * .055
		},
		floorY: m,
		wall: {
			x: (e - h) / 2,
			y: ke * .5,
			w: h,
			h: m - ke * .5
		}
	};
}
function Me(e, t, n) {
	let r = Math.imul(e | 0, 668265261) ^ Math.imul(t | 0, 374761393) ^ Math.imul(n | 0, 2246822507);
	return r = Math.imul(r ^ r >>> 15, 739982445), r = Math.imul(r ^ r >>> 12, 695872825), r ^= r >>> 15, (r >>> 0) / 4294967296;
}
function Ne(e, t, n) {
	let { x: r, y: i, w: a, h: o } = n;
	if (e < r || e > r + a || t < i || t > i + o) return !1;
	let s = Math.min(n.r, a / 2, o / 2), c = Math.max(r + s - e, e - (r + a - s), 0), l = Math.max(i + s - t, t - (i + o - s), 0);
	return c * c + l * l <= s * s;
}
function Pe(e, t, n) {
	return e >= n.x && e <= n.x + n.w && t >= n.y && t <= n.y + n.h;
}
function Fe(e, t, n, r, i, a) {
	let o = i - n, s = a - r, c = Math.max(0, Math.min(1, ((e - n) * o + (t - r) * s) / (o * o + s * s || 1)));
	return Math.hypot(e - (n + c * o), t - (r + c * s));
}
var $ = {
	dot: I("."),
	colon: I(":"),
	dash: I("-"),
	equals: I("="),
	hash: I("#"),
	bar: I("|"),
	plus: I("+"),
	at: I("@"),
	slash: I("/"),
	back: I("\\"),
	star: I("*")
}, Ie = class {
	out;
	cols;
	rows;
	cw;
	ch;
	constructor(e, t, n) {
		this.out = e, this.cols = t.cols, this.rows = t.rows, this.cw = n.w, this.ch = n.h;
	}
	x(e) {
		return (e + .5) * this.cw;
	}
	y(e) {
		return (e + .5) * this.ch;
	}
	set(e, t, n, r) {
		e < 0 || t < 0 || e >= this.cols || t >= this.rows || (this.out.glyph[t * this.cols + e] = n, this.out.tone[t * this.cols + e] = r);
	}
	get(e, t) {
		return e < 0 || t < 0 || e >= this.cols || t >= this.rows ? 0 : this.out.glyph[t * this.cols + e] ?? 0;
	}
	mask(e, t) {
		let n = new Uint8Array(this.cols * this.rows), r = Math.max(0, Math.floor(t.x / this.cw) - 1), i = Math.min(this.cols - 1, Math.ceil((t.x + t.w) / this.cw) + 1), a = Math.max(0, Math.floor(t.y / this.ch) - 1), o = Math.min(this.rows - 1, Math.ceil((t.y + t.h) / this.ch) + 1);
		for (let t = a; t <= o; t += 1) for (let a = r; a <= i; a += 1) e(this.x(a), this.y(t)) && (n[t * this.cols + a] = 1);
		return n;
	}
	stamp(e, t, n) {
		let r = (t, n) => t < 0 || n < 0 || t >= this.cols || n >= this.rows ? 0 : e[n * this.cols + t] ?? 0;
		for (let e = 0; e < this.rows; e += 1) for (let i = 0; i < this.cols; i += 1) {
			if (!r(i, e)) continue;
			let a = r(i - 1, e), o = r(i + 1, e), s = r(i, e - 1), c = r(i, e + 1);
			if (a && o && s && c) {
				let t = n?.(i, e);
				t ? this.set(i, e, t[0], t[1]) : n && this.set(i, e, 0, 0);
				continue;
			}
			if (!t) continue;
			let l = !a || !o, u = l && (!s || !c) ? t.corner : l ? t.v : t.h;
			this.set(i, e, I(u), t.tone);
		}
	}
	line(e, t, n, r, i, a) {
		let o = n - e, s = r - t, c = Math.abs(s) > 2.6 * Math.abs(o), l = Math.abs(o) > 2.6 * Math.abs(s), u = c ? $.bar : l ? $.dash : o * s > 0 ? $.back : $.slash, d = {
			x: Math.min(e, n) - i,
			y: Math.min(t, r) - i,
			w: Math.abs(o) + 2 * i,
			h: Math.abs(s) + 2 * i
		}, f = Math.max(0, Math.floor(d.x / this.cw)), p = Math.min(this.cols - 1, Math.ceil((d.x + d.w) / this.cw)), m = Math.max(0, Math.floor(d.y / this.ch)), h = Math.min(this.rows - 1, Math.ceil((d.y + d.h) / this.ch));
		for (let o = m; o <= h; o += 1) for (let s = f; s <= p; s += 1) Fe(this.x(s), this.y(o), e, t, n, r) <= i && this.set(s, o, u, a);
	}
};
function Le(e, t, n, r) {
	r.glyph.fill(0), r.tone.fill(0);
	let i = new Ie(r, e, t), { viewport: a, tw: o, body: s, bezel: c, hole: l, slab: u, floorY: d, wall: f } = n, p = (e, n, r, a) => i.line(e, n, r, a, Math.max(1.4, t.w * .55), 0);
	p(0, 0, f.x, f.y), p(a.w, 0, f.x + f.w, f.y), p(0, a.h, f.x, d), p(a.w, a.h, f.x + f.w, d), i.line(f.x, f.y, f.x + f.w, f.y, Math.max(1.4, t.h * .5), 0), i.line(f.x, f.y, f.x, d, Math.max(1.4, t.w * .55), 0), i.line(f.x + f.w, f.y, f.x + f.w, d, Math.max(1.4, t.w * .55), 0), i.line(f.x, d, f.x + f.w, d, Math.max(1.4, t.h * .5), 1);
	let m = l.x + l.w / 2, h = l.y + l.h / 2, g = o * 1.45;
	for (let e = 0; e < i.rows; e += 1) for (let t = 0; t < i.cols; t += 1) {
		if (i.get(t, e) !== 0) continue;
		let n = (i.x(t) - m) / g, r = (i.y(e) - h) / (g * .8), a = Math.exp(-(n * n + r * r) * 2.4);
		Me(t, e, 3) < a * .5 && i.set(t, e, a > .5 && Me(t, e, 4) < .3 ? $.colon : $.dot, +(a > .55));
	}
	let _ = i.mask((e, t) => Pe(e, t, u), u);
	i.stamp(_, {
		h: "=",
		v: "|",
		corner: "+",
		tone: 1
	}, () => [$.equals, 0]);
	for (let e of [-1, 1]) {
		let t = e < 0 ? u.x + o * .14 : u.x + u.w - o * .14, n = t + e * o * .05, r = u.y + u.h, a = o * .04, s = i.mask((e, i) => {
			let o = (i - r) / (d - r);
			if (o < 0 || o > 1) return !1;
			let s = t + (n - t) * o;
			return Math.abs(e - s) <= a / 2;
		}, {
			x: Math.min(t, n) - a,
			y: r,
			w: Math.abs(n - t) + 2 * a,
			h: d - r
		});
		i.stamp(s, {
			h: "-",
			v: "|",
			corner: "|",
			tone: 1
		}, () => [$.colon, 0]);
	}
	let v = {
		x: s.x,
		y: s.y - o * .1,
		w: s.w,
		h: s.h + o * .2
	};
	i.stamp(i.mask((e, t) => Ne(e, t, s), v), {
		h: "=",
		v: "#",
		corner: "#",
		tone: 2
	}, (e, t) => t % 3 == 0 ? [$.dash, 0] : Me(e, t, 8) < .12 ? [$.dot, 0] : null);
	for (let e of [-1, 1]) {
		let t = {
			x: s.x + s.w / 2 + e * s.w * .34 - o * .07,
			y: s.y + s.h,
			w: o * .14,
			h: o * .035
		};
		i.stamp(i.mask((e, n) => Pe(e, n, t), t), {
			h: "=",
			v: "|",
			corner: "+",
			tone: 1
		}, () => [$.hash, 1]);
	}
	let y = s.x + s.w / 2, b = s.y, x = {
		x: y - o * .06,
		y: b - o * .05,
		w: o * .12,
		h: o * .1
	};
	i.stamp(i.mask((e, t) => t <= b && Math.hypot((e - y) / (o * .06), (t - b) / (o * .045)) <= 1, x), {
		h: "=",
		v: "|",
		corner: "+",
		tone: 2
	}, () => [$.colon, 1]);
	let S = Math.max(1.2, t.w * .5);
	for (let e of [-1, 1]) {
		let n = y + e * o * .32, r = b - o * .2;
		i.line(y + e * o * .012, b - o * .04, n, r, S, 2), i.set(Math.round(n / t.w - .5), Math.round(r / t.h - .5), $.star, 2);
	}
	let C = {
		x: c.x,
		y: c.y,
		w: c.w,
		h: c.h
	}, w = i.mask((e, t) => Ne(e, t, c), C);
	i.stamp(w, {
		h: "=",
		v: "|",
		corner: "+",
		tone: 1
	}, () => [$.colon, 0]);
	let T = i.mask((e, t) => Ne(e, t, l), l);
	i.stamp(T, {
		h: "-",
		v: "|",
		corner: "+",
		tone: 2
	}, (e, t) => Me(e, t, 21) < .5 ? [$.dot, 0] : null);
	let E = l.x + l.w + o * .085, D = s.x + s.w - o * .055 - E, O = Math.min(o * .058, D / 2.2), k = E + D / 2;
	for (let [e, n] of [s.y + o * .15, s.y + o * .33].entries()) {
		let r = {
			x: k - O,
			y: n - O,
			w: O * 2,
			h: O * 2
		};
		i.stamp(i.mask((e, t) => Math.hypot(e - k, t - n) <= O, r), {
			h: "=",
			v: "|",
			corner: "@",
			tone: 2
		}, () => [$.colon, 1]);
		let a = e === 0 ? -.9 : .6;
		i.line(k, n, k + Math.sin(a) * O * .9, n - Math.cos(a) * O * .9, Math.max(1.1, t.w * .45), 3);
	}
	let A = {
		x: E,
		y: s.y + o * .44,
		w: D,
		h: o * .17
	}, j = Math.max(3, Math.floor(A.h / t.h / 2));
	for (let e = 0; e < j; e += 1) {
		let n = A.y + (e + .5) / j * A.h;
		i.line(A.x, n, A.x + A.w, n, Math.max(1, t.h * .35), 1);
	}
	let M = E + o * .025, N = s.y + s.h - o * .045, P = Math.max(t.w * .9, o * .014);
	i.stamp(i.mask((e, t) => Math.hypot(e - M, (t - N) / 1.8) <= P, {
		x: M - P,
		y: N - P * 2,
		w: P * 2,
		h: P * 4
	}), {
		h: "@",
		v: "@",
		corner: "@",
		tone: 3
	}, () => [$.at, 3]);
}
//#endregion
//#region src/lib/intro.ts
function Re(e, t, n) {
	let r = e.getContext("2d");
	if (!r) return null;
	let { fontSize: i, cell: a, cols: o, rows: s, dpr: c, res: l } = De(t, n, window.devicePixelRatio, (e) => Te(Q, e));
	e.width = o * a.w, e.height = s * a.h, e.style.width = `${t}px`, e.style.height = `${n}px`;
	let u = getComputedStyle(document.documentElement), d = (e, t) => u.getPropertyValue(e).trim() || t, f = we(r, {
		family: Q,
		size: i,
		dpr: c,
		cell: a,
		colors: [
			d("--tone-0", "#383c3f"),
			d("--tone-1", "#6c7175"),
			d("--tone-2", "#d9d7cf"),
			d("--tone-3", "#ffb02e")
		]
	}), p = {
		cols: o,
		rows: s,
		aspect: a.h / a.w,
		res: l
	};
	return {
		canvas: e,
		painter: f,
		grid: p,
		cells: te(p),
		scratch: ne(p),
		css: {
			w: t / o,
			h: n / s
		}
	};
}
function ze(e, t, n) {
	let { hole: r } = e, i = r.x + r.w / 2, a = r.y + r.h / 2, o = Math.max(r.w / t, r.h / n);
	return {
		layer: {
			x: i - t / 2,
			y: a - n / 2,
			w: t,
			h: n
		},
		k: o,
		inset: {
			x: Math.max(0, (t - r.w / o) / 2),
			y: Math.max(0, (n - r.h / o) / 2),
			r: r.r / o
		},
		zoom: {
			dx: t / 2 - i,
			dy: n / 2 - a,
			z: 1 / o
		}
	};
}
function Be(e) {
	return .3 + Math.min(1, Math.max(0, e)) * .5;
}
function Ve(e) {
	let t = b("[data-intro]"), n = b("[data-intro-room]"), r = b("[data-intro-static]"), i = b("[data-intro-enter]"), a = document.documentElement;
	if (!t || !n || !r || !i) return a.classList.remove("intro-on"), null;
	let o = "idle", s = null, c = null, l = null, u = .62, d = !1, f = 0, p = !1, m = [], h = Array.from(document.body.children).filter((e) => e instanceof HTMLElement && e !== t && !e.hasAttribute("inert"));
	for (let e of h) e.setAttribute("inert", "");
	function g() {
		c?.painter && (ge({
			grid: c.grid,
			f: u,
			channel: "identity",
			delta: -1,
			strength: 0,
			title: null
		}, c.cells, c.scratch), c.painter.draw(c.cells, c.grid));
	}
	function _(e, n) {
		let r = t?.style;
		if (!r) return;
		let i = (e, t) => r.setProperty(e, `${Math.round(t * 100) / 100}px`);
		i("--hole-x", n.x), i("--hole-y", n.y), i("--hole-w", n.w), i("--hole-h", n.h), i("--hole-r", n.r), i("--hx", n.x + n.w / 2), i("--hy", n.y + n.h / 2), i("--layer-x", e.layer.x), i("--layer-y", e.layer.y), i("--layer-w", e.layer.w), i("--layer-h", e.layer.h), i("--inset-x", e.inset.x), i("--inset-y", e.inset.y), i("--inset-r", e.inset.r), i("--dx", e.zoom.dx), i("--dy", e.zoom.dy), r.setProperty("--k", String(e.k)), r.setProperty("--z", String(e.zoom.z));
	}
	function v() {
		let e = window.innerWidth, t = window.innerHeight;
		return l = je(e, t), s = Re(n, e, t), c = Re(r, e, t), !s?.painter || !c?.painter ? !1 : (Le(s.grid, s.css, l, s.cells), s.painter.draw(s.cells, s.grid), _(ze(l, e, t), l.hole), g(), !0);
	}
	function y() {
		d || o !== "idle" || (d = !0, requestAnimationFrame(() => {
			d = !1, o === "idle" && g();
		}));
	}
	function x() {
		if (o !== "gone") {
			o = "gone", window.clearTimeout(f);
			for (let e of m) e();
			a.classList.remove("intro-on", "intro-ready"), t?.remove();
			for (let e of h) e.removeAttribute("inert");
			s = null, c = null, e.onEnter(p);
		}
	}
	function C(n) {
		o === "idle" && (p = n.detail === 0, o = "entering", e.reduceMotion ? x() : (t?.classList.add("intro--entering"), f = window.setTimeout(() => {
			t?.classList.add("intro--leaving"), f = window.setTimeout(x, 510);
		}, 1580)));
	}
	if (!v()) return o = "idle", x(), null;
	m.push(S(i, "click", C)), m.push(S(i, "pointermove", (e) => {
		l && (u = Be((e.clientX - l.hole.x) / l.hole.w), y());
	}));
	let w = !1;
	m.push(S(window, "resize", () => {
		w || o !== "idle" || (w = !0, requestAnimationFrame(() => {
			w = !1, o === "idle" && v();
		}));
	}));
	let T = document.fonts;
	return T?.load && Promise.all([T.load("400 14px \"Space Mono\""), T.load("700 14px \"Space Mono\"")]).catch(() => void 0).then(() => {
		o === "idle" && v();
	}), a.classList.add("intro-ready"), i.focus({ preventScroll: !0 }), { active: () => o !== "gone" };
}
//#endregion
//#region src/lib/decode.ts
var He = "#%&@$?/<>[]{}|~!+=*";
function Ue(e, t, n = Math.random) {
	let r = [...e], i = Math.floor(r.length * Math.min(1, Math.max(0, t)));
	return r.map((e, t) => t < i || e === " " ? e : He[Math.floor(n() * 19)] ?? e).join("");
}
function We(e, t, n = {}) {
	let r = n.duration ?? 320;
	if (n.reduceMotion || r <= 0 || typeof requestAnimationFrame != "function") return e.textContent = t, () => {};
	let i = 0, a = !1, o = performance.now(), s = (n) => {
		if (a) return;
		let c = (n - o) / r;
		c >= 1 ? e.textContent = t : (e.textContent = Ue(t, c), i = requestAnimationFrame(s));
	};
	return e.textContent = Ue(t, 0), i = requestAnimationFrame(s), () => {
		a = !0, cancelAnimationFrame(i), e.textContent = t;
	};
}
//#endregion
//#region src/lib/sig.ts
var Ge = " .,:;-=+*#%@";
function Ke(e) {
	let t = 2166136261;
	for (let n = 0; n < e.length; n += 1) t ^= e.charCodeAt(n), t = Math.imul(t, 16777619);
	return t >>> 0;
}
function qe(e) {
	return Ke(e).toString(16).padStart(8, "0");
}
function Je(e, t, n) {
	let r = Math.imul(e ^ Math.imul(t + 1, 2654435761), 2246822507) ^ Math.imul(n + 1, 3266489909);
	return r = Math.imul(r ^ r >>> 15, 739982445), r ^= r >>> 13, (r >>> 0) / 4294967296;
}
function Ye(e, t, n) {
	let r = Ke(e), i = Math.ceil(t / 2), a = [];
	for (let e = 0; e < n; e += 1) {
		let n = "";
		for (let a = 0; a < t; a += 1) {
			let o = a < i ? a : t - 1 - a, s = 1 - Math.abs(o - (t - 1) / 2) / (t / 2 + 1), c = Je(r, o, e) * (.55 + s * .7);
			n += Ge[Math.min(11, Math.floor(c * c * 12 * 1.35))] ?? " ";
		}
		a.push(n);
	}
	return a;
}
//#endregion
//#region src/lib/panels.ts
function Xe(e) {
	return e === "index" || l(e);
}
function Ze(e) {
	let t = e.replace(/^#/, "");
	return Xe(t) ? t : null;
}
function Qe() {
	return document.documentElement.lang === "it" ? "it" : "en";
}
function $e(e) {
	return (b(".panel-body", e)?.textContent ?? "").replace(/\s+/g, " ").trim();
}
function et(e) {
	let t = b("[data-crc]", e);
	t && (t.textContent = `crc ${qe($e(e))}`);
}
function tt(e) {
	let t = x("[data-pkt]", e), n = x("[data-packet]", e);
	for (let t of x("[data-sig]", e)) t.textContent = Ye(t.dataset.sig ?? "", 17, 7).join("\n");
	let r = (e) => {
		let r = n.some((t) => t.dataset.packet === e) ? e : n[0]?.dataset.packet ?? "";
		for (let e of n) e.hidden = e.dataset.packet !== r;
		for (let e of t) e.dataset.pkt === r ? e.setAttribute("aria-current", "true") : e.removeAttribute("aria-current");
	};
	for (let n of t) S(n, "click", () => {
		r(n.dataset.pkt), e.dataset.view = "detail", b(".pk-view", e)?.scrollIntoView({ block: "start" });
	});
	let i = b("[data-pk-back]", e);
	return i && S(i, "click", () => {
		e.dataset.view = "list";
	}), r(), { select: r };
}
function nt(e) {
	let t = /* @__PURE__ */ new Map();
	for (let e of x("dialog[data-panel]")) {
		let n = e.dataset.panel ?? "";
		Xe(n) && t.set(n, e);
	}
	let n = b("[data-packets]"), r = n ? tt(n) : null, i = null, a = null, o = /* @__PURE__ */ new Set();
	function s(e) {
		let t = `${location.pathname}${location.search}`;
		try {
			history.replaceState(history.state, "", e ? `${t}#${e}` : t);
		} catch {}
	}
	function c(t) {
		a?.(), a = null;
		let n = b("[data-decode]", t);
		n && (a = We(n, n.getAttribute(`data-${Qe()}`) ?? n.textContent ?? "", { reduceMotion: e.reduceMotion }));
	}
	function u(e) {
		let n = t.get(e);
		n && (a?.(), a = null, n.open && (o.add(e), n.close()), i === e && (i = null));
	}
	function d(n, a) {
		let o = t.get(n);
		o && (i && i !== n && u(i), o.open || (typeof o.showModal == "function" ? o.showModal() : o.setAttribute("open", "")), i = n, s(n), n === "projects" && r?.select(a), b(".panel-body", o)?.scrollTo?.({ top: 0 }), et(o), c(o), e.onOpened(n));
	}
	function f() {
		i && t.get(i)?.close();
	}
	for (let [n, r] of t) S(r, "close", () => {
		o.delete(n) || (a?.(), a = null, i === n && (i = null), s(null), e.onClosed(n));
	}), S(r, "click", (t) => {
		let n = t.target;
		if (n === r) {
			f();
			return;
		}
		if (!(n instanceof Element)) return;
		let i = n.closest("[data-go]");
		if (i?.dataset.go) {
			e.go(i.dataset.go);
			return;
		}
		let a = n.closest("[data-open-channel]")?.dataset.openChannel;
		a && l(a) ? e.openChannel(a) : n.closest("[data-close]") && f();
	});
	function p() {
		let t = Ze(location.hash);
		if (t && t !== i) d(t);
		else if (!t && i) {
			let t = i;
			u(t), e.onClosed(t);
		}
	}
	return S(window, "hashchange", p), {
		open: d,
		close: f,
		current: () => i,
		refresh: () => {
			if (!i) return;
			let e = t.get(i);
			e && (et(e), c(e));
		},
		syncFromHash: p
	};
}
//#endregion
//#region src/lib/glyphs.ts
var rt = {
	A: [
		".###.",
		"#...#",
		"#####",
		"#...#",
		"#...#"
	],
	B: [
		"####.",
		"#...#",
		"####.",
		"#...#",
		"####."
	],
	C: [
		".####",
		"#....",
		"#....",
		"#....",
		".####"
	],
	D: [
		"####.",
		"#...#",
		"#...#",
		"#...#",
		"####."
	],
	E: [
		"#####",
		"#....",
		"####.",
		"#....",
		"#####"
	],
	G: [
		".####",
		"#....",
		"#..##",
		"#...#",
		".###."
	],
	H: [
		"#...#",
		"#...#",
		"#####",
		"#...#",
		"#...#"
	],
	I: [
		"#####",
		"..#..",
		"..#..",
		"..#..",
		"#####"
	],
	J: [
		"..###",
		"...#.",
		"...#.",
		"#..#.",
		".##.."
	],
	L: [
		"#....",
		"#....",
		"#....",
		"#....",
		"#####"
	],
	N: [
		"#...#",
		"##..#",
		"#.#.#",
		"#..##",
		"#...#"
	],
	O: [
		".###.",
		"#...#",
		"#...#",
		"#...#",
		".###."
	],
	P: [
		"####.",
		"#...#",
		"####.",
		"#....",
		"#...."
	],
	R: [
		"####.",
		"#...#",
		"####.",
		"#..#.",
		"#...#"
	],
	S: [
		".####",
		"#....",
		".###.",
		"....#",
		"####."
	],
	T: [
		"#####",
		"..#..",
		"..#..",
		"..#..",
		"..#.."
	],
	V: [
		"#...#",
		"#...#",
		"#...#",
		".#.#.",
		"..#.."
	],
	Y: [
		"#...#",
		".#.#.",
		"..#..",
		"..#..",
		"..#.."
	],
	0: [
		".###.",
		"#..##",
		"#.#.#",
		"##..#",
		".###."
	],
	1: [
		"..#..",
		".##..",
		"..#..",
		"..#..",
		".###."
	],
	2: [
		".###.",
		"#...#",
		"..##.",
		".#...",
		"#####"
	],
	3: [
		"####.",
		"....#",
		".###.",
		"....#",
		"####."
	],
	4: [
		"#...#",
		"#...#",
		"#####",
		"....#",
		"....#"
	],
	5: [
		"#####",
		"#....",
		"####.",
		"....#",
		"####."
	]
};
function it(e, t = 1, n = 1) {
	let r = [...e.toUpperCase()], i = Math.max(0, r.length * 6 - 1) * t, a = 5 * n, o = new Uint8Array(i * a);
	return r.forEach((e, r) => {
		let a = rt[e];
		if (a) {
			for (let e = 0; e < 5; e += 1) for (let s = 0; s < 5; s += 1) if (a[e]?.[s] === "#") for (let a = 0; a < n; a += 1) for (let c = 0; c < t; c += 1) {
				let l = (r * 6 + s) * t + c, u = e * n + a;
				o[u * i + l] = 1;
			}
		}
	}), {
		w: i,
		h: a,
		on: o
	};
}
function at(e, t, n, r = 2, i = 16) {
	let a = [...e].length;
	if (a === 0) return null;
	let o = a * 6 - 1, s = t < 140 ? .9 : .72;
	for (let a = Math.max(1, Math.floor(i)); a >= 1; --a) {
		if (5 * a > n * .5) continue;
		let i = Math.max(1, Math.round(a * r)), c = Math.max(1, Math.floor(a * r * .7));
		for (let n = i; n >= c; --n) if (o * n <= t * s) return it(e, n, a);
	}
	return null;
}
function ot(e, t) {
	let n = Math.imul(e | 0, 668265261) ^ Math.imul(t | 0, 374761393);
	return n = Math.imul(n ^ n >>> 15, 2246822507), n = Math.imul(n ^ n >>> 13, 3266489909), n ^= n >>> 16, (n >>> 0) / 4294967296;
}
function st(r) {
	let i = [];
	for (let a = 0; a < r; a += 1) {
		let o = e.min + (a + .5) / r * t, s = 0, l = 0;
		for (let e of c) {
			let t = o - e.pos;
			s = Math.max(s, Math.exp(-((t / n) ** 2))), l = Math.max(l, .5 * Math.exp(-((t / (n * 1.8)) ** 2)));
		}
		let u = .06 + .26 * ot(a, 3) + (ot(a, 8) > .94 ? .3 : 0), d = s >= .8 ? 1 : Math.max(u, l, Math.min(.66, s));
		i.push({
			level: d,
			peak: s
		});
	}
	return i;
}
function ct(e) {
	let t = st(e), n = [];
	for (let e = 0; e < 3; e += 1) {
		let r = 3 - e, i = "";
		for (let e of t) {
			let t = Math.min(3, Math.max(1, Math.ceil(e.level * 3)));
			i += t < r ? " " : t === r ? e.peak > .5 ? "^" : "." : e.peak > .4 ? "|" : ":";
		}
		n.push(i);
	}
	return n;
}
//#endregion
//#region src/lib/tuner.ts
var lt = class {
	raw;
	locked = !1;
	listeners = /* @__PURE__ */ new Set();
	sweeping = 0;
	constructor(e) {
		this.raw = d(e);
	}
	get view() {
		let e = h(this.raw), t = p(e);
		return {
			f: e,
			reading: t,
			tuned: m(t),
			locked: this.locked
		};
	}
	subscribe(e) {
		return this.listeners.add(e), () => this.listeners.delete(e);
	}
	emit(e) {
		let t = this.view;
		for (let n of this.listeners) n(t, e);
	}
	set(e, t = "input", n = !1) {
		if (this.locked && !n) return;
		let r = d(e);
		r !== this.raw && (this.raw = r, this.emit(t));
	}
	nudge(e) {
		this.cancelSweep(), this.locked = !1, this.set(this.raw + e), this.emit("lock");
	}
	step(e) {
		this.cancelSweep(), this.locked = !1, this.set(g(this.view.f + e)), this.emit("lock");
	}
	get position() {
		return this.raw;
	}
	setLocked(e) {
		this.locked !== e && (this.locked = e, this.emit("lock"));
	}
	toggleLock() {
		return this.setLocked(!this.locked), this.locked;
	}
	tuneTo(e) {
		this.cancelSweep(), this.locked = !1, this.set(e, "input", !0), this.setLocked(!0);
	}
	sweepTo(t, n, r) {
		this.cancelSweep();
		let i = d(t), a = this.raw;
		if (this.locked = !1, n <= 0 || typeof requestAnimationFrame != "function") {
			this.tuneTo(i), r?.();
			return;
		}
		let o = this.sweeping + 1;
		this.sweeping = o;
		let s = performance.now(), c = Math.min(n, 180 + Math.abs(i - a) / (e.max - e.min) * n), l = (e) => {
			if (this.sweeping !== o) return;
			let t = (e - s) / c;
			t >= 1 ? (this.sweeping = 0, this.set(i, "sweep", !0), this.setLocked(!0), r?.()) : (this.set(a + (i - a) * y(t), "sweep", !0), requestAnimationFrame(l));
		};
		requestAnimationFrame(l);
	}
	get isSweeping() {
		return this.sweeping !== 0;
	}
	cancelSweep() {
		this.sweeping = 0;
	}
}, ut = 120, dt = 130, ft = 2.5, pt = 700, mt = 450, ht = {
	identity: {
		en: "identity",
		it: "identità"
	},
	projects: {
		en: "projects",
		it: "progetti"
	},
	lab: {
		en: "lab",
		it: "laboratorio"
	},
	archive: {
		en: "archive",
		it: "archivio"
	},
	contact: {
		en: "contact",
		it: "contatti"
	}
}, gt = {
	en: {
		none: "no signal",
		weak: "weak signal",
		locked: "locked",
		tuning: "tuning",
		open: "[open]",
		hintMouse: "Move the mouse across the band to tune.",
		hintTouch: "Drag the dial sideways to tune.",
		keysMouse: "click locks, arrows tune, enter opens, i for the index",
		keysTouch: "drag to tune, tap a channel to open it",
		found: (e, t) => `Channel ${e}, ${t}. Press enter to open.`,
		lost: "No signal.",
		value: (e, t) => `channel ${e}, ${t}`
	},
	it: {
		none: "nessun segnale",
		weak: "segnale debole",
		locked: "bloccato",
		tuning: "in ricerca",
		open: "[apri]",
		hintMouse: "Muovi il mouse lungo la banda per sintonizzare.",
		hintTouch: "Trascina il quadrante di lato per sintonizzare.",
		keysMouse: "il clic blocca, le frecce sintonizzano, invio apre, i per l’indice",
		keysTouch: "trascina per sintonizzare, tocca un canale per aprirlo",
		found: (e, t) => `Canale ${e}, ${t}. Premi invio per aprire.`,
		lost: "Nessun segnale.",
		value: (e, t) => `canale ${e}, ${t}`
	}
};
function _t() {
	return document.documentElement.lang === "it" ? "it" : "en";
}
function vt(e) {
	return String(e).padStart(2, "0");
}
function yt() {
	let e = b("[data-stage]"), t = b("[data-field]"), n = b("[data-dial]"), r = b("[data-track]"), i = b("[data-spectrum]"), a = b("[data-scale]"), o = b("[data-needle]");
	return !e || !t || !n || !r || !i || !a || !o ? null : {
		stage: e,
		canvas: t,
		dial: n,
		track: r,
		spectrum: i,
		scale: a,
		needle: o
	};
}
function bt(n) {
	let r = yt();
	if (!r) return null;
	let { stage: i, canvas: l, dial: d, track: p, spectrum: m, scale: h, needle: g } = r, y = b("[data-pos]"), C = b("[data-meter]"), w = b("[data-channel]"), T = b("[data-state]"), E = b("[data-open]"), D = b("[data-hint]"), O = b("[data-announce]"), k = x("[data-preset]"), A = new lt(n.start), j = window.matchMedia("(pointer: coarse)").matches, M = l.getContext("2d"), N = null, P = null, F = null, ee = null, I = "", L = null, R = !0, z = !1, B = !1, V = "", H = null, U = "mouse";
	for (let t of c) {
		let n = document.createElement("span");
		n.textContent = `CH ${vt(t.n)}`, n.style.left = `calc(var(--ppm) * ${t.pos - e.min} * 1px)`, h.append(n);
	}
	function re() {
		let e = i.getBoundingClientRect(), n = Math.max(1, Math.floor(e.width)), r = Math.max(1, Math.floor(e.height)), { fontSize: a, cell: o, cols: s, rows: c, dpr: u, res: f } = De(n, r, window.devicePixelRatio, (e) => Te(Q, e));
		l.width = s * o.w, l.height = c * o.h;
		let h = l.width / u, g = l.height / u;
		l.style.width = `${h}px`, l.style.height = `${g}px`, l.style.left = `${Math.max(0, Math.floor((n - h) / 2))}px`, l.style.top = `${Math.max(0, Math.floor((r - g) / 2))}px`;
		let _ = {
			cols: s,
			rows: c,
			aspect: o.h / o.w,
			res: f
		};
		F = te(_), ee = ne(_);
		let v = getComputedStyle(document.documentElement), y = (e, t) => v.getPropertyValue(e).trim() || t;
		P = M ? we(M, {
			family: Q,
			size: a,
			dpr: u,
			cell: o,
			colors: [
				y("--tone-0", "#383c3f"),
				y("--tone-1", "#6c7175"),
				y("--tone-2", "#d9d7cf"),
				y("--tone-3", "#ffb02e")
			]
		}) : null;
		let b = Math.max(1, d.clientWidth), x = b / t < ut, S = x ? dt : b / t;
		p.style.setProperty("--ppm", String(S)), p.style.width = `${t * S}px`;
		let C = Te(Q, Number.parseFloat(getComputedStyle(m).fontSize) || 11), w = Math.max(10, Math.round(t * S / C));
		m.style.letterSpacing = `${t * S / w - C}px`, m.textContent = ct(w).join("\n"), N = {
			grid: _,
			cell: o,
			ppm: S,
			dialWidth: b,
			sliding: x
		};
	}
	function W(e, t) {
		e && e.textContent !== t && (e.textContent = t);
	}
	function ie(e) {
		if (!M || !P || !F || !ee || !N) return;
		let { grid: t } = N, n = _t(), r = e.reading.channel, i = `${r.id}|${n}|${t.cols}x${t.rows}`;
		i !== I && (I = i, L = at(r.title[n], t.cols, t.rows, t.aspect, Math.round(ft * t.res))), ge({
			grid: t,
			f: e.f,
			channel: r.id,
			delta: e.reading.delta,
			strength: e.reading.strength,
			title: L
		}, F, ee), P.draw(F, t);
	}
	function ae(t) {
		if (!N) return;
		let n = _t(), r = gt[n], { f: i, reading: a, tuned: o, locked: s } = t, c = a.channel, l = ht[c.id][n];
		W(y, f(i));
		let u = Math.round(a.strength * 10);
		W(C, `[${"#".repeat(u)}${"-".repeat(10 - u)}]`);
		let m = o ? `${vt(c.n)} ${l}` : a.strength >= .12 ? r.weak : r.none;
		W(w, m), w && (w.dataset.state = o ? "found" : "none"), W(T, s ? r.locked : r.tuning), T && (T.dataset.state = s ? "locked" : "free"), E && (E.hidden = !o, W(E, r.open)), d.setAttribute("aria-valuenow", i.toFixed(2)), d.setAttribute("aria-valuetext", r.value(f(i), o ? `${l}` : r.none));
		let { ppm: h, dialWidth: _, sliding: v } = N, b = (i - e.min) * h;
		g.style.transform = `translateX(${Math.round(v ? _ / 2 : b)}px)`, p.style.transform = v ? `translateX(${Math.round(_ / 2 - b)}px)` : "translateX(0)";
		for (let e of k) o && e.dataset.preset === c.id ? e.setAttribute("aria-current", "true") : e.removeAttribute("aria-current");
		let x = `${n}|${B}`;
		x !== V && (V = x, W(D, B ? j ? r.keysTouch : r.keysMouse : j ? r.hintTouch : r.hintMouse));
		let S = o ? c.id : null;
		S !== H && (H = S, W(O, S ? r.found(vt(c.n), l) : r.lost));
	}
	function oe() {
		z = !1, R &&= (re(), !1);
		let e = A.view;
		ie(e), ae(e);
	}
	function G() {
		z || (z = !0, requestAnimationFrame(oe));
	}
	function K() {
		B || (B = !0, G());
	}
	A.subscribe(() => G());
	let q = () => n.isBlocked();
	function se(e) {
		let t = d.getBoundingClientRect();
		return v((e - t.left) / Math.max(1, t.width));
	}
	function ce(e) {
		return e instanceof Node && (i.contains(e) || d.contains(e));
	}
	function le(e) {
		let t = u(e);
		t && (K(), n.reduceMotion ? (A.tuneTo(t.pos), n.onOpen(e)) : A.sweepTo(t.pos, pt, () => n.onOpen(e)));
	}
	function ue(e) {
		let t = _(A.view.f, e);
		t && (K(), A.sweepTo(t.pos, n.reduceMotion ? 0 : mt));
	}
	function J() {
		let e = A.view;
		e.tuned && n.onOpen(e.reading.channel.id);
	}
	S(document, "pointermove", (e) => {
		let t = e;
		U = t.pointerType, !q() && t.pointerType === "mouse" && ce(t.target) && (K(), A.set(se(t.clientX)));
	});
	let de = (e) => {
		if (q() || U !== "mouse") return;
		let t = e;
		K(), A.view.locked ? (A.setLocked(!1), A.set(se(t.clientX))) : (A.setLocked(!0), J());
	};
	S(i, "click", de), S(d, "click", de);
	let Y = null, fe = (e) => {
		let t = e;
		U = t.pointerType, !(q() || t.pointerType === "mouse") && (Y = {
			x: t.clientX,
			moved: 0,
			at: performance.now()
		}, t.currentTarget?.setPointerCapture?.(t.pointerId));
	}, pe = (e) => {
		let t = e;
		if (!Y || q() || t.pointerType === "mouse" || !N) return;
		let n = t.clientX - Y.x;
		Y.x = t.clientX, Y.moved += Math.abs(n), n !== 0 && (K(), A.nudge((N.sliding ? -1 : 1) * n / N.ppm));
	}, me = () => {
		let e = Y;
		Y = null, e && !q() && e.moved < 10 && performance.now() - e.at < 500 && J();
	};
	for (let e of [i, d]) S(e, "pointerdown", fe), S(e, "pointermove", pe), S(e, "pointerup", me), S(e, "pointercancel", () => {
		Y = null;
	});
	let he = (e) => {
		if (q()) return;
		let t = e;
		t.preventDefault();
		let n = t.deltaMode === 1 ? 16 : t.deltaMode === 2 ? 400 : 1, r = (Math.abs(t.deltaY) >= Math.abs(t.deltaX) ? t.deltaY : t.deltaX) * n;
		K(), A.step(r * s * (t.shiftKey ? 5 : 1));
	};
	S(i, "wheel", he, { passive: !1 }), S(d, "wheel", he, { passive: !1 }), S(document, "keydown", (t) => {
		let r = t;
		if (r.defaultPrevented || r.ctrlKey || r.metaKey || r.altKey || q()) return;
		let i = r.target instanceof HTMLElement ? r.target : null;
		if (i && (i.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(i.tagName))) return;
		let s = !!i && i !== document.body && i !== d && !!i.closest("button, a, summary");
		switch (r.key) {
			case "ArrowLeft":
			case "ArrowRight":
				r.preventDefault(), K(), A.step((r.key === "ArrowLeft" ? -1 : 1) * (r.shiftKey ? o : a));
				break;
			case "ArrowUp":
			case "ArrowDown":
				r.preventDefault(), ue(r.key === "ArrowUp" ? -1 : 1);
				break;
			case "Home":
				r.preventDefault(), A.nudge(e.min - A.position);
				break;
			case "End":
				r.preventDefault(), A.nudge(e.max - A.position);
				break;
			case "Enter":
				!s && A.view.tuned && (r.preventDefault(), J());
				break;
			case "Escape":
				A.view.locked && A.setLocked(!1);
				break;
			case "i":
			case "I":
				n.onIndex();
				break;
			default: {
				let e = c.find((e) => String(e.n) === r.key);
				e && le(e.id);
			}
		}
	});
	for (let e of k) S(e, "click", () => {
		let t = e.dataset.preset;
		t && u(t) && le(t);
	});
	E && S(E, "click", J);
	let X = () => {
		R = !0, G();
	};
	if (typeof ResizeObserver == "function") {
		let e = new ResizeObserver(X);
		e.observe(i), e.observe(d);
	}
	S(window, "resize", X);
	let _e = document.fonts;
	if (_e?.load) {
		let e = Promise.all([_e.load("400 14px \"Space Mono\""), _e.load("700 14px \"Space Mono\"")]).catch(() => void 0), t = new Promise((e) => window.setTimeout(e, 1200));
		Promise.race([e, t]).then(X);
	} else X();
	return {
		tuner: A,
		sweepAndOpen: le,
		refresh: () => {
			I = "", V = "", H = null, G();
		},
		focus: () => d.focus({ preventScroll: !0 })
	};
}
//#endregion
//#region src/main.ts
function xt() {
	P(), T();
	let e = window.matchMedia("(prefers-reduced-motion: reduce)").matches, t = Ze(window.location.hash), n = (t && l(t) ? u(t) : void 0)?.pos ?? .62, r = null, i = null, a = null;
	i = bt({
		start: n,
		reduceMotion: e,
		isBlocked: () => r?.current() != null || a?.active() === !0,
		onOpen: (e) => r?.open(e),
		onIndex: () => r?.open("index")
	}), r = nt({
		reduceMotion: e,
		onOpened: (e) => {
			e !== "index" && i && i.tuner.tuneTo(u(e)?.pos ?? i.tuner.view.f);
		},
		onClosed: () => i?.focus(),
		go: (e) => {
			let [t, n] = e.split(":");
			t && l(t) && r?.open(t, n);
		},
		openChannel: (e) => {
			r?.close(), i?.sweepAndOpen(e);
		}
	}), document.addEventListener("mn:languagechange", () => {
		i?.refresh(), r?.refresh();
	}), r.syncFromHash(), window.location.hash === "#room" && window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`), document.documentElement.classList.contains("intro-on") && (a = Ve({
		reduceMotion: e,
		onEnter: (e) => {
			e && i?.focus();
		}
	}));
}
document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", xt, { once: !0 }) : xt();
//#endregion
