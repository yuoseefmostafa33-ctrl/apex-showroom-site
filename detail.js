(function () {
  "use strict";
  const A = window.APEX_API,
    CARS = window.APEX_CARS;
  const host = document.getElementById("detail");
  const DETAIL_OPEN = "detail-open";
  let last = 0;
  function row(l, v) {
    return '<div class="dr"><dt>' + A.esc(l) + "</dt><dd>" + v + "</dd></div>";
  }
  function clearThumbs() {
    host.querySelectorAll(".th").forEach(function (x) {
      x.classList.remove("on");
    });
  }
  function wireThumbs() {
    host.querySelectorAll(".th").forEach(function (b) {
      b.onclick = function () {
        document.getElementById("dMain").src = b.dataset.src;
        clearThumbs();
        b.classList.add("on");
      };
    });
  }
  function readJsonBody(r) {
    return r.json().then(function (j) {
      return { ok: r.ok, j: j };
    });
  }
  function render(car) {
    const { t, esc: e, L, num: n } = A,
      ar = A.lang() === "ar",
      d = car.detail || {};
    const gal = car.gallery && car.gallery.length ? car.gallery : [car.image];
    const unit = function (v, u) {
      return n(v) + " " + t(u);
    };
    host.innerHTML =
      '<div class="d-wrap"><a class="d-back" href="#">' +
      (ar ? "&rarr; " : "&larr; ") +
      e(t("d.back")) +
      "</a>" +
      '<div class="d-top"><div class="d-gal"><div class="d-main"><img id="dMain" src="' +
      e(gal[0]) +
      '" alt="' +
      e(L(car, "alt")) +
      '"></div>' +
      (gal.length > 1
        ? '<div class="d-thumbs">' +
          gal
            .map(function (g, i) {
              return (
                '<button type="button" class="th' +
                (i ? "" : " on") +
                '" data-src="' +
                e(g) +
                '"><img src="' +
                e(g) +
                '" alt=""></button>'
              );
            })
            .join("") +
          "</div>"
        : '<p class="fine">' + e(t("d.photo1")) + "</p>") +
      '</div><div class="d-info"><span class="brand">' +
      e(L(car, "brand")) +
      "</span><h1>" +
      e(L(car, "name")) +
      "</h1>" +
      '<p class="d-year">' +
      e(t("inv.year")) +
      " " +
      n(car.year) +
      '</p><p class="d-blurb">' +
      e(L(car, "blurb")) +
      "</p>" +
      '<div class="d-price">' +
      e(A.money(car)) +
      "</div>" +
      (car.price_egp
        ? '<p class="fine">' + e(t("car.sampleprice")) + "</p>"
        : "") +
      '<a class="btn primary" href="#req" id="dGo">' +
      e(t("d.req")) +
      "</a></div></div>" +
      '<div class="d-cols"><section><h2>' +
      e(t("d.specs")) +
      '</h2><dl class="dl">' +
      row(t("d.engine"), e(L(d, "engine") || "")) +
      row(t("spec.power"), unit(car.specs.power, "d.hp")) +
      row(t("spec.torque"), unit(car.specs.torque, "d.nm")) +
      row(t("d.drive"), e(L(d, "drive") || "")) +
      row(t("d.trans"), e(L(d, "trans") || "")) +
      (d.accel ? row(t("d.accel"), unit(d.accel, "d.s")) : "") +
      (d.top ? row(t("d.top"), unit(d.top, "d.kmh")) : "") +
      "</dl></section>" +
      "<section><h2>" +
      e(t("d.feats")) +
      '</h2><ul class="ticks">' +
      ((ar ? d.feats_ar : d.feats) || [])
        .map(function (f) {
          return "<li>" + e(f) + "</li>";
        })
        .join("") +
      "</ul>" +
      '<h2 class="mt">' +
      e(t("d.trims")) +
      '</h2><ul class="trims">' +
      (d.trims || [])
        .map(function (x) {
          return (
            "<li><strong>" +
            e(ar ? x[2] : x[0]) +
            "</strong><span>" +
            e(ar ? x[3] : x[1]) +
            "</span></li>"
          );
        })
        .join("") +
      "</ul></section></div>" +
      '<section class="d-req" id="req"><h2>' +
      e(t("d.req")) +
      " &middot; " +
      e(A.carName(car)) +
      '</h2><p class="sub">' +
      e(t("d.reqsub")) +
      "</p>" +
      '<form id="dForm" class="form" novalidate><label><span>' +
      e(t("d.name")) +
      '</span><input id="dName" autocomplete="name"></label>' +
      "<label><span>" +
      e(t("d.phone")) +
      '</span><input id="dPhone" inputmode="tel" autocomplete="tel" dir="ltr"></label>' +
      "<label><span>" +
      e(t("d.msg")) +
      '</span><textarea id="dMsg" rows="3"></textarea></label>' +
      '<p class="err" id="dErr" hidden>' +
      e(t("d.err")) +
      '</p><p class="ok" id="dOk" hidden>' +
      e(t("d.sent")) +
      ' <a id="dWa" class="btn ghost" target="_blank" rel="noopener">' +
      e(t("d.openwa")) +
      "</a></p>" +
      '<button class="btn primary" type="submit">' +
      e(t("d.send")) +
      "</button></form></section></div>";
    wireThumbs();
    document.getElementById("dGo").onclick = function (ev) {
      ev.preventDefault();
      document.getElementById("req").scrollIntoView({ behavior: "smooth" });
    };
    document.getElementById("dForm").onsubmit = function (ev) {
      ev.preventDefault();
      const name = document.getElementById("dName").value.trim(),
        phone = document.getElementById("dPhone").value.trim();
      if (!name || !phone) {
        document.getElementById("dErr").hidden = false;
        return;
      }
      document.getElementById("dErr").hidden = true;
      const btn = document.querySelector("#dForm button[type=submit]");
      btn.disabled = true;
      const wa = window.open("", "_blank"); // opened now so the browser allows it, filled after the request is saved
      const custMsg = document.getElementById("dMsg").value.trim();
      fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          car_id: car.id,
          name: name,
          phone: phone,
          message: custMsg,
        }),
      })
        .then(readJsonBody)
        .then(function (x) {
          btn.disabled = false;
          if (!x.ok) {
            if (wa) {
              wa.close();
            }
            const er = document.getElementById("dErr");
            er.textContent = x.j.error || "Error";
            er.hidden = false;
            return;
          }
          done();
        })
        .catch(function () {
          btn.disabled = false;
          if (wa) {
            wa.close();
          }
          const er = document.getElementById("dErr");
          er.textContent = "Network error";
          er.hidden = false;
        });
      function done() {
        let msg = t("wa.req")
          .replace("{name}", name)
          .replace("{phone}", phone)
          .replace("{car}", A.carName(car))
          .replace("{price}", A.money(car));
        if (custMsg) msg += "\n" + custMsg;
        const url = A.waLink(msg);
        document.getElementById("dWa").href = url;
        document.getElementById("dOk").hidden = false;
        if (wa) {
          wa.opener = null;
          wa.location.href = url;
        }
      }
    };
  }
  function route() {
    const m = /^#car\/([\w-]+)/.exec(location.hash),
      car =
        m &&
        CARS.find(function (c) {
          return c.id === m[1];
        });
    if (car) {
      if (!document.body.classList.contains(DETAIL_OPEN)) last = scrollY;
      render(car);
      host.hidden = false;
      document.body.classList.add(DETAIL_OPEN);
      window.scrollTo(0, 0);
    } else if (
      !/^#req/.test(location.hash) &&
      document.body.classList.contains(DETAIL_OPEN)
    ) {
      host.hidden = true;
      document.body.classList.remove(DETAIL_OPEN);
      window.scrollTo(0, last);
    }
  }
  window.APEX_route = route;
  addEventListener("hashchange", route);
  route();
})();
