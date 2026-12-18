/* =========================================================
   신비로우엉 — 공통 스크립트
   <body data-page="home|blog|post|about|ent|gallery" data-root="">
   data-root: 사이트 최상위까지의 상대 경로 (posts/ 안의 글은 "../")
   ========================================================= */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const ROOT = document.body.dataset.root || "";
  const PAGE = document.body.dataset.page || "";

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const url = (p) => (!p ? "" : /^(https?:)?\/\//.test(p) ? p : ROOT + p);
  const loadJSON = (p) => fetch(url(p), { cache: "no-cache" }).then((r) => {
    if (!r.ok) throw new Error(p + " " + r.status);
    return r.json();
  });

  /* ---------- 다크 모드 ---------- */
  const toggle = $(".theme-toggle");
  if (toggle) {
    toggle.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("theme", next); } catch (e) {}
    });
  }

  /* ---------- 맨 위로 ---------- */
  const top = $(".to-top");
  if (top) {
    const onScroll = () => top.classList.toggle("show", scrollY > 500);
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    top.addEventListener("click", () => scrollTo({ top: 0 }));
  }

  /* ---------- 스크롤 시 나타나기 ---------- */
  const io = "IntersectionObserver" in window
    ? new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      }), { threshold: 0.08 })
    : null;
  const reveal = (els) => els.forEach((el, i) => {
    if (!io) return;
    el.classList.add("reveal");
    el.style.transitionDelay = `${Math.min(i, 8) * 50}ms`;
    io.observe(el);
  });

  const year = $("[data-year]");
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- 공통 렌더러 ---------- */
  const fmtDate = (d) => (d || "").replaceAll("-", ".");

  function postCard(p) {
    const tags = (p.tags || []).map((t) => `<span class="chip">${esc(t)}</span>`).join("");
    const thumb = p.thumb ? `<img class="thumb" src="${esc(url(p.thumb))}" alt="${esc(p.alt || "")}" loading="lazy">` : `<div class="thumb"></div>`;
    return `<a class="card post-card" href="${esc(url(p.href))}">
      ${thumb}
      <div class="body">
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.excerpt)}</p>
        <div class="meta">${tags}<time datetime="${esc(p.date)}">${esc(fmtDate(p.date))}</time></div>
      </div>
    </a>`;
  }

  const ENT_ROOT = "files/entertainment/";
  function posterButton(item, i) {
    const kind = (item.meta || "").split("-")[0].trim();
    return `<button class="poster" type="button" data-i="${i}" aria-label="${esc(item.title)} 자세히 보기">
      <img src="${esc(url(ENT_ROOT + (item.thumb || item.src)))}" alt="" loading="lazy">
      <span class="cap"><strong>${esc((item.title || "").replaceAll("_", " "))}</strong><span>${esc(kind)} · ${esc((item.date || "").slice(0, 4))}</span></span>
    </button>`;
  }

  const SVG_MUSIC = '<svg viewBox="0 0 24 24"><path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6Z"/></svg>';
  const SVG_LINK = '<svg viewBox="0 0 24 24"><path d="M14 3h7v7h-2V6.41l-9.29 9.3-1.42-1.42 9.3-9.29H14V3ZM5 5h6v2H5v12h12v-6h2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/></svg>';

  function entDialog(list) {
    const dlg = $("#entDialog");
    if (!dlg) return () => {};
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    return (i) => {
      const it = list[i];
      const musicName = (it.musicType || "").toLowerCase() === "youtube" ? "YouTube Music" : "Spotify";
      $(".ent-card", dlg).innerHTML = `
        <button class="modal-close" type="button" aria-label="닫기">✕</button>
        <img src="${esc(url(ENT_ROOT + (it.src || it.thumb)))}" alt="${esc(it.title)} 포스터">
        <div class="ent-info">
          <span class="chip" style="align-self:flex-start">${esc(it.meta)}</span>
          <h2>${esc((it.title || "").replaceAll("_", " "))}</h2>
          <div class="sub">${esc(fmtDate(it.date))}</div>
          <p>${esc((it.desc || "").replaceAll(" | ", "\n"))}</p>
          <div class="ent-links">
            ${it.music ? `<a class="btn primary" href="${esc(it.music)}" target="_blank" rel="noopener">${SVG_MUSIC}${musicName}에서 듣기</a>` : ""}
            ${it.site ? `<a class="btn" href="${esc(it.site)}" target="_blank" rel="noopener">${SVG_LINK}공식 페이지</a>` : ""}
          </div>
        </div>`;
      $(".modal-close", dlg).addEventListener("click", () => dlg.close());
      dlg.showModal();
    };
  }

  /* ---------- 페이지별 ---------- */
  const pages = {
    async home() {
      const [posts, ent, gal] = await Promise.allSettled([
        loadJSON("posts.json"), loadJSON(ENT_ROOT + "meta.json"), loadJSON("files/gallery/meta.json"),
      ]);
      const pEl = $("#latestPosts");
      if (posts.status === "fulfilled") {
        const list = [...posts.value].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 3);
        pEl.innerHTML = list.length ? list.map(postCard).join("") : `<p class="empty">아직 글이 없어요.</p>`;
        reveal($$(".post-card", pEl));
      } else pEl.innerHTML = `<p class="empty">글 목록을 불러오지 못했어요.</p>`;

      const eEl = $("#latestEnt");
      if (ent.status === "fulfilled") {
        const list = [...ent.value].sort((a, b) => String(b.date).localeCompare(String(a.date)));
        eEl.innerHTML = list.slice(0, 6).map(posterButton).join("");
        const open = entDialog(list);
        eEl.addEventListener("click", (e) => { const b = e.target.closest(".poster"); if (b) open(+b.dataset.i); });
        reveal($$(".poster", eEl));
      }

      const gEl = $("#galleryStrip");
      if (gal.status === "fulfilled") {
        gEl.innerHTML = gal.value.slice(0, 4).map((g) =>
          `<a href="${esc(url("gallery.html"))}" aria-label="갤러리 보기"><img src="${esc(url(g.thumb || g.src))}" alt="${esc(g.title)}" loading="lazy"></a>`).join("");
        reveal($$("a", gEl));
      }
    },

    async blog() {
      const listEl = $("#postList"), q = $("#q"), tagsEl = $("#tagFilter");
      let posts = [];
      try { posts = await loadJSON("posts.json"); }
      catch (e) { listEl.innerHTML = `<p class="empty">글 목록을 불러오지 못했어요.</p>`; return; }
      posts.sort((a, b) => String(b.date).localeCompare(String(a.date)));
      const tags = [...new Set(posts.flatMap((p) => p.tags || []))].sort((a, b) => a.localeCompare(b, "ko"));
      let active = "";
      tagsEl.innerHTML = [`<button class="chip" type="button" data-tag="" aria-pressed="true">전체</button>`,
        ...tags.map((t) => `<button class="chip" type="button" data-tag="${esc(t)}" aria-pressed="false">#${esc(t)}</button>`)].join("");
      const render = () => {
        const s = q.value.trim().toLowerCase();
        const hit = posts.filter((p) =>
          (!active || (p.tags || []).includes(active)) &&
          (!s || [p.title, p.excerpt, ...(p.tags || [])].join(" ").toLowerCase().includes(s)));
        listEl.innerHTML = hit.length ? hit.map(postCard).join("") : `<p class="empty">조건에 맞는 글이 없어요.</p>`;
        $("#postCount").textContent = hit.length;
        reveal($$(".post-card", listEl));
      };
      tagsEl.addEventListener("click", (e) => {
        const b = e.target.closest("[data-tag]"); if (!b) return;
        active = b.dataset.tag;
        $$("[data-tag]", tagsEl).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        render();
      });
      q.addEventListener("input", render);
      render();
    },

    async ent() {
      const el = $("#entGrid");
      let list;
      try { list = await loadJSON(ENT_ROOT + "meta.json"); }
      catch (e) { el.innerHTML = `<p class="empty">목록을 불러오지 못했어요.</p>`; return; }
      list.sort((a, b) => String(b.date).localeCompare(String(a.date)));
      el.innerHTML = list.map(posterButton).join("");
      const open = entDialog(list);
      el.addEventListener("click", (e) => { const b = e.target.closest(".poster"); if (b) open(+b.dataset.i); });
      reveal($$(".poster", el));
    },

    async gallery() {
      const el = $("#gallery");
      let list;
      try { list = await loadJSON("files/gallery/meta.json"); }
      catch (e) { el.innerHTML = `<p class="empty">사진을 불러오지 못했어요.</p>`; return; }
      const btns = list.map((g, i) => {
        const b = document.createElement("button");
        b.type = "button"; b.dataset.i = i;
        b.setAttribute("aria-label", `${g.title} 크게 보기`);
        b.innerHTML = `<img src="${esc(url(g.thumb || g.src))}" alt="${esc(g.title)}"${g.w && g.h ? ` width="${g.w}" height="${g.h}"` : ""} loading="lazy">`;
        return b;
      });
      // 사진을 한 장씩 '지금 가장 짧은 열'에 넣어서 열 높이를 고르게 맞춤
      let colCount = 0;
      const layout = () => {
        const n = el.clientWidth >= 780 ? 3 : 2;
        if (n === colCount) return;
        colCount = n;
        const cols = Array.from({ length: n }, () => { const c = document.createElement("div"); c.className = "col"; return c; });
        const heights = new Array(n).fill(0);
        btns.forEach((b, i) => {
          const g = list[i], k = heights.indexOf(Math.min(...heights));
          cols[k].appendChild(b);
          heights[k] += (g.w && g.h ? g.h / g.w : 1) + 0.05;   // 0.05 = 사진 사이 간격 몫
        });
        el.replaceChildren(...cols);
      };
      layout();
      window.addEventListener("resize", layout);
      reveal(btns);

      const dlg = $("#lbDialog"), img = $("img", dlg), cap = $("figcaption", dlg);
      let cur = 0;
      const show = (i) => {
        cur = (i + list.length) % list.length;
        const g = list[cur];
        img.src = url(g.large || g.src);
        img.alt = g.title || "";
        cap.innerHTML = `${esc(g.title)}<small>${esc(g.date)}${g.meta ? " · " + esc(g.meta) : ""} · ${cur + 1}/${list.length}</small>${g.desc ? `<div>${esc(g.desc)}</div>` : ""}`;
        const next = list[(cur + 1) % list.length];           // 다음 사진 미리 받기
        new Image().src = url(next.large || next.src);
      };
      el.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; show(+b.dataset.i); dlg.showModal(); });
      $(".lb-prev", dlg).addEventListener("click", () => show(cur - 1));
      $(".lb-next", dlg).addEventListener("click", () => show(cur + 1));
      $(".modal-close", dlg).addEventListener("click", () => dlg.close());
      dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.classList.contains("lightbox")) dlg.close(); });
      dlg.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft") show(cur - 1);
        if (e.key === "ArrowRight") show(cur + 1);
      });
      let sx = null;                                           // 모바일 스와이프
      dlg.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; }, { passive: true });
      dlg.addEventListener("touchend", (e) => {
        if (sx === null) return;
        const dx = e.changedTouches[0].clientX - sx;
        if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
        sx = null;
      });
    },

    post() {
      const prose = $(".prose");
      if (!prose) return;
      // 목차
      const toc = $("#toc");
      const heads = $$("h2", prose);
      heads.forEach((h, i) => { if (!h.id) h.id = "sec" + (i + 1); });
      if (toc && heads.length) {
        toc.innerHTML = `<strong>CONTENTS</strong>` + heads.map((h) =>
          `<a href="#${h.id}">${esc(h.textContent.replace(/^#\s*/, ""))}</a>`).join("");
        const links = $$("a", toc);
        if ("IntersectionObserver" in window) {
          const spy = new IntersectionObserver((es) => es.forEach((e) => {
            if (!e.isIntersecting) return;
            links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
          }), { rootMargin: "-80px 0px -70% 0px" });
          heads.forEach((h) => spy.observe(h));
        }
      }
      // 코드 복사 버튼
      $$("pre", prose).forEach((pre) => {
        const code = pre.querySelector("code");
        if (code) code.textContent = code.textContent.replace(/\n+$/, "");   // 끝 빈 줄 제거
        const b = document.createElement("button");
        b.className = "copy-btn"; b.type = "button"; b.textContent = "복사";
        b.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(pre.querySelector("code")?.innerText ?? pre.innerText);
            b.textContent = "복사됨!";
          } catch (e) { b.textContent = "실패"; }
          setTimeout(() => (b.textContent = "복사"), 1500);
        });
        pre.appendChild(b);
      });
    },

    about() { reveal($$(".card")); },
  };

  (pages[PAGE] || (() => {}))();
})();
