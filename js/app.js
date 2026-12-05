//#region src/lib/band.ts
var e = {
	min: 88,
	max: 108
}, t = e.max - e.min, n = .3, r = .8, i = .32, a = [
	{
		id: "identity",
		n: 1,
		freq: 91.1,
		title: {
			en: "IDENTITY",
			it: "IDENTITA"
		}
	},
	{
		id: "projects",
		n: 2,
		freq: 94.7,
		title: {
			en: "PROJECTS",
			it: "PROGETTI"
		}
	},
	{
		id: "lab",
		n: 3,
		freq: 98.3,
		title: {
			en: "LAB",
			it: "LAB"
		}
	},
	{
		id: "archive",
		n: 4,
		freq: 102.6,
		title: {
			en: "ARCHIVE",
			it: "ARCHIVIO"
		}
	},
	{
		id: "contact",
		n: 5,
		freq: 106.4,
		title: {
			en: "CONTACT",
			it: "CONTATTI"
		}
	}
];
function o(e) {
	return a.some((t) => t.id === e);
}
function s(e) {
	return a.find((t) => t.id === e);
}
function c(t) {
	return Math.min(e.max, Math.max(e.min, t));
}
function l(e) {
	return e.toFixed(2);
}
function u(e) {
	let t = a[0];
	for (let n of a) Math.abs(e - n.freq) < Math.abs(e - t.freq) && (t = n);
	let r = e - t.freq;
	return {
		channel: t,
		delta: r,
		strength: Math.exp(-((r / n) ** 2))
	};
}
function d(e) {
	return e.strength >= r;
}
function f(e) {
	let { channel: t, delta: n } = u(e), r = Math.abs(n);
	if (r >= .32) return e;
	let a = r / i;
	return t.freq + Math.sign(n) * i * a ** 3;
}
function p(e) {
	let { channel: t, delta: n } = u(e), r = Math.abs(n);
	return r >= .32 ? e : t.freq + Math.sign(n) * i * Math.cbrt(r / i);
}
function m(e, t) {
	let n = .05;
	return (t === 1 ? a : [...a].reverse()).find((r) => t === 1 ? r.freq > e + n : r.freq < e - n);
}
function h(n) {
	return c(e.min + Math.min(1, Math.max(0, n)) * t);
}
function g(e) {
	let t = Math.min(1, Math.max(0, e));
	return t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}
