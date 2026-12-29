import { PROJECTS, type Project } from "../scene/projects";

// Side panel content for sections and projects. Real data only.
const panel = () => document.getElementById("panel")!;
const body = () => document.getElementById("panel-body")!;

export function showPanel(html: string) {
  body().innerHTML = html;
  panel().hidden = false;
}
export function hidePanel() {
  panel().hidden = true;
  body().innerHTML = "";
}
export function panelOpen() {
  return !panel().hidden;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

export function projectPanel(p: Project) {
  showPanel(`
    <h2>${esc(p.name)}</h2>
    <p class="stack">${esc(p.stack)}</p>
    <p>${esc(p.what)}</p>
    <div class="panel-links">
      <a href="${p.site}" target="_blank" rel="noopener">Visit site</a>
      <a class="secondary" href="${p.source}" target="_blank" rel="noopener">Source</a>
      ${p.extra ? `<a class="secondary" href="${p.extra.href}">${esc(p.extra.label)}</a>` : ""}
    </div>
    <p><small>← → move between projects · Enter opens the site · Esc returns to the island</small></p>`);
}

export function sectionPanel(section: string) {
  switch (section) {
    case "identity":
      showPanel(`
        <h2>Identity</h2>
        <p class="stack">Trento · Castelmassa</p>
        <p>Second-year BSc Computer Science student at the University of Trento.
        Scout leader with AGESCI and a volunteer rescuer. I like tools that run
        on hardware I own: a home server, a phone, a wooden cube.</p>
        <ul>
          <li>Computer Science, University of Trento (second year)</li>
          <li>Scout leader, AGESCI</li>
          <li>Volunteer rescuer</li>
        </ul>`);
      break;
    case "projects":
      showPanel(`
        <h2>Projects</h2>
        <p class="stack">Sixteen screens on the island</p>
        <p>Click a screen in the scene, or pick from the index. The three large
        screens behind the bench are LifeOS, TEPO and my-form.</p>
        <div class="panel-links"><a href="#index">Open the index</a></div>`);
      break;
    case "lab":
      showPanel(`
        <h2>Lab</h2>
        <p class="stack">Built · Applied · Credentials</p>
        <h3>Built</h3>
        <ul>
          <li>Self-hosted services on a home server (Homedroid), exposed through a tunnel</li>
          <li>Contact-form backend with anti-spam scoring and a Telegram inbox</li>
          <li>Android apps with Expo and Kotlin; Python tools for the terminal and desktop</li>
        </ul>
        <h3>Applied</h3>
        <ul>
          <li>Energy-efficiency planning for Trento municipal buildings (TEPO)</li>
          <li>On-device OCR and object detection</li>
          <li>Websites for small businesses</li>
        </ul>
        <h3>Credentials</h3>
        <ul>
          <li>AI certificates: Salesforce, Google, Microsoft, OpenAI, HubSpot, Anthropic, IBM</li>
          <li>Cambridge English certificate</li>
        </ul>`);
      break;
    case "archive":
      showPanel(`
        <h2>Archive</h2>
        <p class="stack">CV · Volunteering · Records</p>
        <ul>
          <li><a href="assets/CV_Mirco_Negri.pdf">CV (PDF)</a></li>
          <li>Course notes and projects: <a href="https://university.mirconegri.com" target="_blank" rel="noopener">University</a></li>
          <li>Scout leadership and volunteer rescue, AGESCI</li>
        </ul>
        <div class="panel-links">
          <a href="assets/CV_Mirco_Negri.pdf">Download CV</a>
          <a class="secondary" href="https://github.com/mirconegri" target="_blank" rel="noopener">GitHub</a>
        </div>`);
      break;
    case "contact":
      showPanel(`
        <h2>Contact</h2>
        <p class="stack">Write to me</p>
        <p>
          <a href="mailto:contact@mirconegri.com">contact@mirconegri.com</a><br>
          <a href="mailto:collab@mirconegri.com">collab@mirconegri.com</a> ·
          <a href="mailto:cv@mirconegri.com">cv@mirconegri.com</a> ·
          <a href="mailto:info@mirconegri.com">info@mirconegri.com</a>
        </p>
        <p>
          <a href="https://github.com/mirconegri" target="_blank" rel="noopener">GitHub</a> ·
          <a href="https://www.linkedin.com/in/mirco-negri-263810225" target="_blank" rel="noopener">LinkedIn</a> ·
          <a href="https://t.me/mirco_ne" target="_blank" rel="noopener">Telegram</a>
        </p>
        <form id="contact-form" novalidate>
          <label>Name
            <input type="text" name="name" required minlength="2" maxlength="100" autocomplete="name">
          </label>
          <label>Email
            <input type="email" name="email" required maxlength="254" autocomplete="email">
          </label>
          <label>Message
            <textarea name="message" required minlength="10" maxlength="2000" rows="5"></textarea>
          </label>
          <label class="hp" aria-hidden="true">Website
            <input type="text" name="website" tabindex="-1" autocomplete="off">
          </label>
          <label class="privacy">
            <input type="checkbox" name="privacy" required>
            <span>I have read the <a href="privacy.html" target="_blank" rel="noopener">privacy policy</a> and agree to be contacted back.</span>
          </label>
          <button type="submit">Send message</button>
          <p id="form-status" role="status" aria-live="polite"></p>
        </form>`);
      wireContactForm();
      break;
    case "map":
      showPanel(`
        <h2>Map</h2>
        <p class="stack">The island from above</p>
        <p>Every zone is a place on the island. Pick one and the camera flies there.</p>
        <ul class="project-index">
          <li><a href="#identity">Identity<span>scout camp</span></a></li>
          <li><a href="#projects">Projects<span>sixteen screens</span></a></li>
          <li><a href="#lab">Lab<span>greenhouse dome</span></a></li>
          <li><a href="#archive">Archive<span>giant books</span></a></li>
          <li><a href="#contact">Contact<span>mailbox and telescope</span></a></li>
          <li><a href="#changelog">Changelog<span>workshop register</span></a></li>
        </ul>`);
      break;
    case "changelog":
      showPanel(`
        <h2>Changelog</h2>
        <p class="stack">Workshop register · site versions</p>
        <ul>
          <li><strong>Floating workshop</strong> — 29 December 2026, this island.
            <a href="https://github.com/mirconegri/mirconegri.com/tree/floating-workshop-3d" target="_blank" rel="noopener">branch floating-workshop-3d</a></li>
          <li><strong>Signal Room</strong> — December 2026, the live site today: five channels, ASCII packets.
            <a href="https://github.com/mirconegri/mirconegri.com/tree/ascii-rebuild" target="_blank" rel="noopener">branch ascii-rebuild</a></li>
          <li><strong>First version</strong> — the original site, preserved as it was.
            <a href="https://github.com/mirconegri/mirconegri.com/tree/first-version" target="_blank" rel="noopener">branch first-version</a></li>
        </ul>
        <p><small>Every version stays on its own branch; nothing is overwritten.</small></p>`);
      break;
    case "index":
      showPanel(`
        <h2>Index</h2>
        <p class="stack">All sixteen projects</p>
        <ul class="project-index">
          ${PROJECTS.map((p) => `<li><a href="#projects/${p.id}">${esc(p.name)}<span>${esc(p.stack)}</span></a></li>`).join("")}
        </ul>`);
      break;
  }
}

// Contact form: unchanged contract with the my-form backend.
function wireContactForm() {
  const form = document.getElementById("contact-form") as HTMLFormElement | null;
  if (!form) return;
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const status = document.getElementById("form-status")!;
    const button = form.querySelector("button[type=submit]") as HTMLButtonElement;
    const data = new FormData(form);
    const payload = {
      name: String(data.get("name") ?? "").trim(),
      email: String(data.get("email") ?? "").trim(),
      message: String(data.get("message") ?? "").trim(),
      website: String(data.get("website") ?? ""),
      privacy: data.get("privacy") === "on",
    };
    if (payload.name.length < 2 || payload.name.length > 100) {
      status.textContent = "Please enter your name (2–100 characters).";
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email) || payload.email.length > 254) {
      status.textContent = "Please enter a valid email address.";
      return;
    }
    if (payload.message.length < 10 || payload.message.length > 2000) {
      status.textContent = "Your message needs 10–2000 characters.";
      return;
    }
    if (!payload.privacy) {
      status.textContent = "Please accept the privacy policy first.";
      return;
    }
    button.disabled = true;
    status.textContent = "Sending…";
    try {
      const res = await fetch("https://form.mirconegri.com/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(String(res.status));
      status.textContent = "Message sent. Thank you.";
      form.reset();
    } catch {
      status.textContent = "Something went wrong. Please write to contact@mirconegri.com instead.";
    } finally {
      button.disabled = false;
    }
  });
}
