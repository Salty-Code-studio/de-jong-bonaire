/* Offerte aanvragen / Request a quote: step form, live pattern preview, WhatsApp and e-mail send.
   Without JS the page stays one long form that posts to mailto. */
(function () {
  "use strict";

  var WA = "5997011136";
  var MAIL = "dejongbvbonaire@gmail.com";
  var form = document.getElementById("of-form");
  if (!form) return;

  var en = document.documentElement.lang === "en";
  var S = en ? {
    head: "Bon dia De Jong B.V., I would like a quote.",
    tail: "I will send photos of the spot.",
    subject: "Quote request",
    empty: "Not filled in",
    about: "about", metres: "m",
    L: { werk: "Job", patroon: "Pattern", kleur: "Colour", m2: "Size", banden: "Kerbs", situatie: "Current situation", afwatering: "Drainage or height difference", wijk: "Area", start: "Wanted start", voor: "For", opmerking: "Remarks", naam: "Name", tel: "Phone or WhatsApp", mail: "E-mail" },
    edit: "Change"
  } : {
    head: "Bon dia De Jong B.V., ik wil graag een offerte.",
    tail: "Ik stuur foto's van de plek.",
    subject: "Offerte aanvraag",
    empty: "Niet ingevuld",
    about: "ongeveer", metres: "m",
    L: { werk: "Werk", patroon: "Patroon", kleur: "Kleur", m2: "Oppervlak", banden: "Opsluitbanden", situatie: "Huidige situatie", afwatering: "Afwatering of hoogteverschil", wijk: "Wijk", start: "Gewenste start", voor: "Voor", opmerking: "Opmerking", naam: "Naam", tel: "Telefoon of WhatsApp", mail: "E-mail" },
    edit: "Wijzig"
  };

  var steps = Array.prototype.slice.call(form.querySelectorAll(".of-step"));
  var last = steps.length - 1;
  var bar = form.querySelector(".of-bar");
  var barFill = bar.querySelector("i");
  var now = form.querySelector(".of-now");
  var back = form.querySelector(".of-back");
  var next = form.querySelector(".of-next");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var idx = 0;

  function $(id) { return document.getElementById(id); }
  function checked(name) { return form.querySelector('input[name="' + name + '"]:checked'); }
  function label(name) { var c = checked(name); return c ? c.getAttribute("data-label") : ""; }
  function val(id) { return ($(id).value || "").trim(); }
  function num(id) { var n = parseFloat(String($(id).value).replace(",", ".")); return n > 0 ? n : 0; }
  function fmt(n) { var r = Math.round(n * 10) / 10; return String(r).replace(".", en ? "." : ","); }

  /* ---------- live pattern preview ---------- */
  var cv = $("of-canvas");
  var preview = (function () {
    if (!cv) return { show: function () {} };
    var ctx = cv.getContext("2d");
    var TONES = {
      rood: [[160, 88, 78], [146, 76, 66], [172, 100, 84], [134, 68, 60], [120, 62, 56]],
      mix: [[160, 88, 78], [146, 76, 66], [172, 100, 84], [90, 90, 96], [74, 74, 80], [134, 68, 60]],
      antraciet: [[70, 70, 76], [58, 58, 64], [84, 84, 90], [64, 66, 72], [96, 96, 102]],
      grijs: [[168, 168, 164], [150, 152, 150], [182, 180, 174], [140, 142, 142]]
    };
    var W = 0, H = 0, dpr = 1, stones = [], raf = 0, kind = "keper", tone = "mix";
    function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    function rect(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }

    function build() {
      var r = rng(kind.length * 311 + 7), T = TONES[tone] || TONES.mix, s = [], x, y;
      function pk() { return T[Math.floor(r() * T.length)]; }
      var u = Math.max(14, W / 30);
      if (kind === "keper") {
        for (y = -2; y < H / u + 2; y++) for (x = -2; x < W / u + 2; x++) {
          var d = (((x - y) % 4) + 4) % 4;
          if (d === 0) s.push({ p: rect(x * u, y * u, 2 * u, u), t: pk() });
          else if (d === 3) s.push({ p: rect(x * u, y * u, u, 2 * u), t: pk() });
        }
      } else if (kind === "kassei") {
        var c = u * 0.95;
        for (y = 0; y * c < H + c; y++) { x = -r() * c; while (x < W) { var w = c * (0.7 + r() * 0.55); s.push({ p: rect(x, y * c, w, c), t: pk() }); x += w; } }
      } else if (kind === "zeshoek") {
        var R = u * 1.25, hw = Math.sqrt(3) * R;
        for (var row = -1; row * R * 1.5 < H + R; row++) for (var col = -1; col * hw < W + hw; col++) {
          var cx = col * hw + (row % 2 ? hw / 2 : 0), cy = row * R * 1.5, p = [];
          for (var i = 0; i < 6; i++) { var a = Math.PI / 3 * i + Math.PI / 6; p.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); }
          s.push({ p: p, t: pk() });
        }
      } else if (kind === "waaier") {
        var RR = u * 3.2, step = u * 0.62;
        for (var rw = -1; rw * RR * 0.5 < H + RR; rw++) for (var cl = -1; cl * 2 * RR < W + 2 * RR; cl++) {
          var fx = cl * 2 * RR + (rw % 2 ? RR : 0), fy = rw * RR * 0.5, base = pk(), alt = pk();
          for (var r0 = 0; r0 < RR - 1; r0 += step) {
            var n = Math.max(2, Math.round(Math.PI * (r0 + step / 2) / (step * 1.5)));
            for (var k = 0; k < n; k++) {
              var a0 = Math.PI + Math.PI * k / n, a1 = Math.PI + Math.PI * (k + 1) / n, q = (k + Math.round(r0 / step)) % 2 ? base : alt;
              var pp = [[a0, r0], [a1, r0], [a1, r0 + step], [a0, r0 + step]].map(function (z) { return [fx + Math.cos(z[0]) * z[1], fy + Math.sin(z[0]) * z[1]]; });
              s.push({ p: pp, t: q });
            }
          }
        }
      } else { // halfsteens
        for (y = 0; y * u < H + u; y++) for (x = (y % 2 ? -1 : 0); x * u < W + u; x += 2) s.push({ p: rect(x * u, y * u, 2 * u, u), t: pk() });
      }
      s.forEach(function (b) { b.k = b.p[0][0] + b.p[0][1] * 0.3 + r() * u * 2; });
      if (kind !== "waaier") s.sort(function (a, b) { return a.k - b.k; });
      stones = s; stones.u = u;
    }

    function draw(p) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#d9cba6"; ctx.fillRect(0, 0, W, H);
      var n = stones.length, u = stones.u;
      for (var i = 0; i < n; i++) {
        var q = Math.min(1, Math.max(0, p * (n + 60) - i) / 60);
        if (q <= 0) break;
        var b = stones[i], lift = (1 - q) * u * 0.9, c = b.t, k = 0.95 + ((i * 37) % 11) / 100;
        ctx.globalAlpha = Math.min(1, q * 1.6);
        ctx.beginPath();
        for (var j = 0; j < b.p.length; j++) { var pt = b.p[j]; if (j) ctx.lineTo(pt[0], pt[1] - lift); else ctx.moveTo(pt[0], pt[1] - lift); }
        ctx.closePath();
        ctx.fillStyle = "rgb(" + Math.round(c[0] * k) + "," + Math.round(c[1] * k) + "," + Math.round(c[2] * k) + ")";
        ctx.fill();
        ctx.lineWidth = Math.max(1.5, u * 0.07); ctx.strokeStyle = "#d9cba6"; ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    function size() {
      W = cv.clientWidth; H = cv.clientHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    }
    function lay(animate) {
      cancelAnimationFrame(raf);
      size();
      if (!W || !H) return;
      build();
      if (reduce || !animate) { draw(1); return; }
      var t0 = 0;
      function tick(ts) {
        if (!t0) t0 = ts;
        var p = Math.min(1, (ts - t0) / 900);
        draw(1 - Math.pow(1 - p, 2));
        if (p < 1) raf = requestAnimationFrame(tick);
      }
      draw(0);
      raf = requestAnimationFrame(tick);
    }
    function current() {
      var p = checked("patroon"), c = checked("kleur");
      var pv = p ? p.value : "keper", cvv = c ? c.value : "mix";
      kind = (pv === "advies") ? "halfsteens" : pv;
      tone = TONES[cvv] ? cvv : "mix";
      cv.setAttribute("data-pattern", kind);
    }
    window.addEventListener("resize", function () { if (cv.clientWidth) lay(false); });
    return { show: function (animate) { current(); lay(animate); } };
  })();

  /* ---------- size: length x width gives m2 ---------- */
  var m2 = $("m2"), len = $("lengte"), wid = $("breedte"), calc = $("of-calc");
  var manual = false;
  function recalc() {
    var l = num("lengte"), w = num("breedte");
    if (l && w) {
      var a = Math.round(l * w * 10) / 10;
      if (!manual) m2.value = a;
      calc.hidden = false;
      calc.textContent = (en ? "Together that is " : "Samen is dat ") + fmt(a) + " m²";
    } else calc.hidden = true;
  }
  m2.addEventListener("input", function () { manual = true; });
  [len, wid].forEach(function (el) { el.addEventListener("input", function () { manual = false; recalc(); }); });

  /* ---------- validation (only name and phone are required) ---------- */
  function setErr(id, errId, bad) {
    var f = $(id), e = $(errId);
    e.hidden = !bad;
    if (bad) f.setAttribute("aria-invalid", "true"); else f.removeAttribute("aria-invalid");
    return bad;
  }
  function validateDetails() {
    var phone = val("tel"), digits = phone.replace(/\D/g, "");
    var mail = val("email");
    var badName = setErr("naam", "err-naam", !val("naam"));
    var badTel = setErr("tel", "err-tel", digits.length < 7);
    var badMail = setErr("email", "err-email", !!mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail));
    var first = badName ? "naam" : badTel ? "tel" : badMail ? "email" : "";
    if (first) $(first).focus();
    return !first;
  }
  ["naam", "tel", "email"].forEach(function (id) {
    $(id).addEventListener("input", function () {
      if ($(id).getAttribute("aria-invalid")) { $("err-" + id).hidden = true; $(id).removeAttribute("aria-invalid"); }
    });
  });

  /* ---------- summary and message ---------- */
  function rows() {
    var l = num("lengte"), w = num("breedte"), area = num("m2");
    var oppervlak = area ? fmt(area) + " m²" + (l && w ? " (" + fmt(l) + " x " + fmt(w) + " m)" : "") : "";
    var bl = num("bandenlengte");
    var banden = [label("banden"), bl ? S.about + " " + fmt(bl) + " m" : ""].filter(Boolean).join(", ");
    var L = S.L;
    return [
      [L.werk, label("werk"), 1],
      [L.patroon, label("patroon"), 2],
      [L.kleur, label("kleur"), 2],
      [L.m2, oppervlak, 3],
      [L.banden, banden, 3],
      [L.situatie, label("situatie"), 4],
      [L.afwatering, label("afwatering"), 4],
      [L.wijk, label("wijk"), 5],
      [L.start, label("start"), 5],
      [L.voor, label("voor"), 5],
      [L.opmerking, val("opmerking"), 6],
      [L.naam, val("naam"), 6],
      [L.tel, val("tel"), 6],
      [L.mail, val("email"), 6]
    ];
  }
  function message() {
    var lines = rows().filter(function (r) { return r[1]; }).map(function (r) { return r[0] + ": " + r[1]; });
    var contact = rows().filter(function (r) { return r[2] === 6 && r[0] !== S.L.opmerking && r[1]; }).length;
    var main = lines.slice(0, lines.length - contact), who = lines.slice(lines.length - contact);
    return S.head + "\n\n" + main.join("\n") + (main.length ? "\n\n" : "") + who.join("\n") + "\n\n" + S.tail;
  }
  function buildSummary() {
    var dl = $("of-dl");
    dl.textContent = "";
    rows().forEach(function (r) {
      var row = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd"), b = document.createElement("button");
      row.className = "of-row";
      dt.textContent = r[0];
      dd.textContent = r[1] || S.empty;
      if (!r[1]) dd.className = "is-empty";
      b.type = "button"; b.className = "of-edit"; b.textContent = S.edit; b.setAttribute("data-go", r[2]);
      b.setAttribute("aria-label", S.edit + ": " + r[0]);
      row.appendChild(dt); row.appendChild(dd); row.appendChild(b);
      dl.appendChild(row);
    });
  }

  /* ---------- stepper ---------- */
  function go(n, focus) {
    idx = Math.max(0, Math.min(last, n));
    steps.forEach(function (s, i) { s.classList.toggle("is-on", i === idx); });
    var title = steps[idx].querySelector("legend").textContent;
    barFill.style.width = ((idx + 1) / steps.length * 100) + "%";
    bar.setAttribute("aria-valuenow", idx + 1);
    bar.setAttribute("aria-valuetext", title);
    now.textContent = title;
    back.hidden = idx === 0;
    next.hidden = idx === last;
    $("err-sum").hidden = true;
    if (idx === 1) preview.show(true);
    if (idx === last) buildSummary();
    if (focus) {
      steps[idx].querySelector("legend").focus({ preventScroll: true });
      if (form.getBoundingClientRect().top < 70) form.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
  }
  function forward() {
    if (idx === 5 && !validateDetails()) return;
    go(idx + 1, true);
  }
  next.addEventListener("click", forward);
  back.addEventListener("click", function () { go(idx - 1, true); });
  form.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest(".of-edit") : null;
    if (b) go(parseInt(b.getAttribute("data-go"), 10) - 1, true);
  });
  form.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && e.target.tagName === "INPUT" && idx < last) { e.preventDefault(); forward(); }
  });
  form.querySelectorAll('input[name="patroon"], input[name="kleur"]').forEach(function (r) {
    r.addEventListener("change", function () { preview.show(true); });
  });

  function send(via) {
    if (!validateDetails()) { $("err-sum").hidden = false; go(5, false); validateDetails(); return; }
    var msg = message();
    if (via === "wa") window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
    else {
      var subj = S.subject + (label("werk") ? ": " + label("werk") : "") + (label("wijk") ? ", " + label("wijk") : "");
      window.location.href = "mailto:" + MAIL + "?subject=" + encodeURIComponent(subj) + "&body=" + encodeURIComponent(msg);
    }
  }
  form.querySelector(".of-wa").addEventListener("click", function () { send("wa"); });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (idx < last) forward(); else send("mail");
  });

  /* ---------- prefill from the URL: ?patroon=keper|waaier|zeshoek|kassei&m2=40 ---------- */
  var q = new URLSearchParams(window.location.search);
  var pat = q.get("patroon");
  if (pat) { var pr = form.querySelector('input[name="patroon"][value="' + pat.replace(/[^a-z]/g, "") + '"]'); if (pr) pr.checked = true; }
  var pm = parseFloat(String(q.get("m2") || "").replace(",", "."));
  if (pm > 0) { m2.value = Math.round(pm * 10) / 10; manual = true; }

  /* a hash like #stap-3 opens that step (also handy for testing) */
  function fromHash() {
    var m = /^#stap-(\d)$/.exec(window.location.hash);
    if (m) go(parseInt(m[1], 10) - 1, false);
  }
  window.addEventListener("hashchange", fromHash);
  go(0, false);
  fromHash();
})();
