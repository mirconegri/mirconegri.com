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
	return t === 1 ? c.find((t) => t.pos > e + n) : c.findLast((t) => t.pos < e - n);
}
function v(n) {
	return d(e.min + Math.min(1, Math.max(0, n)) * t);
}
function y(e) {
	return (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, e)))) / 2;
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
	let n = [];
	return e.name.trim().length < 2 && n.push("name"), C.test(e.email.trim()) || n.push("email"), e.message.trim().length < 10 && n.push("message"), t || n.push("privacy"), n;
}
function T(e, t) {
	let n = w(e, t);
	return n.includes("name") || n.includes("message") ? "required" : n.includes("email") ? "email" : n.includes("privacy") ? "consent" : null;
}
function E() {
	let e = b("[data-contact]");
	if (!e) return;
	let t = b("[data-contact-status]", e), n = b("button[type=\"submit\"]", e), r = (t) => {
		let n = document.documentElement.lang === "it" ? "It" : "En", r = `msg${t.charAt(0).toUpperCase()}${t.slice(1)}${n}`;
		return e.dataset[r] ?? "";
	}, i = (e, n) => {
		t && (t.textContent = r(e), n ? t.dataset.state = n : delete t.dataset.state);
	}, a = (t) => b(`[name="${t}"]`, e), o = () => {
		let t = new FormData(e);
		return {
			payload: {
				name: String(t.get("name") ?? ""),
				email: String(t.get("email") ?? ""),
				message: String(t.get("message") ?? "")
			},
			consent: b("input[name=\"privacy\"]", e)?.checked ?? !1
		};
	}, s = (e) => {
		for (let t of [
			"name",
			"email",
			"message",
			"privacy"
		]) {
			let n = a(t);
			n && (e.includes(t) ? n.setAttribute("aria-invalid", "true") : n.removeAttribute("aria-invalid"));
		}
	}, c = /* @__PURE__ */ new Set(), l = () => {
		let { payload: e, consent: t } = o();
		s(w(e, t).filter((e) => c.has(e)));
	};
	S(e, "focusout", (e) => {
		let t = e.target.getAttribute?.("name");
		(t === "name" || t === "email" || t === "message" || t === "privacy") && (c.add(t), l());
	}), S(e, "input", l), S(e, "submit", async (t) => {
		t.preventDefault();
		let r = new FormData(e);
		if (String(r.get("website") ?? "").length > 0) {
			e.reset(), i("success", "success");
			return;
		}
		let { payload: c, consent: l } = o(), u = T(c, l);
		if (u) {
			let e = w(c, l);
			s(e), i(u, "error"), (e[0] ? a(e[0]) : null)?.focus();
		} else {
			s([]), n?.setAttribute("disabled", ""), i("sending", "");
			try {
				let t = await fetch(e.action, {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Accept: "application/json"
					},
					body: JSON.stringify({
						...c,
						privacy: "on",
						website: ""
					}),
					signal: typeof AbortSignal.timeout == "function" ? AbortSignal.timeout(15e3) : void 0
				});
				if (!t.ok) throw Error(`Contact backend responded with ${t.status}`);
				let n = await t.json().catch(() => null);
				if (typeof n == "object" && n && "ok" in n && n.ok !== !0) throw Error("Contact backend rejected the submission");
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
function D() {
	try {
		return window.localStorage;
	} catch {
		return null;
	}
}
function O(e, t, n) {
	try {
		e?.setItem(t, n);
	} catch {}
}
//#endregion
//#region src/lib/i18n.ts
var k = "mn:lang";
function A(e) {
	return e === "en" || e === "it";
}
function ee(e) {
	try {
		let t = e?.getItem(k);
		return A(t) ? t : null;
	} catch {
		return null;
	}
}
function j(e) {
	let t = new URLSearchParams(e).get("lang");
	return A(t) ? t : null;
}
function M(e, t) {
	return j(e) ?? ee(t) ?? "en";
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
	let e = D(), t = j(window.location.search), n = M(window.location.search, e);
	t && O(e, k, t);
	let r = x("[data-set-lang]"), i = (e) => {
		document.documentElement.lang = e, N(document, e);
		for (let t of r) t.setAttribute("aria-pressed", String(t.dataset.setLang === e));
	};
	i(n);
	for (let t of r) S(t, "click", () => {
		let n = t.dataset.setLang;
		A(n) && n !== document.documentElement.lang && (O(e, k, n), i(n), document.dispatchEvent(new CustomEvent("mn:languagechange", { detail: n })));
	});
	return n;
}
//#endregion
//#region src/lib/field.ts
var F = " .,:;-=+*#%@|()^<>[]{}/\\_?$&~!01", I = new Map([...F].map((e, t) => [e, t]));
function L(e) {
	return I.get(e) ?? 0;
}
var R = [..."#%&@$?/\\<>[]{}|~!"].map(L);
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
		streak: K(e, oe / n, se / n),
		burst: K(e, G / n, ce / n),
		rowHum: new Float32Array(e.rows),
		patternKey: ""
	};
}
function z(e, t, n) {
	let r = Math.imul(e | 0, 668265261) ^ Math.imul(t | 0, 374761393) ^ Math.imul(n | 0, 2246822507);
	return r = Math.imul(r ^ r >>> 15, 739982445), r = Math.imul(r ^ r >>> 12, 695872825), r ^= r >>> 15, (r >>> 0) / 4294967296;
}
function B(e) {
	return e * e * (3 - 2 * e);
}
function V(e, t, n) {
	return e + (t - e) * n;
}
function re(e, t, n) {
	let r = Math.floor(e), i = Math.floor(t), a = Math.floor(n), o = B(e - r), s = B(t - i), c = B(n - a), l = V(z(r, i, a), z(r + 1, i, a), o), u = V(z(r, i + 1, a), z(r + 1, i + 1, a), o), d = V(z(r, i, a + 1), z(r + 1, i, a + 1), o), f = V(z(r, i + 1, a + 1), z(r + 1, i + 1, a + 1), o);
	return V(V(l, u, s), V(d, f, s), c);
}
function H(e) {
	return e < 0 ? 0 : e > 1 ? 1 : e;
}
function U(e, t, n) {
	return B(H((n - e) / (t - e)));
}
function ie(e) {
	return Math.min(11, Math.max(0, Math.floor(e * 12)));
}
function W(e, t) {
	return e > 1.5 ? 3 : Math.min(2, (e < .3 ? 0 : e < .62 ? 1 : 2) + t);
}
var ae = .08, oe = .028, se = 1.15, G = .8, ce = .035;
function K(e, t, n) {
	let r = Math.floor((e.cols - 1) * t) + 3, i = Math.floor((e.rows - 1) * n) + 3, a = new Int32Array(e.cols), o = new Float32Array(e.cols), s = new Int32Array(e.rows), c = new Float32Array(e.rows);
	for (let n = 0; n < e.cols; n += 1) {
		let e = n * t;
		a[n] = Math.floor(e), o[n] = B(e - Math.floor(e));
	}
	for (let t = 0; t < e.rows; t += 1) {
		let e = t * n;
		s[t] = Math.floor(e), c[t] = B(e - Math.floor(e));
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
function q(e, t, n) {
	let r = Math.floor(t), i = B(t - r);
	for (let t = 0; t < e.h; t += 1) for (let a = 0; a < e.w; a += 1) e.v[t * e.w + a] = V(z(a, t + n, r), z(a, t + n, r + 1), i);
}
function le(e, t, n) {
	let r = e.x0[t] ?? 0, i = (e.y0[n] ?? 0) * e.w, a = e.fx[t] ?? 0, o = e.fy[n] ?? 0, s = e.v, c = (s[i + r] ?? 0) + ((s[i + r + 1] ?? 0) - (s[i + r] ?? 0)) * a, l = i + e.w + r;
	return c + ((s[l] ?? 0) + ((s[l + 1] ?? 0) - (s[l] ?? 0)) * a - c) * o;
}
function ue(e, t, n, r) {
	let i = z(t, n, r) ** 4, a = Math.max(0, le(e.streak, t, n) - .42) * 1.5, o = Math.max(0, le(e.burst, t, n) - .6) * 1.8;
	return i * .7 + a * .85 + o * .7 + (e.rowHum[n] ?? 0);
}
function de(e, t) {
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
function fe(e, t) {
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
function pe(e, t) {
	let n = t.unit, r = 13 * n, i = 4 * n;
	for (let a = 0; a < t.rows; a += 1) {
		let o = Math.floor(a / (i + 1)), s = a - o * (i + 1);
		if (s === i) continue;
		let c = (o & 1) == 1 ? Math.floor((r + 1) / 2) : 0;
		for (let l = 0; l < t.cols; l += 1) {
			let u = l + c, d = Math.floor(u / (r + 1)), f = u - d * (r + 1);
			if (f === r) continue;
			let p = a * t.cols + l, m = z(d, o, 9) > .92, h = f === 0 || f === r - 1, g = s === 0 || s === i - 1;
			h && g ? (e.b[p] = .9, e.g[p] = L("+")) : g ? (e.b[p] = .8, e.g[p] = L("-")) : h ? (e.b[p] = .8, e.g[p] = L("|")) : s <= n ? f <= (2 + Math.floor(z(d, o, 1) * 7)) * n && (e.b[p] = m ? .95 : .66, e.g[p] = L("=")) : z(d * 31 + f, o * 17 + s, 5) < (m ? .7 : .34) && (e.b[p] = .18 + z(d * 7 + f, o * 3 + s, 6) * (m ? .7 : .3));
		}
	}
}
function Y(e, t) {
	let n = 1.34 * t.hx, r = .9 * t.hy, i = Math.round(t.cx - n), a = Math.round(t.cx + n), o = Math.round(t.cy - r), s = Math.round(t.cy + r), c = .3 * t.hx, l = .3 * t.hy, u = /* @__PURE__ */ new Set(), d = /* @__PURE__ */ new Set();
	for (let e = -4; e <= 4; e += 1) u.add(Math.round(t.cx + e * c));
	for (let e = -3; e <= 3; e += 1) d.add(Math.round(t.cy + e * l));
	for (let n = o; n <= s; n += 1) for (let r = i; r <= a; r += 1) {
		let c = r === i || r === a, l = n === o || n === s;
		c && l ? J(e, t, r, n, .7, L("+")) : l ? J(e, t, r, n, .55, L("-")) : c ? J(e, t, r, n, .55, L("|")) : u.has(r) && d.has(n) ? J(e, t, r, n, .4, L("+")) : (u.has(r) || d.has(n)) && J(e, t, r, n, .2, L("."));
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
function me(e, t) {
	let n = Math.round(t.cx - .64 * t.hx), r = Math.round(t.cx + .64 * t.hx), i = Math.round(t.cy - .94 * t.hy), a = Math.round(t.cy + .94 * t.hy), o = 3 * t.unit;
	for (let n = i + 1; n <= a + 1; n += 1) J(e, t, r + o, n, .3, L("|"));
	for (let i = n + o; i <= r + o; i += 1) J(e, t, i, a + 1, .3, L("-"));
	for (let o = n; o <= r; o += 1) J(e, t, o, i, .62, L("-")), J(e, t, o, a, .62, L("-"));
	for (let o = i; o <= a; o += 1) J(e, t, n, o, .62, L("|")), J(e, t, r, o, .62, L("|"));
	for (let [o, s] of [
		[n, i],
		[r, i],
		[n, a],
		[r, a]
	]) J(e, t, o, s, .8, L("+"));
	let s = n + 3 * t.unit, c = r - 3 * t.unit, l = 0, u = t.unit;
	for (let n = i + 2 * u; n < a - u; n += 2) {
		if (l === 0) {
			for (let r = 0; r < u; r += 1) for (let i = s; i < s + (c - s) * .58; i += 1) J(e, t, i, n + r, .9, L("#"));
			n += u - 1, l += 1;
			continue;
		}
		if (l > 1 && z(l, 3, 21) < .16) {
			l += 1;
			continue;
		}
		let r = z(l + 1, 3, 21) < .16 ? s + (c - s) * (.25 + z(l, 4, 5) * .5) : c, i = s, a = 0;
		for (; i < r;) {
			let o = Math.min(r - i, (2 + Math.floor(z(l, a, 22) * 7)) * u), s = L(z(l, a, 23) < .5 ? "=" : "-");
			for (let r = 0; r < o; r += 1) J(e, t, i + r, n, .52, s);
			i += o + u, a += 1;
		}
		l += 1;
	}
}
function he(e, t) {
	let n = t.cy + .12 * t.hy;
	for (let r = 0; r < t.rows; r += 1) for (let i = 0; i < t.cols; i += 1) {
		let a = (i - t.cx) / t.hx, o = (r - n) / t.hy, s = Math.hypot(a, o);
		if (s > 2.4) continue;
		let c = .5 + .5 * Math.cos((s / .17 - t.delta * 2.4) * Math.PI * 2);
		if (c < .88) continue;
		let l = Math.abs(Math.cos(Math.atan2(o, a))), u;
		u = l > .87 ? a > 0 ? ")" : "(" : l < .5 ? o > 0 ? "_" : "-" : a * o > 0 ? "\\" : "/";
		let d = r * t.cols + i;
		e.b[d] = c * H(1.25 - s * .45), e.g[d] = L(u);
	}
	let r = Math.round(t.cx), i = Math.round(n) * t.cols + r;
	e.b[i] = 2, e.g[i] = L("@");
}
function ge(e, t, n) {
	switch (t.b.fill(0), t.g.fill(-1), e) {
		case "identity":
			fe(t, n);
			break;
		case "projects":
			pe(t, n);
			break;
		case "lab":
			Y(t, n);
			break;
		case "archive":
			me(t, n);
			break;
		case "contact": he(t, n);
	}
}
var _e = 14;
function ve(e, t, n) {
	let { grid: r, f: i, strength: a, delta: o, title: s } = e, { cols: c, rows: l } = r, u = e.tick ?? 0, d = Math.floor(i * 40) + u * 13, f = i * 3.1 + u * .33, p = Math.max(0, Math.min(l, Math.floor(e.rows?.[0] ?? 0))), m = Math.max(p, Math.min(l, Math.ceil(e.rows?.[1] ?? l))), h = a >= .995, g = a > .02, _ = U(.06, .9, a), v = de(r, o);
	if (g) {
		let t = `${e.channel}|${o}`;
		n.patternKey !== t && (ge(e.channel, n, v), n.patternKey = t);
	}
	let y = 1 / v.res, b = v.unit;
	q(n.streak, f, 0), q(n.burst, f * 1.7 + 9, 1e3);
	for (let e = 0; e < l; e += 1) n.rowHum[e] = Math.max(0, Math.sin(e * .31 * y + f * 2.3) - .55) * .35;
	let x = s ? Math.floor((c - s.w) / 2) : 0, S = s ? Math.floor((l - s.h) / 2) : 0, C = U(.5, .97, a);
	for (let e = p; e < m; e += 1) {
		let r = 0;
		if (g && !h) {
			let t = .6 + re(0, e * .25 * y, f) * .8;
			r = o * _e * v.res * t;
			let n = Math.floor(e / b);
			z(n, d >> 1, 91) < .05 + .12 * (1 - a) && (r += (z(n, d >> 1, 92) - .5) * 40 * v.res * (1 - a));
		}
		let i = Math.round(r);
		for (let r = 0; r < c; r += 1) {
			let o = e * c + r;
			if (!(g && (h || z(r, e, 7) < _))) {
				let i = ue(n, r, e, d);
				i < ae ? (t.glyph[o] = 0, t.tone[o] = 0) : (t.glyph[o] = ie(i), t.tone[o] = W(i, 0));
				continue;
			}
			let l = r - i, f = 0, p = -1;
			if (l >= 0 && l < c) {
				let t = e * c + l;
				f = n.b[t] ?? 0, p = n.g[t] ?? -1;
			}
			if (s && r >= x - 2 * b && r < x + s.w + 2 * b && e >= S - b && e <= S + s.h + b - 1 && (h || z(r, e, 11) < C)) {
				let n = r - x, i = e - S;
				n >= 0 && n < s.w && i >= 0 && i < s.h && s.on[i * s.w + n] === 1 ? (t.glyph[o] = L("#"), t.tone[o] = 2) : (t.glyph[o] = 0, t.tone[o] = 0);
				continue;
			}
			if (f < .05) {
				t.glyph[o] = +(z(r, e, 13 + u * 7) < .012), t.tone[o] = 0;
				continue;
			}
			let m = p >= 0 ? p : ie(f);
			!h && z(r, e, d + 5) < (1 - a) * .2 && (m = R[Math.floor(z(r, e, d + 6) * R.length)] ?? m), t.glyph[o] = m, t.tone[o] = W(f, 1);
		}
	}
}
//#endregion
//#region src/lib/atlas.ts
function X(e) {
	let t = document.createElement("canvas"), n = [...F];
	t.width = n.length * e.cell.w, t.height = e.colors.length * e.cell.h;
	let r = t.getContext("2d");
	return r ? (r.textBaseline = "alphabetic", r.textAlign = "left", e.colors.forEach((t, i) => {
		r.fillStyle = t, r.font = Ce(e, i), n.forEach((t, n) => {
			t !== " " && r.fillText(t, n * e.cell.w, i * e.cell.h + e.cell.h * Se);
		});
	}), t) : null;
}
function Z(e, t, n, r, i, a = 0, o = r.rows) {
	e.clearRect(0, a * i.h, r.cols * i.w, (o - a) * i.h);
	for (let s = a; s < o; s += 1) {
		let a = s * i.h;
		for (let o = 0; o < r.cols; o += 1) {
			let c = s * r.cols + o, l = n.glyph[c] ?? 0;
			if (l === 0) continue;
			let u = n.tone[c] ?? 0;
			e.drawImage(t, l * i.w, u * i.h, i.w, i.h, o * i.w, a, i.w, i.h);
		}
	}
}
var ye = new TextDecoder("utf-8"), Q = [];
function be(e, t, n, r = 4) {
	(Q.length !== r || Q[0]?.length !== t) && (Q = Array.from({ length: r }, () => new Uint8Array(t)));
	let i = Array(r).fill(!1);
	for (let e of Q) e.fill(32);
	let a = n * t;
	for (let n = 0; n < t; n += 1) {
		let t = e.glyph[a + n] ?? 0;
		if (t === 0) continue;
		let o = Math.min(r - 1, e.tone[a + n] ?? 0), s = Q[o];
		s && (s[n] = F.charCodeAt(t), i[o] = !0);
	}
	return Q.map((e, t) => i[t] ? ye.decode(e) : null);
}
function xe(e, t, n) {
	let r = Math.max(0, Math.min(e.rows, Math.floor(t)));
	return [r, Math.max(r, Math.min(e.rows, Math.ceil(n)))];
}
var Se = .78;
function Ce(e, t) {
	return `${t >= 2 ? 700 : 400} ${e.size * e.dpr}px ${e.family}`;
}
function we(e, t) {
	if (!("letterSpacing" in e)) return !1;
	for (let n = 0; n < t.colors.length; n += 1) {
		e.font = Ce(t, n), e.letterSpacing = "0px";
		let r = e.measureText("M").width;
		if (!(r > 0)) return !1;
		e.letterSpacing = `${t.cell.w - r}px`;
		let i = e.measureText("M".repeat(48)).width;
		if (Math.abs(i - 48 * t.cell.w) > .5) return !1;
	}
	return !0;
}
function Te(e, t) {
	if (e.textBaseline = "alphabetic", e.textAlign = "left", we(e, t)) {
		let n = t.colors.map((n, r) => (e.font = Ce(t, r), e.letterSpacing = "0px", `${t.cell.w - e.measureText("M").width}px`));
		return {
			mode: "text",
			draw(e, t) {
				r(e, t, 0, t.rows, !1);
			},
			drawRows(e, t, n, i) {
				let [a, o] = xe(t, n, i);
				o > a && r(e, t, a, o, a > 0 || o < t.rows);
			}
		};
		function r(r, i, a, o, s) {
			let c = a * t.cell.h, l = (o - a) * t.cell.h;
			s && (e.save(), e.beginPath(), e.rect(0, c, i.cols * t.cell.w, l), e.clip()), e.clearRect(0, c, i.cols * t.cell.w, l);
			let u = t.colors.map((e, n) => Ce(t, n)), d = Array.from({ length: o - a }, (e, n) => be(r, i.cols, a + n, t.colors.length));
			t.colors.forEach((r, i) => {
				e.font = u[i] ?? u[0] ?? "", e.letterSpacing = n[i] ?? "0px", e.fillStyle = r, d.forEach((n, r) => {
					let o = n[i];
					o && e.fillText(o, 0, (a + r) * t.cell.h + t.cell.h * Se);
				});
			}), s && e.restore();
		}
	}
	let n = X(t);
	return n ? {
		mode: "atlas",
		draw(r, i) {
			Z(e, n, r, i, t.cell);
		},
		drawRows(r, i, a, o) {
			let [s, c] = xe(i, a, o);
			c > s && Z(e, n, r, i, t.cell, s, c);
		}
	} : null;
}
function Ee(e, t, n = 400) {
	let r = document.createElement("canvas").getContext("2d");
	if (!r) return t * .612;
	r.font = `${n} ${t}px ${e}`;
	let i = r.measureText("M").width;
	return i > 0 ? i : t * .612;
}
var De = 36e3, $ = "'Space Mono', ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace";
function Oe(e, t, n, r) {
	let i = Math.min(2, n || 1), a = e < 640, o = a ? 6 : 7, s = e * t / (.734 * o * o);
	s > 36e3 && (o = Math.round(o * Math.sqrt(s / De) * 10) / 10);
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
//#region src/lib/lag.ts
function ke(e, t) {
	let n = Math.imul(e | 0, 668265261) ^ Math.imul(t | 0, 374761393);
	return n = Math.imul(n ^ n >>> 15, 739982445), n = Math.imul(n ^ n >>> 12, 695872825), n ^= n >>> 15, (n >>> 0) / 4294967296;
}
var Ae = .24;
function je(e, t) {
	if (e <= 0) return [];
	let n = Math.max(1, Math.min(e, Math.round(e * Ae))), r = (t * Math.max(1, Math.round(n * .8)) % e + e) % e, i = [];
	r + n <= e ? i.push({
		from: r,
		to: r + n
	}) : i.push({
		from: r,
		to: e
	}, {
		from: 0,
		to: r + n - e
	});
	let a = Math.min(e, 2 + Math.floor(ke(t, 3) * 4)), o = Math.floor(ke(t, 5) * (e - a + 1));
	return i.push({
		from: o,
		to: o + a
	}), i;
}
var Me = 250, Ne = 250, Pe = 1e3 / 60;
function Fe(e) {
	let t = e.now ?? (() => performance.now()), n = e.raf ?? ((e) => requestAnimationFrame(e)), r = e.caf ?? ((e) => cancelAnimationFrame(e)), i = !1, a = 0, o = null, s = 0, c = 0, l = null, u = 0, d = () => 1e3 / Math.max(1, typeof e.fps == "function" ? e.fps() : e.fps), f = () => Math.min(Me, Math.max(d(), s / Math.max(.01, e.duty)));
	function p(e) {
		e <= Pe / 2 ? a = n(h) : o = setTimeout(() => {
			o = null, i && (a = n(h));
		}, e - Pe / 2);
	}
	function m() {
		o = setTimeout(() => {
			o = null, i && (e.paused?.() ? m() : a = n(h));
		}, Ne);
	}
	function h() {
		if (a = 0, !i) return;
		if (e.paused?.()) {
			m();
			return;
		}
		let r = t();
		if (l !== null) {
			let e = r - l, t = e < 150 ? Math.max(0, e - Pe) : 0, n = Math.max(u, t);
			s = s === 0 ? n : s * .8 + n * .2;
			let i = l;
			l = null, p(f() - (r - i));
		} else l = r, e.run(c), c += 1, u = t() - r, a = n(h);
	}
	return {
		start() {
			i || (i = !0, c = 0, l = null, a = n(h));
		},
		stop() {
			i = !1, a && r(a), a = 0, o !== null && clearTimeout(o), o = null;
		},
		get running() {
			return i;
		},
		get stats() {
			return {
				cost: s,
				interval: f()
			};
		}
	};
}
//#endregion
//#region src/lib/scene.ts
var Ie = [
	".",
	":",
	"-",
	"=",
	"+",
	"*",
	"#"
], Le = Ie.length, Re = [
	82,
	77,
	50
], ze = 4e5, Be = 32;
function Ve(e) {
	let t = new Uint8Array(e);
	if (t.length < Be || Re.some((e, n) => t[n] !== e)) return null;
	let n = new DataView(e), r = n.getUint16(3, !0), i = n.getUint16(5, !0), a = n.getUint16(7, !0), o = n.getUint16(9, !0);
	if (!r || !i || !a || !o || r * i > ze) return null;
	let s = Array.from({ length: 8 }, (e, t) => n.getUint16(11 + t * 2, !0)), c = [
		{
			x: s[0] ?? 0,
			y: s[1] ?? 0
		},
		{
			x: s[2] ?? 0,
			y: s[3] ?? 0
		},
		{
			x: s[4] ?? 0,
			y: s[5] ?? 0
		},
		{
			x: s[6] ?? 0,
			y: s[7] ?? 0
		}
	], l = {
		x: Math.min(1e3, n.getUint16(27, !0)) / 1e3,
		y: Math.min(1e3, n.getUint16(29, !0)) / 1e3
	}, u = t[31] ?? 0;
	if (u < 1 || u > 32 || t.length < Be + u * 3) return null;
	let d = [];
	for (let e = 0; e < u; e += 1) {
		let n = Be + e * 3, r = (e) => (t[n + e] ?? 0).toString(16).padStart(2, "0");
		d.push(`#${r(0)}${r(1)}${r(2)}`);
	}
	let f = r * i, p = new Uint8Array(f), m = 0;
	for (let e = Be + u * 3; e < t.length;) {
		let n = t[e] ?? 0;
		if (n === 0) {
			let n = t[e + 1] ?? 0;
			if (n === 0 || m + n > f) return null;
			m += n, e += 2;
		} else {
			if (m >= f || (n & 31) >= u) return null;
			p[m] = n, m += 1, e += 1;
		}
	}
	return m === f ? {
		cols: r,
		rows: i,
		width: a,
		height: o,
		quad: c,
		focus: l,
		palette: d,
		cells: p
	} : null;
}
function He(e, t) {
	return e >= t ? "wide" : "tall";
}
var Ue = .86;
function We(e, t, n) {
	let { width: r, height: i, quad: a, focus: o } = e, s = a.map((e) => e.x), c = a.map((e) => e.y), l = Math.max(1, Math.max(...s) - Math.min(...s)), u = Math.max(1, Math.max(...c) - Math.min(...c)), d = Math.max(t / r, n / i), f = Math.min(d, t * Ue / l, n * Ue / u), p = (e, t, n, r, i) => {
		if (e <= t) return (t - e) / 2;
		let a = t * .14 / 2, o = Math.max(a - r * f, Math.min(t / 2 - n * e, t - a - i * f));
		return Math.min(0, Math.max(t - e, o));
	};
	return {
		scale: f,
		x: p(r * f, t, o.x, Math.min(...s), Math.max(...s)),
		y: p(i * f, n, o.y, Math.min(...c), Math.max(...c))
	};
}
function Ge(e, t, n) {
	let [r, i, a, o] = n, s = i.x - a.x, c = o.x - a.x, l = r.x - i.x + a.x - o.x, u = i.y - a.y, d = o.y - a.y, f = r.y - i.y + a.y - o.y, p = 0, m = 0;
	if (Math.abs(l) > 1e-9 || Math.abs(f) > 1e-9) {
		let e = s * d - u * c;
		p = (l * d - f * c) / e, m = (s * f - u * l) / e;
	}
	let h = i.x - r.x + p * i.x, g = o.x - r.x + m * o.x, _ = i.y - r.y + p * i.y, v = o.y - r.y + m * o.y;
	return [
		h / e,
		g / t,
		r.x,
		_ / e,
		v / t,
		r.y,
		p / e,
		m / t,
		1
	];
}
function Ke(e, t, n) {
	let r = e[6] * t + e[7] * n + e[8];
	return {
		x: (e[0] * t + e[1] * n + e[2]) / r,
		y: (e[3] * t + e[4] * n + e[5]) / r
	};
}
function qe(e) {
	let [t, n, r, i, a, o, s, c, l] = e, u = a * l - o * c, d = r * c - n * l, f = n * o - r * a, p = o * s - i * l, m = t * l - r * s, h = r * i - t * o, g = i * c - a * s, _ = n * s - t * c, v = t * a - n * i, y = t * u + n * p + r * g;
	return [
		u / y,
		d / y,
		f / y,
		p / y,
		m / y,
		h / y,
		g / y,
		_ / y,
		v / y
	];
}
function Je(e) {
	return [
		e[0],
		e[3],
		0,
		e[6],
		e[1],
		e[4],
		0,
		e[7],
		0,
		0,
		1,
		0,
		e[2],
		e[5],
		0,
		e[8]
	].map((e) => String(Math.round(e * 1e9) / 1e9)).join(",");
}
function Ye(e) {
	return {
		x: (e[0].x + e[1].x + e[2].x + e[3].x) / 4,
		y: (e[0].y + e[1].y + e[2].y + e[3].y) / 4
	};
}
function Xe(e, t, n) {
	let r = Ye(e), i = 1;
	for (let a = 0; a < 4; a += 1) {
		let o = e[a], s = e[(a + 1) % 4], c = s.y - o.y, l = o.x - s.x, u = Math.hypot(c, l) || 1, d = (c * (o.x - r.x) + l * (o.y - r.y)) / u;
		if (!(d <= 0)) for (let e of [-1, 1]) for (let r of [-1, 1]) i = Math.max(i, (c * e * t / 2 + l * r * n / 2) / u / d);
	}
	return i *= 1.04, {
		dx: t / 2 - r.x,
		dy: n / 2 - r.y,
		z: i,
		stops: [
			i ** .22,
			i ** .5,
			i ** .78
		]
	};
}
function Ze(e, t, n) {
	let r = We(e, t, n), i = e.quad.map((e) => ({
		x: r.x + e.x * r.scale,
		y: r.y + e.y * r.scale
	})), a = (Math.hypot(i[1].x - i[0].x, i[1].y - i[0].y) + Math.hypot(i[2].x - i[3].x, i[2].y - i[3].y)) / 2, o = (Math.hypot(i[3].x - i[0].x, i[3].y - i[0].y) + Math.hypot(i[2].x - i[1].x, i[2].y - i[1].y)) / 2, s = Ge(a, o, i);
	return {
		view: r,
		quad: i,
		glassW: a,
		glassH: o,
		matrix: s,
		inverse: qe(s),
		centre: Ye(i),
		dive: Xe(i, t, n)
	};
}
function Qe(e, t, n) {
	let r = Ke(e.inverse, t, n);
	return Number.isFinite(r.x) ? r.x / e.glassW : null;
}
function $e(e) {
	let t = Math.min(1, Math.max(0, e));
	return t * t * (3 - 2 * t);
}
function et(e, t) {
	let n = Math.imul(e + 1, 73856093) ^ Math.imul(t + 1, 19349663);
	return n = Math.imul(n ^ n >>> 13, 1274126177), ((n ^ n >>> 16) >>> 0) / 4294967296;
}
function tt(e, t, n, r, i, a) {
	let o = {
		left: r.x > 2,
		right: i - (r.x + n.width * r.scale) > 2,
		top: r.y > 2,
		bottom: a - (r.y + n.height * r.scale) > 2
	}, s = 1;
	return o.left && (s = Math.min(s, e / 24)), o.right && (s = Math.min(s, (n.cols - 1 - e) / 24)), o.top && (s = Math.min(s, t / 24)), o.bottom && (s = Math.min(s, (n.rows - 1 - t) / 24)), s >= 1 || et(e, t) < $e(s);
}
var nt = 1.3;
function rt(e) {
	let t = Number.parseInt(e.slice(1), 16), n = t >> 16 & 255, r = t >> 8 & 255, i = t & 255, a = Math.min(nt, 255 / Math.max(n, r, i, 1));
	return `rgb(${Math.round(n * a)},${Math.round(r * a)},${Math.round(i * a)})`;
}
function it(e, t, n) {
	let r = document.createElement("canvas");
	r.width = e.palette.length * t, r.height = Le * n;
	let i = r.getContext("2d");
	if (!i) return null;
	let a = Math.max(3, n / .74);
	return i.font = `700 ${a}px ${$}`, i.textBaseline = "alphabetic", Ie.forEach((r, o) => {
		let s = i.measureText(r), c = s.actualBoundingBoxLeft ?? 0, l = c + (s.actualBoundingBoxRight ?? s.width), u = s.actualBoundingBoxAscent ?? a * .7, d = u + (s.actualBoundingBoxDescent ?? 0);
		e.palette.forEach((e, a) => {
			i.fillStyle = rt(e), i.fillText(r, a * t + (t - l) / 2 + c, o * n + (n - d) / 2 + u);
		});
	}), r;
}
function at(e, t, n, r, i, a) {
	let o = t.width / t.cols * n.scale * r, s = t.height / t.rows * n.scale * r, c = Math.max(2, Math.ceil(o)), l = Math.max(2, Math.ceil(s)), u = it(t, c, l);
	if (!u) return !1;
	let d = n.x * r + (o - c) / 2, f = n.y * r + (s - l) / 2, p = i * r, m = a * r;
	e.clearRect(0, 0, p, m);
	for (let r = 0; r < t.rows; r += 1) {
		let h = Math.round(f + r * s);
		if (!(h + l < 0 || h > m)) for (let s = 0; s < t.cols; s += 1) {
			let f = t.cells[r * t.cols + s] ?? 0;
			if (f === 0) continue;
			let m = Math.round(d + s * o);
			m + c < 0 || m > p || tt(s, r, t, n, i, a) && e.drawImage(u, (f & 31) * c, ((f >> 5) - 1) * l, c, l, m, h, c, l);
		}
	}
	return !0;
}
//#endregion
//#region src/lib/intro.ts
var ot = {
	tall: "assets/room.bin",
	wide: "assets/room-wide.bin"
}, st = 5e3, ct = 8e6;
async function lt(e, t = ot) {
	try {
		let n = await fetch(t[e]);
		return n.ok ? Ve(await n.arrayBuffer()) : null;
	} catch {
		return null;
	}
}
function ut(e, t, n) {
	return Math.max(1, Math.min(Math.min(2, Math.max(1, n || 1)), Math.sqrt(ct / Math.max(1, e * t))));
}
var dt = [
	"#2b3944",
	"#587386",
	"#c6dae6",
	"#a9ddff"
], ft = 14, pt = 24, mt = .2, ht = c[0]?.pos ?? 1;
function gt(e) {
	let t = (Math.max(0, e) / 26 + .02) % 2;
	return h(v(t < 1 ? t : 2 - t));
}
function _t(e) {
	return h(v(e));
}
var vt = [
	0,
	2,
	4,
	1,
	3
], yt = 15, bt = .85;
function xt(e) {
	let t = Math.min(1, Math.max(0, e));
	if (t >= bt) return ht;
	let n = Math.floor(t / bt * yt);
	return ((c[vt[n % vt.length] ?? 0] ?? c[0])?.pos ?? ht) + (n % 3 - 1) * .12;
}
function St(e, t, n) {
	if (t === "dive" || t === "leaving") return 1;
	let r = t === "surge" ? .9 : .64, i = .86 + .14 * Math.sin(n * 1.3) * Math.sin(n * .37 + 1);
	return Math.min(r, e) * i;
}
function Ct(e, t) {
	let { channel: n, strength: r } = p(e);
	return r < .45 ? "" : `CH ${String(n.n).padStart(2, "0")} · ${n.title[t]}`;
}
function wt(e, t, n) {
	let r = e.getContext("2d");
	if (!r) return null;
	let i = Math.min(2, window.devicePixelRatio || 1), a = {
		w: Math.max(1, Math.round(Ee($, 5) * i)),
		h: Math.max(1, Math.round(6 * i))
	}, o = Math.max(8, Math.floor(t * i / a.w)), s = Math.max(4, Math.floor(n * i / a.h));
	e.width = o * a.w, e.height = s * a.h;
	let c = Te(r, {
		family: $,
		size: 5,
		dpr: i,
		cell: a,
		colors: dt
	});
	if (!c) return null;
	let l = {
		cols: o,
		rows: s,
		aspect: a.h / a.w,
		res: 14 / 5
	};
	return {
		canvas: e,
		painter: c,
		grid: l,
		cells: te(l),
		scratch: ne(l)
	};
}
function Tt(e, t, n, r, i) {
	let a = e.getContext("2d");
	if (!a) return !1;
	let o = ut(r, i, window.devicePixelRatio);
	return e.width = Math.round(r * o), e.height = Math.round(i * o), at(a, t, n.view, o, r, i);
}
function Et(e) {
	let t = b("[data-intro]"), n = b("[data-intro-room]"), r = b("[data-intro-static]"), i = b("[data-intro-enter]"), a = b("[data-intro-ch]"), o = document.documentElement;
	if (!t || !n || !r || !i) return o.classList.remove("intro-on"), null;
	let s = i, c = "idle", l = performance.now(), u = l, d = null, f = He(window.innerWidth, window.innerHeight), m = {}, h = /* @__PURE__ */ new Set(), g = (t) => (e.loadScene ?? lt)(t).catch(() => null), _ = null, v = null, y = null, x = 0, C = "", w = !1, T = 0, E = 0, D = !1, O = null, k = [], A = Array.from(document.body.children).filter((e) => e instanceof HTMLElement && e !== t && !e.hasAttribute("inert"));
	for (let e of A) e.setAttribute("inert", "");
	function ee() {
		return document.documentElement.lang === "it" ? "it" : "en";
	}
	function j() {
		let e = performance.now();
		return c === "surge" ? xt((e - l) / 560) : c === "dive" || c === "leaving" ? ht : y === null ? gt((e - u) / 1e3) : y;
	}
	function M(e = !0) {
		if (!_) return;
		x += 1;
		let t = j(), n = p(t), r = {
			grid: _.grid,
			f: t,
			channel: n.channel.id,
			delta: n.delta,
			strength: St(n.strength, c, x),
			title: null,
			tick: x
		};
		if (e) ve(r, _.cells, _.scratch), _.painter.draw(_.cells, _.grid);
		else for (let e of je(_.grid.rows, x)) ve({
			...r,
			rows: [e.from, e.to]
		}, _.cells, _.scratch), _.painter.drawRows(_.cells, _.grid, e.from, e.to);
		if (a) {
			let e = c === "idle" && y !== null ? Ct(t, ee()) : "";
			e !== C && (C = e, a.textContent = e);
		}
	}
	function N(e, n) {
		let r = t?.style;
		if (!r) return;
		let i = (e, t) => r.setProperty(e, `${Math.round(t * 100) / 100}px`), a = (e, t) => r.setProperty(e, String(Math.round(t * 1e3) / 1e3));
		i("--gw", e.glassW), i("--gh", e.glassH), r.setProperty("--m", Je(e.matrix)), i("--hx", e.centre.x), i("--hy", e.centre.y), i("--tv-x", Math.min(n - 80, Math.max(80, e.centre.x))), i("--dx", e.dive.dx), i("--dy", e.dive.dy), a("--z", e.dive.z), e.dive.stops.forEach((e, t) => {
			a(`--z${t + 1}`, e);
		});
	}
	function P() {
		if (!d) return !1;
		let e = window.innerWidth, t = window.innerHeight, i = Ze(d, e, t), a = Tt(n, d, i, e, t), o = wt(r, i.glassW, i.glassH);
		return !a || !o ? !1 : (v = i, _ = o, N(i, e), M(), !0);
	}
	function F() {
		w || c !== "idle" || (w = !0, requestAnimationFrame(() => {
			w = !1, c === "idle" && M();
		}));
	}
	function I() {
		if (c !== "gone") {
			c = "gone", window.clearTimeout(T), window.clearTimeout(E), O?.stop();
			for (let e of k) e();
			o.classList.remove("intro-on", "intro-ready"), t?.remove();
			for (let e of A) e.removeAttribute("inert");
			d = null, _ = null, v = null, e.onEnter(D);
		}
	}
	function L(e, n, r, i) {
		c = e, l = performance.now(), t?.classList.add(n), T = window.setTimeout(i, r);
	}
	function R(t) {
		c === "idle" && (D = t.detail === 0, e.reduceMotion ? I() : (y = null, L("surge", "intro--surge", 560, () => {
			L("dive", "intro--dive", 810, () => {
				L("leaving", "intro--leaving", 480, I);
			});
		})));
	}
	function te(e) {
		if (!v || c !== "idle") return;
		let t = e;
		if (t.pointerType === "touch") return;
		let n = Qe(v, t.clientX, t.clientY);
		n !== null && (y = _t(n), F());
	}
	function ne(e, t) {
		let n = He(e, t);
		if (n === f) return;
		let r = m[n];
		r ? (f = n, d = r) : h.has(n) || (h.add(n), g(n).then((e) => {
			e && c === "idle" && (m[n] = e, He(window.innerWidth, window.innerHeight) === n && (f = n, d = e, P()));
		}));
	}
	function z() {
		k.push(S(s, "click", R)), k.push(S(s, "pointermove", te)), k.push(S(s, "pointerenter", te)), k.push(S(s, "pointerleave", () => {
			c === "idle" && (y = null, F());
		}));
		let t = !1;
		k.push(S(window, "resize", () => {
			t || c !== "idle" || (t = !0, requestAnimationFrame(() => {
				t = !1, c === "idle" && (ne(window.innerWidth, window.innerHeight), P());
			}));
		}));
		let n = document.fonts;
		n?.load && Promise.all([n.load("400 14px \"Space Mono\""), n.load("700 14px \"Space Mono\"")]).catch(() => void 0).then(() => {
			c === "idle" && P();
		}), e.reduceMotion || (O = Fe({
			run: () => M(c !== "idle" || y !== null),
			fps: () => c === "surge" ? pt : ft,
			duty: mt,
			paused: () => c === "gone"
		}), O.start()), o.classList.add("intro-ready");
	}
	E = window.setTimeout(I, st), h.add(f);
	let B = f === "wide" ? "tall" : "wide";
	return g(f).then(async (e) => e || c === "gone" ? {
		first: e,
		which: f
	} : (h.add(B), {
		first: await g(B),
		which: B
	})).then(({ first: e, which: t }) => {
		c !== "gone" && (d = e, f = t, e && (m[t] = e), P() ? (window.clearTimeout(E), z()) : I());
	}), { active: () => c !== "gone" };
}
//#endregion
//#region src/lib/decode.ts
var Dt = "#%&@$?/<>[]{}|~!+=*";
function Ot(e, t, n = Math.random) {
	let r = [...e], i = Math.floor(r.length * Math.min(1, Math.max(0, t)));
	return r.map((e, t) => t < i || e === " " ? e : Dt[Math.floor(n() * 19)] ?? e).join("");
}
function kt(e, t, n = {}) {
	let r = n.duration ?? 320;
	if (n.reduceMotion || r <= 0 || typeof requestAnimationFrame != "function") return e.textContent = t, () => {};
	let i = 0, a = !1, o = performance.now(), s = (n) => {
		if (a) return;
		let c = (n - o) / r;
		c >= 1 ? e.textContent = t : (e.textContent = Ot(t, c), i = requestAnimationFrame(s));
	};
	return e.textContent = Ot(t, 0), i = requestAnimationFrame(s), () => {
		a = !0, cancelAnimationFrame(i), e.textContent = t;
	};
}
//#endregion
//#region src/lib/sig.ts
var At = " .,:;-=+*#%@";
function jt(e) {
	let t = 2166136261;
	for (let n = 0; n < e.length; n += 1) t ^= e.charCodeAt(n), t = Math.imul(t, 16777619);
	return t >>> 0;
}
function Mt(e) {
	return jt(e).toString(16).padStart(8, "0");
}
function Nt(e, t, n) {
	let r = Math.imul(e ^ Math.imul(t + 1, 2654435761), 2246822507) ^ Math.imul(n + 1, 3266489909);
	return r = Math.imul(r ^ r >>> 15, 739982445), r ^= r >>> 13, (r >>> 0) / 4294967296;
}
function Pt(e, t, n) {
	let r = jt(e), i = Math.ceil(t / 2), a = [];
	for (let e = 0; e < n; e += 1) {
		let n = "";
		for (let a = 0; a < t; a += 1) {
			let o = a < i ? a : t - 1 - a, s = 1 - Math.abs(o - (t - 1) / 2) / (t / 2 + 1), c = Nt(r, o, e) * (.55 + s * .7);
			n += At[Math.min(11, Math.floor(c * c * 12 * 1.35))] ?? " ";
		}
		a.push(n);
	}
	return a;
}
//#endregion
//#region src/lib/panels.ts
function Ft(e) {
	return e === "index" || l(e);
}
function It(e) {
	let t = e.replace(/^#/, "");
	return Ft(t) ? t : null;
}
function Lt() {
	return document.documentElement.lang === "it" ? "it" : "en";
}
function Rt(e) {
	return (b(".panel-body", e)?.textContent ?? "").replace(/\s+/g, " ").trim();
}
function zt(e) {
	let t = b("[data-crc]", e);
	t && (t.textContent = `crc ${Mt(Rt(e))}`);
}
function Bt(e) {
	let t = x("[data-pkt]", e), n = x("[data-packet]", e);
	for (let t of x("[data-sig]", e)) t.textContent = Pt(t.dataset.sig ?? "", 17, 7).join("\n");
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
function Vt(e) {
	let t = /* @__PURE__ */ new Map();
	for (let e of x("dialog[data-panel]")) {
		let n = e.dataset.panel ?? "";
		Ft(n) && t.set(n, e);
	}
	let n = b("[data-packets]"), r = n ? Bt(n) : null, i = null, a = null, o = /* @__PURE__ */ new Set();
	function s(e) {
		let t = `${location.pathname}${location.search}`;
		try {
			history.replaceState(history.state, "", e ? `${t}#${e}` : t);
		} catch {}
	}
	function c(t) {
		a?.(), a = null;
		let n = b("[data-decode]", t);
		n && (a = kt(n, n.getAttribute(`data-${Lt()}`) ?? n.textContent ?? "", { reduceMotion: e.reduceMotion }));
	}
	function u(e) {
		let n = t.get(e);
		n && (a?.(), a = null, n.open && (o.add(e), n.close()), i === e && (i = null));
	}
	function d(n, a) {
		let o = t.get(n);
		o && (i && i !== n && u(i), o.open || (typeof o.showModal == "function" ? o.showModal() : o.setAttribute("open", "")), i = n, s(n), n === "projects" && r?.select(a), b(".panel-body", o)?.scrollTo?.({ top: 0 }), zt(o), c(o), e.onOpened(n));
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
		let t = It(location.hash);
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
			e && (zt(e), c(e));
		},
		syncFromHash: p
	};
}
//#endregion
//#region src/lib/glyphs.ts
var Ht = {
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
function Ut(e, t = 1, n = 1) {
	let r = [...e.toUpperCase()], i = Math.max(0, r.length * 6 - 1) * t, a = 5 * n, o = new Uint8Array(i * a);
	return r.forEach((e, r) => {
		let a = Ht[e];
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
function Wt(e, t, n, r = 2, i = 16) {
	let a = [...e].length;
	if (a === 0) return null;
	let o = a * 6 - 1, s = t < 140 ? .9 : .72;
	for (let a = Math.max(1, Math.floor(i)); a >= 1; --a) {
		if (5 * a > n * .5) continue;
		let i = Math.max(1, Math.round(a * r)), c = Math.max(1, Math.floor(a * r * .7));
		for (let n = i; n >= c; --n) if (o * n <= t * s) return Ut(e, n, a);
	}
	return null;
}
function Gt(e, t) {
	let n = Math.imul(e | 0, 668265261) ^ Math.imul(t | 0, 374761393);
	return n = Math.imul(n ^ n >>> 15, 2246822507), n = Math.imul(n ^ n >>> 13, 3266489909), n ^= n >>> 16, (n >>> 0) / 4294967296;
}
function Kt(r) {
	let i = [];
	for (let a = 0; a < r; a += 1) {
		let o = e.min + (a + .5) / r * t, s = 0, l = 0;
		for (let e of c) {
			let t = o - e.pos;
			s = Math.max(s, Math.exp(-((t / n) ** 2))), l = Math.max(l, .5 * Math.exp(-((t / (n * 1.8)) ** 2)));
		}
		let u = .06 + .26 * Gt(a, 3) + (Gt(a, 8) > .94 ? .3 : 0), d = s >= .8 ? 1 : Math.max(u, l, Math.min(.66, s));
		i.push({
			level: d,
			peak: s
		});
	}
	return i;
}
function qt(e) {
	let t = Kt(e), n = [];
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
var Jt = .6;
function Yt(t, n) {
	return n * (Jt + .4 * Math.min(1, Math.max(0, Math.abs(t) / (e.max - e.min))));
}
var Xt = class {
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
	sweepTo(e, t, n) {
		this.cancelSweep();
		let r = d(e), i = this.raw;
		if (this.locked = !1, t <= 0 || typeof requestAnimationFrame != "function") {
			this.tuneTo(r), n?.();
			return;
		}
		let a = this.sweeping + 1;
		this.sweeping = a;
		let o = performance.now(), s = Yt(r - i, t), c = (e) => {
			if (this.sweeping !== a) return;
			let t = (e - o) / s;
			t >= 1 ? (this.sweeping = 0, this.set(r, "sweep", !0), this.setLocked(!0), n?.()) : (this.set(i + (r - i) * y(t), "sweep", !0), requestAnimationFrame(c));
		};
		requestAnimationFrame(c);
	}
	get isSweeping() {
		return this.sweeping !== 0;
	}
	cancelSweep() {
		this.sweeping = 0;
	}
}, Zt = 120, Qt = 130, $t = 2.5, en = 1800, tn = 450, nn = 9, rn = .1, an = {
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
}, on = {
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
function sn() {
	return document.documentElement.lang === "it" ? "it" : "en";
}
function cn(e) {
	return String(e).padStart(2, "0");
}
function ln() {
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
function un(e) {
	let t = document.createRange();
	return t.selectNodeContents(e), typeof t.getBoundingClientRect == "function" ? t.getBoundingClientRect().width : 0;
}
function dn(n) {
	let r = ln();
	if (!r) return null;
	let { stage: i, canvas: l, dial: d, track: p, spectrum: m, scale: h, needle: g } = r, y = b("[data-pos]"), C = b("[data-meter]"), w = b("[data-channel]"), T = b("[data-state]"), E = b("[data-open]"), D = b("[data-hint]"), O = b("[data-announce]"), k = x("[data-preset]"), A = new Xt(n.start), ee = window.matchMedia("(pointer: coarse)").matches, j = l.getContext("2d"), M = null, N = null, P = null, F = null, I = "", L = null, R = !0, z = !1, B = !1, V = "", re = null, H = "mouse", U = 0;
	for (let t of c) {
		let n = document.createElement("span");
		n.textContent = `CH ${cn(t.n)}`, n.style.left = `calc(var(--ppm) * ${t.pos - e.min} * 1px)`, h.append(n);
	}
	function ie() {
		let e = i.getBoundingClientRect(), n = Math.max(1, Math.floor(e.width)), r = Math.max(1, Math.floor(e.height)), { fontSize: a, cell: o, cols: s, rows: c, dpr: u, res: f } = Oe(n, r, window.devicePixelRatio, (e) => Ee($, e));
		l.width = s * o.w, l.height = c * o.h;
		let h = l.width / u, g = l.height / u;
		l.style.width = `${h}px`, l.style.height = `${g}px`, l.style.left = `${Math.max(0, Math.floor((n - h) / 2))}px`, l.style.top = `${Math.max(0, Math.floor((r - g) / 2))}px`;
		let _ = {
			cols: s,
			rows: c,
			aspect: o.h / o.w,
			res: f
		};
		P = te(_), F = ne(_);
		let v = getComputedStyle(document.documentElement), y = (e, t) => v.getPropertyValue(e).trim() || t;
		N = j ? Te(j, {
			family: $,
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
		let b = Math.max(1, d.clientWidth), x = b / t < Zt, S = x ? Qt : b / t;
		p.style.setProperty("--ppm", String(S)), p.style.width = `${t * S}px`;
		let C = t * S, w = Ee($, Number.parseFloat(getComputedStyle(m).fontSize) || 11), T = Math.max(10, Math.round(C / w));
		m.textContent = qt(T).join("\n");
		let E = C / T - w;
		m.style.letterSpacing = `${E}px`;
		let D = un(m);
		D > 0 && (E += (C - D) / T, m.style.letterSpacing = `${E}px`), m.style.textIndent = `${E / 2}px`, M = {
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
	function ae(e, t) {
		if (!j || !N || !P || !F || !M) return;
		let { grid: n } = M, r = sn(), i = e.reading.channel, a = `${i.id}|${r}|${n.cols}x${n.rows}`;
		a !== I && (I = a, L = Wt(i.title[r], n.cols, n.rows, n.aspect, Math.round($t * n.res)));
		let o = {
			grid: n,
			f: e.f,
			channel: i.id,
			delta: e.reading.delta,
			strength: e.reading.strength,
			title: L,
			tick: U
		};
		if (!t) ve(o, P, F), N.draw(P, n);
		else for (let e of t) ve({
			...o,
			rows: [e.from, e.to]
		}, P, F), N.drawRows(P, n, e.from, e.to);
	}
	function oe(t) {
		if (!M) return;
		let n = sn(), r = on[n], { f: i, reading: a, tuned: o, locked: s } = t, c = a.channel, l = an[c.id][n];
		W(y, f(i));
		let u = Math.round(a.strength * 10);
		W(C, `[${"#".repeat(u)}${"-".repeat(10 - u)}]`);
		let m = o ? `${cn(c.n)} ${l}` : a.strength >= .12 ? r.weak : r.none;
		W(w, m), w && (w.dataset.state = o ? "found" : "none"), W(T, s ? r.locked : r.tuning), T && (T.dataset.state = s ? "locked" : "free"), E && (E.hidden = !o, W(E, r.open)), d.setAttribute("aria-valuenow", i.toFixed(2)), d.setAttribute("aria-valuetext", r.value(f(i), o ? `${l}` : r.none));
		let { ppm: h, dialWidth: _, sliding: v } = M, b = (i - e.min) * h;
		g.style.transform = `translateX(${Math.round(v ? _ / 2 : b)}px)`, p.style.transform = v ? `translateX(${Math.round(_ / 2 - b)}px)` : "translateX(0)";
		for (let e of k) o && e.dataset.preset === c.id ? e.setAttribute("aria-current", "true") : e.removeAttribute("aria-current");
		let x = `${n}|${B}`;
		x !== V && (V = x, W(D, B ? ee ? r.keysTouch : r.keysMouse : ee ? r.hintTouch : r.hintMouse));
		let S = o ? c.id : null;
		S !== re && (re = S, W(O, S ? r.found(cn(c.n), l) : r.lost));
	}
	function se() {
		z = !1, R &&= (ie(), !1);
		let e = A.view;
		ae(e), oe(e);
	}
	function G() {
		z || (z = !0, requestAnimationFrame(se));
	}
	function ce() {
		z || R || !M || (U += 1, ae(A.view, je(M.grid.rows, U)));
	}
	function K() {
		B || (B = !0, G());
	}
	A.subscribe(() => G());
	let q = () => n.isBlocked();
	function le(e) {
		let t = d.getBoundingClientRect();
		return v((e - t.left) / Math.max(1, t.width));
	}
	function ue(e) {
		return e instanceof Node && (i.contains(e) || d.contains(e));
	}
	function de(e) {
		let t = u(e);
		t && (K(), n.reduceMotion ? (A.tuneTo(t.pos), n.onOpen(e)) : A.sweepTo(t.pos, en, () => n.onOpen(e)));
	}
	function J(e) {
		let t = _(A.view.f, e);
		t && (K(), A.sweepTo(t.pos, n.reduceMotion ? 0 : tn));
	}
	function fe() {
		let e = A.view;
		e.tuned && n.onOpen(e.reading.channel.id);
	}
	S(document, "pointermove", (e) => {
		let t = e;
		H = t.pointerType, !q() && t.pointerType === "mouse" && ue(t.target) && (K(), A.set(le(t.clientX)));
	});
	let pe = (e) => {
		if (q() || H !== "mouse") return;
		let t = e;
		K(), A.view.locked ? (A.setLocked(!1), A.set(le(t.clientX))) : (A.setLocked(!0), fe());
	};
	S(i, "click", pe), S(d, "click", pe);
	let Y = null, me = (e) => {
		let t = e;
		H = t.pointerType, !(q() || t.pointerType === "mouse") && (Y = {
			x: t.clientX,
			moved: 0,
			at: performance.now()
		}, t.currentTarget?.setPointerCapture?.(t.pointerId));
	}, he = (e) => {
		let t = e;
		if (!Y || q() || t.pointerType === "mouse" || !M) return;
		let n = t.clientX - Y.x;
		Y.x = t.clientX, Y.moved += Math.abs(n), n !== 0 && (K(), A.nudge((M.sliding ? -1 : 1) * n / M.ppm));
	}, ge = () => {
		let e = Y;
		Y = null, e && !q() && e.moved < 10 && performance.now() - e.at < 500 && fe();
	};
	for (let e of [i, d]) S(e, "pointerdown", me), S(e, "pointermove", he), S(e, "pointerup", ge), S(e, "pointercancel", () => {
		Y = null;
	});
	let _e = (e) => {
		if (q()) return;
		let t = e;
		t.preventDefault();
		let n = t.deltaMode === 1 ? 16 : t.deltaMode === 2 ? 400 : 1, r = (Math.abs(t.deltaY) >= Math.abs(t.deltaX) ? t.deltaY : t.deltaX) * n;
		K(), A.step(r * s * (t.shiftKey ? 5 : 1));
	};
	S(i, "wheel", _e, { passive: !1 }), S(d, "wheel", _e, { passive: !1 }), S(document, "keydown", (t) => {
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
				r.preventDefault(), J(r.key === "ArrowUp" ? -1 : 1);
				break;
			case "Home":
				r.preventDefault(), A.nudge(e.min - A.position);
				break;
			case "End":
				r.preventDefault(), A.nudge(e.max - A.position);
				break;
			case "Enter":
				!s && A.view.tuned && (r.preventDefault(), fe());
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
				e && de(e.id);
			}
		}
	});
	for (let e of k) S(e, "click", () => {
		let t = e.dataset.preset;
		t && u(t) && de(t);
	});
	E && S(E, "click", fe);
	let X = () => {
		R = !0, G();
	};
	if (typeof ResizeObserver == "function") {
		let e = new ResizeObserver(X);
		e.observe(i), e.observe(d);
	}
	S(window, "resize", X);
	let Z = document.fonts;
	if (Z?.load) {
		let e = Promise.all([Z.load("400 14px \"Space Mono\""), Z.load("700 14px \"Space Mono\"")]).catch(() => void 0), t = new Promise((e) => window.setTimeout(e, 1200));
		Promise.race([e, t]).then(X), Z.ready?.then(X);
	} else X();
	return (n.reduceMotion || !j ? null : Fe({
		run: ce,
		fps: nn,
		duty: rn,
		paused: () => n.isBlocked()
	}))?.start(), {
		tuner: A,
		sweepAndOpen: de,
		refresh: () => {
			I = "", V = "", re = null, G();
		},
		focus: () => d.focus({ preventScroll: !0 })
	};
}
//#endregion
//#region src/main.ts
function fn() {
	P(), E();
	let e = window.matchMedia("(prefers-reduced-motion: reduce)").matches, t = It(window.location.hash), n = (t && l(t) ? u(t) : void 0)?.pos ?? .62, r = null, i = null, a = null;
	i = dn({
		start: n,
		reduceMotion: e,
		isBlocked: () => r?.current() != null || a?.active() === !0,
		onOpen: (e) => r?.open(e),
		onIndex: () => r?.open("index")
	}), r = Vt({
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
	}), r.syncFromHash(), window.location.hash === "#room" && window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`), document.documentElement.classList.contains("intro-on") && (a = Et({
		reduceMotion: e,
		onEnter: (e) => {
			e && i?.focus();
		}
	}));
}
document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", fn, { once: !0 }) : fn();
//#endregion
