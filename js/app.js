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
var _ = [
	".",
	":",
	"*",
	"+",
	"'",
	"`"
];
function v() {
	let e = document.createElement("canvas");
	e.className = "embers", e.setAttribute("aria-hidden", "true"), document.body.append(e);
	let t = e.getContext("2d");
	if (!t) return () => {};
	let n = [], r = 1, i = 0, a = 0, o = "#f4909c", s = 0, c = null, u = () => {
		r = Math.min(2, window.devicePixelRatio || 1), e.width = Math.round(window.innerWidth * r), e.height = Math.round(window.innerHeight * r), e.style.width = `${window.innerWidth}px`, e.style.height = `${window.innerHeight}px`;
	};
	u(), l(window, "resize", u, { passive: !0 });
	let d = (e) => {
		let s = Math.min(.05, (e - a) / 1e3);
		a = e, t.setTransform(r, 0, 0, r, 0, 0), t.clearRect(0, 0, window.innerWidth, window.innerHeight), t.fillStyle = o, t.textAlign = "center", t.textBaseline = "middle";
		for (let e = n.length - 1; e >= 0; --e) {
			let r = n[e];
			r && (r.age += s, r.age >= r.life ? n.splice(e, 1) : (r.vy *= .985, r.x += r.vx * s, r.y += r.vy * s, t.globalAlpha = (1 - r.age / r.life) ** 1.2, t.font = `700 ${r.size}px 'Space Mono', monospace`, t.fillText(r.glyph, r.x, r.y)));
		}
		t.globalAlpha = 1, i = n.length > 0 ? requestAnimationFrame(d) : 0, i === 0 && t.clearRect(0, 0, window.innerWidth, window.innerHeight);
	};
	return (e, t) => {
		performance.now() - s > 400 && (s = performance.now(), o = getComputedStyle(document.documentElement).getPropertyValue("--glow").trim() || o);
		let r = c ? Math.hypot(e - c.x, t - c.y) : 0, l = c ? Math.min(4, Math.floor(r / 16)) : 0;
		for (let r = 0; r < l && n.length < 90; r += 1) {
			let i = (r + 1) / (l + 1);
			n.push({
				x: c ? c.x + (e - c.x) * i + (Math.random() - .5) * 6 : e,
				y: c ? c.y + (t - c.y) * i + (Math.random() - .5) * 6 : t,
				vx: (Math.random() - .5) * 26,
				vy: -(14 + Math.random() * 34),
				age: 0,
				life: .7 + Math.random() * .8,
				size: 12 + Math.random() * 7,
				glyph: _[Math.floor(Math.random() * _.length)] ?? "."
			});
		}
		(l > 0 || !c) && (c = {
			x: e,
			y: t
		}), !i && n.length > 0 && (a = performance.now(), i = requestAnimationFrame(d));
	};
}
function y() {
	if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
	let e = window.matchMedia("(prefers-reduced-motion: reduce)"), t = document.documentElement, n = e.matches ? null : v(), r = document.createElement("div");
	r.className = "cursor", r.setAttribute("aria-hidden", "true");
	let i = document.createElement("span");
	i.className = "cursor-glyph", i.textContent = "+", r.append(i), document.body.append(r);
	let a = 0, o = 0, s = 0, c = 0, u = 0, d = !1, f = () => {
		r.style.transform = `translate3d(${s.toFixed(1)}px, ${c.toFixed(1)}px, 0) translate(-50%, -50%)`;
	}, p = () => {
		let t = e.matches ? 1 : .3;
		s += (a - s) * t, c += (o - c) * t, f(), u = Math.abs(a - s) > .1 || Math.abs(o - c) > .1 ? requestAnimationFrame(p) : 0;
	};
	l(window, "pointermove", (e) => {
		let l = e;
		if (l.pointerType !== "mouse") return;
		a = l.clientX, o = l.clientY, d || (d = !0, s = a, c = o, f(), t.classList.add("has-cursor"), r.classList.add("is-on"));
		let m = l.target instanceof Element ? l.target : null;
		r.classList.toggle("is-link", !!m?.closest("a, button, label"));
		let h = !!m?.closest("[data-world-view]");
		h !== r.classList.contains("is-drag") && (r.classList.toggle("is-drag", h), i.textContent = h ? "<+>" : "+");
		let g = !!m?.closest("input:not([type=\"checkbox\"]), textarea");
		r.classList.toggle("is-text", g), g || n?.(a, o), u ||= requestAnimationFrame(p);
	}), l(document.documentElement, "mouseleave", () => r.classList.remove("is-on")), l(document.documentElement, "mouseenter", () => {
		d && r.classList.add("is-on");
	});
}
//#endregion
//#region src/lib/storage.ts
function b() {
	try {
		return window.localStorage;
	} catch {
		return null;
	}
}
function x(e, t, n) {
	try {
		e?.setItem(t, n);
	} catch {}
}
//#endregion
//#region src/lib/i18n.ts
var S = "mn:lang";
function C(e) {
	return e === "en" || e === "it";
}
function w(e) {
	try {
		let t = e?.getItem(S);
		return C(t) ? t : null;
	} catch {
		return null;
	}
}
function T(e) {
	let t = new URLSearchParams(e).get("lang");
	return C(t) ? t : null;
}
function E(e, t) {
	return T(e) ?? w(t) ?? "en";
}
function D(e, t) {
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
function O() {
	let e = b(), t = T(window.location.search), n = E(window.location.search, e);
	t && x(e, S, t);
	let r = c("[data-set-lang]"), i = (e) => {
		document.documentElement.lang = e, D(document, e);
		for (let t of r) t.setAttribute("aria-pressed", String(t.dataset.setLang === e));
	};
	i(n);
	for (let t of r) l(t, "click", () => {
		let n = t.dataset.setLang;
		C(n) && n !== document.documentElement.lang && (x(e, S, n), i(n), document.dispatchEvent(new CustomEvent("mn:languagechange", { detail: n })));
	});
	return n;
}
//#endregion
//#region src/lib/motion.ts
var k = "#%&*+-/<=>?@[]^_{|}~0123456789";
function A() {
	return document.documentElement.lang === "it" ? "it" : "en";
}
function j(e, t = 640) {
	let n = A(), r = e.dataset[n] ?? e.textContent ?? "";
	if (r.length === 0) return;
	e.setAttribute("aria-label", r);
	let i = performance.now(), a = 0, o = () => {
		window.clearInterval(a), e.removeAttribute("aria-label"), e.classList.add("is-decoded"), A() === n && (e.textContent = r);
	}, s = () => {
		if (A() !== n) {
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
			c += e < s || t === " " ? t : k[Math.floor(Math.random() * 30)] ?? "#";
		}
		e.textContent = c, e.classList.add("is-decoded");
	};
	s(), a = window.setInterval(s, 40);
}
function M() {
	let e = document.documentElement;
	if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return e.classList.remove("js-anim"), () => {};
	e.classList.add("js-anim");
	let t = [], n = new IntersectionObserver((e, t) => {
		let n = 0;
		for (let r of e) {
			if (!r.isIntersecting) continue;
			let e = r.target;
			t.unobserve(e), e.style.setProperty("--d", `${Math.min(n, 8) * 70}ms`), n += 1, e.classList.add("in"), e.hasAttribute("data-decode") && j(e);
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
//#region src/lib/play.ts
var N = 120, P = 46, F = 170, I = 13;
function L(e, t, n = N, r = P) {
	let i = Math.hypot(e, t);
	if (i >= n) return {
		x: 0,
		y: 0
	};
	let a = i < .001 ? {
		x: 0,
		y: -1
	} : {
		x: e / i,
		y: t / i
	}, o = (1 - i / n) ** 2 * r;
	return {
		x: a.x * o,
		y: a.y * o
	};
}
function R(e, t, n, r) {
	e.vx += (F * (t - e.x) - I * e.vx) * r, e.vy += (F * (n - e.y) - I * e.vy) * r, e.x += e.vx * r, e.y += e.vy * r;
}
var z = (e) => Math.abs(e.x) < .05 && Math.abs(e.y) < .05 && Math.abs(e.vx) < .05 && Math.abs(e.vy) < .05;
function B(e, t) {
	let r = e.textContent ?? "";
	if (e.classList.add("is-ready"), t || r.length === 0) return () => {};
	e.setAttribute("aria-label", r);
	let i = [], a = r.split(" "), o = [];
	a.forEach((e, t) => {
		let n = document.createElement("span");
		n.className = "word", n.setAttribute("aria-hidden", "true");
		for (let t of e) {
			let e = document.createElement("span");
			e.className = "ch", e.textContent = t, n.append(e), i.push({
				el: e,
				spring: {
					x: 0,
					y: 0,
					vx: 0,
					vy: 0
				},
				cx: 0,
				cy: 0,
				delay: i.length * .055,
				shown: !1
			});
		}
		o.push(n), t < a.length - 1 && o.push(document.createTextNode(" "));
	}), e.replaceChildren(...o);
	let s = () => {
		for (let e of i) {
			let t = e.el.getBoundingClientRect();
			e.cx = t.left + t.width / 2 + window.scrollX - e.spring.x, e.cy = t.top + t.height / 2 + window.scrollY - e.spring.y;
		}
	}, c = {
		x: -9999,
		y: -9999,
		near: !1
	}, u = window.matchMedia("(hover: hover) and (pointer: fine)").matches, d = 0, f = 0, p = 0, m = [], h = (e) => {
		let { x: t, y: r, vx: i } = e.spring;
		e.el.style.transform = `translate3d(${t.toFixed(2)}px, ${r.toFixed(2)}px, 0) rotate(${n(i * .04, -18, 18).toFixed(2)}deg)`;
	}, g = (e) => {
		d = 0;
		let t = Math.min(.032, (e - f) / 1e3);
		f = e, p += t;
		let n = !1;
		for (let e of i) {
			if (!e.shown) {
				if (p < e.delay) {
					n = !0;
					continue;
				}
				e.shown = !0, e.spring.y = -70 - e.delay % .3 * 120, e.el.style.opacity = "1";
			}
			let r = 0, i = 0;
			if (u && c.near) {
				let t = L(e.cx - window.scrollX - c.x, e.cy - window.scrollY - c.y);
				r = t.x, i = t.y;
			}
			R(e.spring, r, i, t / 2), R(e.spring, r, i, t / 2), h(e), (!z(e.spring) || r !== 0 || i !== 0) && (n = !0);
		}
		n && (d = requestAnimationFrame(g));
	}, _ = () => {
		d ||= (f = performance.now(), requestAnimationFrame(g));
	};
	for (let e of i) e.el.style.opacity = "0";
	let v = document.fonts?.ready ?? Promise.resolve();
	return Promise.race([v, new Promise((e) => setTimeout(e, 1200))]).then(() => {
		s(), _();
	}), m.push(l(window, "resize", s, { passive: !0 })), u && m.push(l(window, "pointermove", (t) => {
		let n = t;
		if (n.pointerType !== "mouse") return;
		c.x = n.clientX, c.y = n.clientY;
		let r = e.getBoundingClientRect(), i = n.clientX > r.left - N && n.clientX < r.right + N && n.clientY > r.top - N && n.clientY < r.bottom + N;
		(i || c.near) && (c.near = i, _());
	})), () => {
		cancelAnimationFrame(d);
		for (let e of m) e();
	};
}
//#endregion
//#region src/lib/theme.ts
var V = "mn:theme", H = {
	dark: "#0e1317",
	light: "#e9ece9"
};
function U(e) {
	return e === "dark" || e === "light";
}
function W(e) {
	try {
		let t = e?.getItem(V);
		return U(t) ? t : null;
	} catch {
		return null;
	}
}
function G(e, t) {
	return W(e) ?? (t ? "light" : "dark");
}
function K(e, t) {
	e.dataset.theme = t;
	let n = s("meta[name=\"theme-color\"]");
	n && (n.content = H[t]);
}
function q() {
	let e = b(), t = window.matchMedia("(prefers-color-scheme: light)").matches, n = document.documentElement.dataset.theme, r = U(n) ? n : G(e, t), i = c("[data-set-theme]"), a = (e) => {
		K(document.documentElement, e);
		for (let t of i) t.setAttribute("aria-pressed", String(t.dataset.setTheme === e));
	};
	a(r);
	for (let t of i) l(t, "click", () => {
		let n = t.dataset.setTheme;
		U(n) && (x(e, V, n), a(n), document.dispatchEvent(new CustomEvent("mn:themechange", { detail: n })));
	});
	return r;
}
//#endregion
//#region src/lib/ambient.ts
var J = 1.8;
function ee(e) {
	let t = e >>> 0;
	return () => {
		t = t + 1831565813 >>> 0;
		let e = t;
		return e = Math.imul(e ^ e >>> 15, e | 1), e ^= e + Math.imul(e ^ e >>> 7, e | 61), ((e ^ e >>> 14) >>> 0) / 4294967296;
	};
}
var Y = 1.1, te = class {
	cols;
	rows;
	line;
	random;
	birds = [];
	meteors = [];
	ripples = [];
	nextBird = 4;
	nextMeteor = 3;
	clock = 0;
	constructor(e, t, n, r = 3) {
		this.cols = e, this.rows = t, this.line = n, this.random = ee(r);
	}
	get busy() {
		return this.birds.length + this.meteors.length + this.ripples.length > 0;
	}
	ripple(e, t) {
		this.ripples.push({
			col: e,
			row: t,
			age: 0
		}), this.ripples.length > 6 && this.ripples.shift();
	}
	update(e, t) {
		this.clock += e, this.nextBird -= e, this.nextBird <= 0 && (this.nextBird = 9 + this.random() * 14, t.day > .6 && this.spawnFlock());
		for (let t of this.birds) t.x += t.speed * e, t.y += Math.sin(this.clock * .9 + t.phase) * .35 * e;
		this.birds = t.day < .25 ? [] : this.birds.filter((e) => e.x < this.cols + 6), this.nextMeteor -= e, this.nextMeteor <= 0 && (this.nextMeteor = 5 + this.random() * 9, t.stars > .6 && this.spawnMeteor());
		for (let t of this.meteors) t.age += e, t.x += t.vx * e, t.y += t.vy * e;
		this.meteors = this.meteors.filter((e) => e.age < e.life);
		for (let t of this.ripples) t.age += e;
		this.ripples = this.ripples.filter((e) => e.age < Y);
	}
	apply(e) {
		let t = Math.floor(this.clock * 4);
		for (let n of this.birds) this.put(e, n.x, n.y, (t + Math.floor(n.phase)) % 2 == 0 ? "v" : "~", !1);
		for (let t of this.meteors) {
			let n = 1 - t.age / t.life, r = Math.max(1, Math.round(5 * n)), i = Math.hypot(t.vx, t.vy);
			for (let n = 0; n < r; n += 1) {
				let r = n * .9 / i, a = n === 0 ? "*" : n < 2 ? "+" : n < 4 ? "-" : ".";
				this.put(e, t.x - t.vx * r, t.y - t.vy * r, a, !1);
			}
		}
		for (let t of this.ripples) {
			let n = t.age * 20, r = t.age < .3 ? "o" : ".";
			this.ring(e, t, n, r), n > 5 && this.ring(e, t, n - 4.5, ".");
		}
	}
	ring(e, t, n, r) {
		let i = Math.max(10, Math.round(n * 6));
		for (let a = 0; a < i; a += 1) {
			let o = a / i * Math.PI * 2;
			this.put(e, t.col + Math.cos(o) * n, t.row + Math.sin(o) * n / J, r, !0);
		}
	}
	spawnFlock() {
		let e = 3 + Math.floor(this.random() * 3), t = this.line * (.25 + this.random() * .3), n = 3.5 + this.random() * 2;
		for (let r = 0; r < e; r += 1) this.birds.push({
			x: -2 - r * 3,
			y: t + (r % 2 == 0 ? 1 : -1) * r * .5,
			speed: n * (.95 + this.random() * .1),
			phase: this.random() * 6
		});
	}
	spawnMeteor() {
		this.meteors.push({
			x: this.cols * (.1 + this.random() * .6),
			y: this.line * (.05 + this.random() * .3),
			vx: 26 + this.random() * 10,
			vy: 11 + this.random() * 5,
			age: 0,
			life: .55 + this.random() * .3
		});
	}
	put(e, t, n, r, i) {
		let a = Math.round(t), o = Math.round(n);
		if (o < 0 || o >= this.rows || a < 0 || a >= this.cols) return;
		let s = e.ground[o], c = e.air[o];
		if (s !== void 0 && c !== void 0) {
			if (s[a] !== " ") {
				if (!i) return;
				e.ground[o] = `${s.slice(0, a)} ${s.slice(a + 1)}`;
			}
			e.air[o] = `${c.slice(0, a)}${r}${c.slice(a + 1)}`;
		}
	}
}, ne = 70, X = 1.8;
function re(t, o, s = 7) {
	let c = Math.round(o * .62), l = Math.max(2, t / 30), u = Math.max(1, Math.round(t * 360 / 200)), d = (e, n, r, a, c, u, d, f) => {
		let p = Array.from({ length: t }, (u, d) => o * (r + a * i(d / t * l * n + c, s + e)));
		return {
			height: p,
			top: p.map((e) => Math.round(o - 1 - e)),
			gain: u,
			fall: d,
			edge: f
		};
	}, f = d(40, .8, .26, .5, 40, .62, .16, [
		".",
		":",
		",",
		"."
	]), p = d(17, 1, .12, .5, 11, .82, .2, [
		"^",
		"/",
		"\\",
		"-"
	]), m = d(5, 1.15, .04, .4, 0, 1, .24, [
		"^",
		"/",
		"\\",
		"-"
	]), h = (e) => ({
		col: Math.round(t * (.5 + e.azimuth / 200)),
		row: Math.round(c - e.altitude / ne * c * .8)
	}), g = Math.max(3, t * .032), _ = Math.max(2.4, t * .034);
	return {
		cols: t,
		rows: o,
		line: c,
		cellOf: h,
		render: (i, l = 0) => {
			let d = h(i.sun), v = h(i.moon), y = i.sun.altitude > -2.5, b = i.moon.altitude > -2.5, x = i.day > .05 || i.warm > .1 ? d.col : b ? v.col : Math.round(t * .72), S = n(i.day + (b ? .28 * i.moon.lit * (1 - i.day) : 0), 0, 1), C = Math.round(i.turn * (360 / 200) * t), w = .03 * i.stars, T = .5 + .14 * (1 - i.day), E = 2 * Math.PI * i.moon.cycle, D = Math.sin(E), O = Math.cos(E), k = Math.floor(l / 650), A = l * 9e-4, j = [{
				row: c * .3,
				thick: Math.max(2.5, o * .08),
				seed: 301,
				speed: 1
			}, {
				row: c * .58,
				thick: Math.max(2.5, o * .07),
				seed: 311,
				speed: 1.7
			}], M = (e, r, s, c) => {
				let l = e.top[r] ?? o, u = e.top[Math.max(0, r - 1)] ?? l, d = e.top[Math.min(t - 1, r + 1)] ?? l, f = d - u, p = s - l;
				if (p === 0) return u > l && d > l ? e.edge[0] : f <= -1 ? e.edge[1] : f >= 1 ? e.edge[2] : e.edge[3];
				let m = f * (x >= r ? 1 : -1), h = n(.5 + m * .2, .12, 1), g = n(((e.height[r] ?? 0) - o * .3) / (o * .16), 0, 1), _ = i.warm * (m > 0 ? .24 : .05);
				return a(e.gain * (.17 + .83 * h * S + _) * Math.exp(-p / (o * e.fall)) + g * (.3 + .5 * S) * .6 * Math.exp(-p / 2.6) * e.gain, c);
			}, N = (t, n, l) => {
				if (y) {
					let e = Math.hypot((t - d.col) / g, (n - d.row) * X / g);
					if (e < 1) return a(1.15 - e * .9, .5);
				}
				if (b) {
					let e = (t - v.col) / _, r = (n - v.row) * X / _, o = e * e + r * r;
					if (o < 1) {
						let t = e * D - Math.sqrt(1 - o) * O;
						return t > 0 ? a((.4 + .75 * t) * (1 - .55 * i.day), .5) : o > .55 && i.day < .6 ? "." : " ";
					}
				}
				for (let e of j) {
					let i = Math.abs(n - e.row);
					if (i >= e.thick) continue;
					let a = 1 - i / e.thick, o = A * e.speed * 40, c = (.62 * r(t * .085 + o + n * .9, s + e.seed) + .38 * r(t * .21 - o * 1.6 + n * 2.3, s + e.seed + 1)) * (.55 + .45 * a);
					if (c > T) return c > T + .2 ? "=" : c > T + .1 ? "~" : c > T + .04 ? "-" : ".";
				}
				if (y) {
					let e = Math.hypot((t - d.col) / g, (n - d.row) * X / g);
					if (e < 2.6) {
						let t = a(.3 * (1 - (e - 1) / 1.6), l);
						if (t !== " ") return t;
					}
				}
				if (w > 0 && n < c) {
					let r = ((t - C) % u + u) % u, i = c * (.5 + .34 * Math.sin(r / u * Math.PI * 2)), a = 1 + 2.2 * Math.exp(-(((n - i) / (o * .1)) ** 2));
					if (e(r * 7919 + n * 104729, s + 99) < w * a * (1 - n / c * .5)) {
						let t = e(r * 31 + n * 17, s + 7);
						return (k + Math.floor(t * 7)) % 7 == 0 ? "." : t < .16 ? "*" : t < .5 ? "+" : ".";
					}
				}
				return " ";
			}, P = [], F = [];
			for (let n = 0; n < o; n += 1) {
				let r = "", i = "";
				for (let a = 0; a < t; a += 1) {
					let t = e(a * 977 + n * 131, s + 3), c = n >= (m.top[a] ?? o) ? M(m, a, n, t) : n >= (p.top[a] ?? o) ? M(p, a, n, t) : n >= (f.top[a] ?? o) ? M(f, a, n, t) : null;
					c === null ? (r += " ", i += N(a, n, t)) : (r += c, i += " ");
				}
				P.push(r), F.push(i);
			}
			return {
				ground: P,
				air: F,
				sun: y ? d : null,
				moon: b ? v : null
			};
		}
	};
}
function ie(e) {
	return e.ground.map((t, n) => {
		let r = e.air[n] ?? "", i = "";
		for (let e = 0; e < t.length; e += 1) {
			let n = t[e] ?? " ";
			i += n === " " ? r[e] ?? " " : n;
		}
		return i;
	});
}
//#endregion
//#region src/lib/sky.ts
var ae = {
	lat: 46.0679,
	lng: 11.1211
}, Z = Math.PI / 180, oe = 864e5, se = 2440588, ce = 2451545, Q = Z * 23.4397, le = 149598e3, ue = (e) => e.getTime() / oe - .5 + se - ce, de = (e, t) => Math.atan2(Math.sin(e) * Math.cos(Q) - Math.tan(t) * Math.sin(Q), Math.cos(e)), fe = (e, t) => Math.asin(Math.sin(t) * Math.cos(Q) + Math.cos(t) * Math.sin(Q) * Math.sin(e)), pe = (e, t) => Z * (280.16 + 360.9856235 * e) - t;
function me(e) {
	let t = Z * (357.5291 + .98560028 * e), n = t + Z * (1.9148 * Math.sin(t) + .02 * Math.sin(2 * t) + 3e-4 * Math.sin(3 * t)) + Z * 102.9372 + Math.PI;
	return {
		ra: de(n, 0),
		dec: fe(n, 0),
		dist: le
	};
}
function he(e) {
	let t = Z * (218.316 + 13.176396 * e), n = Z * (134.963 + 13.064993 * e), r = Z * (93.272 + 13.22935 * e), i = t + Z * 6.289 * Math.sin(n), a = Z * 5.128 * Math.sin(r);
	return {
		ra: de(i, a),
		dec: fe(i, a),
		dist: 385001 - 20905 * Math.cos(n)
	};
}
function ge(e, t, n) {
	let r = Math.atan2(Math.sin(e), Math.cos(e) * Math.sin(t) - Math.tan(n) * Math.cos(t));
	return {
		altitude: Math.asin(Math.sin(t) * Math.sin(n) + Math.cos(t) * Math.cos(n) * Math.cos(e)) / Z,
		azimuth: r / Z
	};
}
function _e(e) {
	let t = e.azimuth < 0;
	return e.altitude >= 5 ? "day" : e.altitude >= -4 ? "glow" : e.altitude >= -12 ? t ? "dawn" : "dusk" : "night";
}
function ve(e, r = ae) {
	let i = ue(e), a = Z * r.lat, o = pe(i, Z * -r.lng), s = me(i), c = he(i), l = ge(o - s.ra, a, s.dec), u = ge(o - c.ra, a, c.dec), d = Math.acos(Math.sin(s.dec) * Math.sin(c.dec) + Math.cos(s.dec) * Math.cos(c.dec) * Math.cos(s.ra - c.ra)), f = Math.atan2(s.dist * Math.sin(d), c.dist - s.dist * Math.cos(d)), p = Math.atan2(Math.cos(s.dec) * Math.sin(s.ra - c.ra), Math.sin(s.dec) * Math.cos(c.dec) - Math.cos(s.dec) * Math.sin(c.dec) * Math.cos(s.ra - c.ra)), m = (1 + Math.cos(f)) / 2, h = .5 + .5 * f * (p < 0 ? -1 : 1) / Math.PI, g = (o / (2 * Math.PI) % 1 + 1) % 1;
	return {
		sun: l,
		moon: {
			...u,
			lit: m,
			cycle: h
		},
		day: t(n((l.altitude + 4) / 14, 0, 1)),
		stars: 1 - t(n((l.altitude + 14) / 12, 0, 1)),
		warm: Math.exp(-(((l.altitude + 1.5) / 5) ** 2)),
		phase: _e(l),
		turn: g
	};
}
//#endregion
//#region src/lib/world.ts
var $ = 36e5, ye = 12 * $, be = $ / .9, xe = -5 * $, Se = 80, Ce = class {
	offset = 0;
	momentum = 0;
	playing = !1;
	held = !1;
	tween = null;
	get moving() {
		return this.tween !== null || this.held || this.playing || Math.abs(this.momentum) > 0;
	}
	goTo(e, t, n) {
		this.momentum = 0, t <= 0 ? (this.offset = e, this.tween = null) : this.tween = {
			from: this.offset,
			to: e,
			start: n,
			length: t
		};
	}
	hold() {
		this.held = !0, this.tween = null, this.momentum = 0;
	}
	dragBy(e) {
		this.offset += e;
	}
	release(e) {
		this.held = !1, this.momentum = e;
	}
	advance(e, t) {
		if (this.tween) {
			let { from: e, to: r, start: i, length: a } = this.tween, o = n((t - i) / a, 0, 1);
			this.offset = e + (r - e) * (1 - (1 - o) ** 3), o >= 1 && (this.tween = null);
		} else this.held || (this.offset += (this.momentum + (this.playing ? be : 0)) * e, this.momentum *= Math.exp(-e * 3.2), Math.abs(this.momentum) < 2e5 && (this.momentum = 0));
	}
}, we = {
	en: {
		night: "night",
		dawn: "dawn",
		glow: "alpenglow",
		day: "day",
		dusk: "dusk"
	},
	it: {
		night: "notte",
		dawn: "alba",
		glow: "enrosadira",
		day: "giorno",
		dusk: "tramonto"
	}
};
function Te(e, t, n) {
	let r = [
		"Trento",
		new Intl.DateTimeFormat(n === "it" ? "it-IT" : "en-GB", {
			timeZone: "Europe/Rome",
			weekday: "short",
			hour: "2-digit",
			minute: "2-digit",
			hourCycle: "h23"
		}).format(e).replace(",", ""),
		we[n][t.phase]
	];
	return t.moon.altitude > 0 && r.push(`${n === "it" ? "luna" : "moon"} ${Math.round(t.moon.lit * 100)}%`), r.join(" · ");
}
function Ee() {
	return document.documentElement.lang === "it" ? "it" : "en";
}
function De(e, t) {
	let r = s("[data-world-view]", e), i = s("[data-world-ground]", e), a = s("[data-world-air]", e), u = s("[data-world-glow]", e), d = s("[data-world-clock]", e), f = s(".world-hud", e);
	if (!r || !i || !a || !u) return () => {};
	let p = s("[data-world-now]", e), m = s("[data-world-play]", e), h = c("[data-world-step]", e), g = new Ce(), _ = [], v = null, y = null, b = ve(/* @__PURE__ */ new Date()), x = null, S = 8, C = 14, w = 0, T = 0, E = 0, D = !1, O = 0, k = 0, A = "", j = -1, M = null, N = !1, P = {
		x: 0,
		y: 0
	}, F = {
		x: 0,
		y: 0
	}, I = -Infinity, L = () => new Date(Date.now() + g.offset), R = (e) => e ? {
		x: (e.col + .5) * S,
		y: (e.row + .5) * C
	} : null, z = () => {
		if (d) {
			let e = Te(L(), b, Ee());
			e !== A && (A = e, d.textContent = e);
		}
		if (p) {
			let e = Math.abs(g.offset) > 3e4 || g.playing;
			e !== M && (M = e, p.disabled = !e);
		}
	}, B = (t) => {
		if (!v) return;
		b = ve(L());
		let n = v.render(b, t);
		y?.apply(n), x = n, i.textContent = n.ground.join("\n"), a.textContent = n.air.join("\n"), u.textContent = ie(n).join("\n"), Math.abs(b.warm - j) > .01 && (j = b.warm, e.style.setProperty("--warm", b.warm.toFixed(2))), z();
	}, V = () => {
		e.style.setProperty("--gx", `${F.x.toFixed(1)}px`), e.style.setProperty("--gy", `${F.y.toFixed(1)}px`);
	}, H = (e) => {
		if (e - I > 2500) {
			let e = R(x?.sun ?? x?.moon ?? null);
			P.x = e?.x ?? w * S * .5, P.y = e?.y ?? T * C * .4;
		}
		let t = P.x - F.x, n = P.y - F.y;
		return F.x += t * .08, F.y += n * .08, V(), Math.abs(t) > .5 || Math.abs(n) > .5;
	}, U = (e) => {
		if (E = 0, !N || !D || document.hidden) return;
		let t = n((e - O) / 1e3, 0, .1);
		O = e, g.advance(t, e), y?.update(t, b);
		let r = H(e);
		(g.moving || y?.busy || r || e - k >= Se) && (k = e, B(e)), E = requestAnimationFrame(U);
	}, W = () => {
		N && (t ? E ||= requestAnimationFrame((e) => {
			E = 0, g.advance(0, e), B(e);
		}) : E || !D || document.hidden || (O = performance.now(), E = requestAnimationFrame(U)));
	}, G = () => {
		cancelAnimationFrame(E), E = 0;
	}, K = () => {
		let e = r.clientWidth;
		if (e === 0) return;
		S = o(i), C = (Number.parseFloat(getComputedStyle(i).fontSize) || 12) * 1.1;
		let t = n(Math.floor(e / S), 24, 220), a = r.getBoundingClientRect().top + window.scrollY, s = window.innerHeight - a - (f?.offsetHeight ?? 72) - 12, c = n(Math.floor(s / C), 16, t < 64 ? 22 : 30);
		(t !== w || c !== T) && (w = t, T = c, v = re(w, T), y = new te(w, T, v.line), r.style.setProperty("--rows", String(T)), B(performance.now()));
	}, q = {
		id: -1,
		x: 0,
		lastX: 0,
		lastT: 0,
		moved: !1
	}, J = 0, ee = () => ye / Math.max(1, r.clientWidth), Y = () => e.setAttribute("data-touched", "true");
	_.push(l(r, "pointerdown", (e) => {
		let t = e;
		(t.pointerType !== "mouse" || t.button === 0) && (q.id = t.pointerId, q.x = t.clientX, q.lastX = t.clientX, q.lastT = t.timeStamp, q.moved = !1, J = 0, r.setPointerCapture(t.pointerId));
	}), l(r, "pointermove", (e) => {
		let t = e;
		if (t.pointerId !== q.id || (!q.moved && Math.abs(t.clientX - q.x) > 5 && (q.moved = !0, g.hold(), r.classList.add("is-dragging"), Y()), !q.moved)) return;
		let n = t.clientX - q.lastX, i = Math.max(1, t.timeStamp - q.lastT) / 1e3;
		J = J * .6 + n / i * ee() * .4, g.dragBy(n * ee()), q.lastX = t.clientX, q.lastT = t.timeStamp, W();
	}));
	let ne = (e) => {
		let i = e;
		if (i.pointerId === q.id) {
			if (q.id = -1, r.classList.remove("is-dragging"), q.moved) g.release(i.timeStamp - q.lastT > 90 || i.type === "pointercancel" ? 0 : n(J, -12 * $, 12 * $));
			else if (i.type === "pointerup" && y && !t) {
				let e = r.getBoundingClientRect();
				y.ripple(Math.round((i.clientX - e.left) / S), Math.round((i.clientY - e.top) / C)), Y();
			}
			W();
		}
	};
	_.push(l(r, "pointerup", ne), l(r, "pointercancel", ne)), _.push(l(window, "pointermove", (e) => {
		let n = e;
		if (n.pointerType === "touch") return;
		let i = r.getBoundingClientRect();
		P.x = n.clientX - i.left, P.y = n.clientY - i.top, I = performance.now(), t ? (F.x = P.x, F.y = P.y, V()) : W();
	}));
	for (let e of h) _.push(l(e, "click", () => {
		let n = Number(e.dataset.worldStep) || 0;
		g.goTo(g.offset + n * $, t ? 0 : 520, performance.now()), Y(), W();
	}));
	p && _.push(l(p, "click", () => {
		g.playing = !1, X(), g.goTo(0, t ? 0 : 900, performance.now()), W();
	}));
	let X = () => {
		if (!m) return;
		m.setAttribute("aria-pressed", String(g.playing));
		let e = g.playing ? "pause" : "play", t = g.playing ? "pausa" : "avvia";
		m.dataset.en = e, m.dataset.it = t, m.textContent = Ee() === "it" ? t : e;
	};
	m && (t ? m.hidden = !0 : _.push(l(m, "click", () => {
		g.playing = !g.playing, X(), Y(), W();
	}))), _.push(l(document, "mn:languagechange", () => {
		A = "", X(), z();
	}), l(document, "visibilitychange", () => document.hidden ? G() : W()));
	let ae = new IntersectionObserver((e) => {
		D = e.some((e) => e.isIntersecting), D ? W() : G();
	});
	ae.observe(e);
	let Z = 0, oe = 0, se = new ResizeObserver(() => {
		(r.clientWidth !== Z || window.innerHeight !== oe) && (Z = r.clientWidth, oe = window.innerHeight, K(), W());
	});
	se.observe(r);
	let ce = document.fonts?.ready ?? Promise.resolve();
	return Promise.race([ce, new Promise((e) => setTimeout(e, 1200))]).then(() => {
		N = !0, e.classList.add("is-live"), K(), X();
		let n = R(x?.sun ?? x?.moon ?? null);
		F.x = P.x = n?.x ?? w * S * .5, F.y = P.y = n?.y ?? T * C * .4, V(), t || (g.offset = xe, g.goTo(0, 2600, performance.now())), B(performance.now()), W();
	}), () => {
		G(), ae.disconnect(), se.disconnect();
		for (let e of _) e();
	};
}
//#endregion
//#region src/main.ts
function Oe() {
	q(), O(), g();
	let e = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	M();
	let t = s(".name");
	t && B(t, e);
	let n = s("[data-world]");
	n && De(n, e);
	let r = s("[data-climb]");
	r && p(r, e), y();
}
document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", Oe, { once: !0 }) : Oe();
//#endregion
