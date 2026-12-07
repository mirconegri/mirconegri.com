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
var F = " .,:;-=+*#%@|()^<>[]{}/\\_?$&~!01", I = new Map([...F].map((e, t) => [e, t]));
function L(e) {
	return I.get(e) ?? 0;
}
var R = [..."#%&@$?/\\<>[]{}|~!"].map(L);
function z(e) {
	let t = e.cols * e.rows;
	return {
		glyph: new Uint8Array(t),
		tone: new Uint8Array(t)
	};
}
function B(e) {
	let t = e.cols * e.rows, n = Math.max(1, e.res);
	return {
		b: new Float32Array(t),
		g: new Int8Array(t),
		streak: ce(e, ie / n, ae / n),
		burst: ce(e, oe / n, se / n),
		rowHum: new Float32Array(e.rows),
		patternKey: ""
	};
}
function V(e, t, n) {
	let r = Math.imul(e | 0, 668265261) ^ Math.imul(t | 0, 374761393) ^ Math.imul(n | 0, 2246822507);
	return r = Math.imul(r ^ r >>> 15, 739982445), r = Math.imul(r ^ r >>> 12, 695872825), r ^= r >>> 15, (r >>> 0) / 4294967296;
}
function H(e) {
	return e * e * (3 - 2 * e);
}
function U(e, t, n) {
	return e + (t - e) * n;
}
function W(e, t, n) {
	let r = Math.floor(e), i = Math.floor(t), a = Math.floor(n), o = H(e - r), s = H(t - i), c = H(n - a), l = U(V(r, i, a), V(r + 1, i, a), o), u = U(V(r, i + 1, a), V(r + 1, i + 1, a), o), d = U(V(r, i, a + 1), V(r + 1, i, a + 1), o), f = U(V(r, i + 1, a + 1), V(r + 1, i + 1, a + 1), o);
	return U(U(l, u, s), U(d, f, s), c);
}
function ee(e) {
	return e < 0 ? 0 : e > 1 ? 1 : e;
}
function te(e, t, n) {
	return H(ee((n - e) / (t - e)));
}
function ne(e) {
	return Math.min(11, Math.max(0, Math.floor(e * 12)));
}
function re(e, t) {
	return e > 1.5 ? 3 : Math.min(2, (e < .3 ? 0 : e < .62 ? 1 : 2) + t);
}
var G = .08, ie = .028, ae = 1.15, oe = .8, se = .035;
function ce(e, t, n) {
	let r = Math.floor((e.cols - 1) * t) + 3, i = Math.floor((e.rows - 1) * n) + 3, a = new Int32Array(e.cols), o = new Float32Array(e.cols), s = new Int32Array(e.rows), c = new Float32Array(e.rows);
	for (let n = 0; n < e.cols; n += 1) {
		let e = n * t;
		a[n] = Math.floor(e), o[n] = H(e - Math.floor(e));
	}
	for (let t = 0; t < e.rows; t += 1) {
		let e = t * n;
		s[t] = Math.floor(e), c[t] = H(e - Math.floor(e));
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
function K(e, t, n) {
	let r = Math.floor(t), i = H(t - r);
	for (let t = 0; t < e.h; t += 1) for (let a = 0; a < e.w; a += 1) e.v[t * e.w + a] = U(V(a, t + n, r), V(a, t + n, r + 1), i);
}
function q(e, t, n) {
	let r = e.x0[t] ?? 0, i = (e.y0[n] ?? 0) * e.w, a = e.fx[t] ?? 0, o = e.fy[n] ?? 0, s = e.v, c = (s[i + r] ?? 0) + ((s[i + r + 1] ?? 0) - (s[i + r] ?? 0)) * a, l = i + e.w + r;
	return c + ((s[l] ?? 0) + ((s[l + 1] ?? 0) - (s[l] ?? 0)) * a - c) * o;
}
function le(e, t, n, r) {
	let i = V(t, n, r) ** 4, a = Math.max(0, q(e.streak, t, n) - .42) * 1.5, o = Math.max(0, q(e.burst, t, n) - .6) * 1.8;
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
		let s = Math.atan2(a, i), c = o * 11 + Math.min(o, .7) * 1.15 * Math.sin(2 * s + o * 3.2) + .25 * Math.sin(5 * s - o * 4) * o, l = (.5 + .5 * Math.cos(c * Math.PI * 2)) ** 3, u = ee((1.02 - o) / .14), d = o < .045 ? 1 : l * u;
		if (d > .04) {
			let i = n * t.cols + r;
			e.b[i] = d, e.g[i] = -1;
		}
	}
}
function fe(e, t) {
	let n = t.unit, r = 13 * n, i = 4 * n;
	for (let a = 0; a < t.rows; a += 1) {
		let o = Math.floor(a / (i + 1)), s = a - o * (i + 1);
		if (s === i) continue;
		let c = (o & 1) == 1 ? Math.floor((r + 1) / 2) : 0;
		for (let l = 0; l < t.cols; l += 1) {
			let u = l + c, d = Math.floor(u / (r + 1)), f = u - d * (r + 1);
			if (f === r) continue;
			let p = a * t.cols + l, m = V(d, o, 9) > .92, h = f === 0 || f === r - 1, g = s === 0 || s === i - 1;
			h && g ? (e.b[p] = .9, e.g[p] = L("+")) : g ? (e.b[p] = .8, e.g[p] = L("-")) : h ? (e.b[p] = .8, e.g[p] = L("|")) : s <= n ? f <= (2 + Math.floor(V(d, o, 1) * 7)) * n && (e.b[p] = m ? .95 : .66, e.g[p] = L("=")) : V(d * 31 + f, o * 17 + s, 5) < (m ? .7 : .34) && (e.b[p] = .18 + V(d * 7 + f, o * 3 + s, 6) * (m ? .7 : .3));
		}
	}
}
function pe(e, t) {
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
function Y(e, t) {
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
		if (l > 1 && V(l, 3, 21) < .16) {
			l += 1;
			continue;
		}
		let r = V(l + 1, 3, 21) < .16 ? s + (c - s) * (.25 + V(l, 4, 5) * .5) : c, i = s, a = 0;
		for (; i < r;) {
			let o = Math.min(r - i, (2 + Math.floor(V(l, a, 22) * 7)) * u), s = L(V(l, a, 23) < .5 ? "=" : "-");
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
		e.b[d] = c * ee(1.25 - s * .45), e.g[d] = L(u);
	}
	let r = Math.round(t.cx), i = Math.round(n) * t.cols + r;
	e.b[i] = 2, e.g[i] = L("@");
}
function he(e, t, n) {
	switch (t.b.fill(0), t.g.fill(-1), e) {
		case "identity":
			de(t, n);
			break;
		case "projects":
			fe(t, n);
			break;
		case "lab":
			pe(t, n);
			break;
		case "archive":
			Y(t, n);
			break;
		case "contact": me(t, n);
	}
}
var ge = 14;
function _e(e, t, n) {
	let { grid: r, f: i, strength: a, delta: o, title: s } = e, { cols: c, rows: l } = r, u = e.tick ?? 0, d = Math.floor(i * 40) + u * 13, f = i * 3.1 + u * .33, p = Math.max(0, Math.min(l, Math.floor(e.rows?.[0] ?? 0))), m = Math.max(p, Math.min(l, Math.ceil(e.rows?.[1] ?? l))), h = a >= .995, g = a > .02, _ = te(.06, .9, a), v = ue(r, o);
	if (g) {
		let t = `${e.channel}|${o}`;
		n.patternKey !== t && (he(e.channel, n, v), n.patternKey = t);
	}
	let y = 1 / v.res, b = v.unit;
	K(n.streak, f, 0), K(n.burst, f * 1.7 + 9, 1e3);
	for (let e = 0; e < l; e += 1) n.rowHum[e] = Math.max(0, Math.sin(e * .31 * y + f * 2.3) - .55) * .35;
	let x = s ? Math.floor((c - s.w) / 2) : 0, S = s ? Math.floor((l - s.h) / 2) : 0, C = te(.5, .97, a);
	for (let e = p; e < m; e += 1) {
		let r = 0;
		if (g && !h) {
			let t = .6 + W(0, e * .25 * y, f) * .8;
			r = o * ge * v.res * t;
			let n = Math.floor(e / b);
			V(n, d >> 1, 91) < .05 + .12 * (1 - a) && (r += (V(n, d >> 1, 92) - .5) * 40 * v.res * (1 - a));
		}
		let i = Math.round(r);
		for (let r = 0; r < c; r += 1) {
			let o = e * c + r;
			if (!(g && (h || V(r, e, 7) < _))) {
				let i = le(n, r, e, d);
				i < G ? (t.glyph[o] = 0, t.tone[o] = 0) : (t.glyph[o] = ne(i), t.tone[o] = re(i, 0));
				continue;
			}
			let l = r - i, f = 0, p = -1;
			if (l >= 0 && l < c) {
				let t = e * c + l;
				f = n.b[t] ?? 0, p = n.g[t] ?? -1;
			}
			if (s && r >= x - 2 * b && r < x + s.w + 2 * b && e >= S - b && e <= S + s.h + b - 1 && (h || V(r, e, 11) < C)) {
				let n = r - x, i = e - S;
				n >= 0 && n < s.w && i >= 0 && i < s.h && s.on[i * s.w + n] === 1 ? (t.glyph[o] = L("#"), t.tone[o] = 2) : (t.glyph[o] = 0, t.tone[o] = 0);
				continue;
			}
			if (f < .05) {
				t.glyph[o] = +(V(r, e, 13 + u * 7) < .012), t.tone[o] = 0;
				continue;
			}
			let m = p >= 0 ? p : ne(f);
			!h && V(r, e, d + 5) < (1 - a) * .2 && (m = R[Math.floor(V(r, e, d + 6) * R.length)] ?? m), t.glyph[o] = m, t.tone[o] = re(f, 1);
		}
	}
}
//#endregion
//#region src/lib/atlas.ts
function ve(e) {
	let t = document.createElement("canvas"), n = [...F];
	t.width = n.length * e.cell.w, t.height = e.colors.length * e.cell.h;
	let r = t.getContext("2d");
	return r ? (r.textBaseline = "alphabetic", r.textAlign = "left", e.colors.forEach((t, i) => {
		r.fillStyle = t, r.font = Te(e, i), n.forEach((t, n) => {
			t !== " " && r.fillText(t, n * e.cell.w, i * e.cell.h + e.cell.h * we);
		});
	}), t) : null;
}
function ye(e, t, n, r, i, a = 0, o = r.rows) {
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
var be = new TextDecoder("utf-8"), xe = [];
function Se(e, t, n, r = 4) {
	(xe.length !== r || xe[0]?.length !== t) && (xe = Array.from({ length: r }, () => new Uint8Array(t)));
	let i = Array(r).fill(!1);
	for (let e of xe) e.fill(32);
	let a = n * t;
	for (let n = 0; n < t; n += 1) {
		let t = e.glyph[a + n] ?? 0;
		if (t === 0) continue;
		let o = Math.min(r - 1, e.tone[a + n] ?? 0), s = xe[o];
		s && (s[n] = F.charCodeAt(t), i[o] = !0);
	}
	return xe.map((e, t) => i[t] ? be.decode(e) : null);
}
function Ce(e, t, n) {
	let r = Math.max(0, Math.min(e.rows, Math.floor(t)));
	return [r, Math.max(r, Math.min(e.rows, Math.ceil(n)))];
}
var we = .78;
function Te(e, t) {
	return `${t >= 2 ? 700 : 400} ${e.size * e.dpr}px ${e.family}`;
}
function Ee(e, t) {
	if (!("letterSpacing" in e)) return !1;
	for (let n = 0; n < t.colors.length; n += 1) {
		e.font = Te(t, n), e.letterSpacing = "0px";
		let r = e.measureText("M").width;
		if (!(r > 0)) return !1;
		e.letterSpacing = `${t.cell.w - r}px`;
		let i = e.measureText("M".repeat(48)).width;
		if (Math.abs(i - 48 * t.cell.w) > .5) return !1;
	}
	return !0;
}
function De(e, t) {
	if (e.textBaseline = "alphabetic", e.textAlign = "left", Ee(e, t)) {
		let n = t.colors.map((n, r) => (e.font = Te(t, r), e.letterSpacing = "0px", `${t.cell.w - e.measureText("M").width}px`));
		return {
			mode: "text",
			draw(e, t) {
				r(e, t, 0, t.rows, !1);
			},
			drawRows(e, t, n, i) {
				let [a, o] = Ce(t, n, i);
				o > a && r(e, t, a, o, a > 0 || o < t.rows);
			}
		};
		function r(r, i, a, o, s) {
			let c = a * t.cell.h, l = (o - a) * t.cell.h;
			s && (e.save(), e.beginPath(), e.rect(0, c, i.cols * t.cell.w, l), e.clip()), e.clearRect(0, c, i.cols * t.cell.w, l);
			let u = t.colors.map((e, n) => Te(t, n)), d = Array.from({ length: o - a }, (e, n) => Se(r, i.cols, a + n, t.colors.length));
			t.colors.forEach((r, i) => {
				e.font = u[i] ?? u[0] ?? "", e.letterSpacing = n[i] ?? "0px", e.fillStyle = r, d.forEach((n, r) => {
					let o = n[i];
					o && e.fillText(o, 0, (a + r) * t.cell.h + t.cell.h * we);
				});
			}), s && e.restore();
		}
	}
	let n = ve(t);
	return n ? {
		mode: "atlas",
		draw(r, i) {
			ye(e, n, r, i, t.cell);
		},
		drawRows(r, i, a, o) {
			let [s, c] = Ce(i, a, o);
			c > s && ye(e, n, r, i, t.cell, s, c);
		}
	} : null;
}
function Oe(e, t, n = 400) {
	let r = document.createElement("canvas").getContext("2d");
	if (!r) return t * .612;
	r.font = `${n} ${t}px ${e}`;
	let i = r.measureText("M").width;
	return i > 0 ? i : t * .612;
}
var ke = 36e3, X = "'Space Mono', ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace";
function Ae(e, t, n, r) {
	let i = Math.min(2, n || 1), a = e < 640, o = a ? 6 : 7, s = e * t / (.734 * o * o);
	s > 36e3 && (o = Math.round(o * Math.sqrt(s / ke) * 10) / 10);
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
function je(e, t) {
	let n = Math.imul(e | 0, 668265261) ^ Math.imul(t | 0, 374761393);
	return n = Math.imul(n ^ n >>> 15, 739982445), n = Math.imul(n ^ n >>> 12, 695872825), n ^= n >>> 15, (n >>> 0) / 4294967296;
}
var Me = .24;
function Ne(e, t) {
	if (e <= 0) return [];
	let n = Math.max(1, Math.min(e, Math.round(e * Me))), r = (t * Math.max(1, Math.round(n * .8)) % e + e) % e, i = [];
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
	let a = Math.min(e, 2 + Math.floor(je(t, 3) * 4)), o = Math.floor(je(t, 5) * (e - a + 1));
	return i.push({
		from: o,
		to: o + a
	}), i;
}
var Pe = 250, Fe = 250, Ie = 1e3 / 60;
function Le(e) {
	let t = e.now ?? (() => performance.now()), n = e.raf ?? ((e) => requestAnimationFrame(e)), r = e.caf ?? ((e) => cancelAnimationFrame(e)), i = !1, a = 0, o = null, s = 0, c = 0, l = null, u = 0, d = () => 1e3 / Math.max(1, typeof e.fps == "function" ? e.fps() : e.fps), f = () => Math.min(Pe, Math.max(d(), s / Math.max(.01, e.duty)));
	function p(e) {
		e <= Ie / 2 ? a = n(h) : o = setTimeout(() => {
			o = null, i && (a = n(h));
		}, e - Ie / 2);
	}
	function m() {
		o = setTimeout(() => {
			o = null, i && (e.paused?.() ? m() : a = n(h));
		}, Fe);
	}
	function h() {
		if (a = 0, !i) return;
		if (e.paused?.()) {
			m();
			return;
		}
		let r = t();
		if (l !== null) {
			let e = r - l, t = e < 150 ? Math.max(0, e - Ie) : 0, n = Math.max(u, t);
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
//#region src/lib/room.ts
var Re = 96;
function ze(e, t) {
	let n = t > e, r = Math.max(110, n ? Math.min(e * .6, t * .34) : Math.min(e * .22, t * .4)), i = t - Re * (n ? .7 : .62), a = i - t * .09, o = r * .32, s = r * .05, c = i - o - s, l = r * .74, u = e * (n ? .05 : .12), d = c - r * .012 - l, f = r * .62, p = f * .75, m = u + r * .065, h = d + r * .075, g = Math.min(r * 1.62, e * .94 - 4), _ = Math.max(4, u - r * .34), v = r * .27, y = r * .07, b = u - _ >= v + r * .1 ? _ + r * .06 : Math.min(u + r * 1.04, _ + g - v - r * .03), x = e * (n ? .74 : .6), S = r * .27, C = r * .1, w = Math.max(C + 4, Math.min(d - r * .2, t * .17)), T = d - r * .09, E = Math.max(t * .04, 10), D = T - E, O = [];
	if (D >= r * .22) {
		let t = e * .04, r = n ? [e * .4, e * .22] : [
			e * .15,
			e * .1,
			e * .05
		], i = [
			D,
			D * .72,
			D * .46
		], a = t;
		for (let [t, n] of r.entries()) {
			if (a + n > x - S * .8) break;
			O.push({
				x: a,
				y: E,
				w: n,
				h: i[t] ?? D
			}), a += n + e * .025;
		}
	}
	let k = e * (n ? .84 : .79), A = Math.max(t * .2, w + C * 2);
	return {
		viewport: {
			w: e,
			h: t
		},
		portrait: n,
		tw: r,
		body: {
			x: u,
			y: d,
			w: r,
			h: l,
			r: r * .07
		},
		shell: {
			x: u + r * .16,
			y: d - r * .08,
			w: r * .9,
			h: l * .9,
			r: r * .06
		},
		bezel: {
			x: m - r * .03,
			y: h - r * .03,
			w: f + r * .06,
			h: p + r * .06,
			r: f * .13
		},
		hole: {
			x: m,
			y: h,
			w: f,
			h: p,
			r: f * .1
		},
		slab: {
			x: _,
			y: c,
			w: g,
			h: s
		},
		footY: i,
		floorY: a,
		lamp: {
			x,
			rimY: w,
			shadeW: S,
			shadeH: C,
			reach: e * (n ? .5 : .3)
		},
		shelf: {
			x: k,
			y: A,
			w: e - k + r * .05,
			h: a - A
		},
		posters: O,
		tape: {
			x: b,
			y: c - y,
			w: v,
			h: y
		},
		chair: n ? {
			x: e,
			y: t,
			w: 0,
			h: 0,
			r: 0
		} : {
			x: e * .72,
			y: t * .66,
			w: e * .25,
			h: t * .5,
			r: e * .04
		}
	};
}
function Z(e, t, n) {
	let r = Math.imul(e | 0, 668265261) ^ Math.imul(t | 0, 374761393) ^ Math.imul(n | 0, 2246822507);
	return r = Math.imul(r ^ r >>> 15, 739982445), r = Math.imul(r ^ r >>> 12, 695872825), r ^= r >>> 15, (r >>> 0) / 4294967296;
}
function Be(e, t, n) {
	let { x: r, y: i, w: a, h: o } = n;
	if (e < r || e > r + a || t < i || t > i + o) return !1;
	let s = Math.min(n.r, a / 2, o / 2), c = Math.max(r + s - e, e - (r + a - s), 0), l = Math.max(i + s - t, t - (i + o - s), 0);
	return c * c + l * l <= s * s;
}
function Q(e, t, n) {
	return e >= n.x && e <= n.x + n.w && t >= n.y && t <= n.y + n.h;
}
function Ve(e, t, n, r, i, a) {
	let o = i - n, s = a - r, c = Math.max(0, Math.min(1, ((e - n) * o + (t - r) * s) / (o * o + s * s || 1)));
	return Math.hypot(e - (n + c * o), t - (r + c * s));
}
var $ = {
	dot: L("."),
	colon: L(":"),
	dash: L("-"),
	equals: L("="),
	hash: L("#"),
	bar: L("|"),
	plus: L("+"),
	at: L("@"),
	slash: L("/"),
	back: L("\\"),
	star: L("*"),
	semi: L(";"),
	comma: L(","),
	paren: L(")"),
	tilde: L("~")
}, He = class {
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
			this.set(i, e, L(u), t.tone);
		}
	}
	line(e, t, n, r, i, a) {
		let o = n - e, s = r - t, c = Math.abs(s) > 2.6 * Math.abs(o), l = Math.abs(o) > 2.6 * Math.abs(s), u = c ? $.bar : l ? $.dash : o * s > 0 ? $.back : $.slash, d = {
			x: Math.min(e, n) - i,
			y: Math.min(t, r) - i,
			w: Math.abs(o) + 2 * i,
			h: Math.abs(s) + 2 * i
		}, f = Math.max(0, Math.floor(d.x / this.cw)), p = Math.min(this.cols - 1, Math.ceil((d.x + d.w) / this.cw)), m = Math.max(0, Math.floor(d.y / this.ch)), h = Math.min(this.rows - 1, Math.ceil((d.y + d.h) / this.ch));
		for (let o = m; o <= h; o += 1) for (let s = f; s <= p; s += 1) Ve(this.x(s), this.y(o), e, t, n, r) <= i && this.set(s, o, u, a);
	}
};
function Ue(e, t, n, r) {
	let i = e / n, a = t / n, o = Math.floor(i), s = Math.floor(a), c = (e) => e * e * (3 - 2 * e), l = c(i - o), u = c(a - s), d = Z(o, s, r), f = Z(o + 1, s, r), p = Z(o, s + 1, r), m = Z(o + 1, s + 1, r), h = d + (f - d) * l;
	return h + (p + (m - p) * l - h) * u;
}
function We(e, t, n, r) {
	r.glyph.fill(0), r.tone.fill(0);
	let i = new He(r, e, t), { viewport: a, tw: o, body: s, shell: c, bezel: l, hole: u, slab: d, footY: f, floorY: p, lamp: m, shelf: h, posters: g, tape: _, chair: v } = n, y = Math.max(1.2, t.w * .5), b = (m.reach - m.shadeW / 2) / Math.max(1, p - m.rimY), x = (e, t) => {
		let n = t - m.rimY;
		if (n <= 0) return 0;
		let r = m.shadeW / 2 + n * b, i = Math.abs(e - m.x);
		if (i > r) return 0;
		let o = 1 - i / r;
		return Math.min(1, o ** .55 * Math.exp(-n / (a.h * .8)) * 1.3);
	}, S = m.rimY + m.shadeH * .2, C = (e, t) => Math.exp(-((Math.hypot(e - m.x, t - S) / (o * .5)) ** 2)), w = p - a.h * .35;
	for (let e = 0; e < i.rows; e += 1) {
		let t = i.y(e);
		for (let n = 0; n < i.cols; n += 1) {
			let r = i.x(n), s = Z(n, e, 3);
			if (t < p) {
				let a = Ue(r, t, o * .12, 1) * .6 + Ue(r, t, o * .035, 2) * .4, c = Math.max(x(r, t), C(r, t) * .95) * (.5 + a);
				c > .62 ? i.set(n, e, s < .5 ? $.colon : s < .8 ? $.semi : $.plus, 3) : c > .4 && s < .8 ? i.set(n, e, s < .3 ? $.comma : $.colon, 2) : c > .2 && s < .6 ? i.set(n, e, s < .25 ? $.colon : $.dot, 1) : s < .035 + a * .06 && i.set(n, e, $.dot, 0);
			} else {
				let o = (r - a.w * .5) / Math.max(1, t - w) * 4.2;
				if (Math.abs(o - Math.round(o)) < .05 && s < .8) {
					let t = Math.sign(r - a.w * .5);
					i.set(n, e, t === 0 ? $.bar : t < 0 ? $.slash : $.back, 0);
				} else s < .02 && i.set(n, e, $.dot, 0);
			}
		}
	}
	i.line(0, p, a.w, p, Math.max(1.2, t.h * .5), 1), i.line(0, p - t.h * 1.2, a.w, p - t.h * 1.2, Math.max(1.1, t.h * .4), 0);
	let T = {
		h: "-",
		v: "|",
		corner: "+",
		tone: 1
	};
	for (let [e, n] of g.entries()) {
		let r = i.mask((e, t) => Q(e, t, n), n);
		i.stamp(r, T, (t, n) => Z(t, n, 31 + e) < .22 ? [$.dot, 0] : null);
		let a = n.x + n.w / 2, o = n.y + n.h * .44;
		if (e === 0) {
			let e = Math.min(n.w * .4, n.h * .34), r = (e, n) => {
				for (let r = 0; r < 360; r += 4) {
					let s = r / 180 * Math.PI, c = a + Math.cos(s) * e, l = o + Math.sin(s) * n, u = -Math.sin(s) * e, d = Math.cos(s) * n, f = Math.abs(d) > 2.2 * Math.abs(u) ? $.bar : Math.abs(u) > 2.2 * Math.abs(d) ? $.dash : u * d > 0 ? $.back : $.slash;
					i.set(Math.round(c / t.w - .5), Math.round(l / t.h - .5), f, 1);
				}
			};
			r(e, e);
			for (let t of [.34, .68]) r(e * t, e);
			for (let t of [
				-.5,
				0,
				.5
			]) i.line(a - e * Math.sqrt(1 - t * t), o + e * t, a + e * Math.sqrt(1 - t * t), o + e * t, y * .55, 1);
		} else {
			let r = i.mask((e, r) => Q(e, r, {
				x: n.x + t.w * 2,
				y: n.y + t.h * 2,
				w: n.w - t.w * 4,
				h: n.h * .8
			}), n);
			i.stamp(r, null, (r, i) => {
				let s = Math.hypot((r * t.w - a) / n.w, (i * t.h - o) / n.h), c = Z(r, i, 40 + e);
				return c < .5 - s * .5 ? [c < .12 ? $.colon : $.dot, 1] : null;
			});
		}
		i.line(n.x + n.w * .12, n.y + n.h * .9, n.x + n.w * .62, n.y + n.h * .9, y * .5, 0);
	}
	if (v.w > 0) {
		let e = i.mask((e, t) => Be(e, t, v), v);
		i.stamp(e, {
			h: "-",
			v: "|",
			corner: ".",
			tone: 1
		}, (e, t) => Z(e, t, 50) < .3 ? [$.colon, 0] : [0, 0]);
		for (let e of [
			.3,
			.45,
			.6
		]) i.line(v.x + v.w * .1, v.y + v.h * e, v.x + v.w * .9, v.y + v.h * e, y * .5, 0);
	}
	if (h.h > o * .5) {
		let e = i.mask((e, t) => Q(e, t, h), h);
		i.stamp(e, T, (e, t) => Z(e, t, 60) < .18 ? [$.dot, 0] : [0, 0]);
		let n = Math.max(3, Math.min(6, Math.round(h.h / (o * .34)))), r = h.h / n;
		for (let e = 0; e < n; e += 1) {
			let s = h.y + (e + 1) * r;
			e < n - 1 && i.line(h.x, s, a.w, s, Math.max(1.1, t.h * .45), 1);
			let c = Math.max(t.w * 2.4, o * .03), l = h.x + c * .6, u = 0;
			for (; l + c < a.w + c;) {
				if (u += 1, Z(e, u, 61) < .1) {
					l += c * 1.4;
					continue;
				}
				let t = r * (.5 + Z(e, u, 62) * .3), n = {
					x: l,
					y: s - t,
					w: c * .92,
					h: t
				}, a = x(n.x, n.y + t / 2) > .35 ? 2 : 1;
				i.stamp(i.mask((e, t) => Q(e, t, n), n), {
					h: "-",
					v: "|",
					corner: "+",
					tone: a
				}, () => [Z(e, u, 63) < .5 ? $.colon : $.dot, 0]), i.line(n.x, n.y + t * .3, n.x + n.w, n.y + t * .3, y * .4, a), l += c;
			}
		}
		for (let e = 0; e < 6; e += 1) {
			let n = h.x + o * .03 + e * o * .045, r = a.h * (.1 + Z(e, 1, 64) * .2);
			for (let a = h.y; a < h.y + r; a += t.h) {
				let s = (a - h.y) / r, c = n + Math.sin(a / (o * .09) + e) * o * .018;
				Z(e, Math.round(a), 65) < .8 - s * .5 && i.set(Math.round(c / t.w - .5), Math.round(a / t.h - .5), Z(e, Math.round(a), 66) < .5 ? $.paren : $.tilde, +(s < .5));
			}
		}
	}
	let E = m.rimY - m.shadeH;
	i.line(m.x, 0, m.x, E, y * .6, 2);
	let D = (e) => m.shadeW * (.26 + .74 * Math.max(0, (e - E) / m.shadeH) ** .65), O = {
		x: m.x - m.shadeW / 2,
		y: E,
		w: m.shadeW,
		h: m.shadeH
	};
	i.stamp(i.mask((e, t) => t >= E && t <= m.rimY && Math.abs(e - m.x) <= D(t) / 2, O), {
		h: "=",
		v: "|",
		corner: "+",
		tone: 2
	}, (e, t) => [t % 2 == 0 ? $.colon : $.dash, 1]), i.line(m.x - m.shadeW / 2, m.rimY, m.x + m.shadeW / 2, m.rimY, Math.max(1.2, t.h * .5), 3);
	let k = o * .034;
	i.stamp(i.mask((e, t) => Math.hypot(e - m.x, (t - S) / 1.1) <= k, {
		x: m.x - k,
		y: S - k,
		w: k * 2,
		h: k * 2
	}), {
		h: "@",
		v: "@",
		corner: "@",
		tone: 3
	}, () => [$.at, 3]);
	for (let e of [-1, 1]) {
		let n = m.x + e * m.shadeW / 2, r = m.x + e * m.reach, a = Math.hypot(r - n, p - m.rimY), o = Math.floor(a / (t.h * 1.7));
		for (let a = 1; a <= o; a += 1) {
			let s = a / o, c = n + (r - n) * s, l = m.rimY + (p - m.rimY) * s;
			i.set(Math.round(c / t.w - .5), Math.round(l / t.h - .5), e < 0 ? $.slash : $.back, s < .55 ? 2 : 1);
		}
	}
	let A = {
		x: d.x + o * .04,
		y: d.y + d.h,
		w: d.w - o * .08,
		h: o * .045
	}, j = A.y + A.h;
	for (let e of [-1, 1]) {
		let t = e < 0 ? d.x + o * .12 : d.x + d.w - o * .12, n = t + e * o * .045, r = o * .042, a = i.mask((e, i) => {
			let a = (i - j) / (f - j);
			return a >= 0 && a <= 1 && Math.abs(e - (t + (n - t) * a)) <= r / 2;
		}, {
			x: Math.min(t, n) - r,
			y: j,
			w: Math.abs(n - t) + 2 * r,
			h: f - j
		});
		i.stamp(a, {
			h: "-",
			v: "|",
			corner: "|",
			tone: 1
		}, () => [$.colon, 0]);
	}
	let M = f - (f - j) * .28;
	i.line(d.x + o * .15, M, d.x + d.w - o * .15, M, Math.max(1.1, t.h * .45), 1), i.stamp(i.mask((e, t) => Q(e, t, A), A), {
		h: "-",
		v: "|",
		corner: "+",
		tone: 1
	}, () => [$.equals, 0]);
	let N = i.mask((e, t) => Q(e, t, d), d);
	i.stamp(N, {
		h: "=",
		v: "|",
		corner: "+",
		tone: 2
	}, (e, t) => i.y(t) < d.y + d.h * .5 ? [$.colon, 1] : [$.equals, 1]), i.stamp(i.mask((e, t) => Q(e, t, _), _), {
		h: "-",
		v: "|",
		corner: "+",
		tone: 2
	}, () => [$.dot, 0]), i.line(_.x + _.w * .12, _.y + _.h / 2, _.x + _.w * .7, _.y + _.h / 2, y * .4, 1);
	let P = i.mask((e, t) => Be(e, t, c), c);
	i.stamp(P, {
		h: "-",
		v: "|",
		corner: "+",
		tone: 1
	}, (e, t) => Z(e, t, 70) < .35 ? [$.colon, 0] : [0, 0]), i.line(s.x + s.w, s.y + t.h, c.x + c.w, c.y + c.h * .12, y * .6, 1), i.line(s.x + s.w * .32, s.y, c.x + c.w * .32, c.y, y * .6, 1);
	let F = {
		x: s.x,
		y: s.y,
		w: s.w,
		h: s.h
	};
	i.stamp(i.mask((e, t) => Be(e, t, s), F), {
		h: "=",
		v: "#",
		corner: "#",
		tone: 2
	}, (e, t) => t % 3 == 0 ? [$.dash, 0] : Z(e, t, 8) < .12 ? [$.dot, 0] : [0, 0]);
	for (let e of [-1, 1]) {
		let t = {
			x: s.x + s.w / 2 + e * s.w * .36 - o * .06,
			y: s.y + s.h,
			w: o * .12,
			h: o * .014
		};
		i.stamp(i.mask((e, n) => Q(e, n, t), t), {
			h: "=",
			v: "|",
			corner: "+",
			tone: 1
		}, () => [$.hash, 1]);
	}
	i.stamp(i.mask((e, t) => Be(e, t, l), l), {
		h: "=",
		v: "|",
		corner: "+",
		tone: 1
	}, () => [$.colon, 0]), i.stamp(i.mask((e, t) => Be(e, t, u), u), {
		h: "-",
		v: "|",
		corner: "+",
		tone: 2
	}, () => [0, 0]);
	let I = u.x + u.w + o * .085, L = s.x + s.w - o * .055 - I, R = Math.min(o * .058, L / 2.2), z = I + L / 2;
	for (let [e, n] of [s.y + o * .15, s.y + o * .33].entries()) {
		let r = {
			x: z - R,
			y: n - R,
			w: R * 2,
			h: R * 2
		};
		i.stamp(i.mask((e, t) => Math.hypot(e - z, t - n) <= R, r), {
			h: "=",
			v: "|",
			corner: "@",
			tone: 2
		}, () => [$.colon, 1]);
		let a = e === 0 ? -.9 : .6;
		i.line(z, n, z + Math.sin(a) * R * .9, n - Math.cos(a) * R * .9, Math.max(1.1, t.w * .45), 3);
	}
	let B = {
		x: I,
		y: s.y + o * .44,
		w: L,
		h: o * .17
	}, V = Math.max(3, Math.floor(B.h / t.h / 2));
	for (let e = 0; e < V; e += 1) {
		let n = B.y + (e + .5) / V * B.h;
		i.line(B.x, n, B.x + B.w, n, Math.max(1, t.h * .35), 1);
	}
	let H = I + o * .03, U = s.y + s.h - o * .05, W = Math.max(t.w * .9, o * .014);
	i.stamp(i.mask((e, t) => Math.hypot(e - H, (t - U) / 1.8) <= W, {
		x: H - W,
		y: U - W * 2,
		w: W * 2,
		h: W * 4
	}), {
		h: "@",
		v: "@",
		corner: "@",
		tone: 3
	}, () => [$.at, 3]), i.line(u.x + u.w * .38, u.y + u.h + o * .085, u.x + u.w * .62, u.y + u.h + o * .085, y * .45, 1);
	for (let e of [
		s,
		c,
		d,
		_
	]) {
		let n = Math.max(0, Math.floor(e.x / t.w)), a = Math.min(i.cols - 1, Math.ceil((e.x + e.w) / t.w)), o = Math.max(0, Math.floor(e.y / t.h)), s = Math.min(i.rows - 1, Math.ceil((e.y + e.h) / t.h));
		for (let e = o; e <= s; e += 1) for (let t = n; t <= a; t += 1) {
			let n = e * i.cols + t, a = r.tone[n] ?? 0;
			(r.glyph[n] ?? 0) !== 0 && a > 0 && a < 3 && x(i.x(t), i.y(e)) > .5 && (r.tone[n] = a + 1);
		}
	}
	for (let e = 0; e < i.rows; e += 1) for (let t = 0; t < i.cols; t += 1) {
		let n = i.x(t), r = i.y(e);
		if (Be(n, r, c) || Be(n, r, s) || Q(n, r, d)) continue;
		let a = x(n, r);
		a > .08 && Z(t, e, 90) < .014 * a && i.set(t, e, Z(t, e, 91) < .5 ? $.dot : $.comma, a > .45 ? 3 : 2);
	}
}
var Ge = [
	"#2b3944",
	"#587386",
	"#c6dae6",
	"#a9ddff"
], Ke = 14, qe = 24, Je = .2, Ye = c[0]?.pos ?? 1;
function Xe(e) {
	let t = (Math.max(0, e) / 26 + .02) % 2;
	return h(v(t < 1 ? t : 2 - t));
}
function Ze(e) {
	return h(v(e));
}
var Qe = [
	0,
	2,
	4,
	1,
	3
], $e = 15, et = .85;
function tt(e) {
	let t = Math.min(1, Math.max(0, e));
	if (t >= et) return Ye;
	let n = Math.floor(t / et * $e);
	return ((c[Qe[n % Qe.length] ?? 0] ?? c[0])?.pos ?? Ye) + (n % 3 - 1) * .12;
}
function nt(e, t, n) {
	let r = Math.max(t / e.w, n / e.h) * 1.04;
	return {
		dx: t / 2 - (e.x + e.w / 2),
		dy: n / 2 - (e.y + e.h / 2),
		z: r,
		stops: [
			r ** .22,
			r ** .5,
			r ** .78
		]
	};
}
function rt(e, t, n) {
	if (t === "dive" || t === "leaving") return 1;
	let r = t === "surge" ? .9 : .64, i = .86 + .14 * Math.sin(n * 1.3) * Math.sin(n * .37 + 1);
	return Math.min(r, e) * i;
}
function it(e, t) {
	let { channel: n, strength: r } = p(e);
	return r < .45 ? "" : `CH ${String(n.n).padStart(2, "0")} · ${n.title[t]}`;
}
function at(e, t, n) {
	let r = e.getContext("2d");
	if (!r) return null;
	let i = Math.min(2, window.devicePixelRatio || 1), a = {
		w: Math.max(1, Math.round(Oe(X, 5) * i)),
		h: Math.max(1, Math.round(6 * i))
	}, o = Math.max(8, Math.floor(t * i / a.w)), s = Math.max(4, Math.floor(n * i / a.h));
	e.width = o * a.w, e.height = s * a.h;
	let c = De(r, {
		family: X,
		size: 5,
		dpr: i,
		cell: a,
		colors: Ge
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
		cells: z(l),
		scratch: B(l)
	};
}
function ot(e, t, n) {
	let r = e.getContext("2d");
	if (!r) return null;
	let i = Math.min(2, window.devicePixelRatio || 1), a = t < 640, o = a ? 6 : 7, s = {
		w: Math.max(1, Math.round(Oe(X, o) * i)),
		h: Math.max(1, Math.round(o * 1.2 * i))
	}, c = Math.max(8, Math.floor(t * i / s.w)), l = Math.max(4, Math.floor(n * i / s.h));
	e.width = c * s.w, e.height = l * s.h;
	let u = getComputedStyle(document.documentElement), d = (e, t) => u.getPropertyValue(e).trim() || t, f = De(r, {
		family: X,
		size: o,
		dpr: i,
		cell: s,
		colors: [
			d("--tone-0", "#383c3f"),
			d("--tone-1", "#6c7175"),
			d("--tone-2", "#d9d7cf"),
			d("--tone-3", "#ffb02e")
		]
	});
	if (!f) return null;
	let p = {
		cols: c,
		rows: l,
		aspect: s.h / s.w,
		res: (a ? 12 : 14) / o
	};
	return {
		canvas: e,
		painter: f,
		grid: p,
		cells: z(p),
		css: {
			w: t / c,
			h: n / l
		}
	};
}
function st(e) {
	let t = b("[data-intro]"), n = b("[data-intro-room]"), r = b("[data-intro-static]"), i = b("[data-intro-enter]"), a = b("[data-intro-ch]"), o = document.documentElement;
	if (!t || !n || !r || !i) return o.classList.remove("intro-on"), null;
	let s = "idle", c = performance.now(), l = c, u = null, d = null, f = null, m = null, h = 0, g = "", _ = !1, v = 0, y = !1, x = null, C = [], w = Array.from(document.body.children).filter((e) => e instanceof HTMLElement && e !== t && !e.hasAttribute("inert"));
	for (let e of w) e.setAttribute("inert", "");
	function T() {
		return document.documentElement.lang === "it" ? "it" : "en";
	}
	function E() {
		let e = performance.now();
		return s === "surge" ? tt((e - c) / 560) : s === "dive" || s === "leaving" ? Ye : m === null ? Xe((e - l) / 1e3) : m;
	}
	function D() {
		if (!d) return;
		h += 1;
		let e = E(), t = p(e);
		if (_e({
			grid: d.grid,
			f: e,
			channel: t.channel.id,
			delta: t.delta,
			strength: rt(t.strength, s, h),
			title: null,
			tick: h
		}, d.cells, d.scratch), d.painter.draw(d.cells, d.grid), a) {
			let t = s === "idle" && m !== null ? it(e, T()) : "";
			t !== g && (g = t, a.textContent = t);
		}
	}
	function O(e, n) {
		let r = t?.style;
		if (!r) return;
		let i = (e, t) => r.setProperty(e, `${Math.round(t * 100) / 100}px`), { hole: a, body: o } = e;
		i("--hole-x", a.x), i("--hole-y", a.y), i("--hole-w", a.w), i("--hole-h", a.h), i("--hole-r", a.r), i("--hx", a.x + a.w / 2), i("--hy", a.y + a.h / 2), i("--tv-x", o.x + o.w / 2), i("--tv-w", o.w), i("--dx", n.dx), i("--dy", n.dy), r.setProperty("--z", String(Math.round(n.z * 1e3) / 1e3)), n.stops.forEach((e, t) => {
			r.setProperty(`--z${t + 1}`, String(Math.round(e * 1e3) / 1e3));
		});
	}
	function k() {
		let e = window.innerWidth, t = window.innerHeight;
		return f = ze(e, t), u = ot(n, e, t), d = at(r, f.hole.w, f.hole.h), !u || !d ? !1 : (We(u.grid, u.css, f, u.cells), u.painter.draw(u.cells, u.grid), O(f, nt(f.hole, e, t)), D(), !0);
	}
	function A() {
		_ || s !== "idle" || (_ = !0, requestAnimationFrame(() => {
			_ = !1, s === "idle" && D();
		}));
	}
	function j() {
		if (s !== "gone") {
			s = "gone", window.clearTimeout(v), x?.stop();
			for (let e of C) e();
			o.classList.remove("intro-on", "intro-ready"), t?.remove();
			for (let e of w) e.removeAttribute("inert");
			u = null, d = null, e.onEnter(y);
		}
	}
	function M(e, n, r, i) {
		s = e, c = performance.now(), t?.classList.add(n), v = window.setTimeout(i, r);
	}
	function N(t) {
		s === "idle" && (y = t.detail === 0, e.reduceMotion ? j() : (m = null, M("surge", "intro--surge", 560, () => {
			M("dive", "intro--dive", 810, () => {
				M("leaving", "intro--leaving", 480, j);
			});
		})));
	}
	function P(e) {
		if (!f || s !== "idle") return;
		let t = e;
		t.pointerType !== "touch" && (m = Ze((t.clientX - f.hole.x) / f.hole.w), A());
	}
	if (!k()) return s = "idle", j(), null;
	C.push(S(i, "click", N)), C.push(S(i, "pointermove", P)), C.push(S(i, "pointerenter", P)), C.push(S(i, "pointerleave", () => {
		s === "idle" && (m = null, A());
	}));
	let F = !1;
	C.push(S(window, "resize", () => {
		F || s !== "idle" || (F = !0, requestAnimationFrame(() => {
			F = !1, s === "idle" && k();
		}));
	}));
	let I = document.fonts;
	return I?.load && Promise.all([I.load("400 14px \"Space Mono\""), I.load("700 14px \"Space Mono\"")]).catch(() => void 0).then(() => {
		s === "idle" && k();
	}), e.reduceMotion || (x = Le({
		run: D,
		fps: () => s === "surge" ? qe : Ke,
		duty: Je,
		paused: () => s === "gone"
	}), x.start()), o.classList.add("intro-ready"), { active: () => s !== "gone" };
}
//#endregion
//#region src/lib/decode.ts
var ct = "#%&@$?/<>[]{}|~!+=*";
function lt(e, t, n = Math.random) {
	let r = [...e], i = Math.floor(r.length * Math.min(1, Math.max(0, t)));
	return r.map((e, t) => t < i || e === " " ? e : ct[Math.floor(n() * 19)] ?? e).join("");
}
function ut(e, t, n = {}) {
	let r = n.duration ?? 320;
	if (n.reduceMotion || r <= 0 || typeof requestAnimationFrame != "function") return e.textContent = t, () => {};
	let i = 0, a = !1, o = performance.now(), s = (n) => {
		if (a) return;
		let c = (n - o) / r;
		c >= 1 ? e.textContent = t : (e.textContent = lt(t, c), i = requestAnimationFrame(s));
	};
	return e.textContent = lt(t, 0), i = requestAnimationFrame(s), () => {
		a = !0, cancelAnimationFrame(i), e.textContent = t;
	};
}
//#endregion
//#region src/lib/sig.ts
var dt = " .,:;-=+*#%@";
function ft(e) {
	let t = 2166136261;
	for (let n = 0; n < e.length; n += 1) t ^= e.charCodeAt(n), t = Math.imul(t, 16777619);
	return t >>> 0;
}
function pt(e) {
	return ft(e).toString(16).padStart(8, "0");
}
function mt(e, t, n) {
	let r = Math.imul(e ^ Math.imul(t + 1, 2654435761), 2246822507) ^ Math.imul(n + 1, 3266489909);
	return r = Math.imul(r ^ r >>> 15, 739982445), r ^= r >>> 13, (r >>> 0) / 4294967296;
}
function ht(e, t, n) {
	let r = ft(e), i = Math.ceil(t / 2), a = [];
	for (let e = 0; e < n; e += 1) {
		let n = "";
		for (let a = 0; a < t; a += 1) {
			let o = a < i ? a : t - 1 - a, s = 1 - Math.abs(o - (t - 1) / 2) / (t / 2 + 1), c = mt(r, o, e) * (.55 + s * .7);
			n += dt[Math.min(11, Math.floor(c * c * 12 * 1.35))] ?? " ";
		}
		a.push(n);
	}
	return a;
}
//#endregion
//#region src/lib/panels.ts
function gt(e) {
	return e === "index" || l(e);
}
function _t(e) {
	let t = e.replace(/^#/, "");
	return gt(t) ? t : null;
}
function vt() {
	return document.documentElement.lang === "it" ? "it" : "en";
}
function yt(e) {
	return (b(".panel-body", e)?.textContent ?? "").replace(/\s+/g, " ").trim();
}
function bt(e) {
	let t = b("[data-crc]", e);
	t && (t.textContent = `crc ${pt(yt(e))}`);
}
function xt(e) {
	let t = x("[data-pkt]", e), n = x("[data-packet]", e);
	for (let t of x("[data-sig]", e)) t.textContent = ht(t.dataset.sig ?? "", 17, 7).join("\n");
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
function St(e) {
	let t = /* @__PURE__ */ new Map();
	for (let e of x("dialog[data-panel]")) {
		let n = e.dataset.panel ?? "";
		gt(n) && t.set(n, e);
	}
	let n = b("[data-packets]"), r = n ? xt(n) : null, i = null, a = null, o = /* @__PURE__ */ new Set();
	function s(e) {
		let t = `${location.pathname}${location.search}`;
		try {
			history.replaceState(history.state, "", e ? `${t}#${e}` : t);
		} catch {}
	}
	function c(t) {
		a?.(), a = null;
		let n = b("[data-decode]", t);
		n && (a = ut(n, n.getAttribute(`data-${vt()}`) ?? n.textContent ?? "", { reduceMotion: e.reduceMotion }));
	}
	function u(e) {
		let n = t.get(e);
		n && (a?.(), a = null, n.open && (o.add(e), n.close()), i === e && (i = null));
	}
	function d(n, a) {
		let o = t.get(n);
		o && (i && i !== n && u(i), o.open || (typeof o.showModal == "function" ? o.showModal() : o.setAttribute("open", "")), i = n, s(n), n === "projects" && r?.select(a), b(".panel-body", o)?.scrollTo?.({ top: 0 }), bt(o), c(o), e.onOpened(n));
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
		let t = _t(location.hash);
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
			e && (bt(e), c(e));
		},
		syncFromHash: p
	};
}
//#endregion
//#region src/lib/glyphs.ts
var Ct = {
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
function wt(e, t = 1, n = 1) {
	let r = [...e.toUpperCase()], i = Math.max(0, r.length * 6 - 1) * t, a = 5 * n, o = new Uint8Array(i * a);
	return r.forEach((e, r) => {
		let a = Ct[e];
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
function Tt(e, t, n, r = 2, i = 16) {
	let a = [...e].length;
	if (a === 0) return null;
	let o = a * 6 - 1, s = t < 140 ? .9 : .72;
	for (let a = Math.max(1, Math.floor(i)); a >= 1; --a) {
		if (5 * a > n * .5) continue;
		let i = Math.max(1, Math.round(a * r)), c = Math.max(1, Math.floor(a * r * .7));
		for (let n = i; n >= c; --n) if (o * n <= t * s) return wt(e, n, a);
	}
	return null;
}
function Et(e, t) {
	let n = Math.imul(e | 0, 668265261) ^ Math.imul(t | 0, 374761393);
	return n = Math.imul(n ^ n >>> 15, 2246822507), n = Math.imul(n ^ n >>> 13, 3266489909), n ^= n >>> 16, (n >>> 0) / 4294967296;
}
function Dt(r) {
	let i = [];
	for (let a = 0; a < r; a += 1) {
		let o = e.min + (a + .5) / r * t, s = 0, l = 0;
		for (let e of c) {
			let t = o - e.pos;
			s = Math.max(s, Math.exp(-((t / n) ** 2))), l = Math.max(l, .5 * Math.exp(-((t / (n * 1.8)) ** 2)));
		}
		let u = .06 + .26 * Et(a, 3) + (Et(a, 8) > .94 ? .3 : 0), d = s >= .8 ? 1 : Math.max(u, l, Math.min(.66, s));
		i.push({
			level: d,
			peak: s
		});
	}
	return i;
}
function Ot(e) {
	let t = Dt(e), n = [];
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
var kt = class {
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
}, At = 120, jt = 130, Mt = 2.5, Nt = 700, Pt = 450, Ft = 9, It = .1, Lt = {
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
}, Rt = {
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
function zt() {
	return document.documentElement.lang === "it" ? "it" : "en";
}
function Bt(e) {
	return String(e).padStart(2, "0");
}
function Vt() {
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
function Ht(n) {
	let r = Vt();
	if (!r) return null;
	let { stage: i, canvas: l, dial: d, track: p, spectrum: m, scale: h, needle: g } = r, y = b("[data-pos]"), C = b("[data-meter]"), w = b("[data-channel]"), T = b("[data-state]"), E = b("[data-open]"), D = b("[data-hint]"), O = b("[data-announce]"), k = x("[data-preset]"), A = new kt(n.start), j = window.matchMedia("(pointer: coarse)").matches, M = l.getContext("2d"), N = null, P = null, F = null, I = null, L = "", R = null, V = !0, H = !1, U = !1, W = "", ee = null, te = "mouse", ne = 0;
	for (let t of c) {
		let n = document.createElement("span");
		n.textContent = `CH ${Bt(t.n)}`, n.style.left = `calc(var(--ppm) * ${t.pos - e.min} * 1px)`, h.append(n);
	}
	function re() {
		let e = i.getBoundingClientRect(), n = Math.max(1, Math.floor(e.width)), r = Math.max(1, Math.floor(e.height)), { fontSize: a, cell: o, cols: s, rows: c, dpr: u, res: f } = Ae(n, r, window.devicePixelRatio, (e) => Oe(X, e));
		l.width = s * o.w, l.height = c * o.h;
		let h = l.width / u, g = l.height / u;
		l.style.width = `${h}px`, l.style.height = `${g}px`, l.style.left = `${Math.max(0, Math.floor((n - h) / 2))}px`, l.style.top = `${Math.max(0, Math.floor((r - g) / 2))}px`;
		let _ = {
			cols: s,
			rows: c,
			aspect: o.h / o.w,
			res: f
		};
		F = z(_), I = B(_);
		let v = getComputedStyle(document.documentElement), y = (e, t) => v.getPropertyValue(e).trim() || t;
		P = M ? De(M, {
			family: X,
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
		let b = Math.max(1, d.clientWidth), x = b / t < At, S = x ? jt : b / t;
		p.style.setProperty("--ppm", String(S)), p.style.width = `${t * S}px`;
		let C = Oe(X, Number.parseFloat(getComputedStyle(m).fontSize) || 11), w = Math.max(10, Math.round(t * S / C));
		m.style.letterSpacing = `${t * S / w - C}px`, m.textContent = Ot(w).join("\n"), N = {
			grid: _,
			cell: o,
			ppm: S,
			dialWidth: b,
			sliding: x
		};
	}
	function G(e, t) {
		e && e.textContent !== t && (e.textContent = t);
	}
	function ie(e, t) {
		if (!M || !P || !F || !I || !N) return;
		let { grid: n } = N, r = zt(), i = e.reading.channel, a = `${i.id}|${r}|${n.cols}x${n.rows}`;
		a !== L && (L = a, R = Tt(i.title[r], n.cols, n.rows, n.aspect, Math.round(Mt * n.res)));
		let o = {
			grid: n,
			f: e.f,
			channel: i.id,
			delta: e.reading.delta,
			strength: e.reading.strength,
			title: R,
			tick: ne
		};
		if (!t) _e(o, F, I), P.draw(F, n);
		else for (let e of t) _e({
			...o,
			rows: [e.from, e.to]
		}, F, I), P.drawRows(F, n, e.from, e.to);
	}
	function ae(t) {
		if (!N) return;
		let n = zt(), r = Rt[n], { f: i, reading: a, tuned: o, locked: s } = t, c = a.channel, l = Lt[c.id][n];
		G(y, f(i));
		let u = Math.round(a.strength * 10);
		G(C, `[${"#".repeat(u)}${"-".repeat(10 - u)}]`);
		let m = o ? `${Bt(c.n)} ${l}` : a.strength >= .12 ? r.weak : r.none;
		G(w, m), w && (w.dataset.state = o ? "found" : "none"), G(T, s ? r.locked : r.tuning), T && (T.dataset.state = s ? "locked" : "free"), E && (E.hidden = !o, G(E, r.open)), d.setAttribute("aria-valuenow", i.toFixed(2)), d.setAttribute("aria-valuetext", r.value(f(i), o ? `${l}` : r.none));
		let { ppm: h, dialWidth: _, sliding: v } = N, b = (i - e.min) * h;
		g.style.transform = `translateX(${Math.round(v ? _ / 2 : b)}px)`, p.style.transform = v ? `translateX(${Math.round(_ / 2 - b)}px)` : "translateX(0)";
		for (let e of k) o && e.dataset.preset === c.id ? e.setAttribute("aria-current", "true") : e.removeAttribute("aria-current");
		let x = `${n}|${U}`;
		x !== W && (W = x, G(D, U ? j ? r.keysTouch : r.keysMouse : j ? r.hintTouch : r.hintMouse));
		let S = o ? c.id : null;
		S !== ee && (ee = S, G(O, S ? r.found(Bt(c.n), l) : r.lost));
	}
	function oe() {
		H = !1, V &&= (re(), !1);
		let e = A.view;
		ie(e), ae(e);
	}
	function se() {
		H || (H = !0, requestAnimationFrame(oe));
	}
	function ce() {
		H || V || !N || (ne += 1, ie(A.view, Ne(N.grid.rows, ne)));
	}
	function K() {
		U || (U = !0, se());
	}
	A.subscribe(() => se());
	let q = () => n.isBlocked();
	function le(e) {
		let t = d.getBoundingClientRect();
		return v((e - t.left) / Math.max(1, t.width));
	}
	function ue(e) {
		return e instanceof Node && (i.contains(e) || d.contains(e));
	}
	function J(e) {
		let t = u(e);
		t && (K(), n.reduceMotion ? (A.tuneTo(t.pos), n.onOpen(e)) : A.sweepTo(t.pos, Nt, () => n.onOpen(e)));
	}
	function de(e) {
		let t = _(A.view.f, e);
		t && (K(), A.sweepTo(t.pos, n.reduceMotion ? 0 : Pt));
	}
	function fe() {
		let e = A.view;
		e.tuned && n.onOpen(e.reading.channel.id);
	}
	S(document, "pointermove", (e) => {
		let t = e;
		te = t.pointerType, !q() && t.pointerType === "mouse" && ue(t.target) && (K(), A.set(le(t.clientX)));
	});
	let pe = (e) => {
		if (q() || te !== "mouse") return;
		let t = e;
		K(), A.view.locked ? (A.setLocked(!1), A.set(le(t.clientX))) : (A.setLocked(!0), fe());
	};
	S(i, "click", pe), S(d, "click", pe);
	let Y = null, me = (e) => {
		let t = e;
		te = t.pointerType, !(q() || t.pointerType === "mouse") && (Y = {
			x: t.clientX,
			moved: 0,
			at: performance.now()
		}, t.currentTarget?.setPointerCapture?.(t.pointerId));
	}, he = (e) => {
		let t = e;
		if (!Y || q() || t.pointerType === "mouse" || !N) return;
		let n = t.clientX - Y.x;
		Y.x = t.clientX, Y.moved += Math.abs(n), n !== 0 && (K(), A.nudge((N.sliding ? -1 : 1) * n / N.ppm));
	}, ge = () => {
		let e = Y;
		Y = null, e && !q() && e.moved < 10 && performance.now() - e.at < 500 && fe();
	};
	for (let e of [i, d]) S(e, "pointerdown", me), S(e, "pointermove", he), S(e, "pointerup", ge), S(e, "pointercancel", () => {
		Y = null;
	});
	let ve = (e) => {
		if (q()) return;
		let t = e;
		t.preventDefault();
		let n = t.deltaMode === 1 ? 16 : t.deltaMode === 2 ? 400 : 1, r = (Math.abs(t.deltaY) >= Math.abs(t.deltaX) ? t.deltaY : t.deltaX) * n;
		K(), A.step(r * s * (t.shiftKey ? 5 : 1));
	};
	S(i, "wheel", ve, { passive: !1 }), S(d, "wheel", ve, { passive: !1 }), S(document, "keydown", (t) => {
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
				r.preventDefault(), de(r.key === "ArrowUp" ? -1 : 1);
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
				e && J(e.id);
			}
		}
	});
	for (let e of k) S(e, "click", () => {
		let t = e.dataset.preset;
		t && u(t) && J(t);
	});
	E && S(E, "click", fe);
	let ye = () => {
		V = !0, se();
	};
	if (typeof ResizeObserver == "function") {
		let e = new ResizeObserver(ye);
		e.observe(i), e.observe(d);
	}
	S(window, "resize", ye);
	let be = document.fonts;
	if (be?.load) {
		let e = Promise.all([be.load("400 14px \"Space Mono\""), be.load("700 14px \"Space Mono\"")]).catch(() => void 0), t = new Promise((e) => window.setTimeout(e, 1200));
		Promise.race([e, t]).then(ye);
	} else ye();
	return (n.reduceMotion || !M ? null : Le({
		run: ce,
		fps: Ft,
		duty: It,
		paused: () => n.isBlocked()
	}))?.start(), {
		tuner: A,
		sweepAndOpen: J,
		refresh: () => {
			L = "", W = "", ee = null, se();
		},
		focus: () => d.focus({ preventScroll: !0 })
	};
}
//#endregion
//#region src/main.ts
function Ut() {
	P(), T();
	let e = window.matchMedia("(prefers-reduced-motion: reduce)").matches, t = _t(window.location.hash), n = (t && l(t) ? u(t) : void 0)?.pos ?? .62, r = null, i = null, a = null;
	i = Ht({
		start: n,
		reduceMotion: e,
		isBlocked: () => r?.current() != null || a?.active() === !0,
		onOpen: (e) => r?.open(e),
		onIndex: () => r?.open("index")
	}), r = St({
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
	}), r.syncFromHash(), window.location.hash === "#room" && window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`), document.documentElement.classList.contains("intro-on") && (a = st({
		reduceMotion: e,
		onEnter: (e) => {
			e && i?.focus();
		}
	}));
}
document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", Ut, { once: !0 }) : Ut();
//#endregion
