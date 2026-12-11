/* Interactive demonstration. Everything runs in the browser on the synthetic data in data.js; nothing is sent anywhere. */
(function () {
  "use strict";
  var D = window.DEMO;
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };

  var STEPS = [
    { t: "Browse the roll", h: "Browse the roll as it is published", try: "Choose a version and a part. Select a name to see that person’s history.", live: "The published rolls are ordered by part and serial number, as here. In the working app people search by house number, name or voter ID." },
    { t: "Compare versions", h: "Compare the 2025 roll with the 2026 draft", try: "Select a count to see only those records. A difference is a question to check, not a finding.", live: "The working app’s comparison is prepared by data scripts before an area is loaded. Volunteers see the result on each person’s card." },
    { t: "Visit households", h: "Verify at the household", try: "Verify Salma Sheikh in house D-2, then add the missing daughter. Change a saved answer and look at the history: both entries stay.", live: "Forms differ by area. The working app also takes an optional phone number, which this demo does not ask for." },
    { t: "Document discrepancies", h: "Classify what was found", try: "Filter by class. For the possible second voter ID, record whether it is the same person.", live: "The second voter ID check exists in the Uttar Pradesh area only. A match is a lead until a person confirms it." },
    { t: "Public hearing", h: "Bring a booth’s findings to a public hearing", try: "Pick a part, issue testimony tokens, then mark a testimony done.", live: "Tokens and a testimony board have been used at hearings. In the working app only named organisers can issue or close some tokens." },
    { t: "Follow up", h: "Track what happens next", try: "Tick what has happened for a case and save it.", live: "The working app records forms filled or submitted and acknowledgements. Tracking an official response and a resolution is not built." }
  ];

  var S;
  function fresh() {
    return {
      step: 0, version: "base", part: "all", q: "", sel: null, cmp: "all", cls: "all", booth: "901", tfil: "wait", open: null, add: null, err: "",
      visits: clone(D.visits), follow: clone(D.follow), tokens: clone(D.tokens), additions: [], same: "", saved: ""
    };
  }
  S = fresh();

  var person = function (id) { return D.people.filter(function (p) { return p.id === id; })[0]; };
  var nameOf = function (p) { return (p.draft || p.base).name; };
  var visitsOf = function (id) { return S.visits.filter(function (v) { return v.pid === id; }); };
  var latest = function (id) { var v = visitsOf(id); return v[v.length - 1] || null; };
  var today = function () { return new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); };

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
    return '<ol class="history" aria-label="History of ' + esc(nameOf(p)) + '">' + ev.map(function (e) {
      return '<li class="' + e[3] + '"><span class="when">' + esc(e[0]) + "</span><div><b>" + esc(e[1]) + "</b>" + (e[2] ? "<div>" + esc(e[2]) + "</div>" : "") + "</div></li>";
    }).join("") + "</ol>";
  }

  /* ---------- 1. browse ---------- */
  function select(key, label, opts) {
    return '<label class="f">' + esc(label) + '<select data-set="' + key + '">' + opts.map(function (o) {
      return '<option value="' + o[0] + '"' + (S[key] === o[0] ? " selected" : "") + ">" + esc(o[1]) + "</option>";
    }).join("") + "</select></label>";
  }
  var PARTS = [["all", "All parts"], ["901", "Part 901"], ["902", "Part 902"]];
  function browseRows() {
    var q = S.q.trim().toLowerCase();
    var rows = D.people.filter(function (p) {
      return p[S.version] && (S.part === "all" || String(p.part) === S.part) && (!q || (p[S.version].name + " " + p.epic + " " + p.house).toLowerCase().indexOf(q) >= 0);
    }).sort(function (a, b) { return a.part - b.part || a[S.version].serial - b[S.version].serial; });
    if (!rows.length) return '<tr><td colspan="7">No record matches.</td></tr>';
    return rows.map(function (p) {
      var e = p[S.version];
      return '<tr class="' + (S.sel === p.id ? "sel" : "") + '"><td>' + p.part + "</td><td>" + e.serial + '</td><td><button type="button" class="linkbtn" data-act="sel" data-id="' + p.id + '">' + esc(e.name) + "</button></td><td>" + esc(p.rel) + "</td><td>" + e.age + " " + p.sex + "</td><td>" + esc(p.house) + '</td><td class="mono">' + p.epic + "</td></tr>";
    }).join("");
  }
  function viewBrowse() {
    return '<div class="panel"><div class="controls">' + select("version", "Roll version", [["base", "Base roll, January 2025"], ["draft", "Draft roll, August 2026"]]) + select("part", "Polling part", PARTS) +
      '<label class="f">Find<input type="search" data-q value="' + esc(S.q) + '" placeholder="Name, voter ID or house"></label></div>' +
      '<div class="scroll"><table><thead><tr><th>Part</th><th>Serial</th><th>Name</th><th>Relative</th><th>Age, sex</th><th>House</th><th>Voter ID</th></tr></thead><tbody id="rows">' + browseRows() + "</tbody></table></div></div>" +
      (S.sel ? '<div class="panel" id="detail"><h4>History of ' + esc(nameOf(person(S.sel))) + " " + listTag(person(S.sel)) + "</h4>" + history(person(S.sel)) + "</div>" : "");
  }

  /* ---------- 2. compare ---------- */
  function group(p) { return !p.base ? "added" : !p.draft ? "gone" : p.correction ? "corrected" : changes(p).length ? "changed" : "same"; }
  var GROUPS = [["all", "All records"], ["same", "On both, unchanged"], ["corrected", "Corrected before SIR"], ["changed", "Differs, no correction listed"], ["gone", "On 2025 roll, not on draft"], ["added", "New on the draft"]];
  function viewCompare() {
    var chips = '<div class="chips" role="group" aria-label="Show">' + GROUPS.map(function (g) {
      var n = D.people.filter(function (p) { return g[0] === "all" || group(p) === g[0]; }).length;
      return '<button type="button" data-act="cmp" data-v="' + g[0] + '" aria-pressed="' + (S.cmp === g[0]) + '"><b>' + n + "</b>" + g[1] + "</button>";
    }).join("") + "</div>";
    var rows = D.people.filter(function (p) { return S.cmp === "all" || group(p) === S.cmp; }).map(function (p) {
      var cell = function (e) { return e ? esc(e.name) + ", " + e.age + '<div class="meta">serial ' + e.serial + "</div>" : '<span class="meta">not listed</span>'; };
      var what;
      if (group(p) === "gone") what = listTag(p) + (p.removal ? '<div class="meta">' + esc(p.removal.list) + "</div>" : "");
      else if (group(p) === "corrected") what = '<span class="tag ok">Correction listed</span><div class="meta">' + esc(p.correction.list + ". " + p.correction.text) + "</div>";
      else if (group(p) === "changed") what = changes(p).map(function (c) { return "<div>" + c[0] + ": " + esc(c[1]) + " → <b>" + esc(c[2]) + "</b></div>"; }).join("");
      else if (group(p) === "added") what = '<span class="tag navy">Addition</span>' + (p.maybeSameAs ? '<div class="meta">Same name and relative as a removed record. Check at step 4.</div>' : "");
      else what = '<span class="tag ok">No change</span>' + (p.notice ? ' <span class="tag warn">Notice: ' + esc(p.notice) + "</span>" : "");
      return "<tr><td>" + cell(p.base) + "</td><td>" + cell(p.draft) + '</td><td class="mono">' + p.epic + "</td><td>" + what + "</td></tr>";
    }).join("");
    return chips + '<div class="panel scroll"><table><thead><tr><th>2025 roll</th><th>2026 draft</th><th>Voter ID</th><th>What differs</th></tr></thead><tbody>' + rows + "</tbody></table></div>";
  }

  /* ---------- 3. households ---------- */
  function personBlock(p) {
    var v = latest(p.id), n = visitsOf(p.id).length;
    return '<div class="person"><div class="top"><div><div class="name">' + esc(nameOf(p)) + '</div><div class="meta">' + (p.draft || p.base).age + " " + p.sex + " · " + esc(p.rel) + " · " + p.epic + "</div></div>" + listTag(p) + "</div>" +
      (v ? '<div class="latest"><b>' + esc(v.by) + ", " + esc(v.at) + ":</b> " + esc(answerText(p, v.answers)[0]) + (v.remarks ? " · " + esc(v.remarks) : "") + "</div>" : "") +
      (S.open === "v:" + p.id ? verifyForm(p) :
        '<div class="acts"><button type="button" class="btn small" data-act="open" data-v="v:' + p.id + '">' + (v ? "Save a new answer" : "Verify") + "</button>" +
        '<button type="button" class="btn alt small" data-act="open" data-v="h:' + p.id + '" aria-expanded="' + (S.open === "h:" + p.id) + '">History' + (n ? " (" + n + (n === 1 ? " visit)" : " visits)") : "") + "</button></div>") +
      (S.open === "h:" + p.id ? history(p) : "") + "</div>";
  }
  function addForm(h) {
    return '<form class="v" data-form="add" data-house="' + h + '"><label class="f">Full name (invent one)<input type="text" name="name" maxlength="60"></label><label class="f">Age<input type="number" name="age" min="18" max="120"></label>' +
      radios("reason", "Reason for addition", [["First-time voter", "First-time voter"], ["Deleted before SIR", "Deleted before SIR"], ["Shifted from elsewhere", "Shifted from elsewhere"]]) +
      (S.err ? '<p class="err" role="alert">' + esc(S.err) + "</p>" : "") + '<div><button class="btn small" type="submit">Save addition</button> <button class="btn alt small" type="button" data-act="cancel">Cancel</button></div></form>';
  }
  function viewHouses() {
    var houses = [];
    D.people.forEach(function (p) { if (houses.indexOf(p.house) < 0) houses.push(p.house); });
    houses.sort(function (a, b) { return (b === "D-2") - (a === "D-2") || a.localeCompare(b); });
    return '<div class="houses">' + houses.map(function (h) {
      var ms = D.people.filter(function (p) { return p.house === h; });
      var adds = S.additions.filter(function (a) { return a.house === h; });
      return '<article class="house"><header><h4>House ' + h + "</h4><span>Part " + ms[0].part + " · " + ms.length + " records</span></header>" +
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
    return '<div class="latest">The draft has ' + esc(nameOf(other)) + " (" + other.epic + ", part " + other.part + ", serial " + other.draft.serial + "), same relative and age. Is this the same person?<div class=\"chips\">" + btn("same", "Yes, same person") + btn("different", "No, a different person") + btn("unsure", "Not sure") + "</div></div>";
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
    var cases = caseList().filter(function (x) { return x.add ? inPart.some(function (p) { return p.house === x.add.house; }) : String(x.p.part) === S.booth; });
    var count = function (c) { return cases.filter(function (x) { return x.c === c; }).length; };
    var stats = [[inPart.filter(function (p) { return p.draft; }).length, "names on the draft"], [inPart.filter(function (p) { return kind(p) === "removed"; }).length, "not carried to the draft"],
      [inPart.filter(function (p) { return visitsOf(p.id).length; }).length, "records visited"], [count("wrong"), "removals reported wrong"], [count("missing"), "missing voters recorded"], [count("unable") + count("other") + count("unvisited"), "still open"]];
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
      return '<form class="card" data-form="follow" data-id="' + p.id + '"><div class="head"><b>' + esc(nameOf(p)) + "</b>" + classTag(classify(p)) + (S.tokens[p.id] ? '<span class="tag navy">PH-0' + S.tokens[p.id].no + "</span>" : "") + "</div>" +
        '<div class="checks">' + box("blo", "BLO contacted") + box("filled", "Form 6 or 8 filled") + box("submitted", "Form submitted") + box("ack", "Acknowledgement received") + "</div>" +
        '<label class="f">Note<input type="text" name="note" value="' + esc(f.note || "") + '"></label>' +
        '<div><button class="btn small" type="submit">Save follow-up</button> ' + (S.saved === p.id ? '<span class="tag ok" role="status">Saved</span>' : "") + "</div></form>";
    }).join("");
    return '<div class="cards">' + (cards || '<p class="empty">No case needs follow-up.</p>') + "</div>" +
      '<div class="proposed"><h4>Proposed development, not built: response and resolution</h4><p>A case would carry what the authorities did, so that a hearing can ask about open cases by date.</p><ol><li>Where and when the case was submitted, with its reference number</li><li>The official response and its date</li><li>The decision, and any appeal</li><li>Whether the name appears on the final roll</li></ol></div>';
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
    if (act === "sel") S.sel = id;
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
