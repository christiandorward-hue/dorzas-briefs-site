// Colours the cards of settled bets, and adds the colour key once any card has a colour.
function colours() {
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  var css = el("style");
  css.textContent = ".dl{margin-top:10px;border-top:1px solid var(--line);padding-top:8px}.dl div{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:14px;line-height:1.35;padding:3px 0}.dl span{min-width:0;color:var(--mut)}.dl b{flex:none;padding:3px 10px;border-radius:6px;background:var(--card2);color:inherit;font-size:14px}.dl .won b{background:#F2B632;color:#0B2545}.dl .plc b{background:#0B6E3A;color:#fff}.dl .lost b{color:var(--neg)}.dl .now b{background:#0B2545;color:#fff}#today .z-bet.dl-win{background:var(--pos-s);border-color:var(--pos)}#today .z-bet.dl-plc{background:rgba(70,130,215,.18);border-color:#4A82CC}#today .z-bet.dl-lost{background:var(--neg-s);border-color:var(--neg)}.dl-key{display:flex;flex-wrap:wrap;gap:4px 14px;margin:0 0 10px;font-size:13px;color:var(--mut)}.dl-key i{display:inline-block;width:12px;height:12px;border-radius:3px;border:1px solid;margin-right:6px;vertical-align:-1px}.dl-sum{margin:0 0 10px;font-size:14px;color:var(--mut)}";
  document.head.appendChild(css);
  function paint(card, c) {
    ["win", "plc", "lost"].forEach(function (k) { card.classList.toggle("dl-" + k, k === c); });
  }
  function key() {
    var bets = document.querySelector("#today .z-bets");
    if (!bets || document.querySelector("#today .dl-key") || !document.querySelector("#today .dl-win, #today .dl-plc, #today .dl-lost")) return;
    var k = el("div", "dl-key");
    [["var(--pos-s)", "var(--pos)", "Winning bet"], ["rgba(70,130,215,.18)", "#4A82CC", "Ran a place"], ["var(--neg-s)", "var(--neg)", "Losing bet"], ["var(--card)", "var(--line)", "No result, or scratched"]].forEach(function (c) {
      var x = el("span"), i = el("i"); i.style.background = c[0]; i.style.borderColor = c[1]; x.appendChild(i); x.appendChild(document.createTextNode(c[2])); k.appendChild(x);
    });
    bets.before(k);
  }
  function settle() {
    document.querySelectorAll("#today .z-bet").forEach(function (card) {
      var r = card.querySelector(".z-res");
      if (r) paint(card, r.classList.contains("w") ? "win" : r.classList.contains("l") ? "lost" : "");
    });
    key();
  }
  setInterval(settle, 1000);
  settle();
  return { el: el, paint: paint };
}

