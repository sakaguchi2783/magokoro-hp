// script.js
(function () {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const toastEl = $("#toast");
  let toastTimer = null;

  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("is-show");
    }, 1800);
  }

  function safeText(v) {
    return (v || "").toString().replace(/\r\n/g, "\n").trim();
  }

  function setHeaderElevate() {
    const header = $(".header");
    if (!header) return;
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    header.setAttribute("data-elevate", y > 8 ? "true" : "false");
  }

  function initNav() {
    const navBtn = $(".navbtn");
    const nav = $("#nav");
    if (!navBtn || !nav) return;

    function closeNav() {
      nav.classList.remove("is-open");
      navBtn.setAttribute("aria-expanded", "false");
    }

    navBtn.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      navBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });

    $$(".nav__link", nav).forEach((a) => {
      a.addEventListener("click", () => closeNav());
    });

    document.addEventListener("click", (e) => {
      const t = e.target;
      if (!t) return;
      const isInside = nav.contains(t) || navBtn.contains(t);
      if (!isInside) closeNav();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeNav();
    });
  }

  function initSmoothScrollButtons() {
    $$("[data-scroll]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-scroll");
        if (!target) return;
        const el = document.querySelector(target);
        if (!el) return;
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  function initReveal() {
    const items = $$(".reveal");
    if (!items.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            io.unobserve(en.target);
          }
        });
      },
      { root: null, threshold: 0.12, rootMargin: "0px 0px -10% 0px" }
    );

    items.forEach((el) => io.observe(el));
  }

  function initCopy() {
    $$("[data-copy]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const text = btn.getAttribute("data-copy") || "";
        try {
          await navigator.clipboard.writeText(text);
          toast("コピーしました");
        } catch (e) {
          const ta = document.createElement("textarea");
          ta.value = text;
          ta.setAttribute("readonly", "true");
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          document.body.removeChild(ta);
          toast("コピーしました");
        }
      });
    });
  }

  function scrollToContact() {
    const contact = $("#contact");
    if (!contact) return;
    contact.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function prefillMailForm(detailText, kindValue) {
    const form = $("#mailForm");
    if (!form) return;

    const kind = $("#kind", form);
    const detail = $("#detail", form);

    if (kind && kindValue) {
      kind.value = kindValue;
    }

    if (detail && detailText) {
      const current = safeText(detail.value);
      const next = safeText(detailText);

      // 既に入力がある場合は追記
      detail.value = current ? (current + "\n\n" + next) : next;
    }

    toast("フォームに内容を反映しました");
  }

  function initPrefillButtons() {
    $$("[data-prefill-mail]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const text = btn.getAttribute("data-prefill-mail") || "";
        const isBiz = text.startsWith("【法人】") || text.indexOf("共用部") >= 0 || text.indexOf("施設") >= 0;
        scrollToContact();
        setTimeout(() => {
          prefillMailForm(text, isBiz ? "法人（空室清掃）" : "個人宅（メニュー相談）");
          const detail = $("#detail");
          if (detail) detail.focus();
        }, 350);
      });
    });
  }

  function initWorryReco() {
    const form = $("#worryForm");
    const recoList = $("#recoList");
    const recoBox = $("#recoBox");
    const recoToMail = $("#recoToMail");
    if (!form || !recoList || !recoBox) return;

    function getSelectedSummary() {
      const checks = $$('input[type="checkbox"][name="worry"]', form);
      const selected = checks.filter((c) => c.checked);
      const map = new Map();

      selected.forEach((c) => {
        const reco = c.getAttribute("data-reco") || "ご相談ください";
        const worry = c.value || "";
        if (!map.has(reco)) map.set(reco, []);
        map.get(reco).push(worry);
      });

      return { selected, map };
    }

    function buildReco() {
      const { map } = getSelectedSummary();
      recoList.innerHTML = "";

      if (map.size === 0) {
        const lead = recoBox.querySelector(".reco__lead");
        if (lead) lead.textContent = "チェック内容に応じて表示します。";
        return;
      }

      const lead = recoBox.querySelector(".reco__lead");
      if (lead) lead.textContent = "おすすめメニューをピックアップしました。";

      map.forEach((worries, reco) => {
        const li = document.createElement("li");
        const k = document.createElement("span");
        k.className = "k";
        k.textContent = reco;

        const v = document.createElement("span");
        v.className = "v";
        v.textContent = "対象：" + worries.join("、");

        li.appendChild(k);
        li.appendChild(v);
        recoList.appendChild(li);
      });
    }

    form.addEventListener("change", buildReco);
    form.addEventListener("reset", () => {
      setTimeout(buildReco, 0);
    });

    if (recoToMail) {
      recoToMail.addEventListener("click", () => {
        const { selected, map } = getSelectedSummary();
        if (!selected.length) {
          toast("まずはチェックを入れてください");
          return;
        }

        const worries = selected.map((c) => c.value);
        const recos = [];
        map.forEach((ws, r) => {
          recos.push(`- ${r}（対象：${ws.join("、")}）`);
        });

        const text = [
          "【チェック結果（お悩み）】",
          worries.map((w) => `- ${w}`).join("\n"),
          "",
          "【おすすめ提案】",
          recos.join("\n"),
          "",
          "※合言葉：まごころA4（特典利用の場合）"
        ].join("\n");

        scrollToContact();
        setTimeout(() => {
          prefillMailForm(text, "個人宅（メニュー相談）");
          const detail = $("#detail");
          if (detail) detail.focus();
        }, 350);
      });
    }

    buildReco();
  }

  function initTabs() {
    const tabButtons = $$(".tab");
    const panels = $$(".biz-panel");
    if (!tabButtons.length || !panels.length) return;

    function activate(name) {
      tabButtons.forEach((b) => {
        const active = b.getAttribute("data-tab") === name;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", active ? "true" : "false");
      });

      panels.forEach((p) => {
        const id = p.id || "";
        const active =
          (name === "vacant" && id === "tab-vacant") ||
          (name === "common" && id === "tab-common") ||
          (name === "facility" && id === "tab-facility");

        p.classList.toggle("is-active", active);
        p.hidden = !active;
      });
    }

    tabButtons.forEach((b) => {
      b.addEventListener("click", () => {
        const name = b.getAttribute("data-tab");
        if (!name) return;
        activate(name);
      });
    });

    activate("vacant");
  }

  function parseOfferDeadline() {
    const offer = $("#offer");
    if (!offer) return null;
    const text = offer.textContent || "";
    const m = text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (!y || !mo || !d) return null;
    const dt = new Date(y, mo - 1, d, 23, 59, 59);
    if (isNaN(dt.getTime())) return null;
    return dt;
  }

  function initCountdown() {
    const el = $("#countdown");
    if (!el) return;

    const deadline = parseOfferDeadline();
    if (!deadline) {
      el.textContent = "期限日を設定してください（例：2026-03-31）";
      return;
    }

    function tick() {
      const now = new Date();
      const diff = deadline.getTime() - now.getTime();
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const mins = Math.floor((diff / (1000 * 60)) % 60);

      if (diff <= 0) {
        el.textContent = "特典期限を過ぎています（内容を更新してください）";
        return;
      }

      el.textContent = `残り ${days}日 ${hours}時間 ${mins}分`;
    }

    tick();
    setInterval(tick, 60 * 1000);
  }

  function initYear() {
    const y = $("#year");
    if (!y) return;
    y.textContent = String(new Date().getFullYear());
  }

  function buildMailtoFromForm(form) {
    const fd = new FormData(form);
    const kind = safeText(fd.get("kind"));
    const name = safeText(fd.get("name"));
    const tel = safeText(fd.get("tel"));
    const area = safeText(fd.get("area"));
    const date = safeText(fd.get("date"));
    const detail = safeText(fd.get("detail"));
    const keyword = safeText(fd.get("keyword"));

    const subject = `【見積り・相談】${kind || "お問い合わせ"}／まごころ`;

    const lines = [];
    lines.push("まごころ 様");
    lines.push("");
    lines.push("ホームページを見てお問い合わせします。");
    lines.push("");
    lines.push(`■ご相談種別：${kind || ""}`);
    if (keyword) lines.push(`■合言葉：${keyword}`);
    if (name) lines.push(`■お名前（会社名）：${name}`);
    if (tel) lines.push(`■電話番号：${tel}`);
    lines.push(`■住所・エリア（町名までOK）：${area || ""}`);
    lines.push(`■希望日時（候補）：${date || ""}`);
    lines.push(`■内容：${detail || ""}`);
    lines.push("");
    lines.push("よろしくお願いいたします。");

    const body = lines.join("\n");

    // ここは「このまま」でOK：info@example.com
    const to = "info@example.com";

    const mailto = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    return mailto;
  }

  function initMailForm() {
    const form = $("#mailForm");
    if (!form) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault();

      const required = ["area", "date", "detail"];
      const missing = required.filter((id) => {
        const el = $("#" + id, form);
        return !el || !safeText(el.value);
      });

      if (missing.length) {
        toast("必須項目を入力してください");
        missing.forEach((id) => {
          const el = $("#" + id, form);
          if (el) el.focus();
        });
        return;
      }

      const mailto = buildMailtoFromForm(form);
      window.location.href = mailto;
      toast("メール下書きを作成しました");
    });
  }

  function initCTATracking() {
    $$("[data-cta]").forEach((el) => {
      el.addEventListener("click", () => {
        const key = el.getAttribute("data-cta") || "unknown";
        try {
          const k = "magokoro_cta_" + key;
          const n = Number(localStorage.getItem(k) || "0") + 1;
          localStorage.setItem(k, String(n));
        } catch (e) {
          // ignore
        }
      });
    });
  }

  // Init
  window.addEventListener("scroll", setHeaderElevate, { passive: true });
  setHeaderElevate();

  initNav();
  initSmoothScrollButtons();
  initReveal();
  initCopy();
  initPrefillButtons();
  initWorryReco();
  initTabs();
  initCountdown();
  initYear();
  initMailForm();
  initCTATracking();
})();
