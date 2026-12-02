/* Citation popover: opens next to the button that was clicked.
   Shows the reference in Linguistics (Unified Style Sheet), APA and BibTeX,
   with a Copy button and a .bib download. */
(function () {
  var pop, body, copyBtn, dlBtn, tabs, anchorEl = null, current = null, active = "ling";

  /* ---------- BibTeX parsing ---------- */
  function parseBib(src) {
    var out = { type: "", key: "", f: {} };
    var m = /@(\w+)\s*\{\s*([^,]*),/.exec(src);
    if (!m) return out;
    out.type = m[1].toLowerCase(); out.key = m[2].trim();
    var i = m.index + m[0].length, n = src.length;
    while (i < n) {
      var nm = /\s*([A-Za-z_\-]+)\s*=\s*/y; nm.lastIndex = i;
      var r = nm.exec(src); if (!r) break;
      var name = r[1].toLowerCase(); i = nm.lastIndex;
      var val = "";
      if (src[i] === "{") {
        var depth = 0, j = i;
        for (; j < n; j++) {
          if (src[j] === "{") depth++;
          else if (src[j] === "}") { depth--; if (depth === 0) break; }
        }
        val = src.slice(i + 1, j); i = j + 1;
      } else if (src[i] === '"') {
        var k = src.indexOf('"', i + 1); val = src.slice(i + 1, k); i = k + 1;
      } else {
        var e = /[^,}\n]*/y; e.lastIndex = i; val = e.exec(src)[0]; i = e.lastIndex;
      }
      out.f[name] = clean(val);
      var c = /\s*,?/y; c.lastIndex = i; c.exec(src); i = c.lastIndex;
    }
    return out;
  }
  function clean(v) {
    return v.replace(/\\&/g, "&").replace(/[{}]/g, "").replace(/--/g, "–").replace(/\s+/g, " ").trim();
  }
  function people(s) {
    return (s || "").split(/\s+and\s+/).filter(Boolean).map(function (p) {
      p = p.trim();
      if (p.indexOf(",") > -1) { var a = p.split(","); return { last: a[0].trim(), first: a.slice(1).join(",").trim() }; }
      var w = p.split(/\s+/); return { last: w.pop(), first: w.join(" ") };
    });
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function it(s) { return "<i>" + esc(s) + "</i>"; }
  function end(s) { return /[.?!]$/.test(s) ? s : s + "."; }
  function doiUrl(f) { return f.doi ? "https://doi.org/" + f.doi.replace(/^https?:\/\/(dx\.)?doi\.org\//, "") : (f.url || ""); }

  /* Unified Style Sheet for Linguistics */
  function lingNames(ps) {
    return ps.map(function (p, idx) { return idx === 0 ? p.last + (p.first ? ", " + p.first : "") : (p.first ? p.first + " " : "") + p.last; })
      .join(", ").replace(/, ([^,]*)$/, ps.length > 1 ? " & $1" : ", $1");
  }
  function ling(b) {
    var f = b.f, a = lingNames(people(f.author || f.editor));
    if (!f.author && f.editor) a += people(f.editor).length > 1 ? " (eds.)" : " (ed.)";
    var h = esc(a) + ". " + esc(f.year || "n.d.") + ". ";
    var link = doiUrl(f);
    switch (b.type) {
      case "article":
        h += esc(end(f.title || "")) + " " + it(f.journal || "");
        if (f.volume) h += " " + esc(f.volume) + (f.number ? "(" + esc(f.number) + ")" : "");
        h += f.pages ? ". " + esc(f.pages) + "." : ".";
        break;
      case "book": case "phdthesis": case "mastersthesis":
        h += it(f.title || "");
        if (f.series) h += " (" + esc(f.series) + (f.number ? " " + esc(f.number) : "") + ")";
        h += ". ";
        if (b.type !== "book") h += esc(b.type === "phdthesis" ? "PhD dissertation" : "MA thesis") + ", " + esc(f.school || "") + ".";
        else h += esc([f.address, f.publisher].filter(Boolean).join(": ")) + ".";
        break;
      case "incollection": case "inbook": case "inproceedings":
        h += esc(end(f.title || "")) + " In ";
        if (f.editor) { var ed = people(f.editor); h += esc(ed.map(function (p) { return (p.first ? p.first + " " : "") + p.last; }).join(", ").replace(/, ([^,]*)$/, " & $1")) + (ed.length > 1 ? " (eds.)" : " (ed.)") + ", "; }
        h += it(f.booktitle || "") + (f.pages ? ", " + esc(f.pages) : "") + ". ";
        h += esc([f.address, f.publisher].filter(Boolean).join(": ")) + ".";
        break;
      case "unpublished":
        h += esc(end(f.title || "")) + " " + esc(end(f.note || f.howpublished || "Paper presented"));
        break;
      default:
        h += it(f.title || "") + ". " + esc(end([f.howpublished, f.publisher, f.note].filter(Boolean).join(", ") || ""));
    }
    if (link) h += ' <a href="' + esc(link) + '" target="_blank" rel="noopener">' + esc(link) + "</a>";
    return h.replace(/\.\s*\./g, ".").replace(/ \./g, ".");
  }

  /* APA 7 */
  function apaNames(ps) {
    var n = ps.map(function (p) {
      var ini = p.first.split(/[\s-]+/).filter(Boolean).map(function (x) { return x[0] + "."; }).join(" ");
      return p.last + (ini ? ", " + ini : "");
    });
    if (n.length < 2) return n.join("");
    return n.slice(0, -1).join(", ") + ", & " + n[n.length - 1];
  }
  function apa(b) {
    var f = b.f, h = esc(apaNames(people(f.author || f.editor)));
    if (!f.author && f.editor) h += people(f.editor).length > 1 ? " (Eds.)" : " (Ed.)";
    h += " (" + esc(f.year || "n.d.") + "). ";
    var link = doiUrl(f);
    switch (b.type) {
      case "article":
        h += esc(end(f.title || "")) + " " + it(f.journal || "");
        if (f.volume) h += ", " + it(f.volume) + (f.number ? "(" + esc(f.number) + ")" : "");
        h += (f.pages ? ", " + esc(f.pages) : "") + ".";
        break;
      case "book":
        h += it(f.title || "") + (f.series ? " (" + esc(f.series) + (f.number ? " " + esc(f.number) : "") + ")" : "") + ". " + esc(f.publisher || "") + ".";
        break;
      case "phdthesis":
        h += it(f.title || "") + " [Doctoral dissertation, " + esc(f.school || "") + "].";
        break;
      case "incollection": case "inbook": case "inproceedings":
        h += esc(end(f.title || "")) + " In ";
        if (f.editor) { var ed = people(f.editor); h += esc(ed.map(function (p) { return p.first.split(/[\s-]+/).filter(Boolean).map(function (x) { return x[0] + "."; }).join(" ") + " " + p.last; }).join(", ").replace(/, ([^,]*)$/, ", & $1")) + (ed.length > 1 ? " (Eds.), " : " (Ed.), "); }
        h += it(f.booktitle || "") + (f.pages ? " (pp. " + esc(f.pages) + ")" : "") + ". " + esc(f.publisher || "") + ".";
        break;
      case "unpublished":
        h += it(f.title || "") + " [" + esc(f.note || f.howpublished || "Conference presentation") + "].";
        break;
      default:
        h += it(f.title || "") + ". " + esc(end([f.howpublished, f.publisher].filter(Boolean).join(", ") || ""));
    }
    if (link) h += ' <a href="' + esc(link) + '" target="_blank" rel="noopener">' + esc(link) + "</a>";
    return h.replace(/\.\s*\./g, ".").replace(/ \./g, ".");
  }

  /* ---------- Popover ---------- */
  function build() {
    if (pop) return;
    var old = document.getElementById("bibtexPopup");
    if (old) old.parentNode.removeChild(old);
    pop = document.createElement("div");
    pop.id = "bibtexPopup";
    pop.className = "bibtex-popup";
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", "Cite this item");
    pop.innerHTML =
      '<div class="bibtex-head">' +
        '<span class="bibtex-title"><i class="fas fa-quote-right"></i> Cite this</span>' +
        '<button type="button" class="bibtex-close" title="Close" aria-label="Close">&times;</button>' +
      '</div>' +
      '<div class="cite-tabs" role="tablist">' +
        '<button type="button" data-fmt="ling" role="tab">Linguistics</button>' +
        '<button type="button" data-fmt="apa" role="tab">APA</button>' +
        '<button type="button" data-fmt="bib" role="tab">BibTeX</button>' +
      '</div>' +
      '<div class="cite-body"></div>' +
      '<div class="cite-foot">' +
        '<button type="button" class="bibtex-download" title="Download .bib file"><i class="fas fa-download"></i> .bib</button>' +
        '<button type="button" class="bibtex-copy"><i class="far fa-copy"></i> <span>Copy</span></button>' +
      '</div>';
    document.body.appendChild(pop);
    body = pop.querySelector(".cite-body");
    copyBtn = pop.querySelector(".bibtex-copy");
    dlBtn = pop.querySelector(".bibtex-download");
    tabs = pop.querySelectorAll(".cite-tabs button");
    for (var t = 0; t < tabs.length; t++) tabs[t].addEventListener("click", function () { show(this.getAttribute("data-fmt")); });
    copyBtn.addEventListener("click", copyBibtex);
    dlBtn.addEventListener("click", download);
    pop.querySelector(".bibtex-close").addEventListener("click", closeBibtex);
    pop.addEventListener("click", function (e) { e.stopPropagation(); });
    document.addEventListener("click", function (e) {
      if (anchorEl && anchorEl.contains(e.target)) return;
      closeBibtex();
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeBibtex(); });
    window.addEventListener("resize", function () { if (anchorEl) place(anchorEl); });
  }

  function show(fmt) {
    active = fmt;
    for (var t = 0; t < tabs.length; t++) tabs[t].classList.toggle("on", tabs[t].getAttribute("data-fmt") === fmt);
    if (fmt === "bib") body.innerHTML = '<pre class="bibtex-box"></pre>', body.firstChild.textContent = current.raw;
    else body.innerHTML = '<p class="cite-text">' + (fmt === "apa" ? apa(current.bib) : ling(current.bib)) + "</p>";
    body.classList.remove("fade"); void body.offsetWidth; body.classList.add("fade");
    resetCopy();
    if (anchorEl) place(anchorEl);
  }

  function resetCopy() { copyBtn.querySelector("span").textContent = "Copy"; copyBtn.classList.remove("done"); }

  function place(anchor) {
    var card = anchor.closest(".pub-entry") || anchor.parentNode;
    var cr = card.getBoundingClientRect(), r = anchor.getBoundingClientRect();
    var sx = window.pageXOffset, sy = window.pageYOffset;
    var vw = document.documentElement.clientWidth, vh = window.innerHeight;
    var room = vw - cr.right - 28;
    pop.classList.remove("right", "inline");
    if (room >= 340) {
      /* wide screens: float beside the card, to the right */
      if (pop.parentNode !== document.body) document.body.appendChild(pop);
      pop.style.width = Math.min(480, room) + "px";
      var h = pop.offsetHeight;
      var top = Math.max(8, Math.min(r.top - 16, vh - h - 8));
      pop.style.left = (cr.right + sx + 14) + "px";
      pop.style.top = (top + sy) + "px";
      pop.style.setProperty("--arrow-y", (r.top + r.height / 2 - top) + "px");
      pop.classList.add("right");
    } else {
      /* narrower screens: open inside the card, below the reference */
      if (pop.parentNode !== card) card.appendChild(pop);
      pop.style.width = ""; pop.style.left = ""; pop.style.top = "";
      pop.classList.add("inline");
    }
  }

  window.openBibtex = function (text, anchor) {
    build();
    if (anchor && anchorEl === anchor && pop.classList.contains("open")) { closeBibtex(); return; }
    var raw = String(text).replace(/^\s+/gm, "  ").replace(/^  @/, "@").replace(/^  \}\s*$/m, "}").trim();
    current = { raw: raw, bib: parseBib(raw) };
    anchorEl = anchor || null;
    pop.style.display = "block";
    show(active);
    setTimeout(function () { pop.classList.add("open"); }, 10);
  };

  window.closeBibtex = function () {
    if (!pop) return;
    pop.classList.remove("open");
    pop.style.display = "none";
    anchorEl = null;
  };

  function copyBibtex() {
    var el = body.firstChild, text = active === "bib" ? current.raw : el.textContent;
    var done = function () { copyBtn.querySelector("span").textContent = "Copied!"; copyBtn.classList.add("done"); setTimeout(resetCopy, 1800); };
    var fallback = function () {
      var range = document.createRange(); range.selectNodeContents(el);
      var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
      try { document.execCommand("copy"); done(); } catch (e) {}
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }
  window.copyBibtex = copyBibtex;

  function download() {
    var blob = new Blob([current.raw + "\n"], { type: "application/x-bibtex" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = (current.bib.key || "citation") + ".bib";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
})();