// Runs in the visitor's browser: puts each runner's live result on its bet card.
function client() {
  var btn = document.querySelector('#today a[href*="/live?"]');
  if (!btn) {
    client.tries = (client.tries || 0) + 1;
    if (client.tries < 40) setTimeout(client, 500);
    return;
  }
  var query = btn.getAttribute("href").split("?")[1], el = tools.el, paint = tools.paint, data = null, line = "", timer, asked = 0;
  function key(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
  function ord(n) { return n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"); }
  function clock(t) { return new Date(t).toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" }); }
  function look(b) {
    if (b.st === "done") {
      if (b.place === 1) return ["won", "Won"];
      if (b.place && b.place <= b.paid) return ["plc", ord(b.place)];
      return ["lost", b.place ? ord(b.place) + (b.of ? " of " + b.of : "") : "Unplaced"];
    }
    if (b.st === "run") return ["now", "Awaiting result"];
    if (b.st === "scr") return ["lost", "Scratched"];
    if (b.st === "open") return ["", "Still to run"];
    if (b.st === "wait") return ["", "Checking"];
    return ["", "No result yet"];
  }
  function combo(type, hs) {
    var need = /trifecta/i.test(type) ? 3 : /quinella/i.test(type) ? 2 : 0;
    if (!need || hs.length !== need || !hs.every(function (h) { return h.st === "done" && h.sure; })) return null;
    var hit = hs.every(function (h) { return h.place && h.place <= need; });
    return [hit ? "won" : "lost", hit ? "Landed" : "Missed"];
  }
  function verdict(type, hs, all) {
    if (all) return all[0] === "won" ? "win" : "lost";
    if (hs.length !== 1 || hs[0].st !== "done") return "";
    var h = hs[0], placed = h.place && h.place <= h.paid;
    if (h.place === 1) return "win";
    if (placed) return /place/i.test(type) ? "win" : "plc";
    return "lost";
  }
  function draw() {
    if (!data) return;
    say(line);
    var p = document.querySelector('#today a[href*="/live?"]'); if (p) p.closest("p").style.display = "none";
    document.querySelectorAll("#today .z-bet").forEach(function (card) {
      if (card.querySelector(".z-res")) return;
      var where = card.querySelector(".z-rt span"), name = card.querySelector(".z-hn"), tags = card.querySelector(".z-tags");
      if (!where || !name || !name.firstChild) return;
      var m = /^(.*?)[ ]+R([0-9]+)$/.exec(where.textContent.trim());
      if (!m) return;
      var hs = name.firstChild.textContent.split(",").map(function (h) {
        return data.bets.find(function (b) { return key(b.track) === key(m[1]) && b.race === +m[2] && key(b.horse) === key(h); });
      }).filter(Boolean);
      if (!hs.length) return;
      var type = tags ? tags.textContent : "", box = el("div", "dl"), all = combo(type, hs), rows = hs.map(function (h) {
        var r = look(h);
        return [r[0], (hs.length > 1 ? h.horse : "Result") + (h.st === "done" && !h.sure ? " (not confirmed yet)" : ""), r[1]];
      });
      if (all) rows.push([all[0], /trifecta/i.test(type) ? "Trifecta" : "Quinella", all[1]]);
      paint(card, verdict(type, hs, all));
      var sig = JSON.stringify(rows), old = card.querySelector(".dl");
      if (old && old.getAttribute("data-s") === sig) return;
      rows.forEach(function (r) { var d = el("div", r[0]); d.appendChild(el("span", "", r[1])); d.appendChild(el("b", "", r[2])); box.appendChild(d); });
      box.setAttribute("data-s", sig);
      if (old) old.replaceWith(box); else { var after = card.querySelector(".z-tags") || name; after.after(box); }
    });
  }
  function say(t) {
    line = t;
    var bets = document.querySelector("#today .z-bets"), s = document.querySelector("#today .dl-sum");
    if (!bets) return;
    if (!s) { s = el("p", "dl-sum"); s.setAttribute("role", "status"); bets.before(s); }
    if (s.textContent !== t) s.textContent = t;
  }
  function load() {
    clearTimeout(timer);
    if (document.hidden) return;
    asked = Date.now();
    var wait = 60000;
    fetch("/live-results?" + query, { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.ok) throw 0;
      data = j;
      var B = j.bets, has = function (s) { return B.some(function (b) { return b.st === s; }); };
      var going = has("open") || has("run") || has("wait"), unsure = B.some(function (b) { return b.st === "done" && !b.sure; });
      say("Live results, updated " + clock(j.at) + ". " + (going ? "They refresh by themselves, a minute or two after each race." : "All of today's runners are done.") + " Unofficial until settled.");
      draw();
      wait = has("wait") ? 4000 : has("run") || unsure ? 20000 : going ? 45000 : 0;
    }).catch(function () {
      if (!data) say("Live results are not loading right now. This page will keep trying.");
    }).then(function () { if (wait) timer = setTimeout(load, wait); });
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden && Date.now() - asked > 5000) load(); });
  setInterval(draw, 2000);
  load();
}
var tools = colours();
client();
