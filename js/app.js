// src/lib/dom.ts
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
// src/lib/contact.ts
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
// src/lib/i18n.ts
var o = "mn:lang";
function s(e) {
	return e === "en" || e === "it";
}
function c(e) {
	let t = e.getItem(o);
	return s(t) ? t : null;
}
function l(e, t) {
	return e.getAttribute(`data-${t}`);
}
function u(e, t) {
	return e.getAttribute(`data-ph-${t}`);
}
function d(e, n) {
	let r = 0;
	for (let i of t("[data-en], [data-it]", e)) {
		let e = l(i, n);
		e !== null && (i.innerHTML = e, r += 1);
	}
	for (let i of t("[data-ph-en], [data-ph-it]", e)) {
		let e = u(i, n);
		e !== null && (i.placeholder = e, r += 1);
	}
	return r;
}
function f() {
	let t = c(localStorage) ?? "en";
	document.documentElement.lang = t, d(document, t);
	let r = e("[data-lang-toggle]");
	if (r) {
		let e = () => {
			let e = document.documentElement.lang;
			r.textContent = e === "en" ? "IT" : "EN", r.setAttribute("aria-label", e === "en" ? "Passa all’italiano" : "Switch to English");
		};
		e(), n(r, "click", () => {
			let t = document.documentElement.lang === "en" ? "it" : "en";
			localStorage.setItem(o, t), document.documentElement.lang = t, d(document, t), e(), document.dispatchEvent(new CustomEvent("mn:languagechange", { detail: t }));
		});
	}
	return t;
}
// src/lib/theme.ts
var p = "mn:theme";
function m(e) {
	return e === "dark" || e === "light";
}
function h(e) {
	let t = e.getItem(p);
	return m(t) ? t : null;
}
function g(e, t) {
	return h(e) ?? (t ? "light" : "dark");
}
function _(e) {
	return e === "dark" ? "light" : "dark";
}
function v(t, n) {
	t.dataset.theme = n;
	let r = e("meta[name=\"theme-color\"]");
	r && (r.content = n === "dark" ? "#0a0b0c" : "#f4f2ec");
}
function y() {
	let t = window.matchMedia("(prefers-color-scheme: light)").matches, r = m(document.documentElement.dataset.theme) ? document.documentElement.dataset.theme : g(localStorage, t);
	v(document.documentElement, r);
	let i = e("[data-theme-toggle]");
	if (i) {
		let e = () => {
			let e = _(document.documentElement.dataset.theme);
			i.textContent = e, i.setAttribute("aria-label", `Switch to ${e} theme`);
		};
		e(), n(i, "click", () => {
			let t = _(document.documentElement.dataset.theme);
			localStorage.setItem(p, t), v(document.documentElement, t), e(), document.dispatchEvent(new CustomEvent("mn:themechange", { detail: t }));
		});
	}
	return r;
}
// src/main.ts
function b() {
	y(), f(), a();
}
document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", b, { once: !0 }) : b();