//#endregion
//#region src/lib/dom.ts
function _(e, t = document) {
	return t.querySelector(e);
}
function v(e, t = document) {
	return Array.from(t.querySelectorAll(e));
}
function y(e, t, n, r) {
	let i = n;
	return e.addEventListener(t, i, r), () => e.removeEventListener(t, i, r);
}
//#endregion
//#region src/lib/contact.ts
var b = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function x(e, t) {
	return e.name.trim().length === 0 || e.message.trim().length === 0 ? "required" : b.test(e.email.trim()) ? t ? null : "consent" : "email";
}
function S() {
	let e = _("[data-contact]");
	if (!e) return;
	let t = _("[data-contact-status]", e), n = _("button[type=\"submit\"]", e), r = (t) => {
		let n = document.documentElement.lang === "it" ? "It" : "En", r = `msg${t.charAt(0).toUpperCase()}${t.slice(1)}${n}`;
		return e.dataset[r] ?? "";
	}, i = (e, n) => {
		t && (t.textContent = r(e), n ? t.dataset.state = n : delete t.dataset.state);
	};
	y(e, "submit", async (t) => {
		t.preventDefault();
		let r = new FormData(e);
		if (String(r.get("_gotcha") ?? "").length > 0) {
			e.reset(), i("success", "success");
			return;
		}
		let a = _("input[name=\"consent\"]", e)?.checked ?? !1, o = x({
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
function C() {
	try {
		return window.localStorage;
	} catch {
		return null;
	}
}
function w(e, t, n) {
	try {
		e?.setItem(t, n);
	} catch {}
}
//#endregion
//#region src/lib/i18n.ts
var T = "mn:lang";
function E(e) {
	return e === "en" || e === "it";
}
function D(e) {
	try {
		let t = e?.getItem(T);
		return E(t) ? t : null;
	} catch {
		return null;
	}
}
function O(e) {
	let t = new URLSearchParams(e).get("lang");
	return E(t) ? t : null;
}
function k(e, t) {
	return O(e) ?? D(t) ?? "en";
}
function A(e, t) {
	let n = 0;
	for (let r of v("[data-en], [data-it]", e)) {
		let e = r.getAttribute(`data-${t}`);
		e !== null && (r.tagName === "TITLE" ? r.textContent = e : r.innerHTML = e, n += 1);
	}
	for (let [r, i] of [
		["content", "data-content"],
		["aria-label", "data-label"],
		["placeholder", "data-ph"]
	]) for (let a of v(`[${i}-en], [${i}-it]`, e)) {
		let e = a.getAttribute(`${i}-${t}`);
		e !== null && (a.setAttribute(r, e), n += 1);
	}
	return n;
}
function j() {
	let e = C(), t = O(window.location.search), n = k(window.location.search, e);
	t && w(e, T, t);
	let r = v("[data-set-lang]"), i = (e) => {
		document.documentElement.lang = e, A(document, e);
		for (let t of r) t.setAttribute("aria-pressed", String(t.dataset.setLang === e));
	};
	i(n);
	for (let t of r) y(t, "click", () => {
		let n = t.dataset.setLang;
		E(n) && n !== document.documentElement.lang && (w(e, T, n), i(n), document.dispatchEvent(new CustomEvent("mn:languagechange", { detail: n })));
	});
	return n;
}
//#endregion
//#region src/lib/decode.ts
var M = "#%&@$?/<>[]{}|~!+=*";
function N(e, t, n = Math.random) {
	let r = [...e], i = Math.floor(r.length * Math.min(1, Math.max(0, t)));
	return r.map((e, t) => t < i || e === " " ? e : M[Math.floor(n() * 19)] ?? e).join("");
}
function P(e, t, n = {}) {
	let r = n.duration ?? 320;
	if (n.reduceMotion || r <= 0 || typeof requestAnimationFrame != "function") return e.textContent = t, () => {};
	let i = 0, a = !1, o = performance.now(), s = (n) => {
		if (a) return;
		let c = (n - o) / r;
		c >= 1 ? e.textContent = t : (e.textContent = N(t, c), i = requestAnimationFrame(s));
	};
	return e.textContent = N(t, 0), i = requestAnimationFrame(s), () => {
		a = !0, cancelAnimationFrame(i), e.textContent = t;
	};
}
//#endregion
//#region src/lib/sig.ts
var ee = " .,:;-=+*#%@";
function F(e) {
	let t = 2166136261;
	for (let n = 0; n < e.length; n += 1) t ^= e.charCodeAt(n), t = Math.imul(t, 16777619);
	return t >>> 0;
}
function I(e) {
	return F(e).toString(16).padStart(8, "0");
}
function L(e, t, n) {
	let r = Math.imul(e ^ Math.imul(t + 1, 2654435761), 2246822507) ^ Math.imul(n + 1, 3266489909);
	return r = Math.imul(r ^ r >>> 15, 739982445), r ^= r >>> 13, (r >>> 0) / 4294967296;
}
function R(e, t, n) {
	let r = F(e), i = Math.ceil(t / 2), a = [];
	for (let e = 0; e < n; e += 1) {
		let n = "";
		for (let a = 0; a < t; a += 1) {
			let o = a < i ? a : t - 1 - a, s = 1 - Math.abs(o - (t - 1) / 2) / (t / 2 + 1), c = L(r, o, e) * (.55 + s * .7);
			n += ee[Math.min(11, Math.floor(c * c * 12 * 1.35))] ?? " ";
		}
		a.push(n);
	}
	return a;
}
//#endregion
//#region src/lib/panels.ts
function z(e) {
	return e === "index" || o(e);
}
function B(e) {
	let t = e.replace(/^#/, "");
	return z(t) ? t : null;
}
function te() {
	return document.documentElement.lang === "it" ? "it" : "en";
}
function V(e) {
	return (_(".panel-body", e)?.textContent ?? "").replace(/\s+/g, " ").trim();
}
function ne(e) {
	let t = _("[data-crc]", e);
	t && (t.textContent = `crc ${I(V(e))}`);
}
function re(e) {
	let t = v("[data-pkt]", e), n = v("[data-packet]", e);
	for (let t of v("[data-sig]", e)) t.textContent = R(t.dataset.sig ?? "", 17, 7).join("\n");
	let r = (e) => {
		let r = n.some((t) => t.dataset.packet === e) ? e : n[0]?.dataset.packet ?? "";
		for (let e of n) e.hidden = e.dataset.packet !== r;
		for (let e of t) e.dataset.pkt === r ? e.setAttribute("aria-current", "true") : e.removeAttribute("aria-current");
	};
	for (let n of t) y(n, "click", () => {
		r(n.dataset.pkt), e.dataset.view = "detail", _(".pk-view", e)?.scrollIntoView({ block: "start" });
	});
	let i = _("[data-pk-back]", e);
	return i && y(i, "click", () => {
		e.dataset.view = "list";
	}), r(), { select: r };
}
function ie(e) {
	let t = /* @__PURE__ */ new Map();
	for (let e of v("dialog[data-panel]")) {
		let n = e.dataset.panel ?? "";
		z(n) && t.set(n, e);
	}
	let n = _("[data-packets]"), r = n ? re(n) : null, i = null, a = null, s = !1;
	function c(e) {
		let t = `${location.pathname}${location.search}`;
		try {
			history.replaceState(history.state, "", e ? `${t}#${e}` : t);
		} catch {}
	}
	function l(t) {
		a?.(), a = null;
		let n = _("[data-decode]", t);
		n && (a = P(n, n.getAttribute(`data-${te()}`) ?? n.textContent ?? "", { reduceMotion: e.reduceMotion }));
	}
	function u(e) {
		let n = t.get(e);
		if (n) {
			s = !0;
			try {
				n.open && n.close();
			} finally {
				s = !1;
			}
			i === e && (i = null);
		}
	}
	function d(n, a) {
		let o = t.get(n);
		o && (i && i !== n && u(i), o.open || (typeof o.showModal == "function" ? o.showModal() : o.setAttribute("open", "")), i = n, c(n), n === "projects" && r?.select(a), _(".panel-body", o)?.scrollTo?.({ top: 0 }), ne(o), l(o), e.onOpened(n));
	}
	function f() {
		i && t.get(i)?.close();
	}
	for (let [n, r] of t) y(r, "close", () => {
		a?.(), a = null, !s && (i === n && (i = null), c(null), e.onClosed(n));
	}), y(r, "click", (t) => {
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
		a && o(a) ? e.openChannel(a) : n.closest("[data-close]") && f();
	});
	function p() {
		let t = B(location.hash);
		if (t && t !== i) d(t);
		else if (!t && i) {
			let t = i;
			u(t), e.onClosed(t);
		}
	}
	return y(window, "hashchange", p), {
		open: d,
		close: f,
		current: () => i,
		refresh: () => {
			if (!i) return;
			let e = t.get(i);
			e && (ne(e), l(e));
		},
		syncFromHash: p
	};
}
//#endregion
//#region src/lib/field.ts
var H = " .,:;-=+*#%@|()^<>[]{}/\\_?$&~!01", U = new Map([...H].map((e, t) => [e, t]));
function W(e) {
	return U.get(e) ?? 0;
}
var G = [..."#%&@$?/\\<>[]{}|~!"].map(W);
function ae(e) {
	let t = e.cols * e.rows;
	return {
		glyph: new Uint8Array(t),
		tone: new Uint8Array(t)
	};
}
function oe(e) {
	let t = e.cols * e.rows;
	return {
		b: new Float32Array(t),
		g: new Int8Array(t)
	};
}
function K(e, t, n) {
	let r = Math.imul(e | 0, 668265261) ^ Math.imul(t | 0, 374761393) ^ Math.imul(n | 0, 2246822507);
	return r = Math.imul(r ^ r >>> 15, 739982445), r = Math.imul(r ^ r >>> 12, 695872825), r ^= r >>> 15, (r >>> 0) / 4294967296;
}
function q(e) {
	return e * e * (3 - 2 * e);
}
function J(e, t, n) {
	return e + (t - e) * n;
}
function Y(e, t, n) {
	let r = Math.floor(e), i = Math.floor(t), a = Math.floor(n), o = q(e - r), s = q(t - i), c = q(n - a), l = J(K(r, i, a), K(r + 1, i, a), o), u = J(K(r, i + 1, a), K(r + 1, i + 1, a), o), d = J(K(r, i, a + 1), K(r + 1, i, a + 1), o), f = J(K(r, i + 1, a + 1), K(r + 1, i + 1, a + 1), o);
	return J(J(l, u, s), J(d, f, s), c);
}
function X(e) {
	return e < 0 ? 0 : e > 1 ? 1 : e;
}
function Z(e, t, n) {
	return q(X((n - e) / (t - e)));
}
function se(e) {
	return Math.min(11, Math.max(0, Math.floor(e * 12)));
}
function ce(e, t) {
	return e > 1.5 ? 3 : Math.min(2, (e < .3 ? 0 : e < .62 ? 1 : 2) + t);
}
function le(e, t, n, r) {
	let i = K(e, t, n) ** 4, a = Math.max(0, Y(e * .028, t * 1.15, r) - .42) * 1.5, o = Math.max(0, Y(e * .8, t * .035, r * 1.7 + 9) - .6) * 1.8, s = Math.max(0, Math.sin(t * .31 + r * 2.3) - .55) * .35;
	return i * .55 + a * .85 + o * .7 + s;
}
function ue(e, t) {
	let n = e.rows / 2;
	return {
		cols: e.cols,
		rows: e.rows,
		cx: e.cols / 2,
		cy: e.rows / 2,
		hx: n * e.aspect,
		hy: n,
		delta: t
	};
}
function Q(e, t, n, r, i, a = -1) {
	let o = Math.round(n), s = Math.round(r);
	if (o < 0 || s < 0 || o >= t.cols || s >= t.rows) return;
	let c = s * t.cols + o;
	i >= (e.b[c] ?? 0) && (e.b[c] = i, e.g[c] = a);
}
function $(e, t) {
	for (let n = 0; n < t.rows; n += 1) for (let r = 0; r < t.cols; r += 1) {
		let i = (r - t.cx) / t.hx, a = (n - t.cy) / t.hy, o = Math.hypot(i, a * 1.06);
		if (o > 1.05) continue;
		let s = Math.atan2(a, i), c = o * 11 + Math.min(o, .7) * 1.15 * Math.sin(2 * s + o * 3.2) + .25 * Math.sin(5 * s - o * 4) * o, l = (.5 + .5 * Math.cos(c * Math.PI * 2)) ** 3, u = X((1.02 - o) / .14), d = o < .045 ? 1 : l * u;
		if (d > .04) {
			let i = n * t.cols + r;
			e.b[i] = d, e.g[i] = -1;
		}
	}
}
function de(e, t) {
	for (let n = 0; n < t.rows; n += 1) {
		let r = Math.floor(n / 5), i = n - r * 5;
		if (i === 4) continue;
		let a = (r & 1) == 1 ? 7 : 0;
		for (let o = 0; o < t.cols; o += 1) {
			let s = o + a, c = Math.floor(s / 14), l = s - c * 14;
			if (l === 13) continue;
			let u = n * t.cols + o, d = K(c, r, 9) > .92, f = l === 0 || l === 12, p = i === 0 || i === 3;
			f && p ? (e.b[u] = .9, e.g[u] = W("+")) : p ? (e.b[u] = .8, e.g[u] = W("-")) : f ? (e.b[u] = .8, e.g[u] = W("|")) : i === 1 ? l <= 2 + Math.floor(K(c, r, 1) * 7) && (e.b[u] = d ? .95 : .66, e.g[u] = W("=")) : K(c * 31 + l, r * 17 + i, 5) < (d ? .7 : .34) && (e.b[u] = .18 + K(c * 7 + l, r * 3 + i, 6) * (d ? .7 : .3));
		}
	}
}
function fe(e, t) {
	let n = 1.34 * t.hx, r = .9 * t.hy, i = Math.round(t.cx - n), a = Math.round(t.cx + n), o = Math.round(t.cy - r), s = Math.round(t.cy + r), c = .3 * t.hx, l = .3 * t.hy, u = /* @__PURE__ */ new Set(), d = /* @__PURE__ */ new Set();
	for (let e = -4; e <= 4; e += 1) u.add(Math.round(t.cx + e * c));
	for (let e = -3; e <= 3; e += 1) d.add(Math.round(t.cy + e * l));
	for (let n = o; n <= s; n += 1) for (let r = i; r <= a; r += 1) {
		let c = r === i || r === a, l = n === o || n === s;
		c && l ? Q(e, t, r, n, .7, W("+")) : l ? Q(e, t, r, n, .55, W("-")) : c ? Q(e, t, r, n, .55, W("|")) : u.has(r) && d.has(n) ? Q(e, t, r, n, .4, W("+")) : (u.has(r) || d.has(n)) && Q(e, t, r, n, .2, W("."));
	}
	let f = t.delta * 5, p = /* @__PURE__ */ new Map(), m = 1600;
	for (let e = 0; e < m; e += 1) {
		let n = e / m * Math.PI * 2, r = 1.18 * Math.sin(3 * n + f), i = .8 * Math.sin(2 * n), a = Math.round(t.cx + r * t.hx), o = Math.round(t.cy + i * t.hy) * t.cols + a;
		p.set(o, (p.get(o) ?? 0) + 1);
	}
	for (let [n, r] of p) {
		let i = n % t.cols, a = Math.floor(n / t.cols);
		e.b[n] = 0, e.g[n] = -1, Q(e, t, i, a, Math.min(1, .45 + r * .12));
	}
}
function pe(e, t) {
	let n = Math.round(t.cx - .64 * t.hx), r = Math.round(t.cx + .64 * t.hx), i = Math.round(t.cy - .94 * t.hy), a = Math.round(t.cy + .94 * t.hy);
	for (let n = i + 1; n <= a + 1; n += 1) Q(e, t, r + 3, n, .3, W("|"));
	for (let i = n + 3; i <= r + 3; i += 1) Q(e, t, i, a + 1, .3, W("-"));
	for (let o = n; o <= r; o += 1) Q(e, t, o, i, .62, W("-")), Q(e, t, o, a, .62, W("-"));
	for (let o = i; o <= a; o += 1) Q(e, t, n, o, .62, W("|")), Q(e, t, r, o, .62, W("|"));
	for (let [o, s] of [
		[n, i],
		[r, i],
		[n, a],
		[r, a]
	]) Q(e, t, o, s, .8, W("+"));
	let o = n + 3, s = r - 3, c = 0;
	for (let n = i + 2; n < a - 1; n += 2) {
		if (c === 0) {
			for (let r = o; r < o + (s - o) * .58; r += 1) Q(e, t, r, n, .9, W("#"));
			c += 1;
			continue;
		}
		if (c > 1 && K(c, 3, 21) < .16) {
			c += 1;
			continue;
		}
		let r = K(c + 1, 3, 21) < .16 ? o + (s - o) * (.25 + K(c, 4, 5) * .5) : s, i = o, a = 0;
		for (; i < r;) {
			let o = Math.min(r - i, 2 + Math.floor(K(c, a, 22) * 7)), s = W(K(c, a, 23) < .5 ? "=" : "-");
			for (let r = 0; r < o; r += 1) Q(e, t, i + r, n, .52, s);
			i += o + 1, a += 1;
		}
		c += 1;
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
		e.b[d] = c * X(1.25 - s * .45), e.g[d] = W(u);
	}
	let r = Math.round(t.cx), i = Math.round(n) * t.cols + r;
	e.b[i] = 2, e.g[i] = W("@");
}
function he(e, t, n) {
	switch (t.b.fill(0), t.g.fill(-1), e) {
		case "identity":
			$(t, n);
			break;
		case "projects":
			de(t, n);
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
var ge = 14;
function _e(e, t, n) {
	let { grid: r, f: i, strength: a, delta: o, title: s } = e, { cols: c, rows: l } = r, u = Math.floor(i * 40), d = i * 3.1, f = a >= .995, p = a > .02, m = Z(.06, .9, a), h = ue(r, o);
	p && he(e.channel, n, h);
	let g = s ? Math.floor((c - s.w) / 2) : 0, _ = s ? Math.floor((l - s.h) / 2) : 0, v = Z(.5, .97, a);
	for (let e = 0; e < l; e += 1) {
		let r = 0;
		if (p && !f) {
			let t = .6 + Y(0, e * .25, d) * .8;
			r = o * ge * t, K(e, u >> 1, 91) < .05 + .12 * (1 - a) && (r += (K(e, u >> 1, 92) - .5) * 40 * (1 - a));
		}
		let i = Math.round(r);
		for (let r = 0; r < c; r += 1) {
			let o = e * c + r;
			if (!(p && (f || K(r, e, 7) < m))) {
				let n = le(r, e, u, d);
				n < .1 ? (t.glyph[o] = 0, t.tone[o] = 0) : (t.glyph[o] = se(n), t.tone[o] = ce(n, 0));
				continue;
			}
			let l = r - i, h = 0, y = -1;
			if (l >= 0 && l < c) {
				let t = e * c + l;
				h = n.b[t] ?? 0, y = n.g[t] ?? -1;
			}
			if (s && r >= g - 2 && r < g + s.w + 2 && e >= _ - 1 && e <= _ + s.h && (f || K(r, e, 11) < v)) {
				let n = r - g, i = e - _;
				n >= 0 && n < s.w && i >= 0 && i < s.h && s.on[i * s.w + n] === 1 ? (t.glyph[o] = W("#"), t.tone[o] = 2) : (t.glyph[o] = 0, t.tone[o] = 0);
				continue;
			}
			if (h < .05) {
				t.glyph[o] = +(K(r, e, 13) < .012), t.tone[o] = 0;
				continue;
			}
			let b = y >= 0 ? y : se(h);
			!f && K(r, e, u + 5) < (1 - a) * .2 && (b = G[Math.floor(K(r, e, u + 6) * G.length)] ?? b), t.glyph[o] = b, t.tone[o] = ce(h, 1);
		}
	}
}
//#endregion
//#region src/lib/atlas.ts
function ve(e) {
	let t = document.createElement("canvas"), n = [...H];
	t.width = n.length * e.cell.w, t.height = e.colors.length * e.cell.h;
	let r = t.getContext("2d");
	return r ? (r.textBaseline = "alphabetic", r.textAlign = "left", e.colors.forEach((t, i) => {
		r.fillStyle = t, r.font = `${i >= 2 ? 700 : 400} ${e.size * e.dpr}px ${e.family}`, n.forEach((t, n) => {
			t !== " " && r.fillText(t, n * e.cell.w, i * e.cell.h + e.cell.h * .78);
		});
	}), t) : null;
}
function ye(e, t, n, r, i) {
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
function be(e, t, n = 400) {
	let r = document.createElement("canvas").getContext("2d");
	if (!r) return t * .612;
	r.font = `${n} ${t}px ${e}`;
	let i = r.measureText("M").width;
	return i > 0 ? i : t * .612;
}
//#endregion
//#region src/lib/glyphs.ts
var xe = {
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
function Se(e, t = 1, n = 1) {
	let r = [...e.toUpperCase()], i = Math.max(0, r.length * 6 - 1) * t, a = 5 * n, o = new Uint8Array(i * a);
	return r.forEach((e, r) => {
		let a = xe[e];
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
function Ce(e, t, n) {
	let r = [...e].length;
	if (r === 0) return null;
	let i = r * 6 - 1;
	for (let r = 4; r >= 1; --r) {
		let a = 2 * r, o = r;
		if (i * a <= t * .72 && 5 * o <= n * .5) return Se(e, a, o);
	}
	return i <= t * .92 && 5 <= n * .6 ? Se(e, 1, 1) : null;
}
function we(e, t) {
	let n = Math.imul(e | 0, 668265261) ^ Math.imul(t | 0, 374761393);
	return n = Math.imul(n ^ n >>> 15, 2246822507), n = Math.imul(n ^ n >>> 13, 3266489909), n ^= n >>> 16, (n >>> 0) / 4294967296;
}
function Te(n) {
	let r = [];
	for (let i = 0; i < n; i += 1) {
		let o = e.min + (i + .5) / n * t, s = 0, c = 0;
		for (let e of a) {
			let t = o - e.freq;
			s = Math.max(s, Math.exp(-((t / .14) ** 2))), c = Math.max(c, .55 * Math.exp(-((t / .7) ** 2)));
		}
		let l = .06 + .26 * we(i, 3) + (we(i, 8) > .94 ? .3 : 0);
		r.push({
			level: Math.max(l, c, s),
			peak: s
		});
	}
	return r;
}
function Ee(e) {
	let t = Te(e), n = [];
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
var De = class {
	raw;
	locked = !1;
	listeners = /* @__PURE__ */ new Set();
	sweeping = 0;
	constructor(e) {
		this.raw = c(e);
	}
	get view() {
		let e = f(this.raw), t = u(e);
		return {
			f: e,
			reading: t,
			tuned: d(t),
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
		let r = c(e);
		r !== this.raw && (this.raw = r, this.emit(t));
	}
	nudge(e) {
		this.cancelSweep(), this.locked = !1, this.set(this.raw + e), this.emit("lock");
	}
	step(e) {
		this.cancelSweep(), this.locked = !1, this.set(p(this.view.f + e)), this.emit("lock");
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
		let i = c(t), a = this.raw;
		if (this.locked = !1, n <= 0 || typeof requestAnimationFrame != "function") {
			this.tuneTo(i), r?.();
			return;
		}
		let o = this.sweeping + 1;
		this.sweeping = o;
		let s = performance.now(), l = Math.min(n, 180 + Math.abs(i - a) / (e.max - e.min) * n), u = (e) => {
			if (this.sweeping !== o) return;
			let t = (e - s) / l;
			t >= 1 ? (this.sweeping = 0, this.set(i, "sweep", !0), this.setLocked(!0), r?.()) : (this.set(a + (i - a) * g(t), "sweep", !0), requestAnimationFrame(u));
		};
		requestAnimationFrame(u);
	}
	get isSweeping() {
		return this.sweeping !== 0;
	}
	cancelSweep() {
		this.sweeping = 0;
	}
}, Oe = "'Space Mono', ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace", ke = 760, Ae = 56, je = 700, Me = 450, Ne = {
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
}, Pe = {
	en: {
		none: "no signal",
		weak: "weak signal",
		locked: "locked",
		tuning: "tuning",
		open: "[open]",
		hintMouse: "Move the mouse across the band to tune.",
		hintTouch: "Drag the dial sideways to tune.",
		keysMouse: "click locks, arrows tune, enter opens, i for the index",
		keysTouch: "drag to tune, tap a found signal to open it",
		found: (e, t) => `Signal ${e}, ${t}. Press enter to open.`,
		lost: "No signal.",
		value: (e, t) => `${e} megahertz, ${t}`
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
		keysTouch: "trascina per sintonizzare, tocca un segnale trovato per aprirlo",
		found: (e, t) => `Segnale ${e}, ${t}. Premi invio per aprire.`,
		lost: "Nessun segnale.",
		value: (e, t) => `${e} megahertz, ${t}`
	}
};
function Fe() {
	return document.documentElement.lang === "it" ? "it" : "en";
}
function Ie(e) {
	return String(e).padStart(2, "0");
}
function Le() {
	let e = _("[data-stage]"), t = _("[data-field]"), n = _("[data-dial]"), r = _("[data-track]"), i = _("[data-spectrum]"), a = _("[data-scale]"), o = _("[data-needle]");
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
function Re(n) {
	let r = Le();
	if (!r) return null;
	let { stage: i, canvas: o, dial: c, track: u, spectrum: d, scale: f, needle: p } = r, g = _("[data-freq]"), b = _("[data-meter]"), x = _("[data-channel]"), S = _("[data-state]"), C = _("[data-open]"), w = _("[data-hint]"), T = _("[data-announce]"), E = v("[data-preset]"), D = new De(n.start), O = window.matchMedia("(pointer: coarse)").matches, k = o.getContext("2d"), A = null, j = null, M = null, N = null, P = "", ee = null, F = !0, I = !1, L = !1, R = "", z = null, B = "mouse";
	for (let t = e.min; t <= e.max; t += 2) {
		let n = document.createElement("span");
		n.textContent = String(t), n.style.left = `calc(var(--ppm) * ${t - e.min} * 1px)`, f.append(n);
	}
	function te() {
		let e = i.getBoundingClientRect(), n = Math.max(1, Math.floor(e.width)), r = Math.max(1, Math.floor(e.height)), a = Math.min(2, window.devicePixelRatio || 1), s = n < 640 ? 12 : 14, l = be(Oe, s), f = Math.round(s * 1.2), p = {
			w: Math.max(1, Math.round(l * a)),
			h: Math.max(1, Math.round(f * a))
		}, m = Math.max(8, Math.floor(n * a / p.w)), h = Math.max(4, Math.floor(r * a / p.h));
		o.width = m * p.w, o.height = h * p.h;
		let g = o.width / a, _ = o.height / a;
		o.style.width = `${g}px`, o.style.height = `${_}px`, o.style.left = `${Math.max(0, Math.floor((n - g) / 2))}px`, o.style.top = `${Math.max(0, Math.floor((r - _) / 2))}px`;
		let v = {
			cols: m,
			rows: h,
			aspect: p.h / p.w
		};
		M = ae(v), N = oe(v);
		let y = getComputedStyle(document.documentElement), b = (e, t) => y.getPropertyValue(e).trim() || t;
		j = ve({
			family: Oe,
			size: s,
			dpr: a,
			cell: p,
			colors: [
				b("--tone-0", "#383c3f"),
				b("--tone-1", "#6c7175"),
				b("--tone-2", "#d9d7cf"),
				b("--tone-3", "#ffb02e")
			]
		});
		let x = Math.max(1, c.clientWidth), S = x < ke, C = S ? Ae : x / t;
		u.style.setProperty("--ppm", String(C)), u.style.width = `${t * C}px`;
		let w = be(Oe, Number.parseFloat(getComputedStyle(d).fontSize) || 11), T = Math.max(10, Math.round(t * C / w));
		d.style.letterSpacing = `${t * C / T - w}px`, d.textContent = Ee(T).join("\n"), A = {
			grid: v,
			cell: p,
			ppm: C,
			dialWidth: x,
			sliding: S
		};
	}
	function V(e, t) {
		e && e.textContent !== t && (e.textContent = t);
	}
	function ne(e) {
		if (!k || !j || !M || !N || !A) return;
		let { grid: t, cell: n } = A, r = Fe(), i = e.reading.channel, a = `${i.id}|${r}|${t.cols}x${t.rows}`;
		a !== P && (P = a, ee = Ce(i.title[r], t.cols, t.rows)), _e({
			grid: t,
			f: e.f,
			channel: i.id,
			delta: e.reading.delta,
			strength: e.reading.strength,
			title: ee
		}, M, N), ye(k, j, M, t, n);
	}
	function re(t) {
		if (!A) return;
		let n = Fe(), r = Pe[n], { f: i, reading: a, tuned: o, locked: s } = t, d = a.channel, f = Ne[d.id][n];
		V(g, l(i));
		let m = Math.round(a.strength * 10);
		V(b, `[${"#".repeat(m)}${"-".repeat(10 - m)}]`);
		let h = o ? `${Ie(d.n)} ${f}` : a.strength >= .12 ? r.weak : r.none;
		V(x, h), x && (x.dataset.state = o ? "found" : "none"), V(S, s ? r.locked : r.tuning), S && (S.dataset.state = s ? "locked" : "free"), C && (C.hidden = !o, V(C, r.open)), c.setAttribute("aria-valuenow", i.toFixed(2)), c.setAttribute("aria-valuetext", r.value(l(i), o ? `${f}` : r.none));
		let { ppm: _, dialWidth: v, sliding: y } = A, D = (i - e.min) * _;
		p.style.transform = `translateX(${Math.round(y ? v / 2 : D)}px)`, u.style.transform = y ? `translateX(${Math.round(v / 2 - D)}px)` : "translateX(0)";
		for (let e of E) o && e.dataset.preset === d.id ? e.setAttribute("aria-current", "true") : e.removeAttribute("aria-current");
		let k = `${n}|${L}`;
		k !== R && (R = k, V(w, L ? O ? r.keysTouch : r.keysMouse : O ? r.hintTouch : r.hintMouse));
		let j = o ? d.id : null;
		j !== z && (z = j, V(T, j ? r.found(Ie(d.n), f) : r.lost));
	}
	function ie() {
		I = !1, F &&= (te(), !1);
		let e = D.view;
		ne(e), re(e);
	}
	function H() {
		I || (I = !0, requestAnimationFrame(ie));
	}
	function U() {
		L || (L = !0, H());
	}
	D.subscribe(() => H());
	let W = () => n.isBlocked();
	function G(e) {
		let t = c.getBoundingClientRect();
		return h((e - t.left) / Math.max(1, t.width));
	}
	function K(e) {
		return e instanceof Node && (i.contains(e) || c.contains(e));
	}
	function q(e) {
		let t = s(e);
		t && (U(), n.reduceMotion ? (D.tuneTo(t.freq), n.onOpen(e)) : D.sweepTo(t.freq, je, () => n.onOpen(e)));
	}
	function J(e) {
		let t = m(D.view.f, e);
		t && (U(), D.sweepTo(t.freq, n.reduceMotion ? 0 : Me));
	}
	function Y() {
		let e = D.view;
		e.tuned && n.onOpen(e.reading.channel.id);
	}
	y(document, "pointermove", (e) => {
		let t = e;
		B = t.pointerType, !W() && t.pointerType === "mouse" && K(t.target) && (U(), D.set(G(t.clientX)));
	});
	let X = (e) => {
		if (W() || B !== "mouse") return;
		let t = e;
		U(), D.view.locked ? (D.setLocked(!1), D.set(G(t.clientX))) : (D.setLocked(!0), Y());
	};
	y(i, "click", X), y(c, "click", X);
	let Z = null, se = (e) => {
		let t = e;
		B = t.pointerType, !(W() || t.pointerType === "mouse") && (Z = {
			x: t.clientX,
			moved: 0,
			at: performance.now()
		}, t.currentTarget?.setPointerCapture?.(t.pointerId));
	}, ce = (e) => {
		let t = e;
		if (!Z || W() || t.pointerType === "mouse" || !A) return;
		let n = t.clientX - Z.x;
		Z.x = t.clientX, Z.moved += Math.abs(n), n !== 0 && (U(), D.nudge((A.sliding ? -1 : 1) * n / A.ppm));
	}, le = () => {
		let e = Z;
		Z = null, e && !W() && e.moved < 10 && performance.now() - e.at < 500 && Y();
	};
	for (let e of [i, c]) y(e, "pointerdown", se), y(e, "pointermove", ce), y(e, "pointerup", le), y(e, "pointercancel", () => {
		Z = null;
	});
	let ue = (e) => {
		if (W()) return;
		let t = e;
		t.preventDefault();
		let n = t.deltaMode === 1 ? 16 : t.deltaMode === 2 ? 400 : 1, r = (Math.abs(t.deltaY) >= Math.abs(t.deltaX) ? t.deltaY : t.deltaX) * n;
		U(), D.step(r * 5e-4 * (t.shiftKey ? 5 : 1));
	};
	y(i, "wheel", ue, { passive: !1 }), y(c, "wheel", ue, { passive: !1 }), y(document, "keydown", (t) => {
		let r = t;
		if (r.defaultPrevented || r.ctrlKey || r.metaKey || r.altKey || W()) return;
		let i = r.target instanceof HTMLElement ? r.target : null;
		if (i && (i.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(i.tagName))) return;
		let o = !!i && i !== document.body && i !== c && !!i.closest("button, a, summary");
		switch (r.key) {
			case "ArrowLeft":
			case "ArrowRight":
				r.preventDefault(), U(), D.step((r.key === "ArrowLeft" ? -1 : 1) * (r.shiftKey ? .5 : .05));
				break;
			case "ArrowUp":
			case "ArrowDown":
				r.preventDefault(), J(r.key === "ArrowUp" ? -1 : 1);
				break;
			case "Home":
				r.preventDefault(), D.nudge(e.min - D.position);
				break;
			case "End":
				r.preventDefault(), D.nudge(e.max - D.position);
				break;
			case "Enter":
				!o && D.view.tuned && (r.preventDefault(), Y());
				break;
			case "Escape":
				D.view.locked && D.setLocked(!1);
				break;
			case "i":
			case "I":
				n.onIndex();
				break;
			default: {
				let e = a.find((e) => String(e.n) === r.key);
				e && q(e.id);
			}
		}
	});
	for (let e of E) y(e, "click", () => {
		let t = e.dataset.preset;
		t && s(t) && q(t);
	});
	C && y(C, "click", Y);
	let Q = () => {
		F = !0, H();
	};
	if (typeof ResizeObserver == "function") {
		let e = new ResizeObserver(Q);
		e.observe(i), e.observe(c);
	}
	y(window, "resize", Q);
	let $ = document.fonts;
	if ($?.load) {
		let e = Promise.all([$.load("400 14px \"Space Mono\""), $.load("700 14px \"Space Mono\"")]).catch(() => void 0), t = new Promise((e) => window.setTimeout(e, 1200));
		Promise.race([e, t]).then(Q);
	} else Q();
	return {
		tuner: D,
		sweepAndOpen: q,
		refresh: () => {
			P = "", R = "", z = null, H();
		},
		focus: () => c.focus({ preventScroll: !0 })
	};
}
//#endregion
//#region src/main.ts
function ze() {
	j(), S();
	let e = window.matchMedia("(prefers-reduced-motion: reduce)").matches, t = B(window.location.hash), n = (t && o(t) ? s(t) : void 0)?.freq ?? 90.62, r = null, i = null;
	i = Re({
		start: n,
		reduceMotion: e,
		isBlocked: () => r?.current() != null,
		onOpen: (e) => r?.open(e),
		onIndex: () => r?.open("index")
	}), r = ie({
		reduceMotion: e,
		onOpened: (e) => {
			e !== "index" && i && i.tuner.tuneTo(s(e)?.freq ?? i.tuner.view.f);
		},
		onClosed: () => i?.focus(),
		go: (e) => {
			let [t, n] = e.split(":");
			t && o(t) && r?.open(t, n);
		},
		openChannel: (e) => {
			r?.close(), i?.sweepAndOpen(e);
		}
	}), document.addEventListener("mn:languagechange", () => {
		i?.refresh(), r?.refresh();
	}), r.syncFromHash();
}
document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", ze, { once: !0 }) : ze();
//#endregion
