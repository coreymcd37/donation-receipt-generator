/* Volunteer hour log and verification letter. All data stays in the browser. */
(function () {
  "use strict";
  var KEY = "donation-receipt-generator:volunteer:v1";
  var ORG_KEY = "donation-receipt-generator:org:v1";
  var $ = function (id) { return document.getElementById(id); };

  function load(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; }
  }
  var entries = load(KEY, []);
  var org = load(ORG_KEY, {});

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(entries)); }
    catch (e) { showError("entry-error", "This browser blocked saving. Entries will be lost on refresh."); }
  }
  function showError(id, text) { $(id).textContent = text || ""; $(id).hidden = !text; }
  function el(tag, text, cls) {
    var n = document.createElement(tag);
    if (text) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }
  // Round to 2 decimals so sums like 0.1 + 0.2 show as 0.3, not 0.30000000000000004.
  function roundHours(n) { return Math.round(n * 100) / 100; }
  function total(list) { return roundHours(list.reduce(function (sum, e) { return sum + Number(e.hours); }, 0)); }
  function names() {
    return Array.from(new Set(entries.map(function (e) { return e.name; }))).sort();
  }
  function prettyDate(iso) {
    return new Date(iso + "T00:00:00").toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  }
  function clearLetter() { $("receipts").textContent = ""; $("print-letter").hidden = true; }

  var editing = null;
  function setEditing(entry) {
    editing = entry;
    $("add-button").textContent = entry ? "Save changes" : "Add entry";
    $("cancel-edit").hidden = !entry;
    ["name", "date", "hours", "activity", "supervisor"].forEach(function (f) {
      if (entry) $("v-" + f).value = entry[f];
      else if (f !== "date" && f !== "name") $("v-" + f).value = "";
    });
  }

  function render() {
    var body = $("log-body"), selected = $("l-name").value;
    body.textContent = "";
    entries.slice().sort(function (a, b) { return b.date.localeCompare(a.date); }).forEach(function (e) {
      var tr = el("tr");
      [e.date, e.name, e.activity, String(e.hours), e.supervisor].forEach(function (v) { tr.appendChild(el("td", v)); });
      var btn = el("button", "Delete", "btn btn-quiet");
      btn.type = "button";
      btn.setAttribute("aria-label", "Delete entry for " + e.name + " on " + e.date);
      btn.addEventListener("click", function () {
        if (editing === e) setEditing(null);
        entries.splice(entries.indexOf(e), 1);
        save(); clearLetter(); render();
      });
      var edit = el("button", "Edit", "btn btn-secondary");
      edit.type = "button";
      edit.setAttribute("aria-label", "Edit entry for " + e.name + " on " + e.date);
      edit.addEventListener("click", function () { setEditing(e); $("v-name").focus(); });
      var td = el("td", "", "row-actions"); td.appendChild(edit); td.appendChild(btn); tr.appendChild(td);
      body.appendChild(tr);
    });
    $("board").textContent = "";
    var ranked = names().map(function (n) {
      return { name: n, hours: total(entries.filter(function (e) { return e.name === n; })) };
    }).sort(function (a, b) { return b.hours - a.hours; }).slice(0, 5);
    ranked.forEach(function (v) {
      var row = el("div", "", "board-row"), bar = el("meter");
      bar.max = ranked[0].hours; bar.value = v.hours;
      bar.setAttribute("aria-label", v.name + ": " + v.hours + " hours");
      row.appendChild(el("span", v.name)); row.appendChild(bar); row.appendChild(el("b", v.hours + " h"));
      $("board").appendChild(row);
    });
    $("log-wrap").hidden = !entries.length;
    $("log-empty").hidden = !!entries.length;
    $("v-names").textContent = "";
    $("l-name").textContent = "";
    names().forEach(function (n) {
      $("v-names").appendChild(new Option(n, n));
      $("l-name").appendChild(new Option(n, n));
    });
    if (names().indexOf(selected) > -1) $("l-name").value = selected;
    $("stat-hours").textContent = total(entries);
    $("stat-people").textContent = names().length;
    $("stat-entries").textContent = entries.length;
  }

  $("entry-form").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var entry = {
      name: $("v-name").value.trim(), date: $("v-date").value, hours: Number($("v-hours").value),
      activity: $("v-activity").value.trim(), supervisor: $("v-supervisor").value.trim()
    };
    if (!entry.name || !entry.activity) return showError("entry-error", "Enter a volunteer name and an activity.");
    if (!Number.isFinite(entry.hours) || entry.hours <= 0) return showError("entry-error", "Enter hours greater than 0.");
    entry.hours = roundHours(entry.hours);
    showError("entry-error");
    if (editing) entries[entries.indexOf(editing)] = entry;
    else entries.push(entry);
    save(); clearLetter(); render(); setEditing(null);
  });

  $("cancel-edit").addEventListener("click", function () { setEditing(null); });

  $("letter-form").addEventListener("submit", function (ev) {
    ev.preventDefault();
    clearLetter();
    var name = $("l-name").value, from = $("l-from").value, to = $("l-to").value;
    var orgName = $("l-org").value.trim();
    var list = entries.filter(function (e) {
      return e.name === name && (!from || e.date >= from) && (!to || e.date <= to);
    }).sort(function (a, b) { return a.date.localeCompare(b.date); });
    if (!orgName) return showError("letter-error", "Enter the organization name.");
    if (!list.length) return showError("letter-error", "No entries for this volunteer in that date range.");
    showError("letter-error");

    var doc = el("article", "", "receipt");
    var head = el("div", "", "receipt-top"), who = el("div", "", "receipt-org");
    if (typeof org.logo === "string" && org.logo.startsWith("data:image/")) {
      var img = el("img", "", "receipt-logo"); img.src = org.logo; img.alt = ""; who.appendChild(img);
    }
    who.appendChild(el("p", orgName, "receipt-org-name"));
    if (org.address) who.appendChild(el("p", org.address));
    head.appendChild(who);
    doc.appendChild(head);
    doc.appendChild(el("h3", "Volunteer Service Verification", "receipt-title"));
    doc.appendChild(el("p", "This letter confirms that " + name + " volunteered " + total(list) + " hour(s) with " +
      orgName + " from " + prettyDate(list[0].date) + " to " + prettyDate(list[list.length - 1].date) + "."));
    var table = el("table"), thead = table.createTHead().insertRow(), tbody = table.createTBody();
    ["Date", "Activity", "Hours"].forEach(function (h) { thead.appendChild(el("th", h)); });
    list.forEach(function (e) {
      var tr = tbody.insertRow();
      [e.date, e.activity, String(e.hours)].forEach(function (v) { tr.appendChild(el("td", v)); });
    });
    doc.appendChild(table);
    var sig = el("div", "", "signature");
    var line = el("div"), date = el("div");
    var signer = [$("l-signer").value.trim(), $("l-title").value.trim()].filter(Boolean).join(", ");
    line.appendChild(el("div", "", "sig-line"));
    line.appendChild(el("p", "Authorized signature" + (signer ? ": " + signer : ""), "sig-caption"));
    date.appendChild(el("div", "", "sig-line"));
    date.appendChild(el("p", "Date", "sig-caption"));
    sig.appendChild(line); sig.appendChild(date);
    doc.appendChild(sig);
    $("receipts").appendChild(doc);
    $("print-letter").hidden = false;
    doc.scrollIntoView({ block: "start" });
  });

  $("letter-form").addEventListener("input", clearLetter);
  $("print-letter").addEventListener("click", function () { window.print(); });
  $("l-org").value = org.name || "";
  var d = new Date();
  $("v-date").value = new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  render();
})();
