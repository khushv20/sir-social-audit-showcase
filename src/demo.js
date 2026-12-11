/* Interactive demonstration. Everything runs in the browser on the synthetic data in data.js; nothing is sent anywhere. */
(function () {
  "use strict";
  var D = window.DEMO;
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };

  var STEPS = [
    { t: "Browse the roll", h: "Browse the roll as it is published, then by household", try: "House D-1 is picked out: its members are far apart, and one is in another part. Now switch to “By household”. Select any name to see that person’s history.", live: "The published rolls are ordered by part and serial number. The app groups people by house number. In Trilokpuri, and in house search in the first Delhi area, this reaches across parts. In the other areas a household card still covers one part only." },
    { t: "Trace each voter", h: "Compare the 2025 roll with the 2026 draft, voter by voter", try: "Each card follows one person roll by roll, not just their latest status. Then select “Back under a new voter ID?”.", live: "A roll-by-roll trail like this is on voters’ cards in Karnataka, Pune, Uttar Pradesh, GP Thana and, behind a button, Trilokpuri; the stages differ by area. A possible new voter ID is flagged in Uttar Pradesh and GP Thana, and the same-person question is in Uttar Pradesh." },
    { t: "Visit households", h: "Verify at the household", try: "Verify Salma Sheikh in house D-2, then add the missing daughter. Change a saved answer and look at the history: both entries stay.", live: "Forms differ by area. The working app also takes an optional phone number, which this demo does not ask for." },
    { t: "Document discrepancies", h: "Classify what was found", try: "Filter by class. For the possible second voter ID, record whether it is the same person.", live: "The second voter ID check exists in the Uttar Pradesh area only. A match is a lead until a person confirms it." },
    { t: "Public hearing", h: "Bring a booth’s findings to a public hearing", try: "Pick a part, issue testimony tokens, then mark a testimony done.", live: "Tokens and a testimony board have been used at hearings. In the working app only named organisers can issue or close some tokens." },
    { t: "Follow up", h: "Track what happens next", try: "Tick what has happened for a case and save it.", live: "The working app records forms filled or submitted and acknowledgements. Tracking an official response and a resolution is not built." }
  ];

  var S;
  function fresh() {
    return {
      step: 0, version: "base", arr: "pub", house: "D-2", part: "all", q: "", sel: "p1", cmp: "gone", cls: "all", booth: "901", tfil: "wait", open: null, add: null, err: "",
      visits: clone(D.visits), follow: clone(D.follow), tokens: clone(D.tokens), additions: [], same: "", saved: ""
    };
  }
  S = fresh();

  var person = function (id) { return D.people.filter(function (p) { return p.id === id; })[0]; };
  var nameOf = function (p) { return (p.draft || p.base).name; };
  var visitsOf = function (id) { return S.visits.filter(function (v) { return v.pid === id; }); };
  var latest = function (id) { var v = visitsOf(id); return v[v.length - 1] || null; };
  var today = function () { return new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); };

  /* ---------- one house, many places ---------- */
  var members = function (h) { return D.people.filter(function (p) { return p.house === h; }); };
  var houseList = function () { return D.people.map(function (p) { return p.house; }).filter(function (h, i, a) { return a.indexOf(h) === i; }).sort(); };
  var partsOf = function (ms) { return ms.map(function (p) { return p.part; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).sort(); };
  var count = function (ms, part) { return ms.filter(function (p) { return p.part === part; }).length; };
  var mainPart = function (h) { var ms = members(h); return partsOf(ms).sort(function (a, b) { return count(ms, b) - count(ms, a); })[0]; };
  var joinAnd = function (a) { return a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : String(a[0] || ""); };
  // "Other part" if listed apart from most of the house; otherwise how far down the same part from the house's first entry
  function placeTag(p) {
    var main = mainPart(p.house);
    if (p.part !== main) return '<span class="tag warn">Other part: ' + p.part + "</span>";
    var first = members(p.house).filter(function (x) { return x.part === main; }).sort(function (a, b) { return (a.base || a.draft).serial - (b.base || b.draft).serial; })[0];
    var v = p.base && first.base ? "base" : "draft";
    if (first === p || !p[v] || !first[v]) return "";
    var gap = Math.abs(p[v].serial - first[v].serial);
    return gap > 20 ? '<span class="tag warn">Same part, ' + gap + " serials away</span>" : "";
  }
  /* ---------- what the lists say ---------- */
  function kind(p) { return p.base && p.draft ? (p.notice ? "notice" : "on") : p.draft ? "new" : "removed"; }
  function listTag(p) {
    var k = kind(p);
    if (k === "removed") return '<span class="tag bad">' + esc(!p.removal ? "Not on draft, no reason listed" : p.removal.reason === "Deleted before SIR" ? "Pre-SIR deletion" : "ASDD: " + p.removal.reason) + "</span>";
    if (k === "notice") return '<span class="tag warn">Notice</span>';
    if (k === "new") return '<span class="tag navy">New on draft</span>';
    return '<span class="tag ok">SIR cleared</span>';
  }
  function changes(p) {
    if (!p.base || !p.draft) return [];
    var out = [];
    if (p.base.name !== p.draft.name) out.push(["Name", p.base.name, p.draft.name]);
    if (p.base.age !== p.draft.age) out.push(["Age", p.base.age, p.draft.age]);
    return out;
  }

  /* ---------- how a record is classified from lists plus observations ---------- */
  var CLASSES = {
    wrong: ["Removal reported wrong at the door", "bad"], right: ["Removal reported correct at the door", "ok"], unable: ["Could not verify: needs another look", "warn"],
    other: ["Possibly under another voter ID", "warn"], same: ["Confirmed under another voter ID", "ok"], missing: ["Missing from the roll", "bad"],
    fix: ["Correction needed", "bad"], diff: ["Details differ between versions", "warn"], nonotice: ["Notice not received", "bad"],
    notice: ["Notice received", "warn"], noticeopen: ["Notice, not yet visited", "warn"], unvisited: ["Not on draft, not yet visited", "warn"], fine: ["Checked, no issue", "ok"]
  };
  function classify(p) {
    var v = latest(p.id), a = v && v.answers, k = kind(p);
    if (k === "removed") {
      var lead = D.people.some(function (x) { return x.maybeSameAs === p.id; });
      if (lead && S.same === "same") return "same";
      if (lead && S.same !== "different") return "other";
      if (!a) return "unvisited";
      return a.correct === "no" ? "wrong" : a.correct === "yes" ? "right" : "unable";
    }
    if (k === "notice") return !a ? "noticeopen" : a.correct === "unable" ? "unable" : a.correct === "no" ? "nonotice" : "notice";
    if (a) return a.correct === "no" ? "fix" : a.correct === "yes" ? "fine" : "unable";
    return changes(p).length && !p.correction ? "diff" : null;
  }
  var classTag = function (c) { return '<span class="tag ' + CLASSES[c][1] + '">' + esc(CLASSES[c][0]) + "</span>"; };

  /* ---------- the forms: the question depends on what the lists say ---------- */
  function question(p) {
    var k = kind(p);
    if (k === "removed") return "The lists say this name was removed. Is that correct?";
    if (k === "notice") return "Has the elector received the physical copy of the notice?";
    return "Are the details on the draft roll correct?";
  }
  function answerText(p, a) {
    var yn = { yes: "Yes", no: "No", unable: "Unable to verify", maybe: "Maybe" };
    var out = [question(p) + " " + yn[a.correct]];
    if (a.docs) out.push("Documents submitted to the BLO: " + yn[a.docs]);
    if (a.aware) out.push("Aware of the removal: " + yn[a.aware]);
    if (a.form) out.push("Enumeration Form or Form 6 submitted: " + yn[a.form]);
    if (a.testify) out.push("Will testify at a public hearing: " + yn[a.testify]);
    return out;
  }
  function radios(name, legend, opts) {
    return "<fieldset><legend>" + esc(legend) + '</legend><div class="opts">' + opts.map(function (o) {
      return '<label><input type="radio" name="' + name + '" value="' + o[0] + '">' + esc(o[1]) + "</label>";
    }).join("") + "</div></fieldset>";
  }
  var YN = [["yes", "Yes"], ["no", "No"]];
  function verifyForm(p) {
    var k = kind(p), UN = YN.concat([["unable", "Unable to answer"]]), more = "";
    if (k === "removed") more = '<div data-more="no" hidden>' + radios("aware", "Is the voter aware of the removal?", YN) + radios("form", "Was the Enumeration Form or Form 6 submitted?", UN) + radios("testify", "Will they testify at a public hearing?", YN.concat([["maybe", "Maybe"]])) + "</div>";
    if (k === "notice") more = '<div data-more="yes" hidden>' + radios("docs", "Has the elector submitted the required documents to the BLO?", UN) + "</div>";
    return '<form class="v" data-form="verify" data-id="' + p.id + '">' + radios("correct", question(p), YN.concat([["unable", "Unable to verify"]])) + more +
      '<label class="f">Remarks<textarea name="remarks" rows="2"></textarea></label>' + (S.err ? '<p class="err" role="alert">' + esc(S.err) + "</p>" : "") +
      '<div class="acts"><button class="btn small" type="submit">Save observation</button> <button class="btn alt small" type="button" data-act="cancel">Cancel</button></div></form>';
  }

  /* ---------- history: every list entry and every visit, oldest first; nothing is overwritten ---------- */
  function history(p) {
    var ev = [];
    if (p.base) ev.push(["Jan 2025", "Base roll", "Part " + p.part + ", serial " + p.base.serial + " · " + p.base.name + ", " + p.base.age, ""]);
    else ev.push(["Jan 2025", "Not on the base roll", "", ""]);
    if (p.correction) ev.push(["Mar 2025", p.correction.list.split(",")[0], p.correction.text, ""]);
    if (p.removal && p.removal.reason === "Deleted before SIR") ev.push(["Mar 2025", "Removed in the monthly deletion list", "", "bad"]);
    if (p.draft) ev.push(["Aug 2026", "Draft roll", "Part " + p.part + ", serial " + p.draft.serial + " · " + p.draft.name + ", " + p.draft.age + (changes(p).length ? " · changed since 2025" : ""), ""]);
    else ev.push(["Aug 2026", "Not on the draft roll", p.removal ? "" : "No removal list gives a reason.", "bad"]);
    if (p.removal && p.removal.reason !== "Deleted before SIR") ev.push(["Aug 2026", "ASDD list", p.removal.reason, "bad"]);
    if (p.notice) ev.push(["Sep 2026", "Notice list", p.notice, ""]);
    visitsOf(p.id).forEach(function (v) {
      ev.push([v.at, "Field visit saved by " + v.by, answerText(p, v.answers).join(" · ") + (v.remarks ? " · " + v.remarks : ""), "visit"]);
    });
    ev.push(p.draft ? ["Nov 2026", "Final roll", "Part " + p.part + ", serial " + p.draft.serial, ""] : ["Nov 2026", "Not on the final roll", "", "bad"]);
    var when = function (e) { return Date.parse(/^\d/.test(e[0]) ? e[0] : "1 " + e[0]) || 0; };
    ev.sort(function (a, b) { return when(a) - when(b); });
    return '<ol class="history" aria-label="History of ' + esc(nameOf(p)) + '">' + ev.map(function (e) {
      return '<li class="' + e[3] + '"><span class="when">' + esc(e[0]) + "</span><div><b>" + esc(e[1]) + "</b>" + (e[2] ? "<div>" + esc(e[2]) + "</div>" : "") + "</div></li>";
    }).join("") + "</ol>";
  }

  /* ---------- the trail: one box per list, so no earlier status is hidden by a later one ---------- */
  var preSir = function (p) { return !!p.removal && p.removal.reason === "Deleted before SIR"; };
  function trail(p) {
    var at = function (e) { return e ? "Part " + p.part + " · #" + e.serial : ""; };
    var cells = [
      ["2025 roll", at(p.base), "on"],
      ["2025 monthly lists", preSir(p) ? "Deleted" : p.correction ? "Corrected" : "", preSir(p) ? "off" : "on"],
      ["Draft 2026", at(p.draft), "on"],
      ["ASDD list", p.removal && !preSir(p) ? p.removal.reason + " · " + at(p.base) : "", "off"],
      ["Notice", p.notice || "", "flag"],
      ["Final roll", at(p.draft), "on"]
    ];
    return '<ol class="trail" aria-label="Roll by roll: ' + esc(nameOf(p)) + '">' + cells.map(function (c) {
      return '<li class="' + (c[1] ? c[2] : "none") + '"><b>' + c[0] + "</b>" + esc(c[1] || "not on it") + "</li>";
    }).join("") + "</ol>";
  }
  var finalTag = function (p) { return p.draft ? '<span class="tag ok">On final roll</span>' : '<span class="tag">Not on final roll</span>'; };
  var badges = function (p) { return '<div class="badges">' + listTag(p) + finalTag(p) + "</div>"; };
  function whyBox(p) {
    if (kind(p) === "removed") {
      var t = preSir(p) ? ["Deleted before SIR", "Removed in the monthly deletion list, March 2025."]
        : p.removal ? ["On the ASDD list: " + p.removal.reason, "As recorded on the ASDD list, August 2026. A reason on a list is not proof; check it at the door."]
        : ["Not on the draft, and no list gives a reason", "On the 2025 roll, gone from the 2026 draft."];
      return '<div class="why bad"><b>' + esc(t[0]) + "</b><div>" + esc(t[1]) + "</div></div>";
    }
    var ch = changes(p).map(function (c) { return c[0] + ": " + c[1] + " → " + c[2]; }).join(" · ");
    if (!ch) return "";
    return '<div class="why"><b>' + (p.correction ? "Changed, with a correction listed" : "Changed since 2025, with no correction listed") + "</b><div>" + esc(ch) + "</div></div>";
  }

  /* ---------- a deleted voter who may be back under a new voter ID ---------- */
  var newEntryFor = function (id) { return D.people.filter(function (x) { return x.maybeSameAs === id; })[0]; };
  function candidate(x, extra, label) {
    return '<div class="cand"><div><b class="mono">' + x.epic + "</b> · <b>" + esc(nameOf(x)) + '</b> <span class="tag warn">Likely</span></div><div class="meta">' + (x.draft || x.base).age + " yrs · " + x.sex + " · " + esc(x.rel) + " · Part " + x.part + esc(extra) +
      '</div><button type="button" class="linkbtn" data-act="jump" data-id="' + x.id + '">' + label + " →</button></div>";
  }
  function sameButtons() {
    var btn = function (v, l) { return '<button type="button" class="btn ' + (S.same === v ? "" : "alt") + '" aria-pressed="' + (S.same === v) + '" data-act="same" data-v="' + v + '">' + l + "</button>"; };
    return '<div class="answers">' + btn("same", "Yes, same person") + btn("different", "No, a different person") + btn("unsure", "Not sure") + "</div>";
  }
  var SAID = {
    same: "Recorded: the same person. The removal is not counted as wrongful: they are on the roll under the new voter ID.",
    different: "Recorded: a different person. The removal stays open for follow-up.",
    unsure: "Recorded: not sure. It stays flagged until someone can confirm."
  };
  function epicBox(p) {
    var nw = newEntryFor(p.id), old = p.maybeSameAs && person(p.maybeSameAs), said = SAID[S.same] ? '<p class="said" role="status">' + SAID[S.same] + "</p>" : "";
    if (nw) return '<div class="epic"><b>' + (S.same === "same" ? "Back on the roll under a new voter ID" : S.same === "different" ? "Checked: not the same person" : "May be registered under another voter ID") +
      "</b><div>A similar name, the same relative and the same house are on the draft under a different voter ID. Check with the voter whether this is the same person.</div>" + candidate(nw, "", "Check this voter ID") + "</div>";
    if (old) return '<div class="epic new"><b>' + (S.same === "same" ? "Confirmed: the same person as a deleted voter" : "May be the same person as a deleted voter") +
      "</b><div>This entry has a similar name, the same relative and the same house as a deleted voter. Ask the voter, then answer below.</div>" + candidate(old, " · Deleted voter · " + old.removal.reason, "Open the deleted voter") +
      '<div class="cand"><b>Is this the same person as the deleted voter ' + old.epic + "?</b>" + sameButtons() + "</div>" + said + "</div>";
    return "";
  }
  function visitNote(p) {
    var v = latest(p.id);
    return v ? '<div class="latest"><b>' + esc(v.by) + ", " + esc(v.at) + ":</b> " + esc(answerText(p, v.answers)[0]) + (v.remarks ? " · " + esc(v.remarks) : "") + "</div>" : "";
  }
  var historyButton = function (p) { var n = visitsOf(p.id).length; return '<button type="button" class="btn alt small" data-act="open" data-v="h:' + p.id + '" aria-expanded="' + (S.open === "h:" + p.id) + '">Full history' + (n ? " (" + n + (n === 1 ? " visit)" : " visits)") : "") + "</button>"; };

  /* ---------- 1. browse ---------- */
  function select(key, label, opts) {
    return '<label class="f">' + esc(label) + '<select data-set="' + key + '">' + opts.map(function (o) {
      return '<option value="' + o[0] + '"' + (S[key] === o[0] ? " selected" : "") + ">" + esc(o[1]) + "</option>";
    }).join("") + "</select></label>";
  }
  var PARTS = [["all", "All parts"], ["901", "Part 901"], ["902", "Part 902"]];
  var matches = function (p) { var q = S.q.trim().toLowerCase(); return !q || (nameOf(p) + " " + p.epic + " " + p.house).toLowerCase().indexOf(q) >= 0; };
  var inPartFilter = function (p) { return S.part === "all" || String(p.part) === S.part; };
  // as printed: one part after another, in serial order, with everyone else's entries in between
  function publishedRows() {
    var rows = D.people.filter(function (p) { return p[S.version] && inPartFilter(p) && matches(p); })
      .sort(function (a, b) { return a.part - b.part || a[S.version].serial - b[S.version].serial; });
    if (!rows.length) return '<tr><td colspan="6">No record matches.</td></tr>';
    var house = S.sel && person(S.sel).house, prev = null;
    var line = function (cls, text) { return '<tr class="' + cls + '"><td colspan="6">' + text + "</td></tr>"; };
    return rows.map(function (p) {
      var e = p[S.version], out = "";
      if (!prev || prev.part !== p.part) out += line("partrow", "Part " + p.part);
      else if (!S.q.trim() && e.serial - prev[S.version].serial > 1) out += line("gaprow", "⋮ " + (e.serial - prev[S.version].serial - 1) + " entries from other houses, not shown");
      prev = p;
      return out + '<tr class="' + (S.sel === p.id ? "sel" : p.house === house ? "mate" : "") + '"><td>' + e.serial + '</td><td><button type="button" class="linkbtn" data-act="sel" data-id="' + p.id + '">' + esc(e.name) + "</button></td><td>" + esc(p.rel) + "</td><td>" + e.age + " " + p.sex + "</td><td><b>" + esc(p.house) + '</b></td><td class="mono">' + p.epic + "</td></tr>";
    }).join("");
  }
  function whereBox() {
    if (!S.sel) return "";
    var h = person(S.sel).house, ms = members(h).filter(function (p) { return p[S.version]; });
    var where = partsOf(ms).map(function (part) {
      return "<li><b>Part " + part + ":</b> " + ms.filter(function (p) { return p.part === part; }).sort(function (a, b) { return a[S.version].serial - b[S.version].serial; })
        .map(function (p) { return esc(p[S.version].name) + " (serial " + p[S.version].serial + ")"; }).join(", ") + "</li>";
    }).join("");
    var hidden = ms.filter(function (p) { return !inPartFilter(p); });
    return '<div class="where"><p><b>Where house ' + h + " is on this roll</b> (highlighted below)</p><ul>" + where + "</ul>" +
      (hidden.length ? '<p class="err">You are looking at part ' + S.part + " only. " + esc(joinAnd(hidden.map(function (p) { return p[S.version].name + " (part " + p.part + ")"; }))) + (hidden.length > 1 ? " are" : " is") + " not on this list.</p>" : "") +
      '<button type="button" class="btn small" data-act="arr" data-v="house">Bring the house together</button></div>';
  }
  function householdCards() {
    var sel = S.sel && person(S.sel).house;
    var houses = houseList().filter(function (h) { return members(h).some(inPartFilter) && members(h).some(matches); })
      .sort(function (a, b) { return (b === sel) - (a === sel); });
    if (!houses.length) return '<p class="empty">No house matches.</p>';
    return houses.map(function (h) {
      var ms = members(h);
      return '<article class="house">' + houseHead(h) +
        ms.map(function (p) {
          return '<div class="person' + (S.sel === p.id ? " picked" : "") + '"><div class="top"><div><div class="name"><button type="button" class="linkbtn" data-act="sel" data-id="' + p.id + '">' + esc(nameOf(p)) + '</button></div><div class="meta">' + (p.draft || p.base).age + " " + p.sex + " · " + esc(p.rel) + " · " + p.epic + "</div></div>" + badges(p) + "</div>" +
            trail(p) + placeTag(p) + "</div>";
        }).join("") + '<footer><button type="button" class="btn small" data-act="visit" data-v="' + h + '">Verify this household</button></footer></article>';
    }).join("");
  }
  function houseHead(h) {
    var ms = members(h), gone = ms.filter(function (p) { return !p.draft; }).length;
    return "<header><h4>House " + h + "</h4><span>" + (partsOf(ms).length > 1 ? "Parts " + joinAnd(partsOf(ms)) : "Part " + ms[0].part) + " · " + ms.length + " records" + (gone ? " · " + gone + " not on the draft" : "") + "</span></header>";
  }
  var browseRows = function () { return S.arr === "pub" ? publishedRows() : householdCards(); };
  function viewBrowse() {
    var arr = function (v, l) { return '<button type="button" data-act="arr" data-v="' + v + '" aria-pressed="' + (S.arr === v) + '">' + l + "</button>"; };
    var split = houseList().filter(function (h) { return partsOf(members(h)).length > 1; }).length;
    var head = '<div class="chips" role="group" aria-label="Arrange by">' + arr("pub", "As published: part and serial") + arr("house", "By household") + "</div>" +
      '<div class="controls">' + (S.arr === "pub" ? select("version", "Roll version", [["base", "Base roll, January 2025"], ["draft", "Draft roll, August 2026"]]) : "") +
      select("part", S.arr === "pub" ? "Polling part" : "Houses with someone in", PARTS) +
      '<label class="f">Find<input type="search" data-q value="' + esc(S.q) + '" placeholder="Name, voter ID or house"></label></div>';
    var body = S.arr === "pub"
      ? '<div class="panel">' + head + whereBox() + '<div class="scroll"><table class="rolltable"><thead><tr><th>Serial</th><th>Name</th><th>Relative</th><th>Age, sex</th><th>House</th><th>Voter ID</th></tr></thead><tbody id="rows">' + publishedRows() + "</tbody></table></div></div>"
      : '<div class="panel">' + head + "<p><b>" + split + " of " + houseList().length + " houses here have members listed in two different parts.</b> Everyone in a house is on one card, whatever their part or serial number, including names that are not on the draft." +
        (S.part !== "all" ? " Members listed outside part " + S.part + " are shown too." : "") + '</p><p class="small">House numbers repeat from one locality to another, so real matching needs the block or colony as well as the number.</p></div><div class="houses" id="rows">' + householdCards() + "</div>";
    return body + (S.sel ? '<div class="panel" id="detail"><h4>History of ' + esc(nameOf(person(S.sel))) + " " + listTag(person(S.sel)) + "</h4>" + history(person(S.sel)) + "</div>" : "");
  }

  /* ---------- 2. compare ---------- */
  function group(p) { return !p.base ? "added" : !p.draft ? "gone" : p.correction ? "corrected" : changes(p).length ? "changed" : "same"; }
  var GROUPS = [["gone", "On 2025 roll, not on draft"], ["newid", "Back under a new voter ID?"], ["added", "New on the draft"], ["changed", "Differs, no correction listed"], ["corrected", "Corrected before SIR"], ["same", "On both, unchanged"], ["all", "All records"]];
  function inGroup(p, g) { return g === "all" || (g === "newid" ? !!(p.maybeSameAs || newEntryFor(p.id)) : group(p) === g); }
  function trailCard(p) {
    return '<article class="vcard" id="t-' + p.id + '"><div class="top"><div><div class="name">' + esc(nameOf(p)) + '</div><div class="meta">' + (p.draft || p.base).age + " yrs · " + p.sex + " · " + esc(p.rel) + '</div><div class="mono">' + p.epic + '</div><div class="meta"><b>House ' + p.house + "</b></div></div>" + badges(p) + "</div>" +
      epicBox(p) + trail(p) + whyBox(p) + visitNote(p) +
      '<div class="acts"><button type="button" class="btn small" data-act="verify" data-id="' + p.id + '">Verify</button>' + historyButton(p) + "</div>" + (S.open === "h:" + p.id ? history(p) : "") + "</article>";
  }
  function viewCompare() {
    var chips = '<div class="chips" role="group" aria-label="Show">' + GROUPS.map(function (g) {
      var n = D.people.filter(function (p) { return inGroup(p, g[0]) && !(g[0] === "newid" && p.maybeSameAs); }).length;
      return '<button type="button" data-act="cmp" data-v="' + g[0] + '" aria-pressed="' + (S.cmp === g[0]) + '"><b>' + n + "</b>" + g[1] + "</button>";
    }).join("") + "</div>";
    // deleted entry first, then the entry it may have become
    var order = function (p) { return newEntryFor(p.id) ? 0 : p.maybeSameAs ? 1 : 2; };
    var cards = D.people.filter(function (p) { return inGroup(p, S.cmp); }).sort(function (a, b) { return order(a) - order(b); }).map(trailCard);
    return chips + '<div class="vcards">' + cards.join(S.cmp === "newid" ? '<div class="then" aria-hidden="true">↓</div>' : "") + "</div>";
  }

  /* ---------- 3. households ---------- */
  function personBlock(p) {
    var v = latest(p.id);
    return '<div class="person" id="h-' + p.id + '"><div class="top"><div><div class="name">' + esc(nameOf(p)) + '</div><div class="meta">' + (p.draft || p.base).age + " " + p.sex + " · " + esc(p.rel) + " · " + p.epic + "</div></div>" + badges(p) + "</div>" +
      epicBox(p) + trail(p) + placeTag(p) + visitNote(p) +
      (S.open === "v:" + p.id ? verifyForm(p) :
        '<div class="acts"><button type="button" class="btn small" data-act="open" data-v="v:' + p.id + '">' + (v ? "Save a new answer" : "Verify") + "</button>" + historyButton(p) + "</div>") +
      (S.open === "h:" + p.id ? history(p) : "") + "</div>";
  }
  function addForm(h) {
    return '<form class="v" data-form="add" data-house="' + h + '"><label class="f">Full name (invent one)<input type="text" name="name" maxlength="60"></label><label class="f">Age<input type="number" name="age" min="18" max="120"></label>' +
      radios("reason", "Reason for addition", [["First-time voter", "First-time voter"], ["Deleted before SIR", "Deleted before SIR"], ["Shifted from elsewhere", "Shifted from elsewhere"]]) +
      (S.err ? '<p class="err" role="alert">' + esc(S.err) + "</p>" : "") + '<div><button class="btn small" type="submit">Save addition</button> <button class="btn alt small" type="button" data-act="cancel">Cancel</button></div></form>';
  }
  function viewHouses() {
    var houses = houseList().sort(function (a, b) { return (b === S.house) - (a === S.house); });
    return '<div class="houses">' + houses.map(function (h) {
      var ms = members(h), away = ms.filter(function (p) { return p.part !== mainPart(h); });
      var adds = S.additions.filter(function (a) { return a.house === h; });
      return '<article class="house">' + houseHead(h) +
        (away.length ? '<p class="practice">A volunteer working only from the part ' + mainPart(h) + " list would not reach " + esc(joinAnd(away.map(function (p) { return nameOf(p) + " (part " + p.part + ")"; }))) + ".</p>" : "") +
        (D.houseNotes[h] && !adds.length ? '<p class="practice">' + esc(D.houseNotes[h]) + "</p>" : "") + ms.map(personBlock).join("") +
        adds.map(function (a) { return '<div class="person"><div class="top"><div><div class="name">' + esc(a.name) + '</div><div class="meta">' + esc(a.age) + " · " + esc(a.reason) + " · added " + esc(a.at) + '</div></div><span class="tag bad">Missing from the roll</span></div></div>'; }).join("") +
        "<footer>" + (S.open === "a:" + h ? addForm(h) : '<button type="button" class="btn alt small" data-act="open" data-v="a:' + h + '">Add a missing voter</button>') + "</footer></article>";
    }).join("") + "</div>";
  }

  /* ---------- 4. discrepancies ---------- */
  function caseList() {
    var list = D.people.filter(function (p) { return !p.maybeSameAs; }).map(function (p) { return { p: p, c: classify(p) }; }).filter(function (x) { return x.c; });
    S.additions.forEach(function (a) { list.push({ add: a, c: "missing" }); });
    return list;
  }
  function sameBox(p) {
    var other = D.people.filter(function (x) { return x.maybeSameAs === p.id; })[0];
    if (!other) return "";
    var btn = function (v, l) { return '<button type="button" class="btn small ' + (S.same === v ? "" : "alt") + '" aria-pressed="' + (S.same === v) + '" data-act="same" data-v="' + v + '">' + l + "</button>"; };
    return '<div class="latest">The draft has ' + esc(nameOf(other)) + " (" + other.epic + ", part " + other.part + ", serial " + other.draft.serial + "), similar name, same relative and house, a year older. Is this the same person?<div class=\"chips\">" + btn("same", "Yes, same person") + btn("different", "No, a different person") + btn("unsure", "Not sure") + "</div></div>";
  }
  function viewCases() {
    var all = caseList(), counts = {};
    all.forEach(function (x) { counts[x.c] = (counts[x.c] || 0) + 1; });
    if (S.cls !== "all" && !counts[S.cls]) S.cls = "all";
    var chips = '<div class="chips" role="group" aria-label="Class"><button type="button" data-act="cls" data-v="all" aria-pressed="' + (S.cls === "all") + '"><b>' + all.length + "</b>All cases</button>" +
      Object.keys(CLASSES).filter(function (c) { return counts[c]; }).map(function (c) {
        return '<button type="button" data-act="cls" data-v="' + c + '" aria-pressed="' + (S.cls === c) + '"><b>' + counts[c] + "</b>" + esc(CLASSES[c][0]) + "</button>";
      }).join("") + "</div>";
    var cards = all.filter(function (x) { return S.cls === "all" || x.c === S.cls; }).map(function (x) {
      if (x.add) return '<div class="card"><div class="head"><b>' + esc(x.add.name) + "</b>" + classTag("missing") + '</div><div class="meta">House ' + x.add.house + " · " + esc(x.add.reason) + " · added by you</div></div>";
      var p = x.p, v = latest(p.id);
      return '<div class="card"><div class="head"><b>' + esc(nameOf(p)) + "</b>" + classTag(x.c) + '</div><div class="meta">House ' + p.house + " · Part " + p.part + " · " + p.epic + "</div>" +
        '<div class="meta">Lists: ' + (p.removal ? esc(p.removal.list + ", " + p.removal.reason) : p.notice ? "notice, " + esc(p.notice) : kind(p) === "removed" ? "not on the draft, no reason listed" : "on the draft") + "</div>" +
        '<div class="meta">Observation: ' + (v ? esc(v.by + ", " + v.at + ". " + (v.remarks || answerText(p, v.answers)[0])) : "none yet") + "</div>" + sameBox(p) + "</div>";
    }).join("");
    return chips + '<div class="cards">' + cards + "</div>";
  }

  /* ---------- 5. hearing ---------- */
  function viewHearing() {
    var inPart = D.people.filter(function (p) { return String(p.part) === S.booth; });
    var cases = caseList().filter(function (x) { return String(x.add ? mainPart(x.add.house) : x.p.part) === S.booth; });
    var tally = function (c) { return cases.filter(function (x) { return x.c === c; }).length; };
    var stats = [[inPart.filter(function (p) { return p.draft; }).length, "names on the draft"], [inPart.filter(function (p) { return kind(p) === "removed"; }).length, "not carried to the draft"],
      [inPart.filter(function (p) { return visitsOf(p.id).length; }).length, "records visited"], [tally("wrong"), "removals reported wrong"], [tally("missing"), "missing voters recorded"], [tally("unable") + tally("other") + tally("unvisited"), "still open"]];
    var eligible = inPart.filter(function (p) { return !p.maybeSameAs && (kind(p) === "removed" || kind(p) === "notice"); });
    var rows = eligible.map(function (p) {
      var tk = S.tokens[p.id];
      return "<tr><td>" + esc(nameOf(p)) + '<div class="meta">House ' + p.house + "</div></td><td>" + classTag(classify(p)) + "</td><td>" +
        (tk ? '<span class="tag navy">PH-0' + tk.no + "</span>" : '<button type="button" class="btn small" data-act="token" data-id="' + p.id + '">Issue testimony token</button>') + "</td></tr>";
    }).join("");
    var ids = Object.keys(S.tokens).filter(function (id) { return String(person(id).part) === S.booth; }).sort(function (a, b) { return S.tokens[a].no - S.tokens[b].no; });
    var shown = ids.filter(function (id) { return (S.tfil === "done") === !!S.tokens[id].done; });
    var board = shown.map(function (id) {
      var p = person(id), tk = S.tokens[id], v = latest(id);
      return '<div class="card"><div class="head"><span class="tag navy">PH-0' + tk.no + "</span><b>" + esc(nameOf(p)) + "</b>" + classTag(classify(p)) + "</div>" +
        '<div class="meta"><b>What the lists say:</b> ' + (p.removal ? esc(p.removal.list + ", " + p.removal.reason) : p.notice ? "on the draft, notice: " + esc(p.notice) : "on the 2025 roll, not on the draft, no reason listed") + "</div>" +
        '<div class="meta"><b>What the field team found:</b> ' + (v ? esc(v.remarks || answerText(p, v.answers)[0]) + " (" + esc(v.by) + ")" : "not visited") + "</div>" +
        '<div><button type="button" class="btn small ' + (tk.done ? "alt" : "") + '" data-act="done" data-id="' + id + '">' + (tk.done ? "Undo" : "Mark testimony done") + "</button></div></div>";
    }).join("");
    var n = function (d) { return ids.filter(function (id) { return !!S.tokens[id].done === d; }).length; };
    return '<div class="controls">' + select("booth", "Booth", PARTS.slice(1)) + "</div>" +
      '<div class="stats">' + stats.map(function (s) { return "<div><b>" + s[0] + "</b>" + s[1] + "</div>"; }).join("") + "</div>" +
      '<div class="panel scroll"><h4>Who may speak</h4><table><thead><tr><th>Person</th><th>Finding so far</th><th>Token</th></tr></thead><tbody>' + rows + "</tbody></table></div>" +
      '<div class="panel"><h4>Testimony board</h4><div class="chips"><button type="button" data-act="tfil" data-v="wait" aria-pressed="' + (S.tfil === "wait") + '"><b>' + n(false) + '</b>Waiting</button><button type="button" data-act="tfil" data-v="done" aria-pressed="' + (S.tfil === "done") + '"><b>' + n(true) + "</b>Done</button></div>" +
      '<div class="cards">' + (board || '<p class="empty">No tokens in this list.</p>') + "</div></div>";
  }

  /* ---------- 6. follow-up ---------- */
  var ACTION = { wrong: 1, unable: 1, other: 1, nonotice: 1, fix: 1, notice: 1, noticeopen: 1 };
  function viewFollow() {
    var cards = D.people.filter(function (p) { return !p.maybeSameAs && (ACTION[classify(p)] || S.tokens[p.id]); }).map(function (p) {
      var f = S.follow[p.id] || {};
      var box = function (k, l) { return '<label><input type="checkbox" name="' + k + '"' + (f[k] ? " checked" : "") + ">" + l + "</label>"; };
      return '<form class="card" data-form="follow" data-id="' + p.id + '"><div class="head"><b>' + esc(nameOf(p)) + "</b>" + classTag(classify(p)) + (S.tokens[p.id] ? '<span class="tag navy">PH-0' + S.tokens[p.id].no + "</span>" : "") + finalTag(p) + "</div>" +
        '<div class="checks">' + box("blo", "BLO contacted") + box("filled", "Form 6 or 8 filled") + box("submitted", "Form submitted") + box("ack", "Acknowledgement received") + "</div>" +
        '<label class="f">Note<input type="text" name="note" value="' + esc(f.note || "") + '"></label>' +
        '<div><button class="btn small" type="submit">Save follow-up</button> ' + (S.saved === p.id ? '<span class="tag ok" role="status">Saved</span>' : "") + "</div></form>";
    }).join("");
    return '<div class="cards">' + (cards || '<p class="empty">No case needs follow-up.</p>') + "</div>" +
      '<div class="proposed"><h4>Proposed development, not built: response and resolution</h4><p>A case would carry what the authorities did, so that a hearing can ask about open cases by date.</p><ol><li>Where and when the case was submitted, with its reference number</li><li>The official response and its date</li><li>The decision, and any appeal</li><li>The final roll result linked back to the case, so open cases stay open</li></ol></div>';
  }

  /* ---------- render and events ---------- */
  var VIEWS = [viewBrowse, viewCompare, viewHouses, viewCases, viewHearing, viewFollow];
  var stage = $("#stage");
  function render() {
    var s = STEPS[S.step];
    $("#stepper").innerHTML = STEPS.map(function (x, i) { return '<button type="button" data-step="' + i + '"' + (i === S.step ? ' aria-current="step"' : "") + "><b>Step " + (i + 1) + "</b>" + x.t + "</button>"; }).join("");
    $("#stepIntro").innerHTML = "<h3>" + esc(s.h) + '</h3><p class="try">' + esc(s.try) + '</p><p class="inlive"><b>In the working app:</b> ' + esc(s.live) + "</p>";
    stage.innerHTML = VIEWS[S.step]();
    $("#prev").disabled = S.step === 0;
    $("#next-step").disabled = S.step === STEPS.length - 1;
  }
  function go(i) {
    S.step = Math.max(0, Math.min(STEPS.length - 1, i)); S.open = null; S.err = ""; S.saved = "";
    render();
    var top = $("#stepper").getBoundingClientRect().top;
    if (top < 0) $("#stepper").scrollIntoView({ block: "start" });
  }
  $("#stepper").addEventListener("click", function (e) { var b = e.target.closest("[data-step]"); if (b) go(+b.getAttribute("data-step")); });
  $("#prev").addEventListener("click", function () { go(S.step - 1); });
  $("#next-step").addEventListener("click", function () { go(S.step + 1); });
  $("#reset").addEventListener("click", function () { var i = S.step; S = fresh(); S.step = i; render(); });

  stage.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]");
    if (!b) return;
    var act = b.getAttribute("data-act"), v = b.getAttribute("data-v"), id = b.getAttribute("data-id");
    S.err = "";
    if (act === "visit") { S.house = v; go(2); return; }
    var show = function (sel) { var el = $(sel); if (el) el.scrollIntoView({ block: "start" }); };
    if (act === "verify") { S.house = person(id).house; go(2); S.open = "v:" + id; render(); show("#h-" + id); return; }
    if (act === "jump") { if (S.step !== 1) go(1); S.cmp = "newid"; render(); show("#t-" + id); return; }
    if (act === "sel") S.sel = id;
    else if (act === "arr") { S.arr = v; S.part = "all"; S.q = ""; }
    else if (act === "cmp") S.cmp = v;
    else if (act === "cls") S.cls = v;
    else if (act === "open") S.open = S.open === v ? null : v;
    else if (act === "cancel") S.open = null;
    else if (act === "same") S.same = S.same === v ? "" : v;
    else if (act === "tfil") S.tfil = v;
    else if (act === "done") S.tokens[id].done = !S.tokens[id].done;
    else if (act === "token") {
      var max = Object.keys(S.tokens).reduce(function (m, k) { return Math.max(m, S.tokens[k].no); }, 0);
      if (!S.tokens[id]) S.tokens[id] = { no: max + 1, done: false };
      S.tfil = "wait";
    }
    var y = window.scrollY;
    render();
    window.scrollTo({ top: y, behavior: "instant" });
  });
  stage.addEventListener("change", function (e) {
    var el = e.target, key = el.getAttribute("data-set");
    if (key) { S[key] = el.value; render(); return; }
    // follow-on questions appear only for the answer that calls for them
    if (el.name === "correct") { var more = el.form.querySelector("[data-more]"); if (more) more.hidden = el.value !== more.getAttribute("data-more"); }
  });
  stage.addEventListener("input", function (e) {
    if (e.target.hasAttribute("data-q")) { S.q = e.target.value; $("#rows").innerHTML = browseRows(); }
  });
  stage.addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target, type = f.getAttribute("data-form"), data = new FormData(f), val = function (k) { return String(data.get(k) || "").trim(); };
    var errBox = function (msg) {
      var p = f.querySelector(".err");
      if (!p) { p = document.createElement("p"); p.className = "err"; p.setAttribute("role", "alert"); f.insertBefore(p, f.lastElementChild); }
      p.textContent = msg;
    };
    if (type === "verify") {
      if (!val("correct")) return errBox("Answer the first question to save.");
      var a = { correct: val("correct") };
      var more = f.querySelector("[data-more]");
      if (more && !more.hidden) ["docs", "aware", "form", "testify"].forEach(function (k) { if (val(k)) a[k] = val(k); });
      S.visits.push({ pid: f.getAttribute("data-id"), by: "You", at: today(), answers: a, remarks: val("remarks") });
      S.open = "h:" + f.getAttribute("data-id");
    } else if (type === "add") {
      if (!val("name") || !val("reason") || !(+val("age") >= 18)) return errBox("Give a name, an age of 18 or more, and a reason.");
      S.additions.push({ house: f.getAttribute("data-house"), name: val("name"), age: val("age"), reason: val("reason"), at: today() });
      S.open = null;
    } else {
      var id = f.getAttribute("data-id");
      S.follow[id] = { blo: !!data.get("blo"), filled: !!data.get("filled"), submitted: !!data.get("submitted"), ack: !!data.get("ack"), note: val("note") };
      S.saved = id;
    }
    var y = window.scrollY;
    render();
    window.scrollTo({ top: y, behavior: "instant" });
  });

  render();
})();
