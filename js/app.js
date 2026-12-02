function e(e, t) {
	let n = Math.imul(e | 0, 668265261) ^ Math.imul(t | 0, 374761393);
	return n = Math.imul(n ^ n >>> 15, 2246822507), n = Math.imul(n ^ n >>> 13, 3266489909), n ^= n >>> 16, (n >>> 0) / 4294967296;
}
function t(e) {
	return e * e * (3 - 2 * e);
}
function n(e, t, n) {
	return Math.min(n, Math.max(t, e));
}
function r(n, r) {
	let i = Math.floor(n), a = n - i, o = e(i, r);
	return o + (e(i + 1, r) - o) * t(a);
}
function i(e, t) {
	let n = 0, i = 1, a = 1, o = 0;
	for (let s = 0; s < 3; s += 1) {
		let c = 1 - Math.abs(r(e * a, t + s * 31) * 2 - 1);
		n += c * c * i, o += i, i *= .5, a *= 2.2;
	}
	return n / o;
}
function a(e, t) {
	let r = e * (.82 + .36 * t);
	return r < .07 ? " " : " .,:;-=+*#%@"[n(Math.round(r * 11), 1, 11)] ?? " ";
}
function o(e) {
	let t = document.createElement("span");
	t.textContent = "0".repeat(20), t.style.cssText = "position:absolute;visibility:hidden;white-space:pre", e.append(t);
	let n = t.getBoundingClientRect().width / 20;
	return t.remove(), n > 0 ? n : 7.3;
}
//#endregion
//#region src/lib/dom.ts
function s(e, t = document) {
	return t.querySelector(e);
}
function c(e, t = document) {
	return Array.from(t.querySelectorAll(e));
}
function l(e, t, n, r) {
	let i = n;
	return e.addEventListener(t, i, r), () => e.removeEventListener(t, i, r);
}
function u(o, s, c = 7) {
	let l = Math.max(2, o / 20), u = s * 1.4, d = (e, t, n, r, a) => Array.from({ length: o }, (u, d) => s * (n + r * i(d / o * l * t + a, c + e))), f = {
		height: d(40, .9, .34, .6, 40),
		factor: .22,
		gain: .55,
		fall: .22,
		edge: [
			".",
			":",
			",",
			"."
		],
		top: []
	}, p = {
		height: d(17, 1, .16, .85, 11),
		factor: .55,
		gain: .78,
		fall: .3,
		edge: [
			"^",
			"/",
			"\\",
			"-"
		],
		top: []
	}, m = {
		height: d(5, 1.15, .08, .75, 0),
		factor: 1,
		gain: 1,
		fall: .36,
		edge: [
			"^",
			"/",
			"\\",
			"-"
		],
		top: []
	}, h = [
		f,
		p,
		m
	], g = Math.round(o * .72), _ = Math.max(3, Math.round(o * .045)), v = _ / 1.8, y = (e) => ({
		col: g,
		row: Math.round(s * (.58 - .38 * t(n(e, 0, 1))))
	}), b = (e, t, r, i) => {
		let c = e.top[t] ?? s, l = e.top[Math.max(0, t - 1)] ?? c, u = e.top[Math.min(o - 1, t + 1)] ?? c, d = u - l, f = r - c;
		if (f === 0) return l > c && u > c ? e.edge[0] : d <= -1 ? e.edge[1] : d >= 1 ? e.edge[2] : e.edge[3];
		let p = n(.5 + d * .18, .15, 1), m = n(((e.height[t] ?? 0) - s * .55) / (s * .3), 0, 1);
		return a(e.gain * (p * Math.exp(-f / (s * e.fall)) + m * .6 * Math.exp(-f / 2.6)), i);
	};
	return {
		cols: o,
		rows: s,
		render: (i, l = 0) => {
			let d = n(i, 0, 1), g = d * u;
			for (let e of h) for (let t = 0; t < o; t += 1) e.top[t] = Math.round(s - 1 - (e.height[t] ?? 0) + g * e.factor);
			let x = s * .05 - 1 + 1.36 * s * d, S = Math.max(3, s * .13), C = l * .0011 + d * o * .35, w = y(d), T = Math.floor(l / 600), E = .004 + .024 * t(n(d * 1.2, 0, 1)), D = [];
			for (let t = 0; t < s; t += 1) {
				let n = "", i = Math.abs(t - x) < S, l = i ? 1 - Math.abs(t - x) / S : 0;
				for (let u = 0; u < o; u += 1) {
					let o = e(u * 977 + t * 131, c + 3);
					if (t >= (m.top[u] ?? s)) {
						n += b(m, u, t, o);
						continue;
					}
					if (i) {
						let e = (.62 * r(u * .085 + C + t * .9, c + 301) + .38 * r(u * .21 - C * 1.6 + t * 2.3, c + 302)) * (.55 + .45 * l);
						if (e > .45) {
							n += e > .66 ? "=" : e > .56 ? "~" : e > .5 ? "-" : ".";
							continue;
						}
					}
					if (t >= (p.top[u] ?? s)) {
						n += b(p, u, t, o);
						continue;
					}
					if (t >= (f.top[u] ?? s)) {
						n += b(f, u, t, o);
						continue;
					}
					let d = Math.hypot((u - w.col) / _, (t - w.row) / v);
					if (d < 1) n += a(1.15 - d * .9, .5);
					else {
						if (d < 2.6) {
							let e = a(.3 * (1 - (d - 1) / 1.6), o);
							if (e !== " ") {
								n += e;
								continue;
							}
						}
						if (e(u * 7919 + t * 104729, c + 99) < E * (1 - t / s)) {
							let r = Math.floor(e(u * 31 + t, c + 7) * 7);
							n += (T + r) % 5 == 0 ? "." : "*";
						} else n += " ";
					}
				}
				D.push(n);
			}
			return D;
		},
		sun: y
	};
}
var d = class {
	cols;
	rows;
	x;
	y;
	speed;
	phase;
	time = 0;
	constructor(t, n, r = 7) {
		this.cols = t, this.rows = n;
		let i = Math.max(12, Math.round(t * n / 90));
		this.x = new Float32Array(i), this.y = new Float32Array(i), this.speed = new Float32Array(i), this.phase = new Float32Array(i);
		for (let a = 0; a < i; a += 1) this.x[a] = e(a, r + 11) * t, this.y[a] = e(a, r + 12) * n, this.speed[a] = .6 + e(a, r + 13) * .9, this.phase[a] = e(a, r + 14) * Math.PI * 2;
	}
	update(t, r) {
		this.time += t;
		let i = 1.2 + 28 * n(r, 0, 1);
		for (let n = 0; n < this.x.length; n += 1) this.y[n] = (this.y[n] ?? 0) + i * (this.speed[n] ?? 1) * t, this.x[n] = (this.x[n] ?? 0) + (Math.sin(this.time * 1.3 + (this.phase[n] ?? 0)) * 1.1 + r * 2.5) * t, (this.y[n] ?? 0) >= this.rows && (this.y[n] = 0, this.x[n] = e(n + Math.floor(this.time * 10), 21) * this.cols), (this.x[n] ?? 0) >= this.cols && (this.x[n] = (this.x[n] ?? 0) - this.cols), (this.x[n] ?? 0) < 0 && (this.x[n] = (this.x[n] ?? 0) + this.cols);
	}
	apply(e, r) {
		let i = Math.floor(this.x.length * t(n(r * 1.4, 0, 1))), a = e.slice();
		for (let e = 0; e < i; e += 1) {
			let t = Math.floor(this.y[e] ?? 0), n = Math.floor(this.x[e] ?? 0), r = a[t];
			r === void 0 || n < 0 || n >= r.length || (a[t] = r.slice(0, n) + ((this.speed[e] ?? 1) > 1.15 ? "*" : ".") + r.slice(n + 1));
		}
		return a;
	}
}, f = .58;
function p(e, t) {
	let r = s("[data-climb-stage]", e), i = s("[data-climb-view]", e), a = s("[data-scene-base]", e), p = s("[data-scene-glow]", e), m = s("[data-climb-year]", e), h = s("[data-path]", e), g = s("[data-climber]", e);
	if (!r || !i || !a || !p || !h) return () => {};
	let _ = c(":scope > li", h), v = _.map((e, t) => ({
		item: e,
		year: Number(e.dataset.year) || 0,
		at: _.length > 1 ? (_.length - 1 - t) / (_.length - 1) : 0
	})), y = v.slice().sort((e, t) => e.at - t.at), b = null, x = null, S = {
		w: 8,
		h: 15
	}, C = [], w = () => !t && getComputedStyle(r).position === "sticky", T = () => {
		let e = parseFloat(getComputedStyle(a).fontSize) || 14, t = parseFloat(getComputedStyle(a).lineHeight) || e * 1.1;
		S = {
			w: o(a),
			h: t
		};
		let n = Math.max(20, Math.floor(i.clientWidth / S.w)), r = Math.max(10, Math.floor(i.clientHeight / S.h));
		(!b || b.cols !== n || b.rows !== r) && (b = u(n, r), x = new d(n, r)), C = _.map((e) => e.offsetTop + (parseFloat(getComputedStyle(e).paddingTop) || 0));
	}, E = () => {
		let t = e.offsetHeight - r.offsetHeight;
		return t <= 0 ? f : n(((parseFloat(getComputedStyle(r).top) || 0) - e.getBoundingClientRect().top) / t, 0, 1);
	}, D = (e) => {
		if (y.length === 0) return 0;
		let t = e * (y.length - 1), n = Math.floor(t), r = y[n]?.year ?? 0, i = y[Math.min(y.length - 1, n + 1)]?.year ?? r;
		return Math.round(r + (i - r) * (t - n));
	}, O = "", k = -1, A = -2, j = (e) => {
		let t = e.join("\n");
		t !== O && (O = t, a.textContent = t, p.textContent = t, i.classList.add("has-art"));
	}, M = (e) => {
		if (!b) return;
		let t = b.sun(e);
		if (i.style.setProperty("--gx", `${((t.col + .5) * S.w).toFixed(1)}px`), i.style.setProperty("--gy", `${((t.row + .5) * S.h).toFixed(1)}px`), m) {
			let t = D(e);
			t !== k && (k = t, m.textContent = String(t));
		}
		let n = e * (y.length - 1), r = Math.round(n), a = y.filter((t) => e >= t.at - .03).length, o = r * 100 + a;
		if ((o !== A || !w()) && (A = o, y.forEach((t, n) => {
			t.item.classList.toggle("on", !w() || e >= t.at - .03), t.item.classList.toggle("at", w() && n === r);
		})), g && C.length === _.length && C.length > 0) {
			let e = Math.floor(n), t = Math.min(y.length - 1, e + 1), r = (e) => C[_.length - 1 - e] ?? 0, i = r(e) + (r(t) - r(e)) * (n - e);
			g.style.transform = `translateY(${i.toFixed(1)}px)`;
		}
	}, N = () => {
		if (T(), b) {
			j(b.render(f, 0)), M(f);
			for (let e of v) e.item.classList.add("on");
			r.classList.remove("is-live");
		}
	}, P = [], F = new ResizeObserver(() => {
		I ? (T(), O = "") : N();
	});
	F.observe(i);
	let I = !1, L = 0, R = E(), z = performance.now(), B = 0, V = (e) => {
		L = requestAnimationFrame(V);
		let t = Math.min(.05, (e - z) / 1e3);
		if (z = e, !w()) {
			I = !1, cancelAnimationFrame(L), L = 0, N();
			return;
		}
		let r = E(), i = R;
		R += (r - R) * (1 - Math.exp(-t * 9)), Math.abs(r - R) < 4e-4 && (R = r);
		let a = n((t > 0 ? Math.abs(R - i) / t : 0) * 1.6, 0, 1);
		a < .01 && e - B < 66 || (B = e, b && x && (x.update(t, a), j(x.apply(b.render(R, e), R)), M(R)));
	}, H = () => {
		!L && I && (z = performance.now(), L = requestAnimationFrame(V));
	}, U = () => {
		cancelAnimationFrame(L), L = 0;
	}, W = () => {
		T(), w() ? (I = !0, r.classList.add("is-live"), R = E(), O = "", A = -2, H()) : N();
	}, G = new IntersectionObserver((e) => {
		I && (e.some((e) => e.isIntersecting) ? H() : U());
	}, { rootMargin: "200px 0px" });
	G.observe(e), P.push(l(document, "visibilitychange", () => document.hidden ? U() : H())), P.push(l(document, "mn:languagechange", () => b && T()));
	let K = document.fonts?.ready ?? Promise.resolve();
	return Promise.race([K, new Promise((e) => setTimeout(e, 1200))]).then(W), () => {
		U(), G.disconnect(), F.disconnect();
		for (let e of P) e();
	};
}
//#endregion
//#region src/lib/contact.ts
var m = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function h(e, t) {
	return e.name.trim().length === 0 || e.message.trim().length === 0 ? "required" : m.test(e.email.trim()) ? t ? null : "consent" : "email";
}
function g() {
	let e = s("[data-contact]");
	if (!e) return;
	let t = s("[data-contact-status]", e), n = s("button[type=\"submit\"]", e), r = (t) => {
		let n = document.documentElement.lang === "it" ? "It" : "En", r = `msg${t.charAt(0).toUpperCase()}${t.slice(1)}${n}`;
		return e.dataset[r] ?? "";
	}, i = (e, n) => {
		t && (t.textContent = r(e), n ? t.dataset.state = n : delete t.dataset.state);
	};
	l(e, "submit", async (t) => {
		t.preventDefault();
		let r = new FormData(e);
		if (String(r.get("_gotcha") ?? "").length > 0) {
			e.reset(), i("success", "success");
			return;
		}
		let a = s("input[name=\"consent\"]", e)?.checked ?? !1, o = h({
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
//#region src/lib/cursor.ts
function _() {
	if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
	let e = window.matchMedia("(prefers-reduced-motion: reduce)"), t = document.documentElement, n = document.createElement("div");
	n.className = "cursor", n.setAttribute("aria-hidden", "true");
	let r = document.createElement("span");
	r.className = "cursor-glyph", r.textContent = "+", n.append(r), document.body.append(n);
	let i = 0, a = 0, o = 0, s = 0, c = 0, u = !1, d = () => {
		n.style.transform = `translate3d(${o.toFixed(1)}px, ${s.toFixed(1)}px, 0) translate(-50%, -50%)`;
	}, f = () => {
		let t = e.matches ? 1 : .3;
		o += (i - o) * t, s += (a - s) * t, d(), c = Math.abs(i - o) > .1 || Math.abs(a - s) > .1 ? requestAnimationFrame(f) : 0;
	};
	l(window, "pointermove", (e) => {
		let r = e;
		if (r.pointerType !== "mouse") return;
		i = r.clientX, a = r.clientY, u || (u = !0, o = i, s = a, d(), t.classList.add("has-cursor"), n.classList.add("is-on"));
		let l = r.target instanceof Element ? r.target : null;
		n.classList.toggle("is-link", !!l?.closest("a, button, label")), n.classList.toggle("is-text", !!l?.closest("input:not([type=\"checkbox\"]), textarea")), c ||= requestAnimationFrame(f);
	}), l(document.documentElement, "mouseleave", () => n.classList.remove("is-on")), l(document.documentElement, "mouseenter", () => {
		u && n.classList.add("is-on");
	});
}
//#endregion
//#region src/lib/storage.ts
function v() {
	try {
		return window.localStorage;
	} catch {
		return null;
	}
}
function y(e, t, n) {
	try {
		e?.setItem(t, n);
	} catch {}
}
//#endregion
//#region src/lib/i18n.ts
var b = "mn:lang";
function x(e) {
	return e === "en" || e === "it";
}
function S(e) {
	try {
		let t = e?.getItem(b);
		return x(t) ? t : null;
	} catch {
		return null;
	}
}
function C(e) {
	let t = new URLSearchParams(e).get("lang");
	return x(t) ? t : null;
}
function w(e, t) {
	return C(e) ?? S(t) ?? "en";
}
function T(e, t) {
	let n = 0;
	for (let r of c("[data-en], [data-it]", e)) {
		let e = r.getAttribute(`data-${t}`);
		e !== null && (r.tagName === "TITLE" ? r.textContent = e : r.innerHTML = e, n += 1);
	}
	for (let [r, i] of [
		["content", "data-content"],
		["aria-label", "data-label"],
		["placeholder", "data-ph"]
	]) for (let a of c(`[${i}-en], [${i}-it]`, e)) {
		let e = a.getAttribute(`${i}-${t}`);
		e !== null && (a.setAttribute(r, e), n += 1);
	}
	return n;
}
function E() {
	let e = v(), t = C(window.location.search), n = w(window.location.search, e);
	t && y(e, b, t);
	let r = c("[data-set-lang]"), i = (e) => {
		document.documentElement.lang = e, T(document, e);
		for (let t of r) t.setAttribute("aria-pressed", String(t.dataset.setLang === e));
	};
	i(n);
	for (let t of r) l(t, "click", () => {
		let n = t.dataset.setLang;
		x(n) && n !== document.documentElement.lang && (y(e, b, n), i(n), document.dispatchEvent(new CustomEvent("mn:languagechange", { detail: n })));
	});
	return n;
}
//#endregion
//#region src/lib/mountains.ts
function D(e, t, r, a, o, s, c) {
	let l = [];
	for (let u = 0; u < e; u += 1) {
		let d = n(a + o * i(u / e * s + c, r), .06, .94);
		l.push(Math.round(t * (1 - d)));
	}
	return l;
}
function O(t, r, i = 7) {
	let o = Math.max(2, t / 22), s = D(t, r, i, .36, .7, o * .8, 40), c = D(t, r, i + 5, .1, 1, o, 0), l = [];
	for (let o = 0; o < r; o += 1) {
		let u = "";
		for (let l = 0; l < t; l += 1) {
			let d = e(l * 977 + o * 131, i + 3), f = c[l] ?? r, p = s[l] ?? r;
			if (o >= f) {
				let e = c[Math.max(0, l - 1)] ?? f, i = c[Math.min(t - 1, l + 1)] ?? f, s = i - e, p = o - f;
				if (p === 0) u += e > f && i > f ? "^" : s <= -1 ? "/" : s >= 1 ? "\\" : "-";
				else {
					let e = n(.5 + s * .18, .15, 1), t = n((r * .6 - f) / (r * .3), 0, 1);
					u += a(e * Math.exp(-p / (r * .36)) + t * .6 * Math.exp(-p / 2.6), d);
				}
			} else if (o >= p) {
				let e = s[Math.max(0, l - 1)] ?? p, i = (s[Math.min(t - 1, l + 1)] ?? p) - e, c = o - p;
				if (c === 0) u += i <= -1 ? ":" : i >= 1 ? "," : ".";
				else {
					let e = n(.5 + i * .18, .15, 1);
					u += a(.62 * e * Math.exp(-c / (r * .24)), d);
				}
			} else o < r * .45 && e(l * 7919 + o * 104729, i + 99) < .01 ? u += e(l * 31 + o, i + 7) < .2 ? "*" : "." : u += " ";
		}
		l.push(u);
	}
	return l;
}
function k(e) {
	let t = document.createElement("pre");
	return t.className = e, t;
}
function A(e, t) {
	let n = t.map((e, n) => {
		let r = document.createElement("span");
		return r.className = "ln", r.style.setProperty("--i", String(t.length - 1 - n)), r.textContent = e, r;
	});
	e.replaceChildren(...n);
}
function j(e) {
	let t = window.matchMedia("(prefers-reduced-motion: reduce)"), n = k("mtn-layer mtn-base"), r = k("mtn-layer mtn-glow");
	e.replaceChildren(n, r);
	let i = 0, a = !1, s = () => {
		if (e.clientWidth === 0) return;
		let t = Math.max(24, Math.floor(e.clientWidth / o(n)));
		if (t === i) return;
		i = t;
		let s = i < 64 ? 12 : i < 100 ? 16 : 18;
		e.style.setProperty("--rows", String(s)), a && (e.dataset.settled = "true"), a = !0;
		let c = O(i, s);
		A(n, c), A(r, c);
	}, c = {
		x: 0,
		y: 0
	}, u = {
		x: 0,
		y: 0
	}, d = -Infinity, f = 0, p = (t, n) => {
		e.style.setProperty("--gx", `${t.toFixed(1)}px`), e.style.setProperty("--gy", `${n.toFixed(1)}px`);
	}, m = () => {
		let t = e.getBoundingClientRect();
		c.x = t.width * .72, c.y = t.height * .55;
	}, h = (t) => {
		let n = e.getBoundingClientRect();
		t - d > 2500 && (c.x = n.width * (.5 + .38 * Math.sin(t / 6500)), c.y = n.height * .5), u.x += (c.x - u.x) * .08, u.y += (c.y - u.y) * .08, p(u.x, u.y), f = requestAnimationFrame(h);
	}, g = () => {
		f || t.matches || (f = requestAnimationFrame(h));
	}, _ = () => {
		cancelAnimationFrame(f), f = 0;
	}, v = [];
	v.push(l(window, "pointermove", (n) => {
		let r = n, i = e.getBoundingClientRect();
		c.x = r.clientX - i.left, c.y = r.clientY - i.top, d = performance.now(), t.matches && (u.x = c.x, u.y = c.y, p(u.x, u.y));
	}));
	let y = new IntersectionObserver((e) => {
		e.some((e) => e.isIntersecting) ? g() : _();
	});
	y.observe(e);
	let b = new ResizeObserver(() => s());
	b.observe(e), v.push(l(document, "visibilitychange", () => document.hidden ? _() : g())), m(), u.x = c.x, u.y = c.y, p(u.x, u.y);
	let x = document.fonts?.ready ?? Promise.resolve();
	return Promise.race([x, new Promise((e) => setTimeout(e, 1200))]).then(s), () => {
		_(), y.disconnect(), b.disconnect();
		for (let e of v) e();
	};
}
//#endregion
//#region src/lib/motion.ts
var M = "#%&*+-/<=>?@[]^_{|}~0123456789";
function N() {
	return document.documentElement.lang === "it" ? "it" : "en";
}
function P(e, t = 640) {
	let n = N(), r = e.dataset[n] ?? e.textContent ?? "";
	if (r.length === 0) return;
	e.setAttribute("aria-label", r);
	let i = performance.now(), a = 0, o = () => {
		window.clearInterval(a), e.removeAttribute("aria-label"), e.classList.add("is-decoded"), N() === n && (e.textContent = r);
	}, s = () => {
		if (N() !== n) {
			o();
			return;
		}
		let a = Math.min(1, (performance.now() - i) / t);
		if (a >= 1) {
			o();
			return;
		}
		let s = Math.floor(a * r.length), c = "";
		for (let e = 0; e < r.length; e += 1) {
			let t = r[e] ?? "";
			c += e < s || t === " " ? t : M[Math.floor(Math.random() * 30)] ?? "#";
		}
		e.textContent = c, e.classList.add("is-decoded");
	};
	s(), a = window.setInterval(s, 40);
}
function F() {
	let e = document.documentElement;
	if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return e.classList.remove("js-anim"), () => {};
	e.classList.add("js-anim");
	let t = [], n = new IntersectionObserver((e, t) => {
		let n = 0;
		for (let r of e) {
			if (!r.isIntersecting) continue;
			let e = r.target;
			t.unobserve(e), e.style.setProperty("--d", `${Math.min(n, 8) * 70}ms`), n += 1, e.classList.add("in"), e.hasAttribute("data-decode") && P(e);
		}
	}, {
		rootMargin: "0px 0px -12% 0px",
		threshold: .01
	});
	for (let e of c("[data-reveal], [data-decode]")) n.observe(e);
	let r = !1, i = () => {
		r = !1;
		let t = e.scrollHeight - window.innerHeight, n = t > 0 ? Math.min(1, Math.max(0, window.scrollY / t)) : 0;
		e.style.setProperty("--p", n.toFixed(4));
	}, a = () => {
		r || (r = !0, requestAnimationFrame(i));
	};
	return t.push(l(window, "scroll", a, { passive: !0 })), t.push(l(window, "resize", a, { passive: !0 })), i(), () => {
		n.disconnect();
		for (let e of t) e();
	};
}
//#endregion
//#region src/lib/theme.ts
var I = "mn:theme", L = {
	dark: "#0e1317",
	light: "#e9ece9"
};
function R(e) {
	return e === "dark" || e === "light";
}
function z(e) {
	try {
		let t = e?.getItem(I);
		return R(t) ? t : null;
	} catch {
		return null;
	}
}
function B(e, t) {
	return z(e) ?? (t ? "light" : "dark");
}
function V(e, t) {
	e.dataset.theme = t;
	let n = s("meta[name=\"theme-color\"]");
	n && (n.content = L[t]);
}
function H() {
	let e = v(), t = window.matchMedia("(prefers-color-scheme: light)").matches, n = document.documentElement.dataset.theme, r = R(n) ? n : B(e, t), i = c("[data-set-theme]"), a = (e) => {
		V(document.documentElement, e);
		for (let t of i) t.setAttribute("aria-pressed", String(t.dataset.setTheme === e));
	};
	a(r);
	for (let t of i) l(t, "click", () => {
		let n = t.dataset.setTheme;
		R(n) && (y(e, I, n), a(n), document.dispatchEvent(new CustomEvent("mn:themechange", { detail: n })));
	});
	return r;
}
//#endregion
//#region src/main.ts
function U() {
	H(), E(), g();
	let e = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	F();
	let t = s("[data-mountains]");
	t && j(t);
	let n = s("[data-climb]");
	n && p(n, e), _();
}
document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", U, { once: !0 }) : U();
//#endregion
