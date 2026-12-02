//#region src/lib/dom.ts
function e(e, t = document) {
	return t.querySelector(e);
}
function t(e, t = document) {
	return Array.from(t.querySelectorAll(e));
}
function n(e, t, n, r) {
	let i = n;
	return e.addEventListener(t, i, r), () => e.removeEventListener(t, i, r);
}
//#endregion
//#region src/lib/contact.ts
var r = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function i(e, t) {
	return e.name.trim().length === 0 || e.message.trim().length === 0 ? "required" : r.test(e.email.trim()) ? t ? null : "consent" : "email";
}
function a() {
	let t = e("[data-contact]");
	if (!t) return;
	let r = e("[data-contact-status]", t), a = e("button[type=\"submit\"]", t), o = (e) => {
		let n = document.documentElement.lang === "it" ? "It" : "En", r = `msg${e.charAt(0).toUpperCase()}${e.slice(1)}${n}`;
		return t.dataset[r] ?? "";
	}, s = (e, t) => {
		r && (r.textContent = o(e), t ? r.dataset.state = t : delete r.dataset.state);
	};
	n(t, "submit", async (n) => {
		n.preventDefault();
		let r = new FormData(t);
		if (String(r.get("_gotcha") ?? "").length > 0) {
			t.reset(), s("success", "success");
			return;
		}
		let o = e("input[name=\"consent\"]", t)?.checked ?? !1, c = i({
			name: String(r.get("name") ?? ""),
			email: String(r.get("email") ?? ""),
			message: String(r.get("message") ?? "")
		}, o);
		if (c) s(c, "error");
		else {
			a?.setAttribute("disabled", ""), s("sending", "");
			try {
				let e = await fetch(t.action, {
					method: "POST",
					headers: { Accept: "application/json" },
					body: r
				});
				if (!e.ok) throw Error(`Formspree responded with ${e.status}`);
				t.reset(), s("success", "success");
			} catch (e) {
				console.error("Contact form submission failed", e), s("error", "error");
			} finally {
				a?.removeAttribute("disabled");
			}
		}
	});
}
//#endregion
//#region src/lib/cursor.ts
function o() {
	if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
	let e = window.matchMedia("(prefers-reduced-motion: reduce)"), t = document.documentElement, r = document.createElement("div");
	r.className = "cursor", r.setAttribute("aria-hidden", "true");
	let i = document.createElement("span");
	i.className = "cursor-glyph", i.textContent = "+", r.append(i), document.body.append(r);
	let a = 0, o = 0, s = 0, c = 0, l = 0, u = !1, d = () => {
		r.style.transform = `translate3d(${s.toFixed(1)}px, ${c.toFixed(1)}px, 0) translate(-50%, -50%)`;
	}, f = () => {
		let t = e.matches ? 1 : .3;
		s += (a - s) * t, c += (o - c) * t, d(), l = Math.abs(a - s) > .1 || Math.abs(o - c) > .1 ? requestAnimationFrame(f) : 0;
	};
	n(window, "pointermove", (e) => {
		let n = e;
		if (n.pointerType !== "mouse") return;
		a = n.clientX, o = n.clientY, u || (u = !0, s = a, c = o, d(), t.classList.add("has-cursor"), r.classList.add("is-on"));
		let i = n.target instanceof Element ? n.target : null;
		r.classList.toggle("is-link", !!i?.closest("a, button, label")), r.classList.toggle("is-text", !!i?.closest("input:not([type=\"checkbox\"]), textarea")), l ||= requestAnimationFrame(f);
	}), n(document.documentElement, "mouseleave", () => r.classList.remove("is-on")), n(document.documentElement, "mouseenter", () => {
		u && r.classList.add("is-on");
	});
}
//#endregion
//#region src/lib/storage.ts
function s() {
	try {
		return window.localStorage;
	} catch {
		return null;
	}
}
function c(e, t, n) {
	try {
		e?.setItem(t, n);
	} catch {}
}
//#endregion
//#region src/lib/i18n.ts
var l = "mn:lang";
function u(e) {
	return e === "en" || e === "it";
}
function d(e) {
	try {
		let t = e?.getItem(l);
		return u(t) ? t : null;
	} catch {
		return null;
	}
}
function f(e) {
	let t = new URLSearchParams(e).get("lang");
	return u(t) ? t : null;
}
function p(e, t) {
	return f(e) ?? d(t) ?? "en";
}
function m(e, n) {
	let r = 0;
	for (let i of t("[data-en], [data-it]", e)) {
		let e = i.getAttribute(`data-${n}`);
		e !== null && (i.tagName === "TITLE" ? i.textContent = e : i.innerHTML = e, r += 1);
	}
	for (let [i, a] of [
		["content", "data-content"],
		["aria-label", "data-label"],
		["placeholder", "data-ph"]
	]) for (let o of t(`[${a}-en], [${a}-it]`, e)) {
		let e = o.getAttribute(`${a}-${n}`);
		e !== null && (o.setAttribute(i, e), r += 1);
	}
	return r;
}
function h() {
	let e = s(), r = f(window.location.search), i = p(window.location.search, e);
	r && c(e, l, r);
	let a = t("[data-set-lang]"), o = (e) => {
		document.documentElement.lang = e, m(document, e);
		for (let t of a) t.setAttribute("aria-pressed", String(t.dataset.setLang === e));
	};
	o(i);
	for (let t of a) n(t, "click", () => {
		let n = t.dataset.setLang;
		u(n) && n !== document.documentElement.lang && (c(e, l, n), o(n), document.dispatchEvent(new CustomEvent("mn:languagechange", { detail: n })));
	});
	return i;
}
function g(e, t) {
	let n = Math.imul(e | 0, 668265261) ^ Math.imul(t | 0, 374761393);
	return n = Math.imul(n ^ n >>> 15, 2246822507), n = Math.imul(n ^ n >>> 13, 3266489909), n ^= n >>> 16, (n >>> 0) / 4294967296;
}
function _(e) {
	return e * e * (3 - 2 * e);
}
function v(e, t) {
	let n = Math.floor(e), r = e - n, i = g(n, t);
	return i + (g(n + 1, t) - i) * _(r);
}
function y(e, t) {
	let n = 0, r = 1, i = 1, a = 0;
	for (let o = 0; o < 3; o += 1) {
		let s = 1 - Math.abs(v(e * i, t + o * 31) * 2 - 1);
		n += s * s * r, a += r, r *= .5, i *= 2.2;
	}
	return n / a;
}
function b(e, t, n) {
	return Math.min(n, Math.max(t, e));
}
function x(e, t, n, r, i, a, o) {
	let s = [];
	for (let c = 0; c < e; c += 1) {
		let l = b(r + i * y(c / e * a + o, n), .06, .94);
		s.push(Math.round(t * (1 - l)));
	}
	return s;
}
function S(e, t) {
	let n = e * (.82 + .36 * t);
	return n < .07 ? " " : " .,:;-=+*#%@"[b(Math.round(n * 11), 1, 11)] ?? " ";
}
function C(e, t, n = 7) {
	let r = Math.max(2, e / 22), i = x(e, t, n, .36, .7, r * .8, 40), a = x(e, t, n + 5, .1, 1, r, 0), o = [];
	for (let r = 0; r < t; r += 1) {
		let s = "";
		for (let o = 0; o < e; o += 1) {
			let c = g(o * 977 + r * 131, n + 3), l = a[o] ?? t, u = i[o] ?? t;
			if (r >= l) {
				let n = a[Math.max(0, o - 1)] ?? l, i = a[Math.min(e - 1, o + 1)] ?? l, u = i - n, d = r - l;
				if (d === 0) s += n > l && i > l ? "^" : u <= -1 ? "/" : u >= 1 ? "\\" : "-";
				else {
					let e = b(.5 + u * .18, .15, 1), n = b((t * .6 - l) / (t * .3), 0, 1);
					s += S(e * Math.exp(-d / (t * .36)) + n * .6 * Math.exp(-d / 2.6), c);
				}
			} else if (r >= u) {
				let n = i[Math.max(0, o - 1)] ?? u, a = (i[Math.min(e - 1, o + 1)] ?? u) - n, l = r - u;
				if (l === 0) s += a <= -1 ? ":" : a >= 1 ? "," : ".";
				else {
					let e = b(.5 + a * .18, .15, 1);
					s += S(.62 * e * Math.exp(-l / (t * .24)), c);
				}
			} else r < t * .45 && g(o * 7919 + r * 104729, n + 99) < .01 ? s += g(o * 31 + r, n + 7) < .2 ? "*" : "." : s += " ";
		}
		o.push(s);
	}
	return o;
}
function w(e) {
	let t = document.createElement("span");
	t.textContent = "0".repeat(20), t.style.cssText = "position:absolute;visibility:hidden;white-space:pre", e.append(t);
	let n = t.getBoundingClientRect().width / 20;
	return t.remove(), n > 0 ? n : 7.3;
}
function T(e) {
	let t = document.createElement("pre");
	return t.className = e, t;
}
function E(e, t) {
	let n = t.map((e, n) => {
		let r = document.createElement("span");
		return r.className = "ln", r.style.setProperty("--i", String(t.length - 1 - n)), r.textContent = e, r;
	});
	e.replaceChildren(...n);
}
function D(e) {
	let t = window.matchMedia("(prefers-reduced-motion: reduce)"), r = T("mtn-layer mtn-base"), i = T("mtn-layer mtn-glow");
	e.replaceChildren(r, i);
	let a = 0, o = !1, s = () => {
		if (e.clientWidth === 0) return;
		let t = Math.max(24, Math.floor(e.clientWidth / w(r)));
		if (t === a) return;
		a = t;
		let n = a < 64 ? 12 : a < 100 ? 16 : 18;
		e.style.setProperty("--rows", String(n)), o && (e.dataset.settled = "true"), o = !0;
		let s = C(a, n);
		E(r, s), E(i, s);
	}, c = {
		x: 0,
		y: 0
	}, l = {
		x: 0,
		y: 0
	}, u = -Infinity, d = 0, f = (t, n) => {
		e.style.setProperty("--gx", `${t.toFixed(1)}px`), e.style.setProperty("--gy", `${n.toFixed(1)}px`);
	}, p = () => {
		let t = e.getBoundingClientRect();
		c.x = t.width * .72, c.y = t.height * .55;
	}, m = (t) => {
		let n = e.getBoundingClientRect();
		t - u > 2500 && (c.x = n.width * (.5 + .38 * Math.sin(t / 6500)), c.y = n.height * .5), l.x += (c.x - l.x) * .08, l.y += (c.y - l.y) * .08, f(l.x, l.y), d = requestAnimationFrame(m);
	}, h = () => {
		d || t.matches || (d = requestAnimationFrame(m));
	}, g = () => {
		cancelAnimationFrame(d), d = 0;
	}, _ = [];
	_.push(n(window, "pointermove", (n) => {
		let r = n, i = e.getBoundingClientRect();
		c.x = r.clientX - i.left, c.y = r.clientY - i.top, u = performance.now(), t.matches && (l.x = c.x, l.y = c.y, f(l.x, l.y));
	}));
	let v = new IntersectionObserver((e) => {
		e.some((e) => e.isIntersecting) ? h() : g();
	});
	v.observe(e);
	let y = new ResizeObserver(() => s());
	y.observe(e), _.push(n(document, "visibilitychange", () => document.hidden ? g() : h())), p(), l.x = c.x, l.y = c.y, f(l.x, l.y);
	let b = document.fonts?.ready ?? Promise.resolve();
	return Promise.race([b, new Promise((e) => setTimeout(e, 1200))]).then(s), () => {
		g(), v.disconnect(), y.disconnect();
		for (let e of _) e();
	};
}
//#endregion
//#region src/lib/theme.ts
var O = "mn:theme", k = {
	dark: "#0e1317",
	light: "#e9ece9"
};
function A(e) {
	return e === "dark" || e === "light";
}
function j(e) {
	try {
		let t = e?.getItem(O);
		return A(t) ? t : null;
	} catch {
		return null;
	}
}
function M(e, t) {
	return j(e) ?? (t ? "light" : "dark");
}
function N(t, n) {
	t.dataset.theme = n;
	let r = e("meta[name=\"theme-color\"]");
	r && (r.content = k[n]);
}
function P() {
	let e = s(), r = window.matchMedia("(prefers-color-scheme: light)").matches, i = document.documentElement.dataset.theme, a = A(i) ? i : M(e, r), o = t("[data-set-theme]"), l = (e) => {
		N(document.documentElement, e);
		for (let t of o) t.setAttribute("aria-pressed", String(t.dataset.setTheme === e));
	};
	l(a);
	for (let t of o) n(t, "click", () => {
		let n = t.dataset.setTheme;
		A(n) && (c(e, O, n), l(n), document.dispatchEvent(new CustomEvent("mn:themechange", { detail: n })));
	});
	return a;
}
//#endregion
//#region src/main.ts
function F() {
	P(), h(), a();
	let t = e("[data-mountains]");
	t && D(t), o();
}
document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", F, { once: !0 }) : F();
//#endregion
