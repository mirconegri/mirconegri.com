// src/lib/band.ts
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
], l = {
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
};
function u(e) {
	return c.some((t) => t.id === e);
}
function d(e) {
	return c.find((t) => t.id === e);
}
function f(t) {
	return Math.min(e.max, Math.max(e.min, t));
}
function p(e) {
	return e.toFixed(2);
}
function m(e) {
	let t = c[0];
	for (let n of c) Math.abs(e - n.pos) < Math.abs(e - t.pos) && (t = n);
	let r = e - t.pos;
	return {
		channel: t,
		delta: r,
		strength: Math.exp(-((r / n) ** 2))
	};
}
function h(e) {
	return e.strength >= r;
}
function g(e) {
	let { channel: t, delta: n } = m(e), r = Math.abs(n);
	if (r >= .2) return e;
	let a = r / i;
	return t.pos + Math.sign(n) * i * a ** 3;
}
function _(e) {
	let { channel: t, delta: n } = m(e), r = Math.abs(n);
	return r >= .2 ? e : t.pos + Math.sign(n) * i * Math.cbrt(r / i);
}
function v(n) {
	return f(e.min + Math.min(1, Math.max(0, n)) * t);
}
function y(e) {
	return (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, e)))) / 2;
}
// src/lib/dom.ts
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
// src/lib/contact.ts
var C = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function w(e, t) {
	let n = [];
	return e.name.trim().length < 2 && n.push("name"), C.test(e.email.trim()) || n.push("email"), e.message.trim().length < 10 && n.push("message"), t || n.push("privacy"), n;
}
function T() {
	let e = b("[data-contact]");
	if (!e) return;
	let t = b("[data-contact-status]", e), n = b("button[type=\"submit\"]", e), r = b("[name=\"message\"]", e), i = document.createElement("p");
	i.className = "field-count", i.setAttribute("aria-hidden", "true"), r?.after(i);
	let a = () => {
		r && (i.textContent = `${r.value.length} / ${r.maxLength}`);
	};
	a();
	let o = (t) => {
		let n = document.documentElement.lang === "it" ? "It" : "En", r = `msg${t.charAt(0).toUpperCase()}${t.slice(1)}${n}`;
		return e.dataset[r] ?? "";
	}, s = (e, n) => {
		t && (t.textContent = o(e), n ? t.dataset.state = n : delete t.dataset.state);
	}, c = (t) => b(`[name="${t}"]`, e), l = () => {
		let t = new FormData(e);
		return {
			payload: {
				name: String(t.get("name") ?? ""),
				email: String(t.get("email") ?? ""),
				message: String(t.get("message") ?? "")
			},
			consent: b("input[name=\"privacy\"]", e)?.checked ?? !1
		};
	}, u = (e) => {
		for (let t of [
			"name",
			"email",
			"message",
			"privacy"
		]) {
			let n = c(t);
			n && (e.includes(t) ? n.setAttribute("aria-invalid", "true") : n.removeAttribute("aria-invalid"));
		}
	}, d = /* @__PURE__ */ new Set(), f = () => {
		let { payload: e, consent: t } = l(), n = w(e, t);
		u(n.filter((e) => d.has(e)));
		for (let e of [
			"name",
			"email",
			"message"
		]) {
			let t = c(e)?.closest(".field-row");
			t && (d.has(e) ? t.dataset.state = n.includes(e) ? "invalid" : "valid" : delete t.dataset.state);
		}
	};
	S(e, "focusout", (e) => {
		let t = e.target.getAttribute?.("name");
		(t === "name" || t === "email" || t === "message" || t === "privacy") && (d.add(t), f());
	}), S(e, "input", (e) => {
		let t = e.target, n = t.getAttribute?.("name");
		(n === "name" || n === "email" || n === "message") && t.value.length > 0 && d.add(n), a(), f();
	}), S(e, "reset", () => {
		d.clear(), window.setTimeout(() => {
			a(), f();
		}, 0);
	}), S(e, "submit", async (t) => {
		t.preventDefault();
		let r = new FormData(e);
		if (String(r.get("website") ?? "").length > 0) {
			e.reset(), s("success", "success");
			return;
		}
		let { payload: i, consent: a } = l(), o = function(e, t) {
			let n = w(e, t);
			return n.includes("name") || n.includes("message") ? "required" : n.includes("email") ? "email" : n.includes("privacy") ? "consent" : null;
		}(i, a);
		if (o) {
			let e = w(i, a);
			u(e), s(o, "error"), (e[0] ? c(e[0]) : null)?.focus();
		} else {
			u([]), n?.setAttribute("disabled", ""), s("sending", "");
			try {
				let t = await fetch(e.action, {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Accept: "application/json"
					},
					body: JSON.stringify({
						...i,
						privacy: "on",
						website: ""
					}),
					signal: typeof AbortSignal.timeout == "function" ? AbortSignal.timeout(15e3) : void 0
				});
				if (!t.ok) throw Error(`Contact backend responded with ${t.status}`);
				let n = await t.json().catch(() => null);
				if (typeof n == "object" && n && "ok" in n && n.ok !== !0) throw Error("Contact backend rejected the submission");
				e.reset(), s("success", "success");
			} catch (e) {
				console.error("Contact form submission failed", e), s("error", "error");
			} finally {
				n?.removeAttribute("disabled");
			}
		}
	});
}
function E(e, t, n) {
	try {
		e?.setItem(t, n);
	} catch {}
}
// src/lib/i18n.ts
var D = "mn:lang";
function O(e) {
	return e === "en" || e === "it";
}
function k(e) {
	try {
		let t = e?.getItem(D);
		return O(t) ? t : null;
	} catch {
		return null;
	}
}
function A(e) {
	let t = new URLSearchParams(e).get("lang");
	return O(t) ? t : null;
}
function j(e, t) {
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
function ee() {
	let e = function() {
		try {
			return window.localStorage;
		} catch {
			return null;
		}
	}(), t = A(window.location.search), n = function(e, t) {
		return A(e) ?? k(t) ?? "en";
	}(window.location.search, e);
	t && E(e, D, t);
	let r = x("[data-set-lang]"), i = (e) => {
		document.documentElement.lang = e, j(document, e);
		for (let t of r) t.setAttribute("aria-pressed", String(t.dataset.setLang === e));
	};
	i(n);
	for (let t of r) S(t, "click", () => {
		let n = t.dataset.setLang;
		O(n) && n !== document.documentElement.lang && (E(e, D, n), i(n), document.dispatchEvent(new CustomEvent("mn:languagechange", { detail: n })));
	});
	return n;
}
// src/lib/field.ts
var M = " .,:;-=+*#%@|()^<>[]{}/\\_?$&~!01", N = new Map([...M].map((e, t) => [e, t]));
function P(e) {
	return N.get(e) ?? 0;
}
var F = [..."#%&@$?/\\<>[]{}|~!"].map(P);
function I(e) {
	let t = e.cols * e.rows;
	return {
		glyph: new Uint8Array(t),
		tone: new Uint8Array(t)
	};
}
function L(e) {
	let t = e.cols * e.rows, n = Math.max(1, e.res);
	return {
		b: new Float32Array(t),
		g: new Int8Array(t),
		streak: re(e, K / n, ne / n),
		burst: re(e, q / n, J / n),
		rowHum: new Float32Array(e.rows),
		patternKey: ""
	};
}
function R(e, t, n) {
	let r = Math.imul(e | 0, 668265261) ^ Math.imul(t | 0, 374761393) ^ Math.imul(n | 0, 0x85ebca6b);
	return r = Math.imul(r ^ r >>> 15, 739982445), r = Math.imul(r ^ r >>> 12, 695872825), ((r ^= r >>> 15) >>> 0) / 4294967296;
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
function W(e) {
	return Math.min(11, Math.max(0, Math.floor(e * 12)));
}
function G(e, t) {
	return e > 1.5 ? 3 : Math.min(2, (e < .3 ? 0 : e < .62 ? 1 : 2) + t);
}
var te = .08, K = .028, ne = 1.15, q = .8, J = .035;
function re(e, t, n) {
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
function ie(e, t, n) {
	let r = Math.floor(t), i = z(t - r);
	for (let t = 0; t < e.h; t += 1) for (let a = 0; a < e.w; a += 1) e.v[t * e.w + a] = B(R(a, t + n, r), R(a, t + n, r + 1), i);
}
function ae(e, t, n) {
	let r = e.x0[t] ?? 0, i = (e.y0[n] ?? 0) * e.w, a = e.fx[t] ?? 0, o = e.fy[n] ?? 0, s = e.v, c = (s[i + r] ?? 0) + ((s[i + r + 1] ?? 0) - (s[i + r] ?? 0)) * a, l = i + e.w + r;
	return c + ((s[l] ?? 0) + ((s[l + 1] ?? 0) - (s[l] ?? 0)) * a - c) * o;
}
function Y(e, t, n, r) {
	let i = R(t, n, r) ** 4, a = Math.max(0, ae(e.streak, t, n) - .42) * 1.5, o = Math.max(0, ae(e.burst, t, n) - .6) * 1.8;
	return i * .7 + a * .85 + o * .7 + (e.rowHum[n] ?? 0);
}
function X(e, t, n, r, i, a = -1) {
	let o = Math.round(n), s = Math.round(r);
	if (o < 0 || s < 0 || o >= t.cols || s >= t.rows) return;
	let c = s * t.cols + o;
	i >= (e.b[c] ?? 0) && (e.b[c] = i, e.g[c] = a);
}
function oe(e, t) {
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
function se(e, t) {
	let n = t.unit, r = 13 * n, i = 4 * n;
	for (let a = 0; a < t.rows; a += 1) {
		let o = Math.floor(a / (i + 1)), s = a - o * (i + 1);
		if (s === i) continue;
		let c = (o & 1) == 1 ? Math.floor((r + 1) / 2) : 0;
		for (let l = 0; l < t.cols; l += 1) {
			let u = l + c, d = Math.floor(u / (r + 1)), f = u - d * (r + 1);
			if (f === r) continue;
			let p = a * t.cols + l, m = R(d, o, 9) > .92, h = f === 0 || f === r - 1, g = s === 0 || s === i - 1;
			h && g ? (e.b[p] = .9, e.g[p] = P("+")) : g ? (e.b[p] = .8, e.g[p] = P("-")) : h ? (e.b[p] = .8, e.g[p] = P("|")) : s <= n ? f <= (2 + Math.floor(R(d, o, 1) * 7)) * n && (e.b[p] = m ? .95 : .66, e.g[p] = P("=")) : R(d * 31 + f, o * 17 + s, 5) < (m ? .7 : .34) && (e.b[p] = .18 + R(d * 7 + f, o * 3 + s, 6) * (m ? .7 : .3));
		}
	}
}
function ce(e, t) {
	let n = 1.34 * t.hx, r = .9 * t.hy, i = Math.round(t.cx - n), a = Math.round(t.cx + n), o = Math.round(t.cy - r), s = Math.round(t.cy + r), c = .3 * t.hx, l = .3 * t.hy, u = /* @__PURE__ */ new Set(), d = /* @__PURE__ */ new Set();
	for (let e = -4; e <= 4; e += 1) u.add(Math.round(t.cx + e * c));
	for (let e = -3; e <= 3; e += 1) d.add(Math.round(t.cy + e * l));
	for (let n = o; n <= s; n += 1) for (let r = i; r <= a; r += 1) {
		let c = r === i || r === a, l = n === o || n === s;
		c && l ? X(e, t, r, n, .7, P("+")) : l ? X(e, t, r, n, .55, P("-")) : c ? X(e, t, r, n, .55, P("|")) : u.has(r) && d.has(n) ? X(e, t, r, n, .4, P("+")) : (u.has(r) || d.has(n)) && X(e, t, r, n, .2, P("."));
	}
	let f = t.delta * 5, p = /* @__PURE__ */ new Map(), m = 1600 * t.unit;
	for (let e = 0; e < m; e += 1) {
		let n = e / m * Math.PI * 2, r = 1.18 * Math.sin(3 * n + f), i = .8 * Math.sin(2 * n), a = Math.round(t.cx + r * t.hx), o = Math.round(t.cy + i * t.hy) * t.cols + a;
		p.set(o, (p.get(o) ?? 0) + 1);
	}
	for (let [n, r] of p) {
		let i = n % t.cols, a = Math.floor(n / t.cols);
		e.b[n] = 0, e.g[n] = -1, X(e, t, i, a, Math.min(1, .45 + r * .12));
	}
}
function le(e, t) {
	let n = Math.round(t.cx - .64 * t.hx), r = Math.round(t.cx + .64 * t.hx), i = Math.round(t.cy - .94 * t.hy), a = Math.round(t.cy + .94 * t.hy), o = 3 * t.unit;
	for (let n = i + 1; n <= a + 1; n += 1) X(e, t, r + o, n, .3, P("|"));
	for (let i = n + o; i <= r + o; i += 1) X(e, t, i, a + 1, .3, P("-"));
	for (let o = n; o <= r; o += 1) X(e, t, o, i, .62, P("-")), X(e, t, o, a, .62, P("-"));
	for (let o = i; o <= a; o += 1) X(e, t, n, o, .62, P("|")), X(e, t, r, o, .62, P("|"));
	for (let [o, s] of [
		[n, i],
		[r, i],
		[n, a],
		[r, a]
	]) X(e, t, o, s, .8, P("+"));
	let s = n + 3 * t.unit, c = r - 3 * t.unit, l = 0, u = t.unit;
	for (let n = i + 2 * u; n < a - u; n += 2) {
		if (l === 0) {
			for (let r = 0; r < u; r += 1) for (let i = s; i < s + (c - s) * .58; i += 1) X(e, t, i, n + r, .9, P("#"));
			n += u - 1, l += 1;
			continue;
		}
		if (l > 1 && R(l, 3, 21) < .16) {
			l += 1;
			continue;
		}
		let r = R(l + 1, 3, 21) < .16 ? s + (c - s) * (.25 + R(l, 4, 5) * .5) : c, i = s, a = 0;
		for (; i < r;) {
			let o = Math.min(r - i, (2 + Math.floor(R(l, a, 22) * 7)) * u), s = P(R(l, a, 23) < .5 ? "=" : "-");
			for (let r = 0; r < o; r += 1) X(e, t, i + r, n, .52, s);
			i += o + u, a += 1;
		}
		l += 1;
	}
}
function ue(e, t) {
	let n = t.cy + .12 * t.hy;
	for (let r = 0; r < t.rows; r += 1) for (let i = 0; i < t.cols; i += 1) {
		let a = (i - t.cx) / t.hx, o = (r - n) / t.hy, s = Math.hypot(a, o);
		if (s > 2.4) continue;
		let c = .5 + .5 * Math.cos((s / .17 - t.delta * 2.4) * Math.PI * 2);
		if (c < .88) continue;
		let l = Math.abs(Math.cos(Math.atan2(o, a))), u;
		u = l > .87 ? a > 0 ? ")" : "(" : l < .5 ? o > 0 ? "_" : "-" : a * o > 0 ? "\\" : "/";
		let d = r * t.cols + i;
		e.b[d] = c * H(1.25 - s * .45), e.g[d] = P(u);
	}
	let r = Math.round(t.cx), i = Math.round(n) * t.cols + r;
	e.b[i] = 2, e.g[i] = P("@");
}
function de(e, t, n) {
	switch (t.b.fill(0), t.g.fill(-1), e) {
		case "identity":
			oe(t, n);
			break;
		case "projects":
			se(t, n);
			break;
		case "lab":
			ce(t, n);
			break;
		case "archive":
			le(t, n);
			break;
		case "contact": ue(t, n);
	}
}
var et = 14;
function tt(e, t, n) {
	let { grid: r, f: i, strength: a, delta: o, title: s } = e, { cols: c, rows: l } = r, u = e.tick ?? 0, d = Math.floor(i * 40) + u * 13, f = i * 3.1 + u * .33, p = Math.max(0, Math.min(l, Math.floor(e.rows?.[0] ?? 0))), m = Math.max(p, Math.min(l, Math.ceil(e.rows?.[1] ?? l))), h = a >= .995, g = a > .02, _ = U(.06, .9, a), v = function(e, t) {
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
	}(r, o);
	if (g) {
		let t = `${e.channel}|${o}`;
		n.patternKey !== t && (de(e.channel, n, v), n.patternKey = t);
	}
	let y = 1 / v.res, b = v.unit;
	ie(n.streak, f, 0), ie(n.burst, f * 1.7 + 9, 1e3);
	for (let e = 0; e < l; e += 1) n.rowHum[e] = Math.max(0, Math.sin(e * .31 * y + f * 2.3) - .55) * .35;
	let x = s ? Math.floor((c - s.w) / 2) : 0, S = s ? Math.floor((l - s.h) / 2) : 0, C = U(.5, .97, a);
	for (let e = p; e < m; e += 1) {
		let r = 0;
		if (g && !h) {
			let t = .6 + V(0, e * .25 * y, f) * .8;
			r = o * et * v.res * t;
			let n = Math.floor(e / b);
			R(n, d >> 1, 91) < .05 + .12 * (1 - a) && (r += (R(n, d >> 1, 92) - .5) * 40 * v.res * (1 - a));
		}
		let i = Math.round(r);
		for (let r = 0; r < c; r += 1) {
			let o = e * c + r;
			if (!(g && (h || R(r, e, 7) < _))) {
				let i = Y(n, r, e, d);
				i < te ? (t.glyph[o] = 0, t.tone[o] = 0) : (t.glyph[o] = W(i), t.tone[o] = G(i, 0));
				continue;
			}
			let l = r - i, f = 0, p = -1;
			if (l >= 0 && l < c) {
				let t = e * c + l;
				f = n.b[t] ?? 0, p = n.g[t] ?? -1;
			}
			if (s && r >= x - 2 * b && r < x + s.w + 2 * b && e >= S - b && e <= S + s.h + b - 1 && (h || R(r, e, 11) < C)) {
				let n = r - x, i = e - S;
				n >= 0 && n < s.w && i >= 0 && i < s.h && s.on[i * s.w + n] === 1 ? (t.glyph[o] = P("#"), t.tone[o] = 2) : (t.glyph[o] = 0, t.tone[o] = 0);
				continue;
			}
			if (f < .05) {
				t.glyph[o] = +(R(r, e, 13 + u * 7) < .012), t.tone[o] = 0;
				continue;
			}
			let m = p >= 0 ? p : W(f);
			!h && R(r, e, d + 5) < (1 - a) * .2 && (m = F[Math.floor(R(r, e, d + 6) * F.length)] ?? m), t.glyph[o] = m, t.tone[o] = G(f, 1);
		}
	}
}
// src/lib/atlas.ts
function Z(e) {
	let t = document.createElement("canvas"), n = [...M];
	t.width = n.length * e.cell.w, t.height = e.colors.length * e.cell.h;
	let r = t.getContext("2d");
	return r ? (r.textBaseline = "alphabetic", r.textAlign = "left", e.colors.forEach((t, i) => {
		r.fillStyle = t, r.font = ot(e, i), n.forEach((t, n) => {
			t !== " " && r.fillText(t, n * e.cell.w, i * e.cell.h + e.cell.h * at);
		});
	}), t) : null;
}
function nt(e, t, n, r, i, a = 0, o = r.rows) {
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
var rt = new TextDecoder("utf-8"), Q = [];
function it(e, t, n, r = 4) {
	(Q.length !== r || Q[0]?.length !== t) && (Q = Array.from({ length: r }, () => new Uint8Array(t)));
	let i = Array(r).fill(!1);
	for (let e of Q) e.fill(32);
	let a = n * t;
	for (let n = 0; n < t; n += 1) {
		let t = e.glyph[a + n] ?? 0;
		if (t === 0) continue;
		let o = Math.min(r - 1, e.tone[a + n] ?? 0), s = Q[o];
		s && (s[n] = M.charCodeAt(t), i[o] = !0);
	}
	return Q.map((e, t) => i[t] ? rt.decode(e) : null);
}
function $(e, t, n) {
	let r = Math.max(0, Math.min(e.rows, Math.floor(t)));
	return [r, Math.max(r, Math.min(e.rows, Math.ceil(n)))];
}
var at = .78;
function ot(e, t) {
	return `${t >= 2 ? 700 : 400} ${e.size * e.dpr}px ${e.family}`;
}
function st(e, t) {
	if (!("letterSpacing" in e)) return !1;
	for (let n = 0; n < t.colors.length; n += 1) {
		e.font = ot(t, n), e.letterSpacing = "0px";
		let r = e.measureText("M").width;
		if (!(r > 0)) return !1;
		e.letterSpacing = `${t.cell.w - r}px`;
		let i = e.measureText("M".repeat(48)).width;
		if (Math.abs(i - 48 * t.cell.w) > .5) return !1;
	}
	return !0;
}
function ct(e, t) {
	if (e.textBaseline = "alphabetic", e.textAlign = "left", st(e, t)) {
		let n = t.colors.map((n, r) => (e.font = ot(t, r), e.letterSpacing = "0px", `${t.cell.w - e.measureText("M").width}px`));
		return {
			mode: "text",
			draw(e, t) {
				r(e, t, 0, t.rows, !1);
			},
			drawRows(e, t, n, i) {
				let [a, o] = $(t, n, i);
				o > a && r(e, t, a, o, a > 0 || o < t.rows);
			}
		};
		function r(r, i, a, o, s) {
			let c = a * t.cell.h, l = (o - a) * t.cell.h;
			s && (e.save(), e.beginPath(), e.rect(0, c, i.cols * t.cell.w, l), e.clip()), e.clearRect(0, c, i.cols * t.cell.w, l);
			let u = t.colors.map((e, n) => ot(t, n)), d = Array.from({ length: o - a }, (e, n) => it(r, i.cols, a + n, t.colors.length));
			t.colors.forEach((r, i) => {
				e.font = u[i] ?? u[0] ?? "", e.letterSpacing = n[i] ?? "0px", e.fillStyle = r, d.forEach((n, r) => {
					let o = n[i];
					o && e.fillText(o, 0, (a + r) * t.cell.h + t.cell.h * at);
				});
			}), s && e.restore();
		}
	}
	let n = Z(t);
	return n ? {
		mode: "atlas",
		draw(r, i) {
			nt(e, n, r, i, t.cell);
		},
		drawRows(r, i, a, o) {
			let [s, c] = $(i, a, o);
			c > s && nt(e, n, r, i, t.cell, s, c);
		}
	} : null;
}
function lt(e, t, n = 400) {
	let r = document.createElement("canvas").getContext("2d");
	if (!r) return t * .612;
	r.font = `${n} ${t}px ${e}`;
	let i = r.measureText("M").width;
	return i > 0 ? i : t * .612;
}
var ut = 36e3, dt = "'Space Mono', ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace";
function en(e, t, n, r) {
	let i = Math.min(2, n || 1), a = e < 640, o = a ? 6 : 7, s = e * t / (.734 * o * o);
	s > 36e3 && (o = Math.round(o * Math.sqrt(s / ut) * 10) / 10);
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
// src/lib/lag.ts
function tn(e, t) {
	let n = Math.imul(e | 0, 668265261) ^ Math.imul(t | 0, 374761393);
	return n = Math.imul(n ^ n >>> 15, 739982445), n = Math.imul(n ^ n >>> 12, 695872825), ((n ^= n >>> 15) >>> 0) / 4294967296;
}
var nn = .24;
function rn(e, t) {
	if (e <= 0) return [];
	let n = Math.max(1, Math.min(e, Math.round(e * nn))), r = (t * Math.max(1, Math.round(n * .8)) % e + e) % e, i = [];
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
	let a = Math.min(e, 2 + Math.floor(tn(t, 3) * 4)), o = Math.floor(tn(t, 5) * (e - a + 1));
	return i.push({
		from: o,
		to: o + a
	}), i;
}
var an = 250, on = 250, sn = 1e3 / 60;
function cn(e) {
	let t = e.now ?? (() => performance.now()), n = e.raf ?? ((e) => requestAnimationFrame(e)), r = e.caf ?? ((e) => cancelAnimationFrame(e)), i = !1, a = 0, o = null, s = 0, c = 0, l = null, u = 0, d = () => 1e3 / Math.max(1, typeof e.fps == "function" ? e.fps() : e.fps), f = () => Math.min(an, Math.max(d(), s / Math.max(.01, e.duty)));
	function p() {
		o = setTimeout(() => {
			o = null, i && (e.paused?.() ? p() : a = n(m));
		}, on);
	}
	function m() {
		if (a = 0, !i) return;
		if (e.paused?.()) {
			p();
			return;
		}
		let r = t();
		if (l !== null) {
			let e = r - l, t = e < 150 ? Math.max(0, e - sn) : 0, c = Math.max(u, t);
			s = s === 0 ? c : s * .8 + c * .2;
			let d = l;
			l = null, function(e) {
				e <= sn / 2 ? a = n(m) : o = setTimeout(() => {
					o = null, i && (a = n(m));
				}, e - sn / 2);
			}(f() - (r - d));
		} else l = r, e.run(c), c += 1, u = t() - r, a = n(m);
	}
	return {
		start() {
			i || (i = !0, c = 0, l = null, a = n(m));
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
// src/lib/scene.ts
var ln = [
	".",
	":",
	"-",
	"=",
	"+",
	"*",
	"#"
], un = ln.length, dn = [
	82,
	77,
	50
], er = 4e5, tr = 32;
function nr(e) {
	let t = new Uint8Array(e);
	if (t.length < tr || dn.some((e, n) => t[n] !== e)) return null;
	let n = new DataView(e), r = n.getUint16(3, !0), i = n.getUint16(5, !0), a = n.getUint16(7, !0), o = n.getUint16(9, !0);
	if (!r || !i || !a || !o || r * i > er) return null;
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
	if (u < 1 || u > 32 || t.length < tr + u * 3) return null;
	let d = [];
	for (let e = 0; e < u; e += 1) {
		let n = tr + e * 3, r = (e) => (t[n + e] ?? 0).toString(16).padStart(2, "0");
		d.push(`#${r(0)}${r(1)}${r(2)}`);
	}
	let f = r * i, p = new Uint8Array(f), m = 0;
	for (let e = tr + u * 3; e < t.length;) {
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
function rr(e, t) {
	return e >= t ? "wide" : "tall";
}
var ir = .86;
function ar(e, t, n) {
	let { width: r, height: i, quad: a, focus: o } = e, s = a.map((e) => e.x), c = a.map((e) => e.y), l = Math.max(1, Math.max(...s) - Math.min(...s)), u = Math.max(1, Math.max(...c) - Math.min(...c)), d = Math.max(t / r, n / i), f = Math.min(d, t * ir / l, n * ir / u), p = (e, t, n, r, i) => {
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
function or(e, t, n) {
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
function sr(e, t, n) {
	let r = e[6] * t + e[7] * n + e[8];
	return {
		x: (e[0] * t + e[1] * n + e[2]) / r,
		y: (e[3] * t + e[4] * n + e[5]) / r
	};
}
function cr(e) {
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
function lr(e) {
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
function ur(e) {
	return {
		x: (e[0].x + e[1].x + e[2].x + e[3].x) / 4,
		y: (e[0].y + e[1].y + e[2].y + e[3].y) / 4
	};
}
function dr(e, t, n) {
	let r = ur(e), i = 1;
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
function ei(e, t, n) {
	let r = ar(e, t, n), i = e.quad.map((e) => ({
		x: r.x + e.x * r.scale,
		y: r.y + e.y * r.scale
	})), a = (Math.hypot(i[1].x - i[0].x, i[1].y - i[0].y) + Math.hypot(i[2].x - i[3].x, i[2].y - i[3].y)) / 2, o = (Math.hypot(i[3].x - i[0].x, i[3].y - i[0].y) + Math.hypot(i[2].x - i[1].x, i[2].y - i[1].y)) / 2, s = or(a, o, i);
	return {
		view: r,
		quad: i,
		glassW: a,
		glassH: o,
		matrix: s,
		inverse: cr(s),
		centre: ur(i),
		dive: dr(i, t, n)
	};
}
function ti(e, t, n, r, i, a) {
	let o = {
		left: r.x > 2,
		right: i - (r.x + n.width * r.scale) > 2,
		top: r.y > 2,
		bottom: a - (r.y + n.height * r.scale) > 2
	}, s = 1;
	return o.left && (s = Math.min(s, e / 24)), o.right && (s = Math.min(s, (n.cols - 1 - e) / 24)), o.top && (s = Math.min(s, t / 24)), o.bottom && (s = Math.min(s, (n.rows - 1 - t) / 24)), s >= 1 || function(e, t) {
		let n = Math.imul(e + 1, 73856093) ^ Math.imul(t + 1, 19349663);
		return (((n = Math.imul(n ^ n >>> 13, 0x4bf19f61)) ^ n >>> 16) >>> 0) / 4294967296;
	}(e, t) < function(e) {
		let t = Math.min(1, Math.max(0, e));
		return t * t * (3 - 2 * t);
	}(s);
}
var ni = 1.3;
function ri(e) {
	let t = Number.parseInt(e.slice(1), 16), n = t >> 16 & 255, r = t >> 8 & 255, i = t & 255, a = Math.min(ni, 255 / Math.max(n, r, i, 1));
	return `rgb(${Math.round(n * a)},${Math.round(r * a)},${Math.round(i * a)})`;
}
function ii(e, t, n) {
	let r = document.createElement("canvas");
	r.width = e.palette.length * t, r.height = un * n;
	let i = r.getContext("2d");
	if (!i) return null;
	let a = Math.max(3, n / .74);
	return i.font = `700 ${a}px ${dt}`, i.textBaseline = "alphabetic", ln.forEach((r, o) => {
		let s = i.measureText(r), c = s.actualBoundingBoxLeft ?? 0, l = c + (s.actualBoundingBoxRight ?? s.width), u = s.actualBoundingBoxAscent ?? a * .7, d = u + (s.actualBoundingBoxDescent ?? 0);
		e.palette.forEach((e, a) => {
			i.fillStyle = ri(e), i.fillText(r, a * t + (t - l) / 2 + c, o * n + (n - d) / 2 + u);
		});
	}), r;
}
function ai(e, t, n, r, i, a) {
	let o = t.width / t.cols * n.scale * r, s = t.height / t.rows * n.scale * r, c = Math.max(2, Math.ceil(o)), l = Math.max(2, Math.ceil(s)), u = ii(t, c, l);
	if (!u) return !1;
	let d = n.x * r + (o - c) / 2, f = n.y * r + (s - l) / 2, p = i * r, m = a * r;
	e.clearRect(0, 0, p, m);
	for (let r = 0; r < t.rows; r += 1) {
		let h = Math.round(f + r * s);
		if (!(h + l < 0 || h > m)) for (let s = 0; s < t.cols; s += 1) {
			let f = t.cells[r * t.cols + s] ?? 0;
			if (f === 0) continue;
			let m = Math.round(d + s * o);
			m + c < 0 || m > p || ti(s, r, t, n, i, a) && e.drawImage(u, (f & 31) * c, ((f >> 5) - 1) * l, c, l, m, h, c, l);
		}
	}
	return !0;
}
// src/lib/intro.ts
var oi = {
	tall: "assets/room.bin",
	wide: "assets/room-wide.bin"
}, si = 5e3, ci = 8e6;
async function li(e, t = oi) {
	try {
		let n = await fetch(t[e]);
		return n.ok ? nr(await n.arrayBuffer()) : null;
	} catch {
		return null;
	}
}
var ui = [
	"#2b3944",
	"#587386",
	"#c6dae6",
	"#a9ddff"
], di = 14, ea = 24, ta = .2, na = c[0]?.pos ?? 1, ra = [
	0,
	2,
	4,
	1,
	3
], ia = 15, aa = .85;
function oa(e) {
	let t = Math.min(1, Math.max(0, e));
	if (t >= aa) return na;
	let n = Math.floor(t / aa * ia);
	return ((c[ra[n % ra.length] ?? 0] ?? c[0])?.pos ?? na) + (n % 3 - 1) * .12;
}
function sa(e, t, n) {
	if (t === "dive" || t === "leaving") return 1;
	let r = t === "surge" ? .9 : .64, i = .86 + .14 * Math.sin(n * 1.3) * Math.sin(n * .37 + 1);
	return Math.min(r, e) * i;
}
function ca(e, t, n) {
	let r = e.getContext("2d");
	if (!r) return null;
	let i = Math.min(2, window.devicePixelRatio || 1), a = {
		w: Math.max(1, Math.round(lt(dt, 5) * i)),
		h: Math.max(1, Math.round(6 * i))
	}, o = Math.max(8, Math.floor(t * i / a.w)), s = Math.max(4, Math.floor(n * i / a.h));
	e.width = o * a.w, e.height = s * a.h;
	let c = ct(r, {
		family: dt,
		size: 5,
		dpr: i,
		cell: a,
		colors: ui
	});
	if (!c) return null;
	let l = {
		cols: o,
		rows: s,
		aspect: a.h / a.w,
		res: 2.8
	};
	return {
		canvas: e,
		painter: c,
		grid: l,
		cells: I(l),
		scratch: L(l)
	};
}
function la(e, t, n, r, i) {
	let a = e.getContext("2d");
	if (!a) return !1;
	let o = function(e, t, n) {
		return Math.max(1, Math.min(Math.min(2, Math.max(1, n || 1)), Math.sqrt(ci / Math.max(1, e * t))));
	}(r, i, window.devicePixelRatio);
	return e.width = Math.round(r * o), e.height = Math.round(i * o), ai(a, t, n.view, o, r, i);
}
function ua(e) {
	let t = b("[data-intro]"), n = b("[data-intro-room]"), r = b("[data-intro-static]"), i = b("[data-intro-enter]"), a = b("[data-intro-ch]"), o = document.documentElement;
	if (!t || !n || !r || !i) return o.classList.remove("intro-on"), null;
	let s = i, c = "idle", l = performance.now(), u = l, d = null, f = rr(window.innerWidth, window.innerHeight), p = {}, h = /* @__PURE__ */ new Set(), _ = (t) => (e.loadScene ?? li)(t).catch(() => null), y = null, x = null, C = null, w = 0, T = "", E = !1, D = 0, O = 0, k = !1, A = null, j = [], ee = Array.from(document.body.children).filter((e) => e instanceof HTMLElement && e !== t && !e.hasAttribute("inert"));
	for (let e of ee) e.setAttribute("inert", "");
	function M(e = !0) {
		if (!y) return;
		w += 1;
		let t = function() {
			let e = performance.now();
			return c === "surge" ? oa((e - l) / 560) : c === "dive" || c === "leaving" ? na : C === null ? function(e) {
				let t = (Math.max(0, e) / 26 + .02) % 2;
				return g(v(t < 1 ? t : 2 - t));
			}((e - u) / 1e3) : C;
		}(), n = m(t), r = {
			grid: y.grid,
			f: t,
			channel: n.channel.id,
			delta: n.delta,
			strength: sa(n.strength, c, w),
			title: null,
			tick: w
		};
		if (e) tt(r, y.cells, y.scratch), y.painter.draw(y.cells, y.grid);
		else for (let e of rn(y.grid.rows, w)) tt({
			...r,
			rows: [e.from, e.to]
		}, y.cells, y.scratch), y.painter.drawRows(y.cells, y.grid, e.from, e.to);
		if (a) {
			let e = c === "idle" && C !== null ? function(e, t) {
				let { channel: n, strength: r } = m(e);
				return r < .45 ? "" : `CH ${String(n.n).padStart(2, "0")} · ${n.title[t]}`;
			}(t, document.documentElement.lang === "it" ? "it" : "en") : "";
			e !== T && (T = e, a.textContent = e);
		}
	}
	function N(e, n) {
		let r = t?.style;
		if (!r) return;
		let i = (e, t) => r.setProperty(e, `${Math.round(t * 100) / 100}px`), a = (e, t) => r.setProperty(e, String(Math.round(t * 1e3) / 1e3));
		i("--gw", e.glassW), i("--gh", e.glassH), r.setProperty("--m", lr(e.matrix)), i("--hx", e.centre.x), i("--hy", e.centre.y), i("--tv-x", Math.min(n - 80, Math.max(80, e.centre.x))), i("--dx", e.dive.dx), i("--dy", e.dive.dy), a("--z", e.dive.z), e.dive.stops.forEach((e, t) => {
			a(`--z${t + 1}`, e);
		});
	}
	function P() {
		if (!d) return !1;
		let e = window.innerWidth, t = window.innerHeight, i = ei(d, e, t), a = la(n, d, i, e, t), o = ca(r, i.glassW, i.glassH);
		return !a || !o ? !1 : (x = i, y = o, N(i, e), M(), !0);
	}
	function F() {
		E || c !== "idle" || (E = !0, requestAnimationFrame(() => {
			E = !1, c === "idle" && M();
		}));
	}
	function I() {
		if (c !== "gone") {
			c = "gone", window.clearTimeout(D), window.clearTimeout(O), A?.stop();
			for (let e of j) e();
			o.classList.remove("intro-on", "intro-ready"), t?.remove();
			for (let e of ee) e.removeAttribute("inert");
			d = null, y = null, x = null, e.onEnter(k);
		}
	}
	function L(e, n, r, i) {
		c = e, l = performance.now(), t?.classList.add(n), D = window.setTimeout(i, r);
	}
	function R(t) {
		c === "idle" && (k = t.detail === 0, e.reduceMotion ? I() : (C = null, L("surge", "intro--surge", 560, () => {
			L("dive", "intro--dive", 810, () => {
				L("leaving", "intro--leaving", 480, I);
			});
		})));
	}
	function z(e) {
		if (!x || c !== "idle") return;
		let t = e;
		if (t.pointerType === "touch") return;
		let n = function(e, t, n) {
			let r = sr(e.inverse, t, n);
			return Number.isFinite(r.x) ? r.x / e.glassW : null;
		}(x, t.clientX, t.clientY);
		n !== null && (C = function(e) {
			return g(v(e));
		}(n), F());
	}
	function B(e, t) {
		let n = rr(e, t);
		if (n === f) return;
		let r = p[n];
		r ? (f = n, d = r) : h.has(n) || (h.add(n), _(n).then((e) => {
			e && c === "idle" && (p[n] = e, rr(window.innerWidth, window.innerHeight) === n && (f = n, d = e, P()));
		}));
	}
	function V() {
		j.push(S(s, "click", R)), j.push(S(s, "pointermove", z)), j.push(S(s, "pointerenter", z)), j.push(S(s, "pointerleave", () => {
			c === "idle" && (C = null, F());
		}));
		let t = !1;
		j.push(S(window, "resize", () => {
			t || c !== "idle" || (t = !0, requestAnimationFrame(() => {
				t = !1, c === "idle" && (B(window.innerWidth, window.innerHeight), P());
			}));
		}));
		let n = document.fonts;
		n?.load && Promise.all([n.load("400 14px \"Space Mono\""), n.load("700 14px \"Space Mono\"")]).catch(() => void 0).then(() => {
			c === "idle" && P();
		}), e.reduceMotion || (A = cn({
			run: () => M(c !== "idle" || C !== null),
			fps: () => c === "surge" ? ea : di,
			duty: ta,
			paused: () => c === "gone"
		}), A.start()), o.classList.add("intro-ready");
	}
	O = window.setTimeout(I, si), h.add(f);
	let H = f === "wide" ? "tall" : "wide";
	return _(f).then(async (e) => e || c === "gone" ? {
		first: e,
		which: f
	} : (h.add(H), {
		first: await _(H),
		which: H
	})).then(({ first: e, which: t }) => {
		c !== "gone" && (d = e, f = t, e && (p[t] = e), P() ? (window.clearTimeout(O), V()) : I());
	}), { active: () => c !== "gone" };
}
// src/lib/decode.ts
var da = "#%&@$?/<>[]{}|~!+=*";
function eo(e, t, n = Math.random) {
	let r = [...e], i = Math.floor(r.length * Math.min(1, Math.max(0, t)));
	return r.map((e, t) => t < i || e === " " ? e : da[Math.floor(n() * 19)] ?? e).join("");
}
function to(e, t, n = {}) {
	let r = n.duration ?? 320;
	if (n.reduceMotion || r <= 0 || typeof requestAnimationFrame != "function") return e.textContent = t, () => {};
	let i = 0, a = !1, o = performance.now(), s = (n) => {
		if (a) return;
		let c = (n - o) / r;
		c >= 1 ? e.textContent = t : (e.textContent = eo(t, c), i = requestAnimationFrame(s));
	};
	return e.textContent = eo(t, 0), i = requestAnimationFrame(s), () => {
		a = !0, cancelAnimationFrame(i), e.textContent = t;
	};
}
// src/lib/sig.ts
var no = " .,:;-=+*#%@";
function ro(e) {
	let t = 0x811c9dc5;
	for (let n = 0; n < e.length; n += 1) t ^= e.charCodeAt(n), t = Math.imul(t, 16777619);
	return t >>> 0;
}
function io(e, t, n) {
	let r = Math.imul(e ^ Math.imul(t + 1, 0x9e3779b1), 0x85ebca6b) ^ Math.imul(n + 1, 0xc2b2ae35);
	return r = Math.imul(r ^ r >>> 15, 739982445), ((r ^= r >>> 13) >>> 0) / 4294967296;
}
function ao(e, t, n) {
	let r = ro(e), i = Math.ceil(t / 2), a = [];
	for (let e = 0; e < n; e += 1) {
		let n = "";
		for (let a = 0; a < t; a += 1) {
			let o = a < i ? a : t - 1 - a, s = 1 - Math.abs(o - (t - 1) / 2) / (t / 2 + 1), c = io(r, o, e) * (.55 + s * .7);
			n += no[Math.min(11, Math.floor(c * c * 12 * 1.35))] ?? " ";
		}
		a.push(n);
	}
	return a;
}
// src/lib/panels.ts
var oo = {
	en: {
		receiver: "receiver",
		index: "index",
		breadcrumb: "Where you are",
		packet: (e, t) => `packet ${String(e).padStart(2, "0")} of ${t}`,
		tuned: "tuned",
		last: "last",
		swipe: "[swipe sideways to move]",
		atReceiver: "Back at the receiver.",
		place: (e) => `You are at ${e}.`,
		labGroups: {
			built: "built",
			applied: "applied",
			credentials: "credentials"
		}
	},
	it: {
		receiver: "ricevitore",
		index: "indice",
		breadcrumb: "Dove ti trovi",
		packet: (e, t) => `pacchetto ${String(e).padStart(2, "0")} di ${t}`,
		tuned: "sintonizzato",
		last: "ultimo",
		swipe: "[scorri di lato per muoverti]",
		atReceiver: "Di nuovo al ricevitore.",
		place: (e) => `Sei in ${e}.`,
		labGroups: {
			built: "costruito",
			applied: "applicato",
			credentials: "titoli e corsi"
		}
	}
}, so = {
	index: {
		en: "Index",
		it: "Indice"
	},
	identity: {
		en: "Identity",
		it: "Identità"
	},
	projects: {
		en: "Projects",
		it: "Progetti"
	},
	lab: {
		en: "Lab",
		it: "Laboratorio"
	},
	archive: {
		en: "Archive",
		it: "Archivio"
	},
	contact: {
		en: "Contact",
		it: "Contatti"
	}
};
function co(e) {
	return e === "index" || u(e);
}
function lo(e) {
	let t = e.replace(/^#/, "");
	if (t === "") return { panel: null };
	let [n, r, ...i] = t.split("/");
	return !n || i.length > 0 || !co(n) ? null : r === void 0 ? { panel: n } : n !== "projects" || r === "" ? null : {
		panel: n,
		packet: r
	};
}
function uo(e) {
	return e.panel ? e.packet ? `#${e.panel}/${e.packet}` : `#${e.panel}` : "";
}
function es(e, t) {
	return e.panel === t.panel && e.packet === t.packet;
}
function ts(e, t) {
	if (!e.panel) return 0;
	if (e.panel === "index") return .5;
	let n = d(e.panel), r = n ? n.n : 0;
	if (e.packet) {
		let n = t.indexOf(e.packet);
		if (n >= 0) return r + (n + 1) / (t.length + 1);
	}
	return r;
}
function ns(e, t, n = []) {
	let r = ts(t, n) - ts(e, n);
	return r > 0 ? "forward" : r < 0 ? "backward" : "none";
}
function rs(e, t, n, r) {
	let i = oo[t], a = [i.receiver];
	if (!e.panel) return a;
	if (e.panel === "index") return a.push(i.index), a;
	let o = d(e.panel), s = l[e.panel][t];
	return a.push(`CH ${String(o?.n ?? 0).padStart(2, "0")} ${s}`), e.panel === "projects" && n && a.push(`${i.packet(n.index + 1, n.total)} — ${n.name}`), e.panel === "lab" && r && a.push(i.labGroups[r] ?? r), a;
}
function is(e, t, n) {
	if (!e.panel) return t === "it" ? "Mirco Negri | Sala dei segnali" : "Mirco Negri | Signal Room";
	let r = so[e.panel][t];
	return n ? `${n} — ${r} — Mirco Negri` : `${r} — Mirco Negri`;
}
function as() {
	return document.documentElement.lang === "it" ? "it" : "en";
}
function os(e) {
	let t = b("[data-crc]", e);
	t && (t.textContent = `crc ${function(e) {
		return ro(e).toString(16).padStart(8, "0");
	}(function(e) {
		return (b(".panel-body", e)?.textContent ?? "").replace(/\s+/g, " ").trim();
	}(e))}`);
}
function ss(e) {
	let t = /* @__PURE__ */ new Map();
	for (let e of x("dialog[data-panel]")) {
		let n = e.dataset.panel ?? "";
		co(n) && t.set(n, e);
	}
	if (t.size === 0) return {
		open: () => {},
		close: () => {},
		current: () => null,
		currentPlace: () => ({ panel: null }),
		noteChannel: () => {},
		refresh: () => {},
		syncFromHash: () => {}
	};
	let n = b("[data-packets]"), r = n ? x("[data-pkt]", n) : [], i = n ? x("[data-packet]", n) : [], a = i.map((e) => e.dataset.packet ?? "").filter(Boolean);
	for (let e of x("[data-sig]")) e.textContent = ao(e.dataset.sig ?? "", 17, 7).join("\n");
	let o = n ? b(".pk-items", n) : null, s = document.createElement("i");
	s.className = "pk-marker", s.setAttribute("aria-hidden", "true"), o?.append(s);
	function l(e) {
		if (!e) return;
		let t = a.indexOf(e);
		if (t < 0) return;
		let n = i[t];
		return {
			slug: e,
			name: n ? b(".pk-title", n)?.textContent?.trim() ?? e : e,
			index: t,
			total: a.length
		};
	}
	function f(e) {
		let t = l(e)?.slug ?? a[0] ?? "";
		for (let e of i) e.hidden = e.dataset.packet !== t;
		for (let e of r) e.dataset.pkt === t ? e.setAttribute("aria-current", "true") : e.removeAttribute("aria-current");
		p(t);
	}
	function p(e) {
		let t = r.find((t) => t.dataset.pkt === e);
		t && o && (s.style.transform = `translateY(${t.offsetTop}px)`, s.style.height = `${t.offsetHeight}px`);
	}
	let m = /* @__PURE__ */ new Map();
	for (let [e, n] of t) {
		let t = b(".panel-head", n);
		if (!t) continue;
		let r = document.createElement("nav");
		r.className = "place-path", r.dataset.placePath = "", t.append(r);
		let i = document.createElement("div");
		i.className = "scroll-progress", i.setAttribute("aria-hidden", "true"), i.append(document.createElement("i")), t.append(i);
		let a = [];
		if (e !== "index") {
			let e = document.createElement("ol");
			e.className = "channel-progress", e.setAttribute("aria-hidden", "true");
			for (let t of c) {
				let n = document.createElement("li");
				n.dataset.channel = t.id;
				let r = document.createElement("span");
				r.textContent = String(t.n).padStart(2, "0"), n.append(r), e.append(n), a.push(n);
			}
			t.append(e);
		}
		let o = document.createElement("p");
		o.className = "sr-only", o.setAttribute("role", "status"), o.setAttribute("aria-live", "polite"), n.append(o);
		let s = document.createElement("p");
		s.className = "swipe-hint", s.hidden = !0;
		let l = b(".panel-foot", n);
		l ? l.insertBefore(s, l.lastElementChild) : t.append(s), m.set(e, {
			path: r,
			ticks: a,
			progress: i,
			announce: o,
			hint: s
		});
	}
	let h = /* @__PURE__ */ new Map();
	for (let e of x("[data-open-channel]")) {
		let t = e.dataset.openChannel;
		if (!t || !u(t)) continue;
		let n = document.createElement("span");
		n.className = "idx-mark", e.append(n), h.set(t, n);
	}
	let g = [[b("[data-open-index]"), {
		en: "all channels",
		it: "tutti i canali"
	}], ...[...t.values()].map((e) => [b("[data-close]", e), {
		en: "back to the receiver",
		it: "torna al ricevitore"
	}])], _ = [];
	for (let [e, t] of g) {
		if (!e) continue;
		e.classList.add("expandable");
		let n = document.createElement("span");
		n.className = "expand-label", n.setAttribute("aria-hidden", "true"), e.append(n), _.push({
			el: n,
			text: t
		});
	}
	let v = { panel: null }, y = null, C = "built", w = null, T = null, E = null, D = /* @__PURE__ */ new Set();
	function O(e) {
		return rs(e, as(), l(e.packet), C);
	}
	function k() {
		let t = as(), n = oo[t];
		for (let [e, t] of m) {
			let r = e === v.panel ? v : {
				panel: e,
				packet: e === "projects" ? v.packet : void 0
			};
			t.path.setAttribute("aria-label", n.breadcrumb);
			let i = document.createElement("ol"), a = O(r);
			a.forEach((e, t) => {
				let n = document.createElement("li");
				n.textContent = e, t === a.length - 1 && n.setAttribute("aria-current", "page"), i.append(n);
			}), t.path.replaceChildren(i);
			let o = e === "index" ? 0 : d(e)?.n ?? 0;
			for (let e of t.ticks) {
				let t = d(e.dataset.channel ?? "")?.n ?? 0;
				e.dataset.state = t < o ? "done" : t === o ? "current" : "todo";
			}
			t.hint.textContent = n.swipe;
		}
		for (let e of _) e.el.textContent = e.text[t];
		let r = e.tunedChannel?.() ?? null, i = r ?? y;
		for (let [e, t] of h) {
			let a = t.parentElement;
			e === i ? (t.textContent = r === e ? n.tuned : n.last, a?.setAttribute("aria-current", "true")) : (t.textContent = "", a?.removeAttribute("aria-current"));
		}
		document.title = is(v, t, l(v.packet)?.name);
	}
	function A() {
		let t = as();
		if (!v.panel) {
			e.announce?.(oo[t].atReceiver);
			return;
		}
		let n = m.get(v.panel);
		n && (n.announce.textContent = oo[t].place(O(v).join(" / ")));
	}
	function j(e, t) {
		if (t === "none") return;
		let n = `${location.pathname}${location.search}${uo(e)}`;
		try {
			t === "push" ? history.pushState({ mnPlace: uo(e) }, "", n) : history.replaceState({ mnPlace: uo(e) }, "", n);
		} catch {}
	}
	function ee(t, n, r) {
		let i = document;
		if (e.reduceMotion || !n || typeof i.startViewTransition != "function") {
			r();
			return;
		}
		E?.skipTransition?.();
		let a = !1, o = () => {
			a || (a = !0, r());
		};
		try {
			let e = i.startViewTransition({
				update: o,
				types: t === "none" ? [] : [t]
			});
			E = e, e.finished.catch(() => void 0).finally(() => {
				E === e && (E = null);
			});
		} catch {
			try {
				let e = i.startViewTransition(o);
				E = e, e.finished.catch(() => void 0).finally(() => {
					E === e && (E = null);
				});
			} catch {
				o();
			}
		}
	}
	function M(e, n) {
		for (let e of x("[data-vt-name]")) e.style.removeProperty("view-transition-name"), delete e.dataset.vtName;
		let r = (e, n, r) => {
			if (!e) return;
			let i = t.get(e), a = i ? b(n, i) : null;
			a && (a.style.setProperty("view-transition-name", r), a.dataset.vtName = r);
		};
		if (e.panel && n.panel && e.panel !== n.panel && (r(e.panel, ".panel-in", "panel"), r(e.panel, ".panel-title", "panel-title")), e.panel === "projects" && n.panel === "projects" && e.packet !== n.packet) {
			let t = i.find((t) => t.dataset.packet === e.packet), n = t ? b(".pk-title", t) : null;
			n && (n.style.setProperty("view-transition-name", "packet-title"), n.dataset.vtName = "packet-title");
		}
	}
	function N(e, n) {
		for (let e of x("[data-vt-name]")) e.style.removeProperty("view-transition-name"), delete e.dataset.vtName;
		if (!n.panel) return;
		let r = t.get(n.panel);
		if (!r) return;
		let a = e.panel === n.panel ? null : b(".panel-in", r);
		a && (a.style.setProperty("view-transition-name", "panel"), a.dataset.vtName = "panel");
		let o = e.panel === n.panel ? null : b(".panel-title", r);
		if (o && (o.style.setProperty("view-transition-name", "panel-title"), o.dataset.vtName = "panel-title"), n.panel === "projects" && n.packet) {
			let e = i.find((e) => e.dataset.packet === n.packet), t = e ? b(".pk-title", e) : null;
			t && (t.style.setProperty("view-transition-name", "packet-title"), t.dataset.vtName = "packet-title");
		}
	}
	function P(t) {
		T?.(), T = null;
		let n = b("[data-decode]", t);
		n && (T = to(n, n.getAttribute(`data-${as()}`) ?? n.textContent ?? "", { reduceMotion: e.reduceMotion }));
	}
	function F(e) {
		if (!e.open) try {
			typeof e.showModal == "function" ? e.showModal() : e.setAttribute("open", "");
		} catch {
			e.setAttribute("open", "");
		}
	}
	function I(e) {
		let n = t.get(e);
		if (n?.open) {
			if (typeof n.close != "function") n.removeAttribute("open");
			else {
				D.add(e);
				try {
					n.close();
				} catch {
					D.delete(e), n.removeAttribute("open");
				}
			}
		}
	}
	function L(e) {
		if (!e) return;
		let t = e.closest("dialog[data-panel]");
		t ? t.dataset.panel === "index" && (w = b("[data-open-index]") ?? w) : w = e;
	}
	function R() {
		try {
			localStorage.setItem("mn:swipe-hint", "seen");
		} catch {}
		for (let e of m.values()) e.hint.hidden = !0;
	}
	function z(r, i = {}) {
		let o = !1;
		if (r.panel === "projects" && r.packet && !l(r.packet) && (r = {
			panel: "projects",
			packet: a[0]
		}, o = !0), es(r, v) && !o) {
			r.panel === "projects" && n && (n.dataset.view = r.packet ? "detail" : "list");
			return;
		}
		let s = v, c = ns(s, r, a);
		v = r, r.panel && r.panel !== "index" && (y = r.panel), L(i.opener), document.documentElement.dataset.navDirection = c;
		let u = i.history ?? "push";
		j(r, o && u === "none" ? "replace" : u);
		let d = s.panel !== null && r.panel !== null && s.panel !== r.panel || s.panel === "projects" && r.panel === "projects" && s.packet !== r.packet;
		d && M(s, r), ee(c, d, () => {
			if (d && N(s, r), s.panel && s.panel !== r.panel && (T?.(), T = null, I(s.panel)), !r.panel) {
				k(), i.announce !== !1 && A();
				let t = !(!w?.isConnected || w.closest("dialog"));
				i.focus !== !1 && t && w?.focus({ preventScroll: !0 }), s.panel && e.onClosed(s.panel, t && i.focus !== !1);
				return;
			}
			let a = t.get(r.panel);
			if (!a) return;
			a.dataset.direction = c;
			let o = a.open;
			if (F(a), r.panel === "projects" && (f(r.packet), n && (n.dataset.view = r.packet ? "detail" : "list")), !o || s.panel !== r.panel) {
				let e = b(".panel-body", a);
				try {
					e?.scrollTo?.({ top: 0 });
				} catch {
					e && (e.scrollTop = 0);
				}
				if (os(a), P(a), i.focus !== !1) {
					let e = b(".panel-title", a);
					e && (e.tabIndex = -1, e.focus({ preventScroll: !0 }));
				}
				let t = m.get(r.panel);
				t && r.panel !== "index" && !function() {
					try {
						return localStorage.getItem("mn:swipe-hint") === "seen";
					} catch {
						return !0;
					}
				}() && window.matchMedia?.("(pointer: coarse)")?.matches && (t.hint.hidden = !1);
			}
			k(), H(r.panel), i.announce !== !1 && A(), e.onOpened(r.panel, r.packet);
		});
	}
	function B(e = {}) {
		v.panel && z({ panel: null }, {
			history: "replace",
			...e
		});
	}
	let V = () => {
		try {
			return typeof CSS < "u" && CSS.supports("animation-timeline: scroll()");
		} catch {
			return !1;
		}
	};
	function H(e) {
		let n = t.get(e), r = m.get(e);
		if (!n || !r) return;
		let i = b(".panel-body", n);
		if (!i) return;
		let a = i.scrollHeight - i.clientHeight;
		if (n.dataset.scrollUp = String(i.scrollTop > 4), n.dataset.scrollDown = String(a > 4 && i.scrollTop < a - 4), !V()) {
			let e = r.progress.firstElementChild;
			e && (e.style.transform = `scaleX(${a > 0 ? Math.min(1, i.scrollTop / a) : 0})`);
		}
		e === "projects" && v.packet && p(v.packet);
	}
	for (let [e, n] of t) {
		let t = b(".panel-body", n);
		t && S(t, "scroll", () => H(e), { passive: !0 });
	}
	S(window, "resize", () => {
		v.panel && H(v.panel);
	});
	let U = t.get("lab"), W = U ? b(".panel-body", U) : null, G = U ? x(".lab-group", U) : [];
	function te(e) {
		if (e !== C) {
			C = e;
			for (let t of G) b(".lab-h", t)?.id === `lab-${e}` ? t.dataset.current = "true" : delete t.dataset.current;
			v.panel === "lab" && k();
		}
	}
	G[0] && (G[0].dataset.current = "true");
	function K() {
		if (!W?.clientHeight) return;
		let e = W.getBoundingClientRect().top, t = "built";
		for (let n of G) {
			let r = b(".lab-h", n);
			r && n.getBoundingClientRect().top - e <= W.clientHeight * .4 && (t = r.id.slice(4));
		}
		if (W.scrollTop + W.clientHeight >= W.scrollHeight - 4) {
			let e = G[G.length - 1], n = e ? b(".lab-h", e) : null;
			n && (t = n.id.slice(4));
		}
		te(t);
	}
	if (W && S(W, "scroll", K, { passive: !0 }), W && typeof IntersectionObserver == "function") {
		let e = new IntersectionObserver(K, {
			root: W,
			rootMargin: "-30% 0px -55% 0px"
		});
		for (let t of G) e.observe(t);
	}
	function ne(e) {
		if (!v.panel || v.panel === "index") return null;
		if (v.panel === "projects" && v.packet) {
			let t = a.indexOf(v.packet) + e, n = a[t];
			return n ? {
				panel: "projects",
				packet: n
			} : null;
		}
		let t = (d(v.panel)?.n ?? 0) + e, n = c.find((e) => e.n === t);
		return n ? {
			panel: n.id,
			packet: n.id === "projects" ? a[0] : void 0
		} : null;
	}
	for (let [n, r] of t) {
		let t = null, i = x(".panel-head, .panel-foot", r);
		for (let e of i) S(e, "pointerdown", (e) => {
			let n = e;
			n.pointerType !== "mouse" && (t = {
				x: n.clientX,
				y: n.clientY,
				at: performance.now()
			});
		}), S(e, "pointerup", (r) => {
			let i = r, a = t;
			if (t = null, !a || i.pointerType === "mouse" || v.panel !== n) return;
			let o = i.clientX - a.x, s = i.clientY - a.y;
			if (Math.abs(o) < 64 || Math.abs(o) < Math.abs(s) * 1.5 || performance.now() - a.at > 600) return;
			let c = ne(o < 0 ? 1 : -1);
			c && (R(), z(c, { opener: e }));
		}), S(e, "pointercancel", () => {
			t = null;
		});
		let a = b(".panel-body", r), o = b(".panel-in", r);
		if (a && o && !e.reduceMotion) {
			let e = null, t = (t) => {
				let n = a.scrollHeight - a.clientHeight;
				e = a.scrollTop <= 0 ? {
					y: t,
					edge: "top"
				} : n > 0 && a.scrollTop >= n - 1 ? {
					y: t,
					edge: "bottom"
				} : null;
			}, n = (t) => {
				if (!e) return;
				let n = t - e.y, r = e.edge === "top" ? n : -n;
				if (r <= 0) {
					o.style.transform = "";
					return;
				}
				let i = Math.sign(n) * Math.min(24, r * .35);
				o.style.transition = "none", o.style.transform = `translateY(${i}px)`;
			};
			S(a, "touchstart", (e) => t(e.changedTouches[0]?.clientY ?? 0), { passive: !0 }), S(a, "touchmove", (e) => n(e.changedTouches[0]?.clientY ?? 0), { passive: !0 }), S(a, "pointerdown", (e) => {
				let n = e;
				n.pointerType === "pen" && t(n.clientY);
			}), S(a, "pointermove", (e) => {
				let t = e;
				t.pointerType === "pen" && n(t.clientY);
			});
			let r = () => {
				e && (e = null, o.style.transition = "transform 180ms ease-out", o.style.transform = "", window.setTimeout(() => {
					o.style.transition = "";
				}, 200));
			};
			S(a, "touchend", r), S(a, "touchcancel", r), S(a, "pointerup", (e) => {
				e.pointerType === "pen" && r();
			}), S(a, "pointercancel", (e) => {
				e.pointerType === "pen" && r();
			});
		}
		S(r, "keydown", (e) => {
			let t = e;
			if (t.key !== "ArrowLeft" && t.key !== "ArrowRight") return;
			let r = t.target instanceof HTMLElement ? t.target : null;
			if (r && (r.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(r.tagName)) || v.panel !== n) return;
			let i = ne(t.key === "ArrowRight" ? 1 : -1);
			i && (t.preventDefault(), z(i, { opener: r }));
		});
	}
	for (let t of r) S(t, "click", () => {
		let r = t.dataset.pkt;
		r && (z({
			panel: "projects",
			packet: r
		}, {
			opener: t,
			focus: !1
		}), b(".pk-view", n ?? document)?.scrollIntoView?.({
			block: "start",
			behavior: e.reduceMotion ? "auto" : "smooth"
		}));
	});
	let q = n ? b("[data-pk-back]", n) : null;
	q && S(q, "click", () => z({ panel: "projects" }, {
		opener: q,
		focus: !1
	}));
	for (let [n, r] of t) S(r, "close", () => {
		if (D.delete(n) || v.panel !== n) return;
		v = { panel: null }, T?.(), T = null, j(v, "replace"), k(), A();
		let t = !(!w?.isConnected || w.closest("dialog"));
		t && w?.focus({ preventScroll: !0 }), e.onClosed(n, t);
	}), S(r, "click", (t) => {
		let n = t.target;
		if (n === r) {
			B();
			return;
		}
		if (!(n instanceof Element)) return;
		let i = n.closest("[data-go]");
		if (i?.dataset.go) {
			e.go(i.dataset.go, i);
			return;
		}
		let a = n.closest("[data-open-channel]"), o = a?.dataset.openChannel;
		o && u(o) ? e.openChannel(o, a) : n.closest("[data-close]") && B();
	});
	function J() {
		let e = lo(location.hash);
		e ? es(e, v) || z(e, { history: "none" }) : v.panel && z({ panel: null }, { history: "none" });
	}
	return S(window, "hashchange", J), S(window, "popstate", J), f(a[0]), k(), {
		open: function(e, t, n = {}) {
			z({
				panel: e,
				packet: e === "projects" ? t : void 0
			}, n);
		},
		close: B,
		current: () => v.panel,
		currentPlace: () => ({ ...v }),
		noteChannel: (e) => {
			e && (y = e), k();
		},
		refresh: () => {
			if (k(), !v.panel) return;
			let e = t.get(v.panel);
			e && (os(e), P(e));
		},
		syncFromHash: J
	};
}
// src/lib/glyphs.ts
var cs = {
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
function ls(e, t = 1, n = 1) {
	let r = [...e.toUpperCase()], i = Math.max(0, r.length * 6 - 1) * t, a = 5 * n, o = new Uint8Array(i * a);
	return r.forEach((e, r) => {
		let a = cs[e];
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
function us(e, t, n, r = 2, i = 16) {
	let a = [...e].length;
	if (a === 0) return null;
	let o = a * 6 - 1, s = t < 140 ? .9 : .72;
	for (let a = Math.max(1, Math.floor(i)); a >= 1; --a) {
		if (5 * a > n * .5) continue;
		let i = Math.max(1, Math.round(a * r)), c = Math.max(1, Math.floor(a * r * .7));
		for (let n = i; n >= c; --n) if (o * n <= t * s) return ls(e, n, a);
	}
	return null;
}
function ds(e, t) {
	let n = Math.imul(e | 0, 668265261) ^ Math.imul(t | 0, 374761393);
	return n = Math.imul(n ^ n >>> 15, 0x85ebca6b), n = Math.imul(n ^ n >>> 13, 0xc2b2ae35), ((n ^= n >>> 16) >>> 0) / 4294967296;
}
function ec(r) {
	let i = [];
	for (let a = 0; a < r; a += 1) {
		let o = e.min + (a + .5) / r * t, s = 0, l = 0;
		for (let e of c) {
			let t = o - e.pos;
			s = Math.max(s, Math.exp(-((t / n) ** 2))), l = Math.max(l, .5 * Math.exp(-((t / (n * 1.8)) ** 2)));
		}
		let u = .06 + .26 * ds(a, 3) + (ds(a, 8) > .94 ? .3 : 0), d = s >= .8 ? 1 : Math.max(u, l, Math.min(.66, s));
		i.push({
			level: d,
			peak: s
		});
	}
	return i;
}
function tc(e) {
	let t = ec(e), n = [];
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
// src/lib/tuner.ts
var nc = .6;
function rc(t, n) {
	return n * (nc + .4 * Math.min(1, Math.max(0, Math.abs(t) / (e.max - e.min))));
}
var ic = class {
	raw;
	locked = !1;
	listeners = /* @__PURE__ */ new Set();
	sweeping = 0;
	constructor(e) {
		this.raw = f(e);
	}
	get view() {
		let e = g(this.raw), t = m(e);
		return {
			f: e,
			reading: t,
			tuned: h(t),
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
		let r = f(e);
		r !== this.raw && (this.raw = r, this.emit(t));
	}
	nudge(e) {
		this.cancelSweep(), this.locked = !1, this.set(this.raw + e), this.emit("lock");
	}
	step(e) {
		this.cancelSweep(), this.locked = !1, this.set(_(this.view.f + e)), this.emit("lock");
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
		let r = f(e), i = this.raw;
		if (this.locked = !1, t <= 0 || typeof requestAnimationFrame != "function") {
			this.tuneTo(r), n?.();
			return;
		}
		let a = this.sweeping + 1;
		this.sweeping = a;
		let o = performance.now(), s = rc(r - i, t), c = (e) => {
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
}, ac = 120, oc = 130, sc = 2.5, cc = 1800, lc = 450, uc = 9, dc = .1, el = {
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
function tl() {
	return document.documentElement.lang === "it" ? "it" : "en";
}
function nl(e) {
	return String(e).padStart(2, "0");
}
function rl(n) {
	let r = function() {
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
	}();
	if (!r) return null;
	let { stage: i, canvas: u, dial: f, track: m, spectrum: h, scale: g, needle: _ } = r, y = b("[data-pos]"), C = b("[data-meter]"), w = b("[data-channel]"), T = b("[data-state]"), E = b("[data-open]"), D = b("[data-hint]"), O = b("[data-announce]"), k = x("[data-preset]"), A = document.createElement("i");
	A.className = "preset-marker", A.setAttribute("aria-hidden", "true"), k[0]?.parentElement?.parentElement?.append(A);
	let j = new ic(n.start), ee = window.matchMedia("(pointer: coarse)").matches, M = u.getContext("2d"), N = null, P = null, F = null, R = null, z = "", B = null, V = !0, H = !1, U = !1, W = "", G = null, te = "mouse", K = 0;
	for (let t of c) {
		let n = document.createElement("span");
		n.textContent = `CH ${nl(t.n)}`, n.style.left = `calc(var(--ppm) * ${t.pos - e.min} * 1px)`, g.append(n);
	}
	function ne() {
		let e = i.getBoundingClientRect(), n = Math.max(1, Math.floor(e.width)), r = Math.max(1, Math.floor(e.height)), { fontSize: a, cell: o, cols: s, rows: c, dpr: l, res: d } = en(n, r, window.devicePixelRatio, (e) => lt(dt, e));
		u.width = s * o.w, u.height = c * o.h;
		let p = u.width / l, g = u.height / l;
		u.style.width = `${p}px`, u.style.height = `${g}px`, u.style.left = `${Math.max(0, Math.floor((n - p) / 2))}px`, u.style.top = `${Math.max(0, Math.floor((r - g) / 2))}px`;
		let _ = {
			cols: s,
			rows: c,
			aspect: o.h / o.w,
			res: d
		};
		F = I(_), R = L(_);
		let v = getComputedStyle(document.documentElement), y = (e, t) => v.getPropertyValue(e).trim() || t;
		P = M ? ct(M, {
			family: dt,
			size: a,
			dpr: l,
			cell: o,
			colors: [
				y("--tone-0", "#383c3f"),
				y("--tone-1", "#6c7175"),
				y("--tone-2", "#d9d7cf"),
				y("--tone-3", "#ffb02e")
			]
		}) : null;
		let b = Math.max(1, f.clientWidth), x = b / t < ac, S = x ? oc : b / t;
		m.style.setProperty("--ppm", String(S)), m.style.width = `${t * S}px`;
		let C = t * S, w = lt(dt, Number.parseFloat(getComputedStyle(h).fontSize) || 11), T = Math.max(10, Math.round(C / w));
		h.textContent = tc(T).join("\n");
		let E = C / T - w;
		h.style.letterSpacing = `${E}px`;
		let D = function(e) {
			let t = document.createRange();
			return t.selectNodeContents(e), typeof t.getBoundingClientRect == "function" ? t.getBoundingClientRect().width : 0;
		}(h);
		D > 0 && (E += (C - D) / T, h.style.letterSpacing = `${E}px`), h.style.textIndent = `${E / 2}px`, N = {
			grid: _,
			cell: o,
			ppm: S,
			dialWidth: b,
			sliding: x
		};
	}
	function q(e, t) {
		e && e.textContent !== t && (e.textContent = t);
	}
	function J(e, t) {
		if (!M || !P || !F || !R || !N) return;
		let { grid: n } = N, r = tl(), i = e.reading.channel, a = `${i.id}|${r}|${n.cols}x${n.rows}`;
		a !== z && (z = a, B = us(i.title[r], n.cols, n.rows, n.aspect, Math.round(sc * n.res)));
		let o = {
			grid: n,
			f: e.f,
			channel: i.id,
			delta: e.reading.delta,
			strength: e.reading.strength,
			title: B,
			tick: K
		};
		if (!t) tt(o, F, R), P.draw(F, n);
		else for (let e of t) tt({
			...o,
			rows: [e.from, e.to]
		}, F, R), P.drawRows(F, n, e.from, e.to);
	}
	function re(t) {
		if (!N) return;
		let n = tl(), r = el[n], { f: i, reading: a, tuned: o, locked: s } = t, c = a.channel, u = l[c.id][n];
		q(y, p(i));
		let d = Math.round(a.strength * 10);
		q(C, `[${"#".repeat(d)}${"-".repeat(10 - d)}]`);
		let h = o ? `${nl(c.n)} ${u}` : a.strength >= .12 ? r.weak : r.none;
		q(w, h), w && (w.dataset.state = o ? "found" : "none"), q(T, s ? r.locked : r.tuning), T && (T.dataset.state = s ? "locked" : "free"), E && (E.hidden = !o, q(E, r.open)), f.setAttribute("aria-valuenow", i.toFixed(2)), f.setAttribute("aria-valuetext", r.value(p(i), o ? `${u}` : r.none));
		let { ppm: g, dialWidth: v, sliding: b } = N, x = (i - e.min) * g;
		_.style.transform = `translateX(${Math.round(b ? v / 2 : x)}px)`, m.style.transform = b ? `translateX(${Math.round(v / 2 - x)}px)` : "translateX(0)";
		for (let e of k) o && e.dataset.preset === c.id ? e.setAttribute("aria-current", "true") : e.removeAttribute("aria-current");
		let S = o ? k.find((e) => e.dataset.preset === c.id) : void 0;
		S ? (A.style.transform = `translateX(${S.offsetLeft}px)`, A.style.width = `${S.offsetWidth}px`, A.style.opacity = "1") : A.style.opacity = "0";
		let j = `${n}|${U}`;
		j !== W && (W = j, q(D, U ? ee ? r.keysTouch : r.keysMouse : ee ? r.hintTouch : r.hintMouse));
		let M = o ? c.id : null;
		M !== G && (G = M, X() || q(O, M ? r.found(nl(c.n), u) : r.lost));
	}
	function ie() {
		H = !1, V &&= (ne(), !1);
		let e = j.view;
		J(e), re(e);
	}
	function ae() {
		H || (H = !0, requestAnimationFrame(ie));
	}
	function Y() {
		U || (U = !0, ae());
	}
	j.subscribe(() => ae());
	let X = () => n.isBlocked();
	function oe(e) {
		let t = f.getBoundingClientRect();
		return v((e - t.left) / Math.max(1, t.width));
	}
	let se = 0;
	function ce(e, t) {
		let r = d(e);
		if (!r) return;
		Y();
		let i = ++se;
		n.reduceMotion ? (j.tuneTo(r.pos), n.onOpen(e, t)) : j.sweepTo(r.pos, cc, () => {
			i === se && n.onOpen(e, t);
		});
	}
	function le() {
		se += 1, j.cancelSweep();
	}
	function ue(e) {
		let t = function(e, t) {
			let n = .02;
			return t === 1 ? c.find((t) => t.pos > e + n) : c.findLast((t) => t.pos < e - n);
		}(j.view.f, e);
		t && (Y(), j.sweepTo(t.pos, n.reduceMotion ? 0 : lc));
	}
	function de(e) {
		let t = j.view;
		t.tuned && n.onOpen(t.reading.channel.id, e ?? f);
	}
	S(document, "pointermove", (e) => {
		var t;
		let n = e;
		te = n.pointerType, !X() && n.pointerType === "mouse" && (t = n.target) instanceof Node && (i.contains(t) || f.contains(t)) && (Y(), j.set(oe(n.clientX)));
	});
	let et = (e) => {
		if (X() || te !== "mouse") return;
		let t = e;
		Y(), j.view.locked ? (j.setLocked(!1), j.set(oe(t.clientX))) : (j.setLocked(!0), de(f));
	};
	S(i, "click", et), S(f, "click", et);
	let Z = null, nt = (e) => {
		let t = e;
		te = t.pointerType, X() || t.pointerType === "mouse" || (Z = {
			x: t.clientX,
			moved: 0,
			at: performance.now()
		}, t.currentTarget?.setPointerCapture?.(t.pointerId));
	}, rt = (e) => {
		let t = e;
		if (!Z || X() || t.pointerType === "mouse" || !N) return;
		let n = t.clientX - Z.x;
		Z.x = t.clientX, Z.moved += Math.abs(n), n !== 0 && (Y(), j.nudge((N.sliding ? -1 : 1) * n / N.ppm));
	}, Q = () => {
		let e = Z;
		Z = null, e && !X() && e.moved < 10 && performance.now() - e.at < 500 && de(f);
	};
	for (let e of [i, f]) S(e, "pointerdown", nt), S(e, "pointermove", rt), S(e, "pointerup", Q), S(e, "pointercancel", () => {
		Z = null;
	});
	let it = (e) => {
		if (X()) return;
		let t = e;
		t.preventDefault();
		let n = t.deltaMode === 1 ? 16 : t.deltaMode === 2 ? 400 : 1, r = (Math.abs(t.deltaY) >= Math.abs(t.deltaX) ? t.deltaY : t.deltaX) * n;
		Y(), j.step(r * s * (t.shiftKey ? 5 : 1));
	};
	S(i, "wheel", it, { passive: !1 }), S(f, "wheel", it, { passive: !1 }), S(document, "keydown", (t) => {
		let r = t;
		if (r.defaultPrevented || r.ctrlKey || r.metaKey || r.altKey || X()) return;
		let i = r.target instanceof HTMLElement ? r.target : null;
		if (i && (i.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(i.tagName))) return;
		let s = !!i && i !== document.body && i !== f && !!i.closest("button, a, summary");
		switch (r.key) {
			case "ArrowLeft":
			case "ArrowRight":
				r.preventDefault(), Y(), j.step((r.key === "ArrowLeft" ? -1 : 1) * (r.shiftKey ? o : a));
				break;
			case "ArrowUp":
			case "ArrowDown":
				r.preventDefault(), ue(r.key === "ArrowUp" ? -1 : 1);
				break;
			case "Home":
				r.preventDefault(), j.nudge(e.min - j.position);
				break;
			case "End":
				r.preventDefault(), j.nudge(e.max - j.position);
				break;
			case "Enter":
				!s && j.view.tuned && (r.preventDefault(), de(f));
				break;
			case "Escape":
				le(), j.view.locked && j.setLocked(!1);
				break;
			case "i":
			case "I":
				n.onIndex(f);
				break;
			default: {
				let e = c.find((e) => String(e.n) === r.key);
				e && ce(e.id, f);
			}
		}
	});
	for (let e of k) S(e, "click", () => {
		let t = e.dataset.preset;
		t && d(t) && ce(t, e);
	});
	E && S(E, "click", () => de(E));
	let $ = () => {
		V = !0, ae();
	};
	if (typeof ResizeObserver == "function") {
		let e = new ResizeObserver($);
		e.observe(i), e.observe(f);
	}
	S(window, "resize", $);
	let at = document.fonts;
	if (at?.load) {
		let e = Promise.all([at.load("400 14px \"Space Mono\""), at.load("700 14px \"Space Mono\"")]).catch(() => void 0), t = new Promise((e) => window.setTimeout(e, 1200));
		Promise.race([e, t]).then($), at.ready?.then($);
	} else $();
	return (n.reduceMotion || !M ? null : cn({
		run: function() {
			H || V || !N || (K += 1, J(j.view, rn(N.grid.rows, K)));
		},
		fps: uc,
		duty: dc,
		paused: () => n.isBlocked()
	}))?.start(), {
		tuner: j,
		sweepAndOpen: ce,
		cancelPending: le,
		tunedChannel: () => j.view.tuned ? j.view.reading.channel.id : null,
		announce: (e) => q(O, e),
		refresh: () => {
			z = "", W = "", G = null, ae();
		},
		focus: () => f.focus({ preventScroll: !0 })
	};
}
// src/main.ts
function il() {
	ee(), T();
	let e = window.matchMedia("(prefers-reduced-motion: reduce)").matches, t = function(e) {
		return lo(e)?.panel ?? null;
	}(window.location.hash), n = (t && u(t) ? d(t) : void 0)?.pos ?? .62, r = null, i = null, a = null;
	i = rl({
		start: n,
		reduceMotion: e,
		isBlocked: () => r?.current() != null || a?.active() === !0,
		onOpen: (e, t) => r?.open(e, void 0, { opener: t }),
		onIndex: (e) => {
			r?.noteChannel(i?.tunedChannel() ?? null), r?.open("index", void 0, { opener: e });
		}
	}), r = ss({
		reduceMotion: e,
		onOpened: (e) => {
			e !== "index" && i && i.tuner.tuneTo(d(e)?.pos ?? i.tuner.view.f);
		},
		onClosed: (e, t) => {
			t || i?.focus();
		},
		go: (e, t) => {
			let [n, i] = e.split(":");
			n && u(n) && r?.open(n, i, { opener: t });
		},
		openChannel: (e, t) => {
			r?.close({
				history: "none",
				focus: !1
			}), i?.sweepAndOpen(e, t);
		},
		announce: (e) => i?.announce(e),
		tunedChannel: () => i?.tunedChannel() ?? null
	});
	for (let e of [b("[data-open-index]"), b(".skip-link")]) e && S(e, "click", (t) => {
		t.preventDefault(), r?.noteChannel(i?.tunedChannel() ?? null), r?.open("index", void 0, { opener: e });
	});
	S(window, "popstate", () => i?.cancelPending()), document.addEventListener("mn:languagechange", () => {
		i?.refresh(), r?.refresh();
	}), r.syncFromHash(), window.location.hash === "#room" && window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`), document.documentElement.classList.contains("intro-on") && (a = ua({
		reduceMotion: e,
		onEnter: (e) => {
			e && i?.focus();
		}
	}));
}
document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", il, { once: !0 }) : il();
