/* =========================================================
   신비로우엉 — 공통 스크립트
   <body data-page="home|blog|post|about|ent|gallery" data-root="">
   data-root: 사이트 최상위까지의 상대 경로 (posts/ 안의 글은 "../")
   ========================================================= */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const ROOT = document.body.dataset.root || "";
  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EASE = "cubic-bezier(.22, 1, .36, 1)";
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
      const apply = () => {
        document.documentElement.dataset.theme = next;
        try { localStorage.setItem("theme", next); } catch (e) {}
      };
      if (document.startViewTransition && !REDUCE) document.startViewTransition(apply);
      else apply();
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
  // 이미지: 받아지는 대로 부드럽게 페이드 인
  const fadeIn = (root) => $$("img", root).forEach((im) => {
    if (im.complete && im.naturalWidth) return;
    im.classList.add("fade");
    const done = () => im.classList.add("loaded");
    im.addEventListener("load", done, { once: true });
    im.addEventListener("error", done, { once: true });
  });
  // 스크롤해서 화면에 들어올 때 한 번 떠오르기 (같이 들어온 것끼리만 순서대로)
  // 애니메이션이 끝나면 클래스를 지워서, 카드 고유의 호버 효과에 영향이 없게 함
  const io = "IntersectionObserver" in window && !REDUCE
    ? new IntersectionObserver((es) => {
        let k = 0;
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          const el = e.target;
          io.unobserve(el);
          el.style.animationDelay = `${Math.min(k++, 6) * 70}ms`;
          el.classList.add("in");
          el.addEventListener("animationend", function end(ev) {
            if (ev.target !== el) return;
            el.removeEventListener("animationend", end);
            el.classList.remove("reveal", "in");
            el.style.animationDelay = "";
          });
        });
      }, { threshold: 0.06, rootMargin: "0px 0px -4% 0px" })
    : null;
  const reveal = (els) => els.forEach((el) => {
    fadeIn(el);
    if (!io) return;
    el.classList.add("reveal");
    io.observe(el);
  });

  // 모달 닫기 애니메이션 (Esc 포함)
  const closeModal = (dlg) => {
    if (!dlg.open || dlg.classList.contains("closing")) return;
    if (REDUCE) return dlg.close();
    dlg.classList.add("closing");
    setTimeout(() => { dlg.classList.remove("closing"); dlg.close(); }, 220);
  };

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
    dlg.addEventListener("click", (e) => { if (e.target === dlg) closeModal(dlg); });
    dlg.addEventListener("cancel", (e) => { e.preventDefault(); closeModal(dlg); });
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
      $(".modal-close", dlg).addEventListener("click", () => closeModal(dlg));
      dlg.showModal();
    };
  }


  /* ---------- 사진 크게 보기 (라이트박스) ----------
     - 썸네일에서 확대되며 열리고, 닫을 때 다시 썸네일로 돌아감
     - 이전/다음: 옆으로 미끄러지며 넘어감, 모바일은 손가락을 따라 움직임
     - 작은 사진을 먼저 띄우고 큰 사진이 준비되면 바꿔 끼움 (기다림 없음) */
  function lightbox(list, thumbOf) {
    const dlg = $("#lbDialog");
    if (!dlg) return;
    const fig = $("figure", dlg), cap = $("figcaption", dlg);
    const stage = document.createElement("div");
    stage.className = "lb-stage";
    $("img", fig).replaceWith(stage);
    const n = list.length;
    let cur = 0, curImg = null, anims = [];
    // 애니메이션이 끝나면 fn 실행 (onfinish 가 안 오는 환경 대비 타이머 보조)
    const after = (anim, ms, fn) => {
      let done = false;
      const once = () => { if (!done) { done = true; fn(); } };
      anim.addEventListener("finish", once);
      setTimeout(once, ms + 80);
    };

    const ratio = (g) => (g.w && g.h ? g.w / g.h : 3 / 4);
    const fit = (g) => {
      const r = ratio(g);
      const h = Math.min(innerHeight * 0.78, (innerWidth * (innerWidth < 640 ? 0.94 : 0.84)) / r);
      stage.style.width = `${Math.round(h * r)}px`;
      stage.style.height = `${Math.round(h)}px`;
    };
    const makeImg = (g) => {
      const im = new Image();
      im.className = "lb-img"; im.alt = g.title || ""; im.draggable = false;
      im.src = url(g.thumb || g.src);
      const big = url(g.large || g.src);
      if (big !== im.src) {
        const hi = new Image(); hi.src = big;
        (hi.decode ? hi.decode() : Promise.resolve()).then(() => { im.src = big; }, () => {});
      }
      return im;
    };
    const preload = (i) => { const g = list[(i + n) % n]; new Image().src = url(g.large || g.src); };
    const setCap = (g) => {
      cap.innerHTML = `${esc(g.title)}<small>${esc(g.date)}${g.meta ? " · " + esc(g.meta) : ""} · ${cur + 1}/${n}</small>${g.desc ? `<div>${esc(g.desc)}</div>` : ""}`;
      if (!REDUCE && cap.animate) cap.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: EASE });
    };

    // dir: -1 이전, 1 다음, 0 바로 표시 / fromX: 스와이프하던 위치에서 이어서 움직임
    const go = (i, dir = 0, fromX = 0) => {
      anims.forEach((a) => a.finish()); anims = [];
      cur = (i + n) % n;
      const g = list[cur], old = curImg;
      fit(g);
      curImg = makeImg(g);
      stage.appendChild(curImg);
      setCap(g);
      preload(cur + 1); preload(cur - 1);
      if (!old) return;
      if (!dir || REDUCE || !old.animate) { old.remove(); return; }
      const dist = Math.min(stage.offsetWidth * 0.45, 260);
      const opt = { duration: 420, easing: EASE, fill: "forwards" };
      const a1 = old.animate([
        { transform: `translateX(${fromX}px)`, opacity: 1 },
        { transform: `translateX(${fromX - dir * dist}px) scale(.96)`, opacity: 0 },
      ], opt);
      after(a1, 420, () => old.remove());
      const a2 = curImg.animate([
        { transform: `translateX(${dir * dist * 0.8}px) scale(.96)`, opacity: 0 },
        { transform: "none", opacity: 1 },
      ], opt);
      after(a2, 420, () => a2.cancel());
      anims = [a1, a2];
    };

    // 썸네일 위치 <-> 큰 사진 위치 사이를 움직이는 변환값
    const flip = (thumb) => {
      if (!thumb) return null;
      const a = thumb.getBoundingClientRect(), b = stage.getBoundingClientRect();
      if (!a.width || a.bottom < 0 || a.top > innerHeight) return null;     // 화면 밖이면 생략
      return `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})`;
    };

    const open = (i) => {
      curImg && curImg.remove(); curImg = null;
      go(i);
      dlg.showModal();
      const t = !REDUCE && curImg.animate && flip(thumbOf(i));
      if (t) {
        curImg.style.transformOrigin = "0 0";
        const a = curImg.animate([{ transform: t, borderRadius: "6px" }, { transform: "none" }], { duration: 420, easing: EASE });
        const im = curImg;
        after(a, 420, () => { im.style.transformOrigin = ""; });
      }
    };

    const close = () => {
      if (!dlg.open || dlg.classList.contains("closing")) return;
      anims.forEach((a) => a.finish()); anims = [];
      if (REDUCE || !curImg || !curImg.animate) return dlg.close();
      dlg.classList.add("closing");
      const t = flip(thumbOf(cur));
      curImg.style.transformOrigin = "0 0";
      const a = curImg.animate(
        t ? [{ transform: "none" }, { transform: t }]
          : [{ transform: "none", opacity: 1 }, { transform: "scale(.94)", opacity: 0 }],
        { duration: t ? 340 : 220, easing: t ? EASE : "ease-in", fill: "forwards" });
      const im = curImg;
      after(a, t ? 340 : 220, () => { dlg.classList.remove("closing"); dlg.close(); a.cancel(); im.style.transformOrigin = ""; });
    };

    $(".lb-prev", dlg).addEventListener("click", () => go(cur - 1, -1));
    $(".lb-next", dlg).addEventListener("click", () => go(cur + 1, 1));
    $(".modal-close", dlg).addEventListener("click", close);
    dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.classList.contains("lightbox")) close(); });
    dlg.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
    dlg.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") go(cur - 1, -1);
      if (e.key === "ArrowRight") go(cur + 1, 1);
    });
    addEventListener("resize", () => { if (dlg.open) fit(list[cur]); });

    // 모바일 스와이프: 손가락을 따라 움직이다가 놓으면 넘어가거나 제자리로
    let sx = null, sy = 0, dx = 0, horiz = null;
    stage.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1) return;
      anims.forEach((a) => a.finish()); anims = [];
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; dx = 0; horiz = null;
    }, { passive: true });
    stage.addEventListener("touchmove", (e) => {
      if (sx === null) return;
      const mx = e.touches[0].clientX - sx, my = e.touches[0].clientY - sy;
      if (horiz === null && Math.abs(mx) + Math.abs(my) > 8) horiz = Math.abs(mx) > Math.abs(my);
      if (!horiz) return;
      dx = mx;
      curImg.style.transform = `translateX(${dx}px)`;
      curImg.style.opacity = String(1 - Math.min(Math.abs(dx) / 600, 0.35));
    }, { passive: true });
    const end = () => {
      if (sx === null) return;
      sx = null;
      if (!horiz || !curImg) return;
      const img = curImg, from = dx;
      img.style.transform = ""; img.style.opacity = "";
      if (Math.abs(from) > 60) go(cur + (from < 0 ? 1 : -1), from < 0 ? 1 : -1, from);
      else if (!REDUCE && img.animate) img.animate([{ transform: `translateX(${from}px)` }, { transform: "none" }], { duration: 300, easing: EASE });
    };
    stage.addEventListener("touchend", end);
    stage.addEventListener("touchcancel", end);
    return open;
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

      const openLb = lightbox(list, (i) => $("img", btns[i]));
      el.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && openLb) openLb(+b.dataset.i); });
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
