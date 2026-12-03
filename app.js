(function () {
  "use strict";
  const CARS = window.APEX_CARS,
    I18N = window.APEX_I18N,
    C = window.APEX_CONTACT;
  const root = document.documentElement;
  const HERO_ID = "corolla";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let lang = root.lang === "ar" ? "ar" : "en";
  let filter = "all";

  function t(k) {
    return (I18N[lang] && I18N[lang][k]) || I18N.en[k] || k;
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function L(car, k) {
    return lang === "ar" && car[k + "_ar"] ? car[k + "_ar"] : car[k];
  }
  function num(n) {
    return lang === "ar"
      ? Number(n).toLocaleString("ar-EG", { useGrouping: false })
      : String(n);
  }
  function carName(car) {
    return L(car, "brand") + " " + L(car, "name");
  }
  function waLink(text) {
    return "https://wa.me/" + C.whatsapp + "?text=" + encodeURIComponent(text);
  }
  function money(car) {
    if (!car.price_egp) return t("car.onrequest");
    const locale = lang === "ar" ? "ar-EG" : "en-US";
    return Number(car.price_egp).toLocaleString(locale) + " " + t("car.egp");
  }
  function clamp(v, a, b) {
    return Math.min(b, Math.max(a, v));
  }
  function ease(x) {
    return x * x * (3 - 2 * x);
  }
  function move50(x, y) {
    return "translate(calc(-50% + " + x + "px), " + y + ")";
  }
  function setAria(id, label) {
    document.getElementById(id).setAttribute("aria-label", label);
  }

  /* ---------- build car stages ---------- */
  const stagesHost = document.getElementById("cars");
  let stages = [];
  function buildStages() {
    stagesHost.innerHTML = "";
    stages = [];
    CARS.filter(function (c) {
      return c.featured;
    }).forEach(function (car, i, arr) {
      const s = document.createElement("section");
      s.className = "stage";
      s.dataset.car = car.id;
      s.innerHTML =
        '<div class="stage-sticky">' +
        '<div class="giant" aria-hidden="true">' +
        esc(L(car, "name")) +
        "</div>" +
        '<img class="stage-car" src="' +
        car.image +
        '" alt="' +
        esc(L(car, "alt")) +
        '" loading="lazy">' +
        '<div class="stage-info"><div><span class="brand">' +
        esc(L(car, "brand")) +
        "</span>" +
        "<h2>" +
        esc(L(car, "name")) +
        "</h2><p>" +
        esc(L(car, "blurb")) +
        "</p></div>" +
        '<span class="stage-idx">' +
        num(i + 1) +
        " / " +
        num(arr.length) +
        "</span></div>" +
        '<div class="specs">' +
        ["power", "torque", "cyl"]
          .map(function (k) {
            return (
              '<div class="spec"><div class="v" data-to="' +
              car.specs[k] +
              '">0</div><div class="l">' +
              esc(t("spec." + k)) +
              "</div></div>"
            );
          })
          .join("") +
        '<div class="price"><small>' +
        esc(t("car.price")) +
        '</small><strong class="pr">' +
        esc(money(car)) +
        "</strong>" +
        '<a class="btn primary" href="#car/' +
        car.id +
        '">' +
        esc(t("car.details2")) +
        "</a></div>" +
        "</div></div>";
      stagesHost.appendChild(s);
      stages.push({
        el: s,
        car: car,
        sticky: s.firstChild,
        giant: s.querySelector(".giant"),
        img: s.querySelector(".stage-car"),
        info: s.querySelector(".stage-info"),
        specs: s.querySelector(".specs"),
        vals: Array.from(s.querySelectorAll(".spec .v")),
      });
    });
  }

  /* ---------- scroll animation ---------- */
  const hero = document.getElementById("hero");
  const heroCar = document.getElementById("heroCar");
  const heroGiant = document.getElementById("heroGiant");
  let ticking = false;

  function progress(el) {
    const r = el.getBoundingClientRect();
    const span = el.offsetHeight - innerHeight;
    return span > 0 ? clamp(-r.top / span, 0, 1) : 0;
  }
  function dir() {
    return root.dir === "rtl" ? -1 : 1;
  }

  function frame() {
    ticking = false;
    const d = dir(),
      vw = innerWidth / 100;
    const hp = reduce ? 0 : progress(hero);
    heroCar.style.transform =
      move50(-d * hp * 38 * vw, "calc(-50% + " + hp * 6 * vw + "px)") +
      " scale(" +
      (1 + hp * 0.16) +
      ")";
    heroCar.style.opacity = String(1 - ease(clamp((hp - 0.72) / 0.28, 0, 1)));
    heroGiant.style.transform = move50(d * hp * 16 * vw, "-50%");
    heroGiant.style.opacity = String(1 - ease(clamp((hp - 0.7) / 0.3, 0, 1)));

    for (const s of stages) {
      const r = s.el.getBoundingClientRect();
      if (r.bottom < -50 || r.top > innerHeight + 50) continue;
      const p = reduce ? 0.55 : progress(s.el);
      const enter = ease(clamp(p / 0.34, 0, 1));
      const exit = ease(clamp((p - 0.82) / 0.18, 0, 1));
      const x = d * (1 - enter) * 62 * vw - d * exit * 46 * vw;
      const sc = 0.88 + enter * 0.1 + p * 0.04;
      s.img.style.transform = move50(x, "-50%") + " scale(" + sc + ")";
      s.img.style.opacity = String(clamp(enter * 1.4, 0, 1) * (1 - exit));
      s.img.style.filter = reduce
        ? ""
        : "blur(" +
          ((1 - enter) * 10 + exit * 6).toFixed(1) +
          "px) drop-shadow(0 40px 36px rgba(0,0,0,.45))";
      s.sticky.style.setProperty(
        "--streak",
        String(clamp(ease(clamp((p - 0.2) / 0.3, 0, 1)) * (1 - exit), 0, 1)),
      );
      s.giant.style.transform = move50(d * (1 - p * 2) * 12 * vw, "-50%");
      s.giant.style.opacity = String(clamp(enter * 1.2, 0, 1) * (1 - exit));
      const io2 = ease(clamp((p - 0.12) / 0.2, 0, 1)) * (1 - exit);
      s.info.style.opacity = String(io2);
      s.info.style.transform = "translateY(" + (1 - io2) * 24 + "px)";
      const so = ease(clamp((p - 0.34) / 0.16, 0, 1)) * (1 - exit);
      s.specs.style.opacity = String(so);
      s.specs.style.transform = "translateY(" + (1 - so) * 30 + "px)";
      const cu = ease(clamp((p - 0.38) / 0.3, 0, 1));
      for (const v of s.vals) {
        v.textContent = num(Math.round(Number(v.dataset.to) * cu));
      }
    }
    document.getElementById("progress").style.transform =
      "scaleX(" +
      clamp(
        scrollY /
          Math.max(1, document.documentElement.scrollHeight - innerHeight),
        0,
        1,
      ) +
      ")";
    document.getElementById("hdr").style.boxShadow =
      scrollY > 20 ? "0 6px 30px rgba(0,0,0,.18)" : "none";
  }
  function onScroll() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(frame);
    }
  }
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);

  /* ---------- inventory ---------- */
  const BODIES = ["sedan", "suv"];
  function renderFilters() {
    const host = document.getElementById("filters");
    host.innerHTML = ["all"]
      .concat(BODIES)
      .map(function (b) {
        return (
          '<button type="button" class="chip" data-f="' +
          b +
          '" aria-pressed="' +
          (filter === b) +
          '">' +
          esc(t("inv." + b)) +
          "</button>"
        );
      })
      .join("");
    host.querySelectorAll(".chip").forEach(function (b) {
      b.onclick = function () {
        filter = b.dataset.f;
        renderFilters();
        renderGrid();
        observe();
      };
    });
  }
  function renderGrid() {
    document.getElementById("grid").innerHTML = CARS.filter(function (c) {
      return filter === "all" || c.body === filter;
    })
      .map(function (c) {
        return (
          '<article class="card rv"><a class="cardlink" href="#car/' +
          c.id +
          '" aria-label="' +
          esc(carName(c)) +
          '"></a><div class="pic"><img loading="lazy" src="' +
          c.image +
          '" alt="' +
          esc(L(c, "alt")) +
          '"></div>' +
          '<div class="meta"><span class="b">' +
          esc(L(c, "brand")) +
          "</span><h3>" +
          esc(L(c, "name")) +
          "</h3>" +
          '<div class="row"><span>' +
          esc(t("inv.year")) +
          " " +
          num(c.year) +
          "</span><span>" +
          num(c.specs.power) +
          " " +
          (lang === "ar" ? "حصان" : "PS") +
          "</span></div>" +
          '<div class="cardprice">' +
          esc(money(c)) +
          "</div>" +
          '<a class="btn ghost" href="#car/' +
          c.id +
          '">' +
          esc(t("car.details2")) +
          "</a></div></article>"
        );
      })
      .join("");
  }

  /* ---------- contact form + chat ---------- */
  function fillSelect() {
    const sel = document.getElementById("fCar"),
      keep = sel.value;
    sel.innerHTML =
      '<option value="">' +
      esc(t("form.any")) +
      "</option>" +
      CARS.map(function (c) {
        return '<option value="' + c.id + '">' + esc(carName(c)) + "</option>";
      }).join("");
    sel.value = keep;
  }
  document.getElementById("form").addEventListener("submit", function (e) {
    e.preventDefault();
    const name = document.getElementById("fName").value.trim(),
      phone = document.getElementById("fPhone").value.trim();
    const err = document.getElementById("fErr");
    if (!name || !phone) {
      err.hidden = false;
      return;
    }
    err.hidden = true;
    const id = document.getElementById("fCar").value;
    const car = CARS.find(function (c) {
      return c.id === id;
    });
    let msg = t("wa.form")
      .replace("{name}", name)
      .replace("{phone}", phone)
      .replace("{car}", car ? carName(car) : t("form.any"));
    const extra = document.getElementById("fMsg").value.trim();
    if (extra) msg += "\n" + extra;
    fetch("/api/inquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        car_id: id,
        name: name,
        phone: phone,
        message: extra,
      }),
    }).catch(function () {
      /* best-effort save; WhatsApp opens either way */
    });
    window.open(waLink(msg), "_blank", "noopener");
  });
  const panel = document.getElementById("chatPanel");
  document.getElementById("chatFab").onclick = function () {
    panel.hidden = !panel.hidden;
  };
  document.getElementById("chatClose").onclick = function () {
    panel.hidden = true;
  };
  document.querySelectorAll(".quick").forEach(function (b) {
    b.onclick = function () {
      const m = t("wa.generic") + "\n" + t(b.dataset.wa);
      window.open(waLink(m), "_blank", "noopener");
    };
  });

  /* ---------- language + theme ---------- */
  function applyText() {
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll("[data-wa]").forEach(function (el) {
      el.textContent = t(el.dataset.wa);
    });
    document.title = t("meta.title");
    document.getElementById("cPhone").textContent = C.phone;
    document.getElementById("cEmail").textContent = C.email;
    setAria(
      "themeBtn",
      root.dataset.theme === "dark" ? t("theme.light") : t("theme.dark"),
    );
    setAria("chatFab", t("chat.open"));
    setAria("chatClose", t("chat.close"));
    document.getElementById("heroGiant").textContent =
      lang === "ar" ? "أبيكس" : "APEX";
    const hc = CARS.find(function (c) {
      return c.id === HERO_ID;
    });
    heroCar.src = hc.image;
    heroCar.alt = L(hc, "alt");
    document.getElementById("credits").innerHTML = window.APEX_CREDITS.map(
      function (c) {
        return (
          "<li>" +
          esc(c.car) +
          ": " +
          esc(c.by) +
          ', <a href="' +
          esc(c.url) +
          '" target="_blank" rel="noopener">' +
          esc(c.lic) +
          "</a></li>"
        );
      },
    ).join("");
  }
  function buildMarquee() {
    const seen = {},
      names = [];
    CARS.forEach(function (c) {
      const b = L(c, "brand");
      if (!seen[c.brand]) {
        seen[c.brand] = 1;
        names.push(b);
      }
    });
    const set = names
      .map(function (n) {
        return "<span>" + esc(n) + "</span>";
      })
      .join("");
    document.getElementById("marquee").innerHTML = set + set + set + set;
  }
  let io = null;
  function observe() {
    const els = document.querySelectorAll(".rv:not(.in)");
    if (reduce || !("IntersectionObserver" in window)) {
      els.forEach(function (e) {
        e.classList.add("in");
      });
      return;
    }
    if (!io)
      io = new IntersectionObserver(
        function (es) {
          es.forEach(function (en) {
            if (en.isIntersecting) {
              en.target.classList.add("in");
              io.unobserve(en.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
      );
    els.forEach(function (e) {
      const sib = e.parentElement
        ? Array.from(e.parentElement.children).indexOf(e)
        : 0;
      e.style.setProperty("--dl", Math.min(sib, 6) * 0.08 + "s");
      io.observe(e);
    });
  }
  function renderAllCore() {
    root.lang = lang;
    root.dir = lang === "ar" ? "rtl" : "ltr";
    applyText();
    buildStages();
    buildMarquee();
    renderFilters();
    renderGrid();
    fillSelect();
    frame();
    observe();
  }
  function renderAll() {
    renderAllCore();
    if (window.APEX_route) window.APEX_route();
  }
  document.getElementById("langBtn").onclick = function () {
    lang = lang === "ar" ? "en" : "ar";
    try {
      localStorage.setItem("apex-lang", lang);
    } catch {
      /* storage blocked: keep session-only */
    }
    renderAll();
  };
  document.getElementById("themeBtn").onclick = function () {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem("apex-theme", root.dataset.theme);
    } catch {
      /* storage blocked: keep session-only */
    }
    applyText();
  };
  window.APEX_API = {
    t: t,
    esc: esc,
    L: L,
    num: num,
    carName: carName,
    waLink: waLink,
    money: money,
    lang: function () {
      return lang;
    },
    observe: observe,
  };
  renderAll();
  // loading intro, then hero entrance
  const intro = document.getElementById("intro");
  function go() {
    intro.classList.add("done");
    document.body.classList.add("ready");
  }
  if (reduce) {
    go();
  } else {
    const started = Date.now();
    const fin = function () {
      setTimeout(go, Math.max(0, 1500 - (Date.now() - started)));
    };
    if (document.readyState === "complete") fin();
    else addEventListener("load", fin);
    setTimeout(go, 3500);
  }
  // gentle mouse parallax on the hero car (desktop)
  if (!reduce && matchMedia("(hover:hover)").matches) {
    const hs = document.querySelector(".hero-sticky");
    hs.addEventListener("mousemove", function (e) {
      const x = e.clientX / innerWidth - 0.5,
        y = e.clientY / innerHeight - 0.5;
      heroGiant.parentElement.style.translate =
        x * -26 + "px " + y * -14 + "px";
      heroCar.parentElement.style.translate = x * 18 + "px " + y * 10 + "px";
    });
  }
})();
