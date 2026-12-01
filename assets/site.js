(() => {
  "use strict";
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  /* ---------- header hairline once the page scrolls ---------- */
  const header = $(".site-header");
  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  const menuBtn = $(".menu-btn");
  const navList = $("#nav-list");
  const setMenu = (open) => {
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.textContent = open ? "Close" : "Menu";
    navList.classList.toggle("is-open", open);
  };
  menuBtn.addEventListener("click", () => setMenu(menuBtn.getAttribute("aria-expanded") !== "true"));
  navList.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menuBtn.getAttribute("aria-expanded") === "true") { setMenu(false); menuBtn.focus(); }
  });
  window.matchMedia("(min-width: 761px)").addEventListener("change", (mq) => { if (mq.matches) setMenu(false); });

  /* ---------- mark the section in view in the nav ---------- */
  const navLinks = $$('.nav-list a[href^="#"]');
  const linkFor = new Map(navLinks.map((a) => [a.getAttribute("href").slice(1), a]));
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((a) => a.removeAttribute("aria-current"));
      const link = linkFor.get(entry.target.id);
      if (link) link.setAttribute("aria-current", "true");
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  linkFor.forEach((_, id) => { const s = document.getElementById(id); if (s) sectionObserver.observe(s); });

  /* ---------- project filters ---------- */
  const filters = $$(".filter");
  const projects = $$(".project");
  const filterStatus = $("#filter-status");
  const emptyState = $("#work-empty");
  const total = projects.length;

  function applyFilter(tag) {
    let shown = 0;
    projects.forEach((p) => {
      const match = tag === "all" || p.dataset.tags.split(" ").includes(tag);
      p.hidden = !match;
      p.classList.remove("is-first");
      if (match) shown++;
    });
    const firstVisible = projects.find((p) => !p.hidden);
    if (firstVisible) firstVisible.classList.add("is-first");
    filters.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === tag)));
    emptyState.hidden = shown > 0;
    filterStatus.textContent = tag === "all"
      ? `Showing all ${total} projects`
      : `Showing ${shown} of ${total} projects`;
  }
  filters.forEach((b) => b.addEventListener("click", () => applyFilter(b.dataset.filter)));
  $("[data-filter-reset]").addEventListener("click", () => { applyFilter("all"); filters[0].focus(); });

  /* ---------- case study dialog ---------- */
  const dialog = $("#case-dialog");
  const caseBody = $("#case-body");
  let opener = null;

  $$("[data-case]").forEach((btn) => btn.addEventListener("click", () => {
    const tpl = document.getElementById(`case-${btn.dataset.case}`);
    if (!tpl) return;
    caseBody.replaceChildren(tpl.content.cloneNode(true));
    opener = btn;
    dialog.showModal();
    dialog.scrollTop = 0;
  }));
  $(".case-close", dialog).addEventListener("click", () => dialog.close());
  // a click that lands on the dialog element itself is a click on the backdrop
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => { if (opener) opener.focus(); });

  /* ---------- Caesar decoder: load the live app on request ---------- */
  const demoBtn = $("#caesar-load");
  const demoSlot = $("#caesar-slot");
  const demoStatus = $("#caesar-status");
  const DEMO_URL = "https://caesar-cipher-alpha.vercel.app/";

  demoBtn.addEventListener("click", () => {
    demoBtn.disabled = true;
    demoStatus.classList.remove("is-error");
    demoStatus.textContent = "Loading the live decoder…";

    const skeleton = document.createElement("div");
    skeleton.className = "skeleton";
    skeleton.setAttribute("aria-hidden", "true");
    skeleton.innerHTML = '<span class="sk-title"></span><span class="sk-box"></span><span class="sk-btn"></span><span class="sk-line"></span><span class="sk-line"></span>';

    const frame = document.createElement("iframe");
    frame.title = "Caesar Cipher Decoder, live app";
    frame.src = DEMO_URL;
    frame.style.visibility = "hidden";

    demoSlot.replaceChildren(skeleton, frame);

    const timeout = setTimeout(() => {
      demoStatus.classList.add("is-error");
      demoStatus.innerHTML = `The live decoder is taking a long time to load. <a class="link" href="${DEMO_URL}" target="_blank" rel="noopener">Open it in a new tab</a> instead.`;
    }, 15000);

    frame.addEventListener("load", () => {
      clearTimeout(timeout);
      skeleton.remove();
      frame.style.visibility = "visible";
      demoStatus.classList.remove("is-error");
      demoStatus.textContent = "Live decoder loaded. Paste some ciphertext and press Decode.";
      demoBtn.hidden = true;
      $("#caesar-caption").textContent = "The live app, running from caesar-cipher-alpha.vercel.app.";
    });
  });

  /* ---------- contact form ---------- */
  const form = $("#contact-form");
  const submitBtn = $("#f-submit");
  const formStatus = $("#form-status");
  const success = $("#form-success");
  const fields = {
    name: $("#f-name"),
    email: $("#f-email"),
    message: $("#f-message"),
  };
  let attempted = false;

  function check(name) {
    const el = fields[name];
    const value = el.value.trim();
    if (name === "name" && !value) return "Enter your name.";
    if (name === "email") {
      if (!value) return "Enter your email address so I can reply.";
      if (!el.validity.valid || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)) return "Check the email address. It needs an @ and a domain, like name@example.com.";
    }
    if (name === "message") {
      if (!value) return "Write a message.";
      if (value.length < 10) return "Add a little more detail. Messages need at least 10 characters.";
    }
    return "";
  }

  function show(name) {
    const msg = check(name);
    const el = fields[name];
    $(`#f-${name}-error`).textContent = msg;
    el.setAttribute("aria-invalid", msg ? "true" : "false");
    return !msg;
  }

  Object.keys(fields).forEach((name) => {
    fields[name].addEventListener("input", () => { if (attempted) show(name); });
    fields[name].addEventListener("blur", () => { if (attempted || fields[name].value) show(name); });
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    attempted = true;
    formStatus.classList.remove("is-error");
    const results = Object.keys(fields).map((name) => [name, show(name)]);
    const firstBad = results.find(([, ok]) => !ok);
    if (firstBad) {
      formStatus.textContent = "Some fields need attention.";
      fields[firstBad[0]].focus();
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Sending…";
    formStatus.textContent = "";
    try {
      const res = await fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      form.reset();
      attempted = false;
      Object.values(fields).forEach((el) => el.removeAttribute("aria-invalid"));
      form.hidden = true;
      success.hidden = false;
      success.focus();
    } catch (err) {
      formStatus.classList.add("is-error");
      formStatus.innerHTML = 'Your message didn\'t send. Try again, or email me directly at <a class="link" href="mailto:ishaans@vt.edu">ishaans@vt.edu</a>.';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Send message";
    }
  });

  $("#form-again").addEventListener("click", () => {
    success.hidden = true;
    form.hidden = false;
    formStatus.textContent = "";
    fields.name.focus();
  });
})();
