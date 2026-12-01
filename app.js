(function () {
  "use strict";

  var cv = window.CV;
  var ALL = "gesamt";
  var main = document.getElementById("cv");

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === "text") node.textContent = attrs[k];
        else if (k === "class") node.className = attrs[k];
        else if (attrs[k] === true) node.setAttribute(k, "");
        else if (attrs[k] !== false && attrs[k] != null) node.setAttribute(k, attrs[k]);
      });
    }
    (children || []).forEach(function (c) {
      if (c == null) return;
      node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  }

  function relevant(tags, profile) {
    return profile === ALL || (tags || []).indexOf(profile) !== -1;
  }

  function profileById(id) {
    for (var i = 0; i < cv.profiles.length; i++) {
      if (cv.profiles[i].id === id) return cv.profiles[i];
    }
    return null;
  }

  function currentProfile() {
    var id = decodeURIComponent(location.hash.replace(/^#/, ""));
    return profileById(id) ? id : ALL;
  }

  /* A collapsible section (details/summary). */
  function section(id, title, open, body) {
    return el("details", { class: "section", id: "sec-" + id, open: open }, [
      el("summary", null, [el("h2", { text: title })]),
      el("div", { class: "section-body" }, body)
    ]);
  }

  /* Splits a list into relevant and other entries; the others go into a nested, closed details. */
  function splitList(entries, profile, render, moreLabel, listClass) {
    var cls = "items" + (listClass ? " " + listClass : "");
    var hit = [], rest = [];
    entries.forEach(function (e) { (relevant(e.tags, profile) ? hit : rest).push(e); });
    if (!hit.length) { hit = rest; rest = []; }
    var out = [el("ul", { class: cls }, hit.map(render))];
    if (rest.length) {
      out.push(el("details", { class: "more" }, [
        el("summary", { text: rest.length + " " + moreLabel }),
        el("ul", { class: cls + " muted" }, rest.map(render))
      ]));
    }
    return out;
  }

  function renderHeader(profile) {
    var p = profileById(profile);
    var pos = document.getElementById("positioning");
    pos.textContent = p
      ? p.positioning.join(" · ")
      : "Produktmanagement · MedTech · Marketing & Kommunikation · Digitale Messekommunikation · Business Development · Digital Learning · Energie & Gebäudetechnik";

    var contact = document.getElementById("contact");
    contact.textContent = "";
    contact.appendChild(document.createTextNode(cv.person.city + " · "));
    contact.appendChild(el("a", { href: "mailto:" + cv.person.email, text: cv.person.email }));
    cv.person.links.forEach(function (l) {
      contact.appendChild(document.createTextNode(" · "));
      contact.appendChild(el("a", { href: l.url, rel: "noopener", target: "_blank", text: l.label }));
    });
  }

  function renderProfiles(profile) {
    var box = document.getElementById("profiles");
    box.textContent = "";
    var opts = [{ id: ALL, label: "Gesamt" }].concat(cv.profiles);
    opts.forEach(function (o) {
      var btn = el("button", {
        type: "button",
        role: "radio",
        "aria-checked": String(o.id === profile),
        class: "chip" + (o.id === profile ? " active" : ""),
        text: o.label
      });
      btn.addEventListener("click", function () {
        if (o.id === ALL) history.replaceState(null, "", location.pathname + location.search);
        else location.hash = o.id;
        render();
      });
      box.appendChild(btn);
    });
    var active = box.querySelector(".chip.active");
    if (active && box.scrollWidth > box.clientWidth) box.scrollLeft = active.offsetLeft - 20;
  }

  function renderSummary(profile) {
    var p = profileById(profile);
    if (p) return p.summary.map(function (t) { return el("p", { text: t }); });
    // Gesamtansicht: alle Profile als eigene Klappsegmente.
    return [el("p", { class: "hint", text: "Wähle oben ein Profil, um den Lebenslauf auf ein Anforderungsprofil zuzuschneiden. Hier alle Kurzprofile im Überblick:" })]
      .concat(cv.profiles.map(function (pr) {
        return el("details", { class: "sub" }, [
          el("summary", { text: pr.label }),
          el("div", null, pr.summary.map(function (t) { return el("p", { text: t }); }))
        ]);
      }));
  }

  function renderExperience(profile) {
    return cv.experience.map(function (job) {
      var isRelevant = relevant(job.tags, profile) || !job.items.length;
      var head = el("summary", null, [
        el("span", { class: "job-title", text: job.title }),
        job.org ? el("span", { class: "job-org", text: job.org }) : null,
        el("span", { class: "job-period", text: job.period })
      ]);
      var body = [];
      if (job.subtitle) body.push(el("p", { class: "job-sub", text: job.subtitle }));
      if (job.items.length) {
        body = body.concat(splitList(job.items, profile, function (it) {
          return el("li", { text: it.text });
        }, "weitere Punkte"));
      }
      return el("details", {
        class: "job" + (isRelevant ? "" : " dim") + (job.items.length ? "" : " empty"),
        open: isRelevant && job.items.length > 0
      }, [head].concat(job.items.length || job.subtitle ? [el("div", { class: "job-body" }, body)] : []));
    });
  }

  function renderEducation() {
    return [el("ul", { class: "items plain" }, cv.education.map(function (e) {
      return el("li", null, [el("span", { class: "year", text: e.period }), el("span", { class: "desc" }, [el("strong", { text: e.title }), " – " + e.org])]);
    }))];
  }

  function renderCerts(profile) {
    return splitList(cv.certificates, profile, function (c) {
      return el("li", null, [el("span", { class: "year", text: c.year }), el("span", { class: "desc" }, [el("strong", { text: c.title }), c.org ? " – " + c.org : ""])]);
    }, "weitere Zertifikate", "plain");
  }

  function renderAwards(profile) {
    return splitList(cv.awards, profile, function (a) {
      return el("li", null, [el("span", { class: "year", text: a.year }), el("span", { class: "desc" }, [el("strong", { text: a.title }), " – " + a.detail])]);
    }, "weitere Auszeichnungen", "plain");
  }

  function renderMore() {
    return [el("dl", { class: "more-info" }, cv.more.reduce(function (acc, m) {
      acc.push(el("dt", { text: m.label }));
      acc.push(el("dd", { text: m.text }));
      return acc;
    }, []))];
  }

  function render() {
    var profile = currentProfile();
    var p = profileById(profile);
    document.title = "Henry Voßiek – Lebenslauf" + (p ? " · " + p.label : "");
    renderHeader(profile);
    renderProfiles(profile);

    main.textContent = "";
    [
      section("profil", "Kurzprofil", true, renderSummary(profile)),
      section("erfahrung", "Berufserfahrung", true, renderExperience(profile)),
      section("ausbildung", "Ausbildung", true, renderEducation()),
      section("zertifikate", "Wichtige Zertifikate", profile !== ALL, renderCerts(profile)),
      section("auszeichnungen", "Auszeichnungen", profile !== ALL, renderAwards(profile)),
      section("weiteres", "Weitere Informationen", false, renderMore())
    ].forEach(function (s) { main.appendChild(s); });
  }

  function setAll(open) {
    document.querySelectorAll("#cv details").forEach(function (d) { d.open = open; });
  }

  document.getElementById("expand-all").addEventListener("click", function () { setAll(true); });
  document.getElementById("collapse-all").addEventListener("click", function () { setAll(false); });
  document.getElementById("print").addEventListener("click", function () { window.print(); });

  // Beim Drucken alles aufklappen, danach den vorherigen Zustand wiederherstellen.
  var saved = null;
  window.addEventListener("beforeprint", function () {
    saved = Array.prototype.map.call(document.querySelectorAll("#cv details"), function (d) { return d.open; });
    setAll(true);
  });
  window.addEventListener("afterprint", function () {
    if (!saved) return;
    document.querySelectorAll("#cv details").forEach(function (d, i) { d.open = saved[i]; });
    saved = null;
  });

  window.addEventListener("hashchange", render);
  render();
})();
