/* Renders the résumé website from window.CV (generated from data/cv.json by build.py). */
(function () {
  "use strict";

  var CV = window.CV;
  var LANGS = CV.languages;
  var PDF_NAMES = { kk: "Daniyar_CV_KK.pdf", ru: "Daniyar_CV_RU.pdf", en: "Daniyar_CV_EN.pdf" };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function L(obj, lang) {
    if (obj == null) return "";
    if (typeof obj === "string") return obj;
    return obj[lang] != null ? obj[lang] : obj[CV.defaultLang];
  }
  function block(id, heading, body) {
    return '<section class="block" id="' + id + '" aria-labelledby="' + id + '-h"><h2 id="' + id + '-h">' +
      esc(heading) + "</h2><div>" + body + "</div></section>";
  }
  function entry(title, when, inner) {
    return '<article class="entry"><div class="entry-top"><h3>' + esc(title) + "</h3>" +
      (when ? '<span class="when">' + esc(when) + "</span>" : "") + "</div>" + inner + "</article>";
  }

  function contactsHtml(lang) {
    var p = CV.person, ui = CV.ui[lang], rows = [];
    rows.push([ui.email, '<a href="mailto:' + esc(p.email) + '">' + esc(p.email) + "</a>"]);
    rows.push([ui.phone, '<a href="tel:' + esc(p.phone.replace(/\s+/g, "")) + '">' + esc(p.phone) + "</a>"]);
    if (p.github && p.github.url) {
      rows.push([ui.github, '<a href="' + esc(p.github.url) + '" target="_blank" rel="noopener">github.com/' + esc(p.github.username) + "</a>"]);
    }
    rows.push([ui.location, esc(L(p.cities, lang))]);
    return rows.map(function (r) { return "<dt>" + esc(r[0]) + "</dt><dd>" + r[1] + "</dd>"; }).join("");
  }

  function mainHtml(lang) {
    var ui = CV.ui[lang], html = "";

    html += block("profile", ui.profile, '<p class="lead">' + esc(L(CV.profile, lang)) + "</p>");

    html += block("skills", ui.skills,
      '<ul class="skills">' + CV.skills.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>");

    html += block("projects", ui.projects, CV.projects.map(function (p) {
      var tags = (L(p.tags, lang) || []).join(" · ");
      return '<article class="proj"><h3>' + esc(p.name) + "</h3><div><p>" + esc(L(p.description, lang)) + "</p>" +
        (tags ? '<div class="meta">' + esc(tags) + "</div>" : "") + "</div></article>";
    }).join(""));

    // Optional sections: shown only when filled in data/cv.json.
    if (CV.experience && CV.experience.length) {
      html += block("experience", ui.experience, CV.experience.map(function (e) {
        return entry(L(e.role, lang), e.period, '<div class="sub">' + esc(L(e.org, lang)) + "</div>" +
          (e.description ? "<p>" + esc(L(e.description, lang)) + "</p>" : ""));
      }).join(""));
    }

    html += block("education", ui.education, CV.education.map(function (e) {
      var sub = [L(e.degree, lang), L(e.field, lang)].filter(Boolean).join(" · ");
      return entry(L(e.org, lang), e.period, (sub ? '<div class="sub">' + esc(sub) + "</div>" : "") +
        (e.note ? '<div class="mark">' + esc(L(e.note, lang)) + "</div>" : ""));
    }).join(""));

    if (CV.certificates && CV.certificates.length) {
      html += block("certificates", ui.certificates, CV.certificates.map(function (c) {
        return entry(L(c.name, lang), c.year, c.issuer ? '<div class="sub">' + esc(L(c.issuer, lang)) + "</div>" : "");
      }).join(""));
    }

    if (CV.spokenLanguages && CV.spokenLanguages.length) {
      html += block("languages", ui.spokenLanguages, '<ul class="skills">' + CV.spokenLanguages.map(function (l) {
        return "<li>" + esc(L(l.name, lang)) + (l.level ? " — " + esc(L(l.level, lang)) : "") + "</li>";
      }).join("") + "</ul>");
    }

    return html;
  }

  /* PDF buttons. Locally (or on any normal host) the link downloads the file.
     Inside a claude.ai Artifact, plain download links are inert, so the page
     uses the viewer's "downloads" capability when it is offered, and otherwise
     opens the PDF in a new tab. */
  var inArtifact = !!(window.claude && typeof window.claude.use === "function");
  var downloads = null;
  function wirePdfLink(btn) {
    if (!inArtifact) return;
    btn.removeAttribute("download");
    btn.target = "_blank";
    btn.rel = "noopener";
    btn.href = new URL(btn.getAttribute("href"), location.href).href;
  }
  if (inArtifact) {
    window.claude.use("downloads").then(function (d) { downloads = d; }, function () { downloads = null; });
  }
  function onPdfClick(ev) {
    if (!downloads) return; // default link behaviour
    ev.preventDefault();
    var btn = ev.currentTarget, name = btn.getAttribute("data-file");
    fetch(btn.href).then(function (r) {
      if (!r.ok) throw new Error("fetch " + r.status);
      return r.blob();
    }).then(function (blob) {
      return downloads.save({ filename: name, data: blob });
    }).catch(function (err) {
      if (err && err.code === "declined") return;
      window.open(btn.href, "_blank", "noopener");
    });
  }

  function render(lang) {
    if (LANGS.indexOf(lang) === -1) lang = CV.defaultLang;
    var ui = CV.ui[lang], p = CV.person, name = L(p.name, lang);

    document.documentElement.lang = lang;
    document.title = ui.pageTitle;
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", ui.metaDescription);

    var parts = name.split(" ");
    document.getElementById("name").innerHTML = parts.length > 1
      ? '<span class="l1">' + esc(parts[0]) + '</span> <span class="l2">' + esc(parts.slice(1).join(" ")) + "</span>"
      : esc(name);
    document.getElementById("title").textContent = L(p.title, lang);
    document.getElementById("contacts").innerHTML = contactsHtml(lang);
    var photo = document.getElementById("heroPhoto");
    if (p.heroPhoto || p.photo) { photo.src = p.heroPhoto || p.photo; photo.alt = name; }
    else { photo.hidden = true; }

    ["pdfBtn", "pdfBtn2"].forEach(function (id) {
      var btn = document.getElementById(id);
      btn.href = "pdf/" + PDF_NAMES[lang];
      btn.setAttribute("download", PDF_NAMES[lang]);
      btn.setAttribute("data-file", PDF_NAMES[lang]);
      btn.querySelector(".pdfLabel").textContent = ui.downloadPdf;
      wirePdfLink(btn);
    });

    document.getElementById("main").innerHTML = mainHtml(lang);

    document.getElementById("ctaTitle").textContent = ui.contactCta;
    document.getElementById("ctaText").textContent = ui.contactText;
    var mail = document.getElementById("ctaMail");
    mail.href = "mailto:" + p.email; mail.textContent = p.email;
    var tel = document.getElementById("ctaPhone");
    tel.href = "tel:" + p.phone.replace(/\s+/g, ""); tel.textContent = p.phone;
    var git = document.getElementById("ctaGit");
    if (p.github && p.github.url) { git.href = p.github.url; git.textContent = "GitHub ↗"; } else { git.hidden = true; }
    document.getElementById("footer").textContent = name + " · " + ui.footer;

    var sw = document.getElementById("langSwitch");
    sw.setAttribute("aria-label", ui.languageLabel);
    Array.prototype.forEach.call(sw.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang));
    });

    try { localStorage.setItem("cv-lang", lang); } catch (e) { /* storage unavailable */ }
    try {
      var url = new URL(window.location.href);
      if (lang === CV.defaultLang) url.searchParams.delete("lang"); else url.searchParams.set("lang", lang);
      history.replaceState(null, "", url.toString());
    } catch (e) { /* ignore */ }
  }

  function initialLang() {
    var q = null;
    try { q = new URLSearchParams(window.location.search).get("lang"); } catch (e) { /* ignore */ }
    if (q && LANGS.indexOf(q) !== -1) return q;
    try {
      var s = localStorage.getItem("cv-lang");
      if (s && LANGS.indexOf(s) !== -1) return s;
    } catch (e) { /* ignore */ }
    return CV.defaultLang;
  }

  document.getElementById("langSwitch").addEventListener("click", function (ev) {
    var b = ev.target.closest("button[data-lang]");
    if (b) render(b.getAttribute("data-lang"));
  });

  ["pdfBtn", "pdfBtn2"].forEach(function (id) {
    document.getElementById(id).addEventListener("click", onPdfClick);
  });
  render(initialLang());
})();
