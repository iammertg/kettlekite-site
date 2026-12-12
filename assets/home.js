// kettlekite.com: the opening, the wall of games, the kite's tail, chapter motion, lazy videos and the index preview.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hover = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const svgNS = "http://www.w3.org/2000/svg";
  const hero = document.querySelector(".hero");
  const mark = hero.querySelector(".mark");
  const lede = hero.querySelector(".lede");
  const bar = document.querySelector(".bar");
  const tail = document.querySelector(".tail");
  const ribbon = tail.querySelector(".ribbon");
  const bows = tail.querySelector(".bows");
  const chapters = [...document.querySelectorAll(".chapter")];
  let vh = innerHeight;

  hero.querySelectorAll(".wordmark span").forEach((s, i) => s.style.setProperty("--i", i));

  // An element's place on the page from its layout, ignoring transforms (the opening moves the kite).
  function at(el) {
    let x = 0, y = 0;
    for (let e = el; e; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
    return [x, y];
  }
  // the kite's lower tip, where the tail is tied (the tip sits at 146 of the mark's 150 units)
  const tip = () => { const [x, y] = at(mark); return [x + mark.offsetWidth / 2, y + mark.offsetHeight * (146 / 150)]; };

  // ——— The wall ———
  // Each column is a round of six tiles, one per game, in one shared order that each column enters at a
  // different place (index.html). Every round is stretched to the same height (a few percent at most) and
  // the columns drift up together at one speed, so the wall moves as one sheet and the tiles keep their
  // neighbours. Where each column starts is picked here, for the wall as it is laid out at this size, so
  // that no tile ever sits beside a tile of its own game in the next column.
  const wall = hero.querySelector(".wall");
  const strips = [...wall.querySelectorAll(".strip")];
  const SPEED = 12; // px a second
  for (const strip of strips) strip.dataset.n = strip.children.length;

  function layoutWall() {
    const live = strips.filter((s) => s.offsetParent); // two columns are hidden on phones
    if (!live.length) return;
    const gap = parseFloat(getComputedStyle(live[0]).rowGap) || 0;
    // one round's natural height per column, then the tallest is the height of every round
    const rounds = live.map((strip) => {
      const n = +strip.dataset.n;
      for (const t of strip.children) t.style.height = "";
      const h = [...strip.children].slice(0, n).map((t) => t.offsetHeight);
      return { strip, n, h, total: h.reduce((x, y) => x + y, 0) + n * gap };
    });
    const cycle = Math.max(...rounds.map((r) => r.total));
    for (const r of rounds) {
      const k = (cycle - r.n * gap) / (r.total - r.n * gap);
      r.h = r.h.map((h) => h * k);
      [...r.strip.children].forEach((t, i) => { t.style.height = `${r.h[i % r.n].toFixed(2)}px`; });
      // add whole rounds until there is enough to slide by one round and still fill the column
      const strip = r.strip;
      while (strip.children.length < r.n * 8 && (strip.children.length < r.n * 2 || strip.children[strip.children.length - r.n].offsetTop < wall.offsetHeight * 1.05)) {
        for (let k2 = 0; k2 < r.n; k2++) {
          const copy = strip.children[k2].cloneNode(true);
          copy.querySelector("video")?.remove(); // one hidden video per clip, painted into every copy
          strip.append(copy);
        }
      }
      // where each tile starts in the round, as seen across the wall (the column's own offset included)
      const games = [...strip.children].slice(0, r.n).map((t) => t.getAttribute("href"));
      let y = strip.parentElement.offsetTop;
      r.tiles = r.h.map((h, i) => { const o = { g: games[i], y, h }; y += h + gap; return o; });
    }
    const w = live[0].offsetWidth;
    const phase = pickPhases(rounds, cycle, w);
    const dur = cycle / SPEED;
    rounds.forEach((r, i) => {
      r.strip.style.setProperty("--cycle", `${cycle.toFixed(2)}px`);
      r.strip.style.setProperty("--dur", `${dur.toFixed(2)}s`);
      r.strip.style.setProperty("--delay", `${(-phase[i] * dur).toFixed(2)}s`);
    });
    sizeClips();
  }

  // Tries starting points, the same ones in the same order on every visit, and keeps the best: a tile and
  // its own game's tile in the next column must stay at least a third of a tile apart (a hard rule), the
  // two columns further on should not line them up either, and tile edges should not line up across
  // columns into rows (the wall reads as staggered strips, not a grid).
  function pickPhases(rounds, cycle, w) {
    let seed = 7;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const apart = (a, ya, b, yb) => { // clear space between two tiles on a loop of one round
      const off = (((yb - ya) % cycle) + cycle) % cycle;
      return Math.min(off - a.h, cycle - off - b.h);
    };
    const cost = (ph) => {
      let c = 0;
      const at = (i, t) => t.y - ph[i] * cycle;
      for (let i = 0; i < rounds.length; i++) {
        for (const d of [1, 2]) {
          const j = i + d;
          if (j >= rounds.length) continue;
          for (const a of rounds[i].tiles) for (const b of rounds[j].tiles) {
            if (d === 1) {
              const edge = Math.abs((((at(i, a) - at(j, b)) % cycle) + cycle + cycle / 2) % cycle - cycle / 2);
              if (edge < w * 0.12) c += (w * 0.12 - edge) / w; // edges in a row
            }
            if (a.g !== b.g) continue;
            const s = apart(a, at(i, a), b, at(j, b));
            if (d === 1 && s < w / 3) c += 100 + (w / 3 - s) / w * 10;
            if (d === 2 && s < 0) c += 2 - s / w;
          }
        }
      }
      return c;
    };
    let best = null, bestCost = Infinity;
    for (let k = 0; k < 1500 && bestCost > 0; k++) {
      const ph = rounds.map(() => rnd());
      const c = cost(ph);
      if (c < bestCost) { best = ph; bestCost = c; }
    }
    return best;
  }

  // The clips play through hidden videos whose frames are drawn into canvases: in Chrome on a Mac, two
  // or more videos playing on screen pin the whole page to 30 fps on a 120 Hz display, and canvases do
  // not (city.js found this on the old rooftop billboards). A clip plays only while one of its copies
  // is in view; the still under the canvas shows until the first frame, and when motion is reduced.
  const clips = [...wall.querySelectorAll(".t.clip")].map((t, i) => { t.dataset.clip = i; return { video: t.querySelector("video"), tiles: new Set() }; });
  const inView = new Set();
  let heroInView = true;
  function paint(clip) {
    const v = clip.video;
    if (v.readyState < 2 || !v.videoWidth) return;
    for (const t of clip.tiles) {
      if (!inView.has(t)) continue;
      const c = t.querySelector("canvas");
      const s = Math.max(c.width / v.videoWidth, c.height / v.videoHeight);
      const sw = c.width / s, sh = c.height / s;
      c.getContext("2d").drawImage(v, (v.videoWidth - sw) / 2, (v.videoHeight - sh) / 2, sw, sh, 0, 0, c.width, c.height);
    }
  }
  function sizeClips() {
    for (const clip of clips) clip.tiles.clear();
    for (const t of wall.querySelectorAll(".t.clip")) {
      const c = t.querySelector("canvas");
      clips[t.dataset.clip].tiles.add(t);
      c.width = Math.round(t.offsetWidth * devicePixelRatio);
      c.height = Math.round(t.offsetHeight * devicePixelRatio);
      watch.observe(t);
    }
    clips.forEach(paint);
  }
  function playClips() {
    for (const clip of clips) {
      const want = !reduce && heroInView && !document.hidden && [...clip.tiles].some((t) => inView.has(t));
      if (want && clip.video.paused) { clip.video.preload = "auto"; clip.video.play().catch(() => {}); }
      else if (!want && !clip.video.paused) clip.video.pause();
    }
  }
  const watch = new IntersectionObserver((entries) => {
    for (const e of entries) e.isIntersecting ? inView.add(e.target) : inView.delete(e.target);
    playClips();
  });
  for (const clip of clips) {
    const v = clip.video;
    if ("requestVideoFrameCallback" in v) {
      const frame = () => { paint(clip); v.requestVideoFrameCallback(frame); };
      v.requestVideoFrameCallback(frame);
    } else {
      const frame = () => { if (!v.paused) paint(clip); requestAnimationFrame(frame); };
      requestAnimationFrame(frame);
    }
  }
  // the wall rests and the clips stop while the page is elsewhere
  new IntersectionObserver(([e]) => {
    heroInView = e.isIntersecting;
    hero.classList.toggle("rest", !heroInView);
    playClips();
  }).observe(hero);
  document.addEventListener("visibilitychange", playClips);

  // The tail: from the tip of the kite beside the name it slips into the left margin, above the line
  // under the name, then runs down beside the list of games, a bow beside each one.
  let samples = [], length = 0;
  function layoutTail() {
    const w = document.documentElement.clientWidth;
    const h = document.documentElement.scrollHeight;
    tail.setAttribute("viewBox", `0 0 ${w} ${h}`);
    tail.style.height = `${h}px`;
    const gutter = parseFloat(getComputedStyle(document.querySelector(".index")).paddingLeft) || 24;
    const edge = w < 600 ? 9 : Math.max(14, gutter * 0.46);
    const [kx, ky] = tip();
    const below = at(lede)[1] - 12; // it crosses to the margin before the line under the name begins
    const cross = Math.min(ky + 12, below);
    const pts = [[kx, ky], [(kx + edge) / 2 + 4, cross], [edge + 2, cross + 34], [edge, cross + vh * 0.16]];
    const rows = [...document.querySelectorAll(".games li")];
    // each bow sits level with the game's name
    const knots = rows.map((li) => { const r = li.querySelector(".g-name").getBoundingClientRect(); return [edge, r.top + scrollY + r.height * 0.55]; });
    let side = 1;
    for (const k of knots) {
      const last = pts[pts.length - 1];
      pts.push([edge + side * Math.min(10, w * 0.008), (last[1] + k[1]) / 2], k);
      side = -side;
    }
    // the end of the tail curls under the last game, in the margin, clear of the game's lines
    const end = rows[rows.length - 1].getBoundingClientRect().bottom + scrollY;
    pts.push([edge + 4, end - 10], [edge + Math.min(18, gutter * 0.4), end + 16]);
    ribbon.setAttribute("d", smooth(pts));
    length = ribbon.getTotalLength();
    ribbon.style.strokeDasharray = `${length} ${length}`;
    // y → drawn length, from evenly spaced samples (the tail only ever runs downward past the name)
    samples = [];
    const n = 700;
    let maxY = 0;
    for (let i = 0; i <= n; i++) {
      const l = (length * i) / n, p = ribbon.getPointAtLength(l);
      maxY = Math.max(maxY, p.y);
      samples.push([maxY, l]);
    }
    bows.replaceChildren(...knots.map(([x, y], i) => bow(x, y, i)));
    draw();
  }

  // Catmull-Rom through the points, as cubic Béziers
  function smooth(p) {
    let d = `M${p[0][0]} ${p[0][1]}`;
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
      d += ` C ${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6}, ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6}, ${p2[0]} ${p2[1]}`;
    }
    return d;
  }

  // a bow like the ones on the kite's tail in the logo: two little sails, gold and teal
  function bow(x, y, i) {
    const g = document.createElementNS(svgNS, "g");
    g.setAttribute("class", "bow");
    g.dataset.y = y;
    const rot = i % 2 ? 14 : -10;
    const size = document.documentElement.clientWidth < 600 ? 0.62 : 1;
    // each little sail is lit like the kite: a light upper facet, a deep lower one, a gilt edge and a gilt bead
    const gold = ["#ffd98e", "#c4801f"], teal = ["#93d2c4", "#2c6f64"];
    const [l, r] = i % 2 ? [teal, gold] : [gold, teal];
    const sail = (d, [hi, lo]) => `<path d="M0 0 L${12 * d} -6 L${11.5 * d} 0 Z" fill="${hi}"/><path d="M0 0 L${11.5 * d} 0 L${11 * d} 6 Z" fill="${lo}"/><path d="M0 0 L${12 * d} -6 L${11 * d} 6 Z" fill="none" stroke="#e4c07a" stroke-width=".6" stroke-opacity=".8" stroke-linejoin="round"/>`;
    g.innerHTML = `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${size})">${sail(-1, l)}${sail(1, r)}<circle r="2.1" fill="#e4c07a"/><circle cx="-.6" cy="-.7" r=".8" fill="#fff7e0"/></g>`;
    return g;
  }

  function lengthAt(y) {
    let lo = 0, hi = samples.length - 1;
    if (!samples.length) return 0;
    if (y >= samples[hi][0]) return length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (samples[m][0] < y) lo = m + 1; else hi = m; }
    return samples[lo][1];
  }

  let shown = 0;
  function draw() {
    const reach = reduce ? Infinity : scrollY + vh * 0.9;
    // during the opening the tail waits until the kite has landed
    const target = hero.classList.contains("landed") || reduce ? lengthAt(reach) : 0;
    shown = target;
    ribbon.style.strokeDashoffset = `${length - shown}`;
    for (const b of bows.children) b.classList.toggle("on", +b.dataset.y < reach);
  }

  // chapter motion: --p runs 0 → 1 while a chapter rises into view, --leave 0 → 1 while it leaves.
  // (Not --x: the floating pieces already use --x for their place, and would shadow it.)
  // Only the chapter filling most of the screen plays its video: with two playing videos on screen,
  // Chrome on a Mac drops the whole page to 30 fps, which is just when one chapter slides over another.
  function chapterMotion() {
    let lead = null, most = 0;
    const near = new Map();
    for (const c of chapters) {
      const r = c.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, 1 - r.top / vh));
      const x = Math.min(1, Math.max(0, -r.top / vh));
      c.style.setProperty("--p", p.toFixed(4));
      c.style.setProperty("--leave", x.toFixed(4));
      near.set(c, r.top < vh * 2 && r.bottom > -vh);
      const shown = Math.min(r.bottom, vh) - Math.max(r.top, 0);
      if (shown > most) { most = shown; lead = c; }
    }
    for (const c of chapters) for (const v of c.querySelectorAll("video")) video(v, near.get(c), c === lead);
  }

  // AV1 holds the film chapters' detail at a fraction of the size, but only where the hardware
  // decodes it; a software AV1 decode would cost more than the sharper picture is worth
  let av1 = false;
  navigator.mediaCapabilities?.decodingInfo({
    type: "file",
    video: { contentType: 'video/mp4; codecs="av01.0.12M.10"', width: 2560, height: 1440, bitrate: 6e6, framerate: 30 },
  }).then((r) => (av1 = r.supported && r.powerEfficient)).catch(() => {});

  // A portrait screen shows only the middle of a wide film, at the film's full height: it gets that middle
  // as its own cut, 1440 pixels tall, where the 720p film for small screens was blown up four times on a phone
  const portrait = () => innerWidth < innerHeight * 0.8;
  if (portrait()) for (const v of document.querySelectorAll("video[data-poster-tall]")) v.poster = v.dataset.posterTall;
  function video(v, near, visible) {
    if (near && !v.src) {
      const tall = v.dataset.srcTall && portrait();
      const small = v.dataset.srcSmall && innerWidth < 900;
      v.src = tall ? v.dataset.srcTall : small ? v.dataset.srcSmall : (av1 && v.dataset.srcAv1) || v.dataset.src;
      v.addEventListener("error", () => { if (!v.src.endsWith(v.dataset.src)) v.src = v.dataset.src; }, { once: true });
    }
    if (!v.src) return;
    if (visible && v.paused && !reduce) v.play().catch(() => {});
    else if (!visible && !v.paused) v.pause();
  }

  let ticking = false;
  function frame() {
    ticking = false;
    bar.classList.toggle("veiled", scrollY > 40);
    chapterMotion();
    draw();
  }
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };

  const index = document.querySelector(".index");
  const foot = document.querySelector(".foot");
  let laidWidth = innerWidth;
  function layout() {
    vh = innerHeight;
    laidWidth = innerWidth;
    // a list that runs past the smallest screen also stops at its end (home.css)
    const list = index && index.querySelector(".games");
    if (list) index.classList.toggle("tall", list.offsetTop + list.offsetHeight + 20 > document.documentElement.clientHeight);
    // on a phone "Say hello" and the footer fill the last screen between them (home.css)
    if (foot) document.documentElement.style.setProperty("--foot", `${foot.offsetHeight}px`);
    layoutWall();
    layoutTail();
    frame();
  }

  // A link to a place on this page glides there with snapping off, then snapping comes back once the page
  // is still. With snapping on, Safari stopped the glide at the first chapter it reached: "Contact" from
  // the top landed on Streetball.
  const root = document.documentElement;
  let glideEnd = 0;
  let aim = null; // where a page turn is gliding to
  const settle = () => {
    clearTimeout(glideEnd);
    glideEnd = setTimeout(() => { removeEventListener("scroll", settle); root.style.scrollSnapType = ""; aim = null; rest(); }, 160);
  };
  const glide = (go) => {
    root.style.scrollSnapType = "none";
    go();
    addEventListener("scroll", settle, { passive: true });
    settle();
  };
  for (const a of document.querySelectorAll('a[href^="#"]')) {
    a.addEventListener("click", (e) => {
      const target = a.hash.length > 1 && document.getElementById(decodeURIComponent(a.hash.slice(1)));
      if (!target || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (location.hash !== a.hash) history.pushState(null, "", a.hash);
      glide(() => target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }));
    });
  }

  // On a phone every page turn lands on a whole screen (Mert: "tekrar ayni yere geliyo ... asagi gonderiyorum
  // tam gitmiyo"). Two things got in the way:
  // - Safari snaps to the stop nearest to where a drag would coast, so a slow or short drag (under half a screen)
  //   slid back to the screen it started on. A vertical drag past a nudge now glides to the next screen its way.
  // - Each screen is a little taller than the phone (the apron, and the toolbar's play), and snapping lets the
  //   page rest anywhere in that slack, so a nudge could stop 60-100px into a screen. Once the page rests there
  //   it glides back to the top of that screen. A screen taller than the phone (long copy on a small one) still
  //   reads freely.
  // A swipe made while a turn is still gliding turns one more screen, so quick swipes count one screen each.
  const touch = matchMedia("(hover: none) and (pointer: coarse)");
  const zoomed = () => window.visualViewport && visualViewport.scale > 1.01;
  const stopEls = [...document.querySelectorAll(".hero, .index, .chapter, .studio, .contact")];
  const screenEl = document.querySelector(".chapter"); // exactly one screen tall (home.css)
  const stops = () => {
    const max = root.scrollHeight - innerHeight, ys = [];
    const at = (y) => ys.push(Math.max(0, Math.min(max, Math.round(y + scrollY))));
    for (const el of stopEls) at(el.getBoundingClientRect().top);
    // on a short phone the games list ends in a stop of its own (home.css)
    const list = index && index.classList.contains("tall") && index.querySelector(".games");
    if (list) at(list.getBoundingClientRect().bottom + (parseFloat(getComputedStyle(list).scrollMarginBottom) || 0) - innerHeight);
    return ys.sort((a, b) => a - b);
  };
  // A page turn keeps snapping on: it ends on a stop with none in between, and with snapping off a swipe made
  // during it flung the page freely past several screens. After a fast swipe Safari's own coasting can win over
  // the turn and stop a screen short, so once the page is still it finishes the turn, but only from a stop on
  // the way: a page that went further or back was moved by a touch that never reached the page, and stays.
  let landTimer = 0;
  let turnFrom = 0;
  let retried = false;
  const landed = () => {
    clearTimeout(landTimer);
    landTimer = setTimeout(() => {
      if (fingers) return landed();
      const y = scrollY;
      const onTheWay = y >= Math.min(turnFrom, aim) - 2 && y <= Math.max(turnFrom, aim) + 2;
      if (aim !== null && Math.abs(y - aim) > 2 && onTheWay && !retried) {
        retried = true;
        scrollTo({ top: aim, behavior: reduce ? "auto" : "smooth" });
        return landed();
      }
      removeEventListener("scroll", landed);
      aim = null;
      rest();
    }, 160);
  };
  const turn = (to, from) => {
    aim = to;
    turnFrom = from;
    retried = false;
    scrollTo({ top: to, behavior: reduce ? "auto" : "smooth" });
    addEventListener("scroll", landed, { passive: true });
    landed();
  };
  let fingers = 0;
  let restTimer = 0;
  function rest() {
    clearTimeout(restTimer);
    restTimer = setTimeout(() => {
      if (fingers || aim !== null || !touch.matches || zoomed()) return;
      const y = scrollY, ys = stops(), i = ys.findIndex((s) => s > y + 1);
      if (i < 1) return; // past the last stop: the footer
      const prev = ys[i - 1], gap = ys[i] - prev;
      if (gap > (screenEl ? screenEl.offsetHeight : innerHeight) + 2) return; // a screen taller than the phone
      // only where snapping lets the page rest; anywhere else a finger is holding it
      if (y - prev < 2 || y - prev > gap - innerHeight + 2) return;
      turn(prev, y);
    }, 140);
  }
  addEventListener("scroll", () => { if (touch.matches && !fingers && aim === null) rest(); }, { passive: true });
  // The drag is measured by how far the page moved under the finger: once Safari starts scrolling it stops
  // updating the touch's own position.
  let drag = null;
  addEventListener("touchstart", (e) => {
    fingers = e.touches.length;
    clearTimeout(restTimer);
    drag = touch.matches && fingers === 1 && !zoomed() ? { y: scrollY, from: aim ?? scrollY } : null;
  }, { passive: true });
  const release = (e) => {
    fingers = e.touches.length;
    const d = drag;
    drag = null;
    if (fingers) return;
    const dy = d ? scrollY - d.y : 0;
    if (Math.abs(dy) < 48) return rest();
    const ys = stops();
    const to = dy > 0 ? ys.find((y) => y > d.from + 24) : ys.reverse().find((y) => y < d.from - 24);
    if (to === undefined) return rest();
    turn(to, d.from);
  };
  addEventListener("touchend", release, { passive: true });
  addEventListener("touchcancel", release, { passive: true });

  // showcase scenes lean away from the pointer
  for (const c of document.querySelectorAll(".showcase")) {
    c.addEventListener("pointermove", (e) => {
      if (reduce || e.pointerType !== "mouse") return;
      c.style.setProperty("--mx", ((e.clientX / innerWidth) * 2 - 1).toFixed(3));
    });
  }
  // the index shows a frame of each game beside the pointer
  const peek = document.querySelector(".peek");
  if (hover && peek) {
    const frames = new Map();
    let offset = 170, x = 0, y = 0;
    const follow = () => {
      peek.style.setProperty("--px", `${x + offset}px`);
      peek.style.setProperty("--py", `${y}px`);
    };
    for (const a of document.querySelectorAll(".games a")) {
      const img = document.createElement("img");
      img.alt = "";
      if (a.getAttribute("href").includes("jam")) img.className = "tall";
      peek.append(img);
      frames.set(a, img);
      a.addEventListener("pointerenter", () => {
        for (const [b, f] of frames) f.classList.toggle("on", b === a);
        offset = 36 + img.offsetWidth / 2; // the frame's left edge sits just right of the pointer
        follow();
        peek.classList.add("on");
      });
      a.addEventListener("pointerleave", () => peek.classList.remove("on"));
    }
    // load and decode all four once, before the first hover can need one
    const load = () => { for (const [a, img] of frames) if (!img.src) { img.src = a.dataset.preview; img.decode().catch(() => {}); } };
    setTimeout(load, 2600);
    document.querySelector(".games").addEventListener("pointerenter", load, { once: true });
    document.querySelector(".games").addEventListener("pointermove", (e) => {
      x = e.clientX;
      y = e.clientY;
      follow();
    });
  }

  // reveal blocks as they come into view
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }, { threshold: 0.15 });
  document.querySelectorAll(".rise").forEach((el) => io.observe(el));

  addEventListener("scroll", request, { passive: true });
  let resizeTimer = 0;
  // a phone's toolbar coming or going changes only the height: the sections keep theirs, so nothing is laid out again
  addEventListener("resize", () => {
    vh = innerHeight;
    if (innerWidth === laidWidth) { request(); return; }
    laidWidth = innerWidth;
    clearTimeout(resizeTimer); resizeTimer = setTimeout(layout, 150);
  });
  // sections change height when fonts and media settle; the tail follows
  new ResizeObserver(() => { clearTimeout(resizeTimer); resizeTimer = setTimeout(layout, 150); }).observe(document.body);

  const start = () => {
    layout();
    requestAnimationFrame(() => hero.classList.add("ready"));
    setTimeout(() => { hero.classList.add("landed"); ribbon.style.transition = "stroke-dashoffset 1.2s cubic-bezier(.45,0,.2,1)"; draw(); setTimeout(() => (ribbon.style.transition = ""), 1300); }, reduce ? 0 : 1900);
  };
  (document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 900))]) : Promise.resolve()).then(start);
})();
