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
function ee() {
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
//#region src/lib/decode.ts
var P = "#%&@$?/<>[]{}|~!+=*";
function F(e, t, n = Math.random) {
	let r = [...e], i = Math.floor(r.length * Math.min(1, Math.max(0, t)));
	return r.map((e, t) => t < i || e === " " ? e : P[Math.floor(n() * 19)] ?? e).join("");
}
function te(e, t, n = {}) {
	let r = n.duration ?? 320;
	if (n.reduceMotion || r <= 0 || typeof requestAnimationFrame != "function") return e.textContent = t, () => {};
	let i = 0, a = !1, o = performance.now(), s = (n) => {
		if (a) return;
		let c = (n - o) / r;
		c >= 1 ? e.textContent = t : (e.textContent = F(t, c), i = requestAnimationFrame(s));
	};
	return e.textContent = F(t, 0), i = requestAnimationFrame(s), () => {
		a = !0, cancelAnimationFrame(i), e.textContent = t;
	};
}
//#endregion
//#region src/lib/sig.ts
var ne = " .,:;-=+*#%@";
function re(e) {
	let t = 2166136261;
	for (let n = 0; n < e.length; n += 1) t ^= e.charCodeAt(n), t = Math.imul(t, 16777619);
	return t >>> 0;
}
function ie(e) {
	return re(e).toString(16).padStart(8, "0");
}
function I(e, t, n) {
	let r = Math.imul(e ^ Math.imul(t + 1, 2654435761), 2246822507) ^ Math.imul(n + 1, 3266489909);
	return r = Math.imul(r ^ r >>> 15, 739982445), r ^= r >>> 13, (r >>> 0) / 4294967296;
}
function L(e, t, n) {
	let r = re(e), i = Math.ceil(t / 2), a = [];
	for (let e = 0; e < n; e += 1) {
		let n = "";
		for (let a = 0; a < t; a += 1) {
			let o = a < i ? a : t - 1 - a, s = 1 - Math.abs(o - (t - 1) / 2) / (t / 2 + 1), c = I(r, o, e) * (.55 + s * .7);
			n += ne[Math.min(11, Math.floor(c * c * 12 * 1.35))] ?? " ";
		}
		a.push(n);
	}
	return a;
}
//#endregion
//#region src/lib/panels.ts
function R(e) {
	return e === "index" || l(e);
}
function z(e) {
	let t = e.replace(/^#/, "");
	return R(t) ? t : null;
}
function ae() {
	return document.documentElement.lang === "it" ? "it" : "en";
}
function B(e) {
	return (b(".panel-body", e)?.textContent ?? "").replace(/\s+/g, " ").trim();
}
function oe(e) {
	let t = b("[data-crc]", e);
	t && (t.textContent = `crc ${ie(B(e))}`);
}
function se(e) {
	let t = x("[data-pkt]", e), n = x("[data-packet]", e);
	for (let t of x("[data-sig]", e)) t.textContent = L(t.dataset.sig ?? "", 17, 7).join("\n");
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
function ce(e) {
	let t = /* @__PURE__ */ new Map();
	for (let e of x("dialog[data-panel]")) {
		let n = e.dataset.panel ?? "";
		R(n) && t.set(n, e);
	}
	let n = b("[data-packets]"), r = n ? se(n) : null, i = null, a = null, o = /* @__PURE__ */ new Set();
	function s(e) {
		let t = `${location.pathname}${location.search}`;
		try {
			history.replaceState(history.state, "", e ? `${t}#${e}` : t);
		} catch {}
	}
	function c(t) {
		a?.(), a = null;
		let n = b("[data-decode]", t);
		n && (a = te(n, n.getAttribute(`data-${ae()}`) ?? n.textContent ?? "", { reduceMotion: e.reduceMotion }));
	}
	function u(e) {
		let n = t.get(e);
		n && (a?.(), a = null, n.open && (o.add(e), n.close()), i === e && (i = null));
	}
	function d(n, a) {
		let o = t.get(n);
		o && (i && i !== n && u(i), o.open || (typeof o.showModal == "function" ? o.showModal() : o.setAttribute("open", "")), i = n, s(n), n === "projects" && r?.select(a), b(".panel-body", o)?.scrollTo?.({ top: 0 }), oe(o), c(o), e.onOpened(n));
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
		let t = z(location.hash);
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
			e && (oe(e), c(e));
		},
		syncFromHash: p
	};
}
//#endregion
//#region src/lib/field.ts
var V = " .,:;-=+*#%@|()^<>[]{}/\\_?$&~!01", H = new Map([...V].map((e, t) => [e, t]));
function U(e) {
	return H.get(e) ?? 0;
}
var W = [..."#%&@$?/\\<>[]{}|~!"].map(U);
function le(e) {
	let t = e.cols * e.rows;
	return {
		glyph: new Uint8Array(t),
		tone: new Uint8Array(t)
	};
}
function ue(e) {
	let t = e.cols * e.rows, n = Math.max(1, e.res);
	return {
		b: new Float32Array(t),
		g: new Int8Array(t),
		streak: _e(e, me / n, Z / n),
		burst: _e(e, he / n, ge / n),
		rowHum: new Float32Array(e.rows)
	};
}
function G(e, t, n) {
	let r = Math.imul(e | 0, 668265261) ^ Math.imul(t | 0, 374761393) ^ Math.imul(n | 0, 2246822507);
	return r = Math.imul(r ^ r >>> 15, 739982445), r = Math.imul(r ^ r >>> 12, 695872825), r ^= r >>> 15, (r >>> 0) / 4294967296;
}
function K(e) {
	return e * e * (3 - 2 * e);
}
function q(e, t, n) {
	return e + (t - e) * n;
}
function J(e, t, n) {
	let r = Math.floor(e), i = Math.floor(t), a = Math.floor(n), o = K(e - r), s = K(t - i), c = K(n - a), l = q(G(r, i, a), G(r + 1, i, a), o), u = q(G(r, i + 1, a), G(r + 1, i + 1, a), o), d = q(G(r, i, a + 1), G(r + 1, i, a + 1), o), f = q(G(r, i + 1, a + 1), G(r + 1, i + 1, a + 1), o);
	return q(q(l, u, s), q(d, f, s), c);
}
function Y(e) {
	return e < 0 ? 0 : e > 1 ? 1 : e;
}
function X(e, t, n) {
	return K(Y((n - e) / (t - e)));
}
function de(e) {
	return Math.min(11, Math.max(0, Math.floor(e * 12)));
}
function fe(e, t) {
	return e > 1.5 ? 3 : Math.min(2, (e < .3 ? 0 : e < .62 ? 1 : 2) + t);
}
var pe = .08, me = .028, Z = 1.15, he = .8, ge = .035;
function _e(e, t, n) {
	let r = Math.floor((e.cols - 1) * t) + 3, i = Math.floor((e.rows - 1) * n) + 3, a = new Int32Array(e.cols), o = new Float32Array(e.cols), s = new Int32Array(e.rows), c = new Float32Array(e.rows);
	for (let n = 0; n < e.cols; n += 1) {
		let e = n * t;
		a[n] = Math.floor(e), o[n] = K(e - Math.floor(e));
	}
	for (let t = 0; t < e.rows; t += 1) {
		let e = t * n;
		s[t] = Math.floor(e), c[t] = K(e - Math.floor(e));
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
function ve(e, t, n) {
	let r = Math.floor(t), i = K(t - r);
	for (let t = 0; t < e.h; t += 1) for (let a = 0; a < e.w; a += 1) e.v[t * e.w + a] = q(G(a, t + n, r), G(a, t + n, r + 1), i);
}
function ye(e, t, n) {
	let r = e.x0[t] ?? 0, i = (e.y0[n] ?? 0) * e.w, a = e.fx[t] ?? 0, o = e.fy[n] ?? 0, s = e.v, c = (s[i + r] ?? 0) + ((s[i + r + 1] ?? 0) - (s[i + r] ?? 0)) * a, l = i + e.w + r;
	return c + ((s[l] ?? 0) + ((s[l + 1] ?? 0) - (s[l] ?? 0)) * a - c) * o;
}
function be(e, t, n, r) {
	let i = G(t, n, r) ** 4, a = Math.max(0, ye(e.streak, t, n) - .42) * 1.5, o = Math.max(0, ye(e.burst, t, n) - .6) * 1.8;
	return i * .7 + a * .85 + o * .7 + (e.rowHum[n] ?? 0);
}
function xe(e, t) {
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
function Q(e, t, n, r, i, a = -1) {
	let o = Math.round(n), s = Math.round(r);
	if (o < 0 || s < 0 || o >= t.cols || s >= t.rows) return;
	let c = s * t.cols + o;
	i >= (e.b[c] ?? 0) && (e.b[c] = i, e.g[c] = a);
}
function Se(e, t) {
	for (let n = 0; n < t.rows; n += 1) for (let r = 0; r < t.cols; r += 1) {
		let i = (r - t.cx) / t.hx, a = (n - t.cy) / t.hy, o = Math.hypot(i, a * 1.06);
		if (o > 1.05) continue;
		let s = Math.atan2(a, i), c = o * 11 + Math.min(o, .7) * 1.15 * Math.sin(2 * s + o * 3.2) + .25 * Math.sin(5 * s - o * 4) * o, l = (.5 + .5 * Math.cos(c * Math.PI * 2)) ** 3, u = Y((1.02 - o) / .14), d = o < .045 ? 1 : l * u;
		if (d > .04) {
			let i = n * t.cols + r;
			e.b[i] = d, e.g[i] = -1;
		}
	}
}
function Ce(e, t) {
	let n = t.unit, r = 13 * n, i = 4 * n;
	for (let a = 0; a < t.rows; a += 1) {
		let o = Math.floor(a / (i + 1)), s = a - o * (i + 1);
		if (s === i) continue;
		let c = (o & 1) == 1 ? Math.floor((r + 1) / 2) : 0;
		for (let l = 0; l < t.cols; l += 1) {
			let u = l + c, d = Math.floor(u / (r + 1)), f = u - d * (r + 1);
			if (f === r) continue;
			let p = a * t.cols + l, m = G(d, o, 9) > .92, h = f === 0 || f === r - 1, g = s === 0 || s === i - 1;
			h && g ? (e.b[p] = .9, e.g[p] = U("+")) : g ? (e.b[p] = .8, e.g[p] = U("-")) : h ? (e.b[p] = .8, e.g[p] = U("|")) : s <= n ? f <= (2 + Math.floor(G(d, o, 1) * 7)) * n && (e.b[p] = m ? .95 : .66, e.g[p] = U("=")) : G(d * 31 + f, o * 17 + s, 5) < (m ? .7 : .34) && (e.b[p] = .18 + G(d * 7 + f, o * 3 + s, 6) * (m ? .7 : .3));
		}
	}
}
function we(e, t) {
	let n = 1.34 * t.hx, r = .9 * t.hy, i = Math.round(t.cx - n), a = Math.round(t.cx + n), o = Math.round(t.cy - r), s = Math.round(t.cy + r), c = .3 * t.hx, l = .3 * t.hy, u = /* @__PURE__ */ new Set(), d = /* @__PURE__ */ new Set();
	for (let e = -4; e <= 4; e += 1) u.add(Math.round(t.cx + e * c));
	for (let e = -3; e <= 3; e += 1) d.add(Math.round(t.cy + e * l));
	for (let n = o; n <= s; n += 1) for (let r = i; r <= a; r += 1) {
		let c = r === i || r === a, l = n === o || n === s;
		c && l ? Q(e, t, r, n, .7, U("+")) : l ? Q(e, t, r, n, .55, U("-")) : c ? Q(e, t, r, n, .55, U("|")) : u.has(r) && d.has(n) ? Q(e, t, r, n, .4, U("+")) : (u.has(r) || d.has(n)) && Q(e, t, r, n, .2, U("."));
	}
	let f = t.delta * 5, p = /* @__PURE__ */ new Map(), m = 1600 * t.unit;
	for (let e = 0; e < m; e += 1) {
		let n = e / m * Math.PI * 2, r = 1.18 * Math.sin(3 * n + f), i = .8 * Math.sin(2 * n), a = Math.round(t.cx + r * t.hx), o = Math.round(t.cy + i * t.hy) * t.cols + a;
		p.set(o, (p.get(o) ?? 0) + 1);
	}
	for (let [n, r] of p) {
		let i = n % t.cols, a = Math.floor(n / t.cols);
		e.b[n] = 0, e.g[n] = -1, Q(e, t, i, a, Math.min(1, .45 + r * .12));
	}
}
function Te(e, t) {
	let n = Math.round(t.cx - .64 * t.hx), r = Math.round(t.cx + .64 * t.hx), i = Math.round(t.cy - .94 * t.hy), a = Math.round(t.cy + .94 * t.hy), o = 3 * t.unit;
	for (let n = i + 1; n <= a + 1; n += 1) Q(e, t, r + o, n, .3, U("|"));
	for (let i = n + o; i <= r + o; i += 1) Q(e, t, i, a + 1, .3, U("-"));
	for (let o = n; o <= r; o += 1) Q(e, t, o, i, .62, U("-")), Q(e, t, o, a, .62, U("-"));
	for (let o = i; o <= a; o += 1) Q(e, t, n, o, .62, U("|")), Q(e, t, r, o, .62, U("|"));
	for (let [o, s] of [
		[n, i],
		[r, i],
		[n, a],
		[r, a]
	]) Q(e, t, o, s, .8, U("+"));
	let s = n + 3 * t.unit, c = r - 3 * t.unit, l = 0, u = t.unit;
	for (let n = i + 2 * u; n < a - u; n += 2) {
		if (l === 0) {
			for (let r = 0; r < u; r += 1) for (let i = s; i < s + (c - s) * .58; i += 1) Q(e, t, i, n + r, .9, U("#"));
			n += u - 1, l += 1;
			continue;
		}
		if (l > 1 && G(l, 3, 21) < .16) {
			l += 1;
			continue;
		}
		let r = G(l + 1, 3, 21) < .16 ? s + (c - s) * (.25 + G(l, 4, 5) * .5) : c, i = s, a = 0;
		for (; i < r;) {
			let o = Math.min(r - i, (2 + Math.floor(G(l, a, 22) * 7)) * u), s = U(G(l, a, 23) < .5 ? "=" : "-");
			for (let r = 0; r < o; r += 1) Q(e, t, i + r, n, .52, s);
			i += o + u, a += 1;
		}
		l += 1;
	}
}
function Ee(e, t) {
	let n = t.cy + .12 * t.hy;
	for (let r = 0; r < t.rows; r += 1) for (let i = 0; i < t.cols; i += 1) {
		let a = (i - t.cx) / t.hx, o = (r - n) / t.hy, s = Math.hypot(a, o);
		if (s > 2.4) continue;
		let c = .5 + .5 * Math.cos((s / .17 - t.delta * 2.4) * Math.PI * 2);
		if (c < .88) continue;
		let l = Math.abs(Math.cos(Math.atan2(o, a))), u;
		u = l > .87 ? a > 0 ? ")" : "(" : l < .5 ? o > 0 ? "_" : "-" : a * o > 0 ? "\\" : "/";
		let d = r * t.cols + i;
		e.b[d] = c * Y(1.25 - s * .45), e.g[d] = U(u);
	}
	let r = Math.round(t.cx), i = Math.round(n) * t.cols + r;
	e.b[i] = 2, e.g[i] = U("@");
}
function De(e, t, n) {
	switch (t.b.fill(0), t.g.fill(-1), e) {
		case "identity":
			Se(t, n);
			break;
		case "projects":
			Ce(t, n);
			break;
		case "lab":
			we(t, n);
			break;
		case "archive":
			Te(t, n);
			break;
		case "contact": Ee(t, n);
	}
}
var Oe = 14;
function ke(e, t, n) {
	let { grid: r, f: i, strength: a, delta: o, title: s } = e, { cols: c, rows: l } = r, u = Math.floor(i * 40), d = i * 3.1, f = a >= .995, p = a > .02, m = X(.06, .9, a), h = xe(r, o);
	p && De(e.channel, n, h);
	let g = 1 / h.res, _ = h.unit;
	ve(n.streak, d, 0), ve(n.burst, d * 1.7 + 9, 1e3);
	for (let e = 0; e < l; e += 1) n.rowHum[e] = Math.max(0, Math.sin(e * .31 * g + d * 2.3) - .55) * .35;
	let v = s ? Math.floor((c - s.w) / 2) : 0, y = s ? Math.floor((l - s.h) / 2) : 0, b = X(.5, .97, a);
	for (let e = 0; e < l; e += 1) {
		let r = 0;
		if (p && !f) {
			let t = .6 + J(0, e * .25 * g, d) * .8;
			r = o * Oe * h.res * t;
			let n = Math.floor(e / _);
			G(n, u >> 1, 91) < .05 + .12 * (1 - a) && (r += (G(n, u >> 1, 92) - .5) * 40 * h.res * (1 - a));
		}
		let i = Math.round(r);
		for (let r = 0; r < c; r += 1) {
			let o = e * c + r;
			if (!(p && (f || G(r, e, 7) < m))) {
				let i = be(n, r, e, u);
				i < pe ? (t.glyph[o] = 0, t.tone[o] = 0) : (t.glyph[o] = de(i), t.tone[o] = fe(i, 0));
				continue;
			}
			let l = r - i, d = 0, h = -1;
			if (l >= 0 && l < c) {
				let t = e * c + l;
				d = n.b[t] ?? 0, h = n.g[t] ?? -1;
			}
			if (s && r >= v - 2 * _ && r < v + s.w + 2 * _ && e >= y - _ && e <= y + s.h + _ - 1 && (f || G(r, e, 11) < b)) {
				let n = r - v, i = e - y;
				n >= 0 && n < s.w && i >= 0 && i < s.h && s.on[i * s.w + n] === 1 ? (t.glyph[o] = U("#"), t.tone[o] = 2) : (t.glyph[o] = 0, t.tone[o] = 0);
				continue;
			}
			if (d < .05) {
				t.glyph[o] = +(G(r, e, 13) < .012), t.tone[o] = 0;
				continue;
			}
			let g = h >= 0 ? h : de(d);
			!f && G(r, e, u + 5) < (1 - a) * .2 && (g = W[Math.floor(G(r, e, u + 6) * W.length)] ?? g), t.glyph[o] = g, t.tone[o] = fe(d, 1);
		}
	}
}
//#endregion
//#region src/lib/atlas.ts
function Ae(e) {
	let t = document.createElement("canvas"), n = [...V];
	t.width = n.length * e.cell.w, t.height = e.colors.length * e.cell.h;
	let r = t.getContext("2d");
	return r ? (r.textBaseline = "alphabetic", r.textAlign = "left", e.colors.forEach((t, i) => {
		r.fillStyle = t, r.font = Fe(e, i), n.forEach((t, n) => {
			t !== " " && r.fillText(t, n * e.cell.w, i * e.cell.h + e.cell.h * Pe);
		});
	}), t) : null;
}
function je(e, t, n, r, i) {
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
var Me = new TextDecoder("utf-8"), $ = [];
function Ne(e, t, n, r = 4) {
	($.length !== r || $[0]?.length !== t) && ($ = Array.from({ length: r }, () => new Uint8Array(t)));
	let i = Array(r).fill(!1);
	for (let e of $) e.fill(32);
	let a = n * t;
	for (let n = 0; n < t; n += 1) {
		let t = e.glyph[a + n] ?? 0;
		if (t === 0) continue;
		let o = Math.min(r - 1, e.tone[a + n] ?? 0), s = $[o];
		s && (s[n] = V.charCodeAt(t), i[o] = !0);
	}
	return $.map((e, t) => i[t] ? Me.decode(e) : null);
}
var Pe = .78;
function Fe(e, t) {
	return `${t >= 2 ? 700 : 400} ${e.size * e.dpr}px ${e.family}`;
}
function Ie(e, t) {
	if (!("letterSpacing" in e)) return !1;
	for (let n = 0; n < t.colors.length; n += 1) {
		e.font = Fe(t, n), e.letterSpacing = "0px";
		let r = e.measureText("M").width;
		if (!(r > 0)) return !1;
		e.letterSpacing = `${t.cell.w - r}px`;
		let i = e.measureText("M".repeat(48)).width;
		if (Math.abs(i - 48 * t.cell.w) > .5) return !1;
	}
	return !0;
}
function Le(e, t) {
	if (e.textBaseline = "alphabetic", e.textAlign = "left", Ie(e, t)) {
		let n = t.colors.map((n, r) => (e.font = Fe(t, r), e.letterSpacing = "0px", `${t.cell.w - e.measureText("M").width}px`));
		return {
			mode: "text",
			draw(r, i) {
				e.clearRect(0, 0, i.cols * t.cell.w, i.rows * t.cell.h);
				let a = t.colors.map((e, n) => Fe(t, n)), o = Array.from({ length: i.rows }, (e, n) => Ne(r, i.cols, n, t.colors.length));
				t.colors.forEach((r, i) => {
					e.font = a[i] ?? a[0] ?? "", e.letterSpacing = n[i] ?? "0px", e.fillStyle = r, o.forEach((n, r) => {
						let a = n[i];
						a && e.fillText(a, 0, r * t.cell.h + t.cell.h * Pe);
					});
				});
			}
		};
	}
	let n = Ae(t);
	return n ? {
		mode: "atlas",
		draw(r, i) {
			je(e, n, r, i, t.cell);
		}
	} : null;
}
function Re(e, t, n = 400) {
	let r = document.createElement("canvas").getContext("2d");
	if (!r) return t * .612;
	r.font = `${n} ${t}px ${e}`;
	let i = r.measureText("M").width;
	return i > 0 ? i : t * .612;
}
//#endregion
//#region src/lib/glyphs.ts
var ze = {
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
function Be(e, t = 1, n = 1) {
	let r = [...e.toUpperCase()], i = Math.max(0, r.length * 6 - 1) * t, a = 5 * n, o = new Uint8Array(i * a);
	return r.forEach((e, r) => {
		let a = ze[e];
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
function Ve(e, t, n, r = 2, i = 16) {
	let a = [...e].length;
	if (a === 0) return null;
	let o = a * 6 - 1, s = t < 140 ? .9 : .72;
	for (let a = Math.max(1, Math.floor(i)); a >= 1; --a) {
		if (5 * a > n * .5) continue;
		let i = Math.max(1, Math.round(a * r)), c = Math.max(1, Math.floor(a * r * .7));
		for (let n = i; n >= c; --n) if (o * n <= t * s) return Be(e, n, a);
	}
	return null;
}
function He(e, t) {
	let n = Math.imul(e | 0, 668265261) ^ Math.imul(t | 0, 374761393);
	return n = Math.imul(n ^ n >>> 15, 2246822507), n = Math.imul(n ^ n >>> 13, 3266489909), n ^= n >>> 16, (n >>> 0) / 4294967296;
}
function Ue(r) {
	let i = [];
	for (let a = 0; a < r; a += 1) {
		let o = e.min + (a + .5) / r * t, s = 0, l = 0;
		for (let e of c) {
			let t = o - e.pos;
			s = Math.max(s, Math.exp(-((t / n) ** 2))), l = Math.max(l, .5 * Math.exp(-((t / (n * 1.8)) ** 2)));
		}
		let u = .06 + .26 * He(a, 3) + (He(a, 8) > .94 ? .3 : 0), d = s >= .8 ? 1 : Math.max(u, l, Math.min(.66, s));
		i.push({
			level: d,
			peak: s
		});
	}
	return i;
}
function We(e) {
	let t = Ue(e), n = [];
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
var Ge = class {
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
}, Ke = "'Space Mono', ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace", qe = 120, Je = 130, Ye = 14, Xe = 12, Ze = 7, Qe = 6, $e = 36e3, et = 2.5, tt = 700, nt = 450, rt = {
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
}, it = {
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
function at() {
	return document.documentElement.lang === "it" ? "it" : "en";
}
function ot(e) {
	return String(e).padStart(2, "0");
}
function st() {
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
function ct(n) {
	let r = st();
	if (!r) return null;
	let { stage: i, canvas: l, dial: d, track: p, spectrum: m, scale: h, needle: g } = r, y = b("[data-pos]"), C = b("[data-meter]"), w = b("[data-channel]"), T = b("[data-state]"), E = b("[data-open]"), D = b("[data-hint]"), O = b("[data-announce]"), k = x("[data-preset]"), A = new Ge(n.start), j = window.matchMedia("(pointer: coarse)").matches, M = l.getContext("2d"), N = null, ee = null, P = null, F = null, te = "", ne = null, re = !0, ie = !1, I = !1, L = "", R = null, z = "mouse";
	for (let t of c) {
		let n = document.createElement("span");
		n.textContent = `CH ${ot(t.n)}`, n.style.left = `calc(var(--ppm) * ${t.pos - e.min} * 1px)`, h.append(n);
	}
	function ae() {
		let e = i.getBoundingClientRect(), n = Math.max(1, Math.floor(e.width)), r = Math.max(1, Math.floor(e.height)), a = Math.min(2, window.devicePixelRatio || 1), o = n < 640, s = o ? Qe : Ze, c = n * r / (.734 * s * s);
		c > $e && (s = Math.round(s * Math.sqrt(c / $e) * 10) / 10);
		let u = Re(Ke, s), f = Math.round(s * 1.2), h = {
			w: Math.max(1, Math.round(u * a)),
			h: Math.max(1, Math.round(f * a))
		}, g = Math.max(8, Math.floor(n * a / h.w)), _ = Math.max(4, Math.floor(r * a / h.h));
		l.width = g * h.w, l.height = _ * h.h;
		let v = l.width / a, y = l.height / a;
		l.style.width = `${v}px`, l.style.height = `${y}px`, l.style.left = `${Math.max(0, Math.floor((n - v) / 2))}px`, l.style.top = `${Math.max(0, Math.floor((r - y) / 2))}px`;
		let b = {
			cols: g,
			rows: _,
			aspect: h.h / h.w,
			res: (o ? Xe : Ye) / s
		};
		P = le(b), F = ue(b);
		let x = getComputedStyle(document.documentElement), S = (e, t) => x.getPropertyValue(e).trim() || t;
		ee = M ? Le(M, {
			family: Ke,
			size: s,
			dpr: a,
			cell: h,
			colors: [
				S("--tone-0", "#383c3f"),
				S("--tone-1", "#6c7175"),
				S("--tone-2", "#d9d7cf"),
				S("--tone-3", "#ffb02e")
			]
		}) : null;
		let C = Math.max(1, d.clientWidth), w = C / t < qe, T = w ? Je : C / t;
		p.style.setProperty("--ppm", String(T)), p.style.width = `${t * T}px`;
		let E = Re(Ke, Number.parseFloat(getComputedStyle(m).fontSize) || 11), D = Math.max(10, Math.round(t * T / E));
		m.style.letterSpacing = `${t * T / D - E}px`, m.textContent = We(D).join("\n"), N = {
			grid: b,
			cell: h,
			ppm: T,
			dialWidth: C,
			sliding: w
		};
	}
	function B(e, t) {
		e && e.textContent !== t && (e.textContent = t);
	}
	function oe(e) {
		if (!M || !ee || !P || !F || !N) return;
		let { grid: t } = N, n = at(), r = e.reading.channel, i = `${r.id}|${n}|${t.cols}x${t.rows}`;
		i !== te && (te = i, ne = Ve(r.title[n], t.cols, t.rows, t.aspect, Math.round(et * t.res))), ke({
			grid: t,
			f: e.f,
			channel: r.id,
			delta: e.reading.delta,
			strength: e.reading.strength,
			title: ne
		}, P, F), ee.draw(P, t);
	}
	function se(t) {
		if (!N) return;
		let n = at(), r = it[n], { f: i, reading: a, tuned: o, locked: s } = t, c = a.channel, l = rt[c.id][n];
		B(y, f(i));
		let u = Math.round(a.strength * 10);
		B(C, `[${"#".repeat(u)}${"-".repeat(10 - u)}]`);
		let m = o ? `${ot(c.n)} ${l}` : a.strength >= .12 ? r.weak : r.none;
		B(w, m), w && (w.dataset.state = o ? "found" : "none"), B(T, s ? r.locked : r.tuning), T && (T.dataset.state = s ? "locked" : "free"), E && (E.hidden = !o, B(E, r.open)), d.setAttribute("aria-valuenow", i.toFixed(2)), d.setAttribute("aria-valuetext", r.value(f(i), o ? `${l}` : r.none));
		let { ppm: h, dialWidth: _, sliding: v } = N, b = (i - e.min) * h;
		g.style.transform = `translateX(${Math.round(v ? _ / 2 : b)}px)`, p.style.transform = v ? `translateX(${Math.round(_ / 2 - b)}px)` : "translateX(0)";
		for (let e of k) o && e.dataset.preset === c.id ? e.setAttribute("aria-current", "true") : e.removeAttribute("aria-current");
		let x = `${n}|${I}`;
		x !== L && (L = x, B(D, I ? j ? r.keysTouch : r.keysMouse : j ? r.hintTouch : r.hintMouse));
		let S = o ? c.id : null;
		S !== R && (R = S, B(O, S ? r.found(ot(c.n), l) : r.lost));
	}
	function ce() {
		ie = !1, re &&= (ae(), !1);
		let e = A.view;
		oe(e), se(e);
	}
	function V() {
		ie || (ie = !0, requestAnimationFrame(ce));
	}
	function H() {
		I || (I = !0, V());
	}
	A.subscribe(() => V());
	let U = () => n.isBlocked();
	function W(e) {
		let t = d.getBoundingClientRect();
		return v((e - t.left) / Math.max(1, t.width));
	}
	function G(e) {
		return e instanceof Node && (i.contains(e) || d.contains(e));
	}
	function K(e) {
		let t = u(e);
		t && (H(), n.reduceMotion ? (A.tuneTo(t.pos), n.onOpen(e)) : A.sweepTo(t.pos, tt, () => n.onOpen(e)));
	}
	function q(e) {
		let t = _(A.view.f, e);
		t && (H(), A.sweepTo(t.pos, n.reduceMotion ? 0 : nt));
	}
	function J() {
		let e = A.view;
		e.tuned && n.onOpen(e.reading.channel.id);
	}
	S(document, "pointermove", (e) => {
		let t = e;
		z = t.pointerType, !U() && t.pointerType === "mouse" && G(t.target) && (H(), A.set(W(t.clientX)));
	});
	let Y = (e) => {
		if (U() || z !== "mouse") return;
		let t = e;
		H(), A.view.locked ? (A.setLocked(!1), A.set(W(t.clientX))) : (A.setLocked(!0), J());
	};
	S(i, "click", Y), S(d, "click", Y);
	let X = null, de = (e) => {
		let t = e;
		z = t.pointerType, !(U() || t.pointerType === "mouse") && (X = {
			x: t.clientX,
			moved: 0,
			at: performance.now()
		}, t.currentTarget?.setPointerCapture?.(t.pointerId));
	}, fe = (e) => {
		let t = e;
		if (!X || U() || t.pointerType === "mouse" || !N) return;
		let n = t.clientX - X.x;
		X.x = t.clientX, X.moved += Math.abs(n), n !== 0 && (H(), A.nudge((N.sliding ? -1 : 1) * n / N.ppm));
	}, pe = () => {
		let e = X;
		X = null, e && !U() && e.moved < 10 && performance.now() - e.at < 500 && J();
	};
	for (let e of [i, d]) S(e, "pointerdown", de), S(e, "pointermove", fe), S(e, "pointerup", pe), S(e, "pointercancel", () => {
		X = null;
	});
	let me = (e) => {
		if (U()) return;
		let t = e;
		t.preventDefault();
		let n = t.deltaMode === 1 ? 16 : t.deltaMode === 2 ? 400 : 1, r = (Math.abs(t.deltaY) >= Math.abs(t.deltaX) ? t.deltaY : t.deltaX) * n;
		H(), A.step(r * s * (t.shiftKey ? 5 : 1));
	};
	S(i, "wheel", me, { passive: !1 }), S(d, "wheel", me, { passive: !1 }), S(document, "keydown", (t) => {
		let r = t;
		if (r.defaultPrevented || r.ctrlKey || r.metaKey || r.altKey || U()) return;
		let i = r.target instanceof HTMLElement ? r.target : null;
		if (i && (i.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(i.tagName))) return;
		let s = !!i && i !== document.body && i !== d && !!i.closest("button, a, summary");
		switch (r.key) {
			case "ArrowLeft":
			case "ArrowRight":
				r.preventDefault(), H(), A.step((r.key === "ArrowLeft" ? -1 : 1) * (r.shiftKey ? o : a));
				break;
			case "ArrowUp":
			case "ArrowDown":
				r.preventDefault(), q(r.key === "ArrowUp" ? -1 : 1);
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
				e && K(e.id);
			}
		}
	});
	for (let e of k) S(e, "click", () => {
		let t = e.dataset.preset;
		t && u(t) && K(t);
	});
	E && S(E, "click", J);
	let Z = () => {
		re = !0, V();
	};
	if (typeof ResizeObserver == "function") {
		let e = new ResizeObserver(Z);
		e.observe(i), e.observe(d);
	}
	S(window, "resize", Z);
	let he = document.fonts;
	if (he?.load) {
		let e = Promise.all([he.load("400 14px \"Space Mono\""), he.load("700 14px \"Space Mono\"")]).catch(() => void 0), t = new Promise((e) => window.setTimeout(e, 1200));
		Promise.race([e, t]).then(Z);
	} else Z();
	return {
		tuner: A,
		sweepAndOpen: K,
		refresh: () => {
			te = "", L = "", R = null, V();
		},
		focus: () => d.focus({ preventScroll: !0 })
	};
}
//#endregion
//#region src/main.ts
function lt() {
	ee(), T();
	let e = window.matchMedia("(prefers-reduced-motion: reduce)").matches, t = z(window.location.hash), n = (t && l(t) ? u(t) : void 0)?.pos ?? .62, r = null, i = null;
	i = ct({
		start: n,
		reduceMotion: e,
		isBlocked: () => r?.current() != null,
		onOpen: (e) => r?.open(e),
		onIndex: () => r?.open("index")
	}), r = ce({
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
	}), r.syncFromHash();
}
document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", lt, { once: !0 }) : lt();
//#endregion
