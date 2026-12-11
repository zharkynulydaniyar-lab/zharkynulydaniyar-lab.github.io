/* Renders the one-page A4 CV from window.CV for PDF export (see build.py). */
(function () {
  "use strict";
  var CV = window.CV;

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
  function sec(title, body) { return "<section><h2>" + esc(title) + "</h2><div>" + body + "</div></section>"; }
  function item(title, when, inner) {
    return '<div class="item"><div class="item-top"><h3>' + esc(title) + "</h3>" +
      (when ? '<span class="when">' + esc(when) + "</span>" : "") + "</div>" + inner + "</div>";
  }

  var lang = new URLSearchParams(location.search).get("lang");
  if (CV.languages.indexOf(lang) === -1) lang = CV.defaultLang;
  var ui = CV.ui[lang], p = CV.person, name = L(p.name, lang);

  document.documentElement.lang = lang;
  document.title = name + " — CV";

  var rows = [[ui.email, esc(p.email)], [ui.phone, esc(p.phone)]];
  if (p.github && p.github.url) {
    rows.push([ui.github, '<a href="' + esc(p.github.url) + '">github.com/' + esc(p.github.username) + "</a>"]);
  }
  rows.push([ui.location, esc(L(p.cities, lang))]);

  var nameParts = name.split(" ");
  var nameHtml = nameParts.length > 1
    ? esc(nameParts[0]) + ' <span class="l2">' + esc(nameParts.slice(1).join(" ")) + "</span>"
    : esc(name);
  var html = "<header>" + (p.photo ? '<img class="band-photo" src="' + esc(p.heroPhoto || p.photo) + '" alt="' + esc(name) + '">' : "") +
    '<div class="head-text"><p class="role">' + esc(L(p.title, lang)) + "</p><h1>" + nameHtml + '</h1><dl class="contacts">' +
    rows.map(function (r) { return "<dt>" + esc(r[0]) + "</dt><dd>" + r[1] + "</dd>"; }).join("") + '</dl></div></header><div class="content">';

  html += sec(ui.profile, '<p class="lead">' + esc(L(CV.profile, lang)) + "</p>");
  html += sec(ui.skills, '<p class="skills">' + CV.skills.map(esc).join('<span class="sep">/</span>') + "</p>");

  html += sec(ui.projects, CV.projects.map(function (pr) {
    var tags = (L(pr.tags, lang) || []).join(" · ");
    return item(pr.name, "", "<p>" + esc(L(pr.description, lang)) + "</p>" + (tags ? '<div class="meta">' + esc(tags) + "</div>" : ""));
  }).join(""));

  if (CV.experience && CV.experience.length) {
    html += sec(ui.experience, CV.experience.map(function (e) {
      return item(L(e.role, lang), e.period, '<div class="sub">' + esc(L(e.org, lang)) + "</div>" +
        (e.description ? "<p>" + esc(L(e.description, lang)) + "</p>" : ""));
    }).join(""));
  }

  html += sec(ui.education, CV.education.map(function (e) {
    var sub = [L(e.degree, lang), L(e.field, lang)].filter(Boolean).join(" · ");
    return item(L(e.org, lang), e.period, (sub ? '<div class="sub">' + esc(sub) + "</div>" : "") +
      (e.note ? '<div class="mark">' + esc(L(e.note, lang)) + "</div>" : ""));
  }).join(""));

  if (CV.certificates && CV.certificates.length) {
    html += sec(ui.certificates, CV.certificates.map(function (c) {
      return item(L(c.name, lang), c.year, c.issuer ? '<div class="sub">' + esc(L(c.issuer, lang)) + "</div>" : "");
    }).join(""));
  }

  if (CV.spokenLanguages && CV.spokenLanguages.length) {
    html += sec(ui.spokenLanguages, "<p>" + CV.spokenLanguages.map(function (l) {
      return esc(L(l.name, lang)) + (l.level ? " — " + esc(L(l.level, lang)) : "");
    }).join(" · ") + "</p>");
  }

  html += "</div>";
  document.getElementById("page").innerHTML = html;
})();
