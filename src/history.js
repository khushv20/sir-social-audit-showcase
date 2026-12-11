/* Filters and "open all" for the history timeline. The timeline itself is plain HTML and works without this. */
(function () {
  "use strict";
  var root = document.getElementById("history"), bar = root.querySelector(".hfilter");
  var all = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };
  bar.hidden = false;
  var openBtn = bar.querySelector(".openall");
  var shown = function () { return all(".m").filter(function (m) { return !m.hidden; }); };
  var label = function () {
    var every = shown().every(function (m) { return m.querySelector("details").open; });
    openBtn.textContent = every ? "Close all details" : "Open all details";
    openBtn.setAttribute("aria-pressed", String(every));
  };
  bar.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    if (b === openBtn) {
      var open = shown().some(function (m) { return !m.querySelector("details").open; });
      shown().forEach(function (m) { m.querySelector("details").open = open; });
    } else {
      var k = b.getAttribute("data-k");
      all(".hfilter [data-k]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      all(".m").forEach(function (m) { m.hidden = k !== "all" && m.getAttribute("data-kind") !== k; });
    }
    label();
  });
  all(".m details").forEach(function (d) { d.addEventListener("toggle", label); });
})();
