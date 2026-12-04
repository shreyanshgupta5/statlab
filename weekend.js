// Race weekend tab (#/weekend): live analysis of the current Grand Prix weekend, session by session.
// Reads OpenF1 straight from the browser once each session's data is published (usually minutes after it ends),
// so the tab fills itself in as the weekend goes on: FP1 → FP2 → FP3 → Qualifying → Race (and sprint weekends).
// Finished sessions are cached in localStorage; practice.js (built by tools/build_practice.py) is the offline fallback.
// One page: key numbers, then race / qualifying as they happen, then every practice session side by side.
// Routes: #/weekend, and #/weekend/m<meeting_key> for any past weekend (handy for testing).
window.WEEKEND_INIT = function ({ S, driver, team, helmet, esc, raceByRound, sectionHead, localStart }) {
  const API = "https://api.openf1.org/v1/";
  const CACHE = "onef1.wk.v1.";   // v84: every finished session is kept, with fetchedAt; used whenever OpenF1 is locked
  const memo = {};
  let refresh = null, mountedFor = "", locked = false;

  const SLUG = { "Practice 1": "fp1", "Practice 2": "fp2", "Practice 3": "fp3", "Sprint Qualifying": "sq", "Sprint Shootout": "sq", Sprint: "sprint", Qualifying: "q", Race: "race" };
  const SHORT = { fp1: "FP1", fp2: "FP2", fp3: "FP3", sq: "Sprint Quali", sprint: "Sprint", q: "Qualifying", race: "Race" };
  const lapT = (t) => (t == null ? "–" : `${Math.floor(t / 60)}:${(t % 60).toFixed(3).padStart(6, "0")}`);
  const gapT = (g) => (g == null ? "–" : (g >= 0 ? "+" : "−") + Math.abs(g).toFixed(3));
  const median = (a) => { const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  const slope = (ys) => { const n = ys.length, xs = ys.map((_, i) => i), mx = (n - 1) / 2, my = ys.reduce((a, b) => a + b, 0) / n;
    const num = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0), den = xs.reduce((a, x) => a + (x - mx) ** 2, 0); return den ? num / den : 0; };
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(CACHE + k)); } catch (e) { return null; } },
                  set(k, v) { try { localStorage.setItem(CACHE + k, JSON.stringify(v)); } catch (e) { /* full or blocked: fine */ } } };

  // OpenF1's free API rate-limits bursts: one request at a time, ~0.4s apart, backing off on 429
  let queue = Promise.resolve();
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  function get(ep, q) {
    const url = API + ep + "?" + new URLSearchParams(q).toString().replace(/%3E/g, ">").replace(/%3C/g, "<");
    const job = queue.then(async () => {
      for (let i = 0; i < 8; i++) {
        const r = await fetch(url);
        await wait(650);
        if (r.status === 429) { await wait(2000 * (i + 1)); continue; }
        if (r.status === 404) return [];
        if (!r.ok) throw new Error(ep + " " + r.status);
        const d = await r.json();
        return Array.isArray(d) ? d : [];
      }
      throw new Error(ep + " rate limited");
    });
    queue = job.catch(() => {});
    return job;
  }

  // ---------- which weekend ----------
  function currentRace() {
    const now = Date.now(), C = S.CALENDAR;
    const live = C.find((c) => { const s = c.sessions && c.sessions[0], end = Date.parse(c.raceStart || c.date) + 36 * 3600e3;
      return s && Date.parse(s.start) - 4 * 864e5 < now && now < end; });
    return live || C.find((c) => Date.parse(c.raceStart || c.date + "T23:59:00Z") > now) || C[C.length - 1];
  }
  async function sessionsFor(meetingKey, race) {
    const key = "meet." + (meetingKey || race.round + "." + race.date);
    if (memo[key] && Date.now() - memo[key].t < 120e3) return memo[key].v;
    let list;
    try {
      if (meetingKey) list = await get("sessions", { meeting_key: meetingKey });
      else {
        const first = (race.sessions && race.sessions[0] ? race.sessions[0].start : race.date).slice(0, 10);
        const d0 = new Date(Date.parse(first) - 864e5).toISOString().slice(0, 10), d1 = new Date(Date.parse(race.date) + 864e5).toISOString().slice(0, 10);
        list = await get("sessions", { year: race.date.slice(0, 4), "date_start>": d0, "date_start<": d1 });
      }
    } catch (e) {
      // OpenF1 locks its free API while a session is live: fall back to the list saved on this phone
      const saved = store.get(key); if (saved && saved.length) { locked = true; return saved; }
      throw e;
    }
    const v = list.filter((s) => SLUG[s.session_name]).sort((a, b) => a.date_start.localeCompare(b.date_start))
      .map((s) => ({ key: s.session_key, meeting: s.meeting_key, name: s.session_name, slug: SLUG[s.session_name], type: s.session_type, start: s.date_start, end: s.date_end, place: s.location, year: s.year }));
    memo[key] = { t: Date.now(), v };
    if (v.length) store.set(key, v);
    return v;
  }
  // fall back to the app calendar when OpenF1 can't be reached
  const calendarSessions = (race) => (race.sessions || []).map((s) => ({ key: null, name: s.name, slug: SLUG[s.name], type: /Practice/.test(s.name) ? "Practice" : s.name.includes("Qual") ? "Qualifying" : "Race", start: s.start, end: s.end }));

  // ---------- analysis ----------
  async function loadSession(s) {
    if (memo[s.key]) return memo[s.key];
    // saved copy: final once it was fetched 90+ min after the flag (older saves carry no fetchedAt and were always final)
    const cached = store.get(s.key), end = Date.parse(s.end);
    if (cached && (!cached.fetchedAt || cached.fetchedAt - end > 90 * 60e3)) return (memo[s.key] = cached);
    let a;
    try {
      const [drivers, laps, stints, rc, weather] = await Promise.all(["drivers", "laps", "stints", "race_control", "weather"].map((ep) => get(ep, { session_key: s.key })));
      const extra = s.type === "Practice" ? [] : await get("session_result", { session_key: s.key }).catch(() => []);
      const pits = s.type === "Race" ? await get("pit", { session_key: s.key }).catch(() => []) : [];
      if (!laps.length) return cached || null;
      a = analyse(s, drivers, laps, stints, rc, weather, extra, pits);
    } catch (e) {
      if (cached) { locked = true; return (memo[s.key] = cached); }   // live-session lock or no signal: use what we have
      throw e;
    }
    a.fetchedAt = Date.now();
    store.set(s.key, a);
    return (memo[s.key] = a);
  }

  function analyse(s, drivers, laps, stints, rc, weather, result, pits) {
    const D = {}; drivers.forEach((d) => { D[d.driver_number] = { code: d.name_acronym, name: d.last_name || d.broadcast_name, colour: d.team_colour ? "#" + d.team_colour : null, team: d.team_name }; });
    const code = (n) => (D[n] ? D[n].code : String(n));
    const compoundAt = (n, lap) => { const st = stints.find((x) => x.driver_number === n && x.lap_start <= lap && (x.lap_end == null || lap <= x.lap_end)); return st ? st.compound : ""; };
    const per = {};
    laps.forEach((l) => {
      const p = per[l.driver_number] = per[l.driver_number] || { n: l.driver_number, laps: 0, best: null, bestLap: null, s: [null, null, null], top: 0, times: [] };
      p.laps++;
      if (l.st_speed) p.top = Math.max(p.top, l.st_speed);
      if (l.is_pit_out_lap) return;
      [l.duration_sector_1, l.duration_sector_2, l.duration_sector_3].forEach((v, i) => { if (v && (p.s[i] == null || v < p.s[i])) p.s[i] = v; });
      if (l.lap_duration) { p.times.push([l.lap_number, l.lap_duration]); if (p.best == null || l.lap_duration < p.best) { p.best = l.lap_duration; p.bestLap = l.lap_number; } }
    });
    // deleted laps (track limits) from race control
    const deleted = {}, flags = [];
    rc.forEach((m) => {
      const msg = m.message || "";
      const dm = msg.match(/CAR (\d+) \(\w+\).*DELETED/);
      if (dm) deleted[+dm[1]] = (deleted[+dm[1]] || 0) + 1;
      if (/^RED FLAG/.test(msg) || /SAFETY CAR DEPLOYED/.test(msg) || /^VIRTUAL SAFETY CAR DEPLOYED/.test(msg)) flags.push({ t: m.date, lap: m.lap_number, msg });
    });
    // v112: laps deleted for track limits don't count for best laps (race control "CAR 1 (NOR) TIME 1:26.494 DELETED")
    const gone = new Set(); rc.forEach((m) => { const g = /CAR (\d+) \(\w+\) -? ?TIME (\d+):(\d+\.\d+) DELETED/.exec(m.message || ""); if (g) gone.add(g[1] + "|" + (+g[2] * 60 + +g[3]).toFixed(3)); });
    if (gone.size) Object.values(per).forEach((p) => { p.times = p.times.filter(([, t]) => !gone.has(p.n + "|" + t.toFixed(3)));
      const b = p.times.reduce((x, y) => (!x || y[1] < x[1] ? y : x), null); p.best = b ? b[1] : null; p.bestLap = b ? b[0] : null; });
    const rows = Object.values(per).filter((p) => p.best).map((p) => {
      const ideal = p.s.every((x) => x) ? p.s[0] + p.s[1] + p.s[2] : null;
      return { id: code(p.n), n: p.n, best: p.best, laps: p.laps, tyre: compoundAt(p.n, p.bestLap), ideal, lost: ideal ? p.best - ideal : null, s: p.s, top: p.top, deleted: deleted[p.n] || 0 };
    }).sort((a, b) => a.best - b.best);
    const sBest = [0, 1, 2].map((i) => { const r = rows.filter((x) => x.s[i]).sort((a, b) => a.s[i] - b.s[i])[0]; return r ? { id: r.id, t: r.s[i] } : null; });
    // long runs: 8+ clean laps within 4% of the stint's best; pace = median, deg = slope (s/lap)
    const runs = [];
    stints.forEach((st) => {
      if (st.lap_end == null || st.lap_end - st.lap_start < 7) return;
      const ts = (per[st.driver_number] ? per[st.driver_number].times : []).filter(([n]) => n > st.lap_start && n <= st.lap_end).map(([, t]) => t);
      if (ts.length < 6) return;
      const b = Math.min(...ts), good = ts.filter((t) => t < b * 1.04);
      if (good.length >= 8) runs.push({ id: code(st.driver_number), tyre: st.compound || "", pace: median(good), n: good.length, deg: slope(good), age: st.tyre_age_at_start || 0 });
    });
    const bestRun = {}; runs.sort((a, b) => a.pace - b.pace).forEach((r) => { if (!bestRun[r.id]) bestRun[r.id] = r; });
    // tyres: laps per compound
    const tyreLaps = {}, fieldTyres = {};
    stints.forEach((st) => { if (st.lap_end == null) return; const c = st.compound || "?", k = code(st.driver_number), n = st.lap_end - st.lap_start + 1;
      (tyreLaps[k] = tyreLaps[k] || {})[c] = (tyreLaps[k][c] || 0) + n; fieldTyres[c] = (fieldTyres[c] || 0) + n; });
    // teams: best lap per team
    const teams = {}; rows.forEach((r) => { const t = (D[r.n] && D[r.n].team) || "?"; if (!teams[t] || r.best < teams[t].best) teams[t] = { team: t, best: r.best, id: r.id, colour: D[r.n] && D[r.n].colour }; });
    weather = weather.filter((w) => w.track_temperature > 5 && w.air_temperature > 0);
    const tw = weather.length ? { track: [Math.min(...weather.map((w) => w.track_temperature)), Math.max(...weather.map((w) => w.track_temperature))],
      air: [Math.min(...weather.map((w) => w.air_temperature)), Math.max(...weather.map((w) => w.air_temperature))], rain: weather.some((w) => w.rainfall) } : null;
    const out = { key: s.key, name: s.name, slug: s.slug, type: s.type, start: s.start, rows, sBest, runs: Object.values(bestRun), tyreLaps, fieldTyres,
      teams: Object.values(teams).sort((a, b) => a.best - b.best), weather: tw, flags, totalLaps: rows.reduce((a, r) => a + r.laps, 0),
      names: Object.fromEntries(Object.values(D).map((d) => [d.code, d.name])), colours: Object.fromEntries(Object.values(D).map((d) => [d.code, d.colour])) };
    if (s.type === "Qualifying" && result.length) {
      out.quali = result.filter((r) => r.position).sort((a, b) => a.position - b.position).map((r) => ({ id: code(r.driver_number), pos: r.position, q: Array.isArray(r.duration) ? r.duration : [r.duration], dnf: r.dnf || r.dns }));
    }
    if (s.type === "Race" && result.length) {
      const grid = {}; // first known position per driver = the grid (from lap 1 order when nothing better)
      out.race = result.filter((r) => r.position || r.dnf).sort((a, b) => (a.position || 99) - (b.position || 99)).map((r) => ({ id: code(r.driver_number), pos: r.position, gap: r.gap_to_leader, laps: r.number_of_laps, dnf: r.dnf, dns: r.dns, pts: r.points || 0 }));
      out.stints = stints.filter((st) => st.lap_end != null).map((st) => ({ id: code(st.driver_number), c: st.compound || "", a: st.lap_start, b: st.lap_end }));
      out.pits = pits.filter((p) => p.pit_duration).map((p) => ({ id: code(p.driver_number), lap: p.lap_number, t: p.pit_duration })).sort((a, b) => a.t - b.t);
      out.raceLaps = Math.max(...out.race.map((r) => r.laps || 0));
      void grid;
    }
    return out;
  }

  // ---------- rendering helpers ----------
  const tcol = (a, id) => (driver[id] && team[driver[id].team] ? team[driver[id].team].color : (a && a.colours && a.colours[id]) || "#5E6470");
  const nm = (a, id) => (driver[id] ? driver[id].last : (a && a.names && a.names[id]) || id);
  const face = (id, size) => (driver[id] ? helmet(id, { size, look: 3 }) : `<span class="wk-noface" style="width:${size}px;height:${size}px">${esc(id)}</span>`);
  const TY = { SOFT: "#E8102E", MEDIUM: "#F5C400", HARD: "#E8E8E6", INTERMEDIATE: "#2FB34A", WET: "#2F7BE0" };
  const tyreDot = (c) => c ? `<i class="wk-ty" style="--ty:${TY[c] || "#888"}" title="${esc(c)}">${esc(c[0])}</i>` : "";
  const block = (id, kicker, title, body, note) => `<section id="${id}" class="wk-sec">${sectionHead(kicker, title, note ? `<p class="note">${note}</p>` : "")}${body}</section>`;
  const tile = (k, v, who, sub, col) => `<div class="wk-tile" style="--tc:${col || "var(--red)"}"><span class="kicker">${k}</span><b class="mono">${v}</b><span class="wk-who">${who || ""}</span>${sub ? `<span class="mono dim">${sub}</span>` : ""}</div>`;
  const SH = (slug) => ({ fp1: "FP1", fp2: "FP2", fp3: "FP3", sq: "SQ", sprint: "SPR", q: "Q", race: "RACE" }[slug] || slug);
  // a merged lookup of names / colours over every loaded session (reserve drivers appear in one session only)
  const meta = (list) => ({ names: Object.assign({}, ...list.map((a) => a.names || {})), colours: Object.assign({}, ...list.map((a) => a.colours || {})) });

  // ---------- key numbers (no prose: one number per tile) ----------
  function keyTiles(P, Q, R, M) {
    const t = [];
    if (R && R.race && R.race[0]) { const w = R.race[0], s = R.race[1];
      t.push(tile(R.slug === "sprint" ? "Sprint winner" : "Winner", esc(nm(M, w.id).toUpperCase()), "", s && s.gap != null ? `by ${(+s.gap).toFixed(3)}s` : "", tcol(M, w.id))); }
    if (Q && Q.quali && Q.quali[0]) { const lt = (x) => x.q.filter(Boolean).slice(-1)[0], p = Q.quali[0], q2 = Q.quali[1];
      t.push(tile(Q.slug === "sq" ? "Sprint pole" : "Pole", lapT(lt(p)), esc(nm(M, p.id)), q2 ? `+${(lt(q2) - lt(p)).toFixed(3)} ${esc(nm(M, q2.id))}` : "", tcol(M, p.id))); }
    if (P.length) {
      const all = P.flatMap((a) => a.rows.map((r) => ({ ...r, s: a.slug })));
      const best = {}; all.forEach((r) => { if (!best[r.id] || r.best < best[r.id].best) best[r.id] = r; });
      const order = Object.values(best).sort((a, b) => a.best - b.best), f = order[0], g = order[1];
      if (f) t.push(tile("Fastest practice lap", lapT(f.best), esc(nm(M, f.id)), SH(f.s), tcol(M, f.id)));
      if (g) t.push(tile("Gap to P2", "+" + (g.best - f.best).toFixed(3), esc(nm(M, g.id)), SH(g.s), tcol(M, g.id)));
      t.push(tile("Within 0.5s", order.filter((x) => x.best - f.best < 0.5).length, "drivers", "of the fastest lap"));
      const runs = P.flatMap((a) => a.runs.map((r) => ({ ...r, s: a.slug }))).sort((a, b) => a.pace - b.pace);
      if (runs[0]) t.push(tile("Best long run", lapT(runs[0].pace), esc(nm(M, runs[0].id)), `${SH(runs[0].s)} · ${runs[0].n} laps · ${(runs[0].tyre || "").toLowerCase()}`, tcol(M, runs[0].id)));
      const sp = all.filter((r) => r.top).sort((a, b) => b.top - a.top)[0];
      if (sp) t.push(tile("Top speed", sp.top + "", esc(nm(M, sp.id)), `km/h · ${SH(sp.s)}`, tcol(M, sp.id)));
      t.push(tile("Practice laps", P.reduce((a, x) => a + x.totalLaps, 0), `${P.length} session${P.length > 1 ? "s" : ""}`, ""));
      const red = P.reduce((a, x) => a + x.flags.filter((f2) => /^RED/.test(f2.msg)).length, 0);
      t.push(tile("Red flags", red, "", P.map((a) => `${SH(a.slug)} ${a.flags.filter((f2) => /^RED/.test(f2.msg)).length}`).join(" · ")));
    }
    return t.length ? `<div class="wk-tiles reveal">${t.join("")}</div>` : "";
  }

  // ---------- practice: every session side by side ----------
  function practiceBlock(P, M, opt = {}) {
    if (!P.length) return "";
    const n = P.length, cols = `grid-template-columns:minmax(0,1fr) repeat(${n},${n > 2 ? 50 : 62}px) 64px`;
    const pos = P.map((a) => Object.fromEntries(a.rows.map((r, i) => [r.id, { p: i + 1, g: r.best - a.rows[0].best, r }])));
    const best = {}; P.forEach((a) => a.rows.forEach((r) => { if (!best[r.id] || r.best < best[r.id].best) best[r.id] = { best: r.best, s: a.slug }; }));
    const ids = Object.keys(best).sort((a, b) => best[a].best - best[b].best), b0 = best[ids[0]].best;
    const head = (extra) => `<div class="wk-th" style="${cols}"><span>Driver</span>${P.map((a) => `<span>${SH(a.slug)}</span>`).join("")}<span>${extra}</span></div>`;
    let html = "";
    // 1. timesheet
    if (!opt.noTimes) html += block("wk-practice", `${opt.label || "Practice"} · ${P.map((a) => SH(a.slug)).join(" + ")}`, opt.timesTitle || "Timesheet", `<div class="wk-table reveal">${head("Best")}${ids.map((id) => `<div class="wk-tr" style="${cols};--tc:${tcol(M, id)}">
      <b>${esc(nm(M, id))}</b>${pos.map((p) => { const c = p[id]; return c ? `<span class="wk-c ${c.p === 1 ? "p1" : c.p <= 3 ? "p3" : ""}"><em>${c.p}</em><small>${c.p === 1 ? lapT(c.r.best).slice(2) : "+" + c.g.toFixed(3)}</small></span>` : `<span class="wk-c dim">–</span>`; }).join("")}
      <span class="wk-c"><em class="mono">${best[id].best === b0 ? lapT(b0) : "+" + (best[id].best - b0).toFixed(3)}</em><small>${SH(best[id].s)}</small></span></div>`).join("")}</div>`,
      "Position and gap to the fastest in each session; last column: each driver's best lap of the weekend. Fuel and engine modes vary in practice.");
    // 2. race pace
    const runs = {}; P.forEach((a) => a.runs.forEach((r) => { if (!runs[r.id] || r.pace < runs[r.id].pace) runs[r.id] = { ...r, s: a.slug }; }));
    const R = Object.values(runs).sort((a, b) => a.pace - b.pace);
    if (R.length >= 3) { const r0 = R[0].pace, span = (R[Math.min(R.length, 12) - 1].pace - r0) || 1;
      html += block("wk-pace", "Long runs · 8+ clean laps", "Race pace", `<div class="wk-table reveal"><div class="wk-th wk-pace-row"><span>Driver</span><span></span><span>Pace</span><span>Deg</span><span>Run</span></div>
        ${R.slice(0, 14).map((x, i) => `<div class="wk-tr wk-pace-row" style="--tc:${tcol(M, x.id)}"><b>${esc(nm(M, x.id))}</b><span class="wk-pbar"><i style="width:${Math.max(6, 100 - Math.min(1, (x.pace - r0) / span) * 75)}%"></i></span>
        <span class="mono r">${i ? "+" + (x.pace - r0).toFixed(3) : lapT(x.pace)}</span><span class="mono r ${x.deg > 0.15 ? "hot" : ""}">${x.deg >= 0 ? "+" : "−"}${Math.abs(x.deg).toFixed(2)}</span><span class="mono dim r">${tyreDot(x.tyre)}${x.n}·${SH(x.s)}</span></div>`).join("")}</div>`,
        "Median clean lap of each driver's quickest long run across practice. Deg = seconds lost per lap over the run (fuel burn hides some). Run = tyre, laps, session."); }
    // 4. speed trap per session
    const top = {}; P.forEach((a, k) => a.rows.forEach((r) => { (top[r.id] = top[r.id] || Array(n).fill(null))[k] = r.top || null; }));
    const TS = Object.entries(top).map(([id, v]) => ({ id, v, mx: Math.max(...v.filter(Boolean)) })).filter((x) => isFinite(x.mx)).sort((a, b) => b.mx - a.mx);
    if (TS.length >= 5) { const colsS = `grid-template-columns:minmax(0,1fr) repeat(${n},50px) 54px`, smax = P.map((_, k) => Math.max(...TS.map((x) => x.v[k] || 0)));
      html += block("wk-speed", "Speed trap · km/h", "Top speed", `<div class="wk-table reveal"><div class="wk-th" style="${colsS}"><span>Driver</span>${P.map((a) => `<span>${SH(a.slug)}</span>`).join("")}<span>Max</span></div>
        ${TS.map((x) => `<div class="wk-tr" style="${colsS};--tc:${tcol(M, x.id)}"><b>${esc(nm(M, x.id))}</b>${x.v.map((v, k) => `<span class="mono r ${v && v === smax[k] ? "hot" : "dim"}">${v || "–"}</span>`).join("")}<span class="mono r">${x.mx}</span></div>`).join("")}</div>`,
        "Highest speed-trap reading per session. Low numbers can mean a high-downforce wing, not a weak engine."); }
    // 5. team order per session
    const teams = {}; P.forEach((a, k) => a.teams.forEach((t) => { (teams[t.team] = teams[t.team] || { team: t.team, id: t.id, colour: t.colour, v: Array(n).fill(null) }).v[k] = t.best - a.teams[0].best; }));
    const TO = Object.values(teams).sort((a, b) => (a.v[n - 1] ?? 9) - (b.v[n - 1] ?? 9));
    if (TO.length >= 5) { const colsT = `grid-template-columns:minmax(0,1fr) repeat(${n},62px)`;
      html += block("wk-teams", "Best lap per team", "Team order", `<div class="wk-table reveal"><div class="wk-th" style="${colsT}"><span>Team</span>${P.map((a) => `<span>${SH(a.slug)}</span>`).join("")}</div>
        ${TO.map((t) => `<div class="wk-tr" style="${colsT};--tc:${t.colour || tcol(M, t.id)}"><b>${esc(t.team.replace(/ F1 Team| Racing| Formula 1 Team| Team/g, ""))}</b>${t.v.map((v) => `<span class="mono r ${v === 0 ? "hot" : ""}">${v == null ? "–" : v === 0 ? "P1" : "+" + v.toFixed(3)}</span>`).join("")}</div>`).join("")}</div>`,
        "Gap from each team's best lap to the fastest team, session by session (sorted by the latest)."); }
    // 6. tyres + conditions per session
    html += block("wk-cond", "Per session", "Tyres & conditions", `<div class="wk-table reveal"><div class="wk-th wk-cond-row"><span>Session</span><span>Laps</span><span>Track</span><span>Air</span><span>Del.</span><span>Red</span></div>
      ${P.map((a) => `<div class="wk-tr wk-cond-row"><b>${SH(a.slug)}</b><span class="mono r">${a.totalLaps}</span><span class="mono r">${a.weather ? Math.round(a.weather.track[0]) + "–" + Math.round(a.weather.track[1]) + "°" : "–"}</span><span class="mono r">${a.weather ? Math.round(a.weather.air[0]) + "–" + Math.round(a.weather.air[1]) + "°" : "–"}</span><span class="mono r">${a.rows.reduce((x, r) => x + (r.deleted || 0), 0)}</span><span class="mono r">${a.flags.filter((f) => /^RED/.test(f.msg)).length}</span></div>
        <div class="wk-tyrebar">${Object.entries(a.fieldTyres).sort((x, y) => y[1] - x[1]).map(([c, k]) => `<span style="--ty:${TY[c] || "#888"};flex:${k}">${esc(c[0])} ${k}</span>`).join("")}</div>`).join("")}</div>`,
      "Laps run, temperature ranges (°C), laps deleted for track limits, red flags, and laps on each compound (S/M/H).");
    return html;
  }

  // ---------- qualifying (or sprint qualifying) ----------
  function qualiBlock(Q, M) {
    if (!Q || !Q.quali) return "";
    const lt = (x) => x.q.filter(Boolean).slice(-1)[0], p1 = lt(Q.quali[0]), id = Q.slug === "sq" ? "wk-sq" : "wk-q";
    const stage = (x) => (x.q[2] ? 3 : x.q[1] ? 2 : 1);
    const cols = "grid-template-columns:20px minmax(0,1fr) 54px 54px 54px 54px";
    let html = block(id, Q.slug === "sq" ? "Sprint qualifying" : "Qualifying · the grid", "Results", `<div class="wk-table reveal"><div class="wk-th n1" style="${cols}"><span>#</span><span>Driver</span><span>Q1</span><span>Q2</span><span>Q3</span><span>Gap</span></div>
      ${Q.quali.map((x, i) => `<div class="wk-tr ${i === 9 || i === 15 ? "cut" : ""}" style="${cols};--tc:${tcol(M, x.id)}"><span class="mono dim">${x.pos}</span><b title="${esc(nm(M, x.id))}">${esc(x.id)}</b>${[0, 1, 2].map((k) => `<span class="mono r ${k < stage(x) - 1 ? "dim" : ""}">${x.q[k] ? lapT(x.q[k]).slice(2) : "–"}</span>`).join("")}<span class="mono r">${i ? "+" + (lt(x) - p1).toFixed(3) : "POLE"}</span></div>`).join("")}</div>`,
      "Lap times in each part (minutes dropped); lines mark the Q3 and Q2 cut. Gap to pole uses each driver's last part.");
    const byTeam = {}; Q.quali.forEach((x) => { const tm = driver[x.id] ? driver[x.id].team : x.id; (byTeam[tm] = byTeam[tm] || []).push(x); });
    const duels = Object.values(byTeam).filter((v) => v.length === 2).map(([x, y]) => { const k = Math.min(x.q.filter(Boolean).length, y.q.filter(Boolean).length) - 1;
      return { x, y, gap: x.q[k] && y.q[k] ? y.q[k] - x.q[k] : null, k }; }).filter((d) => d.gap != null).sort((p, q) => q.gap - p.gap);
    if (duels.length) html += block(id + "-tm", "Same car", "Team-mate gaps", `<div class="wk-table reveal">${duels.map((d) => `<div class="wk-tr wk-duel" style="--tc:${tcol(M, d.x.id)}"><b>${esc(nm(M, d.x.id))}</b><span class="wk-pbar"><i style="width:${Math.min(100, 8 + d.gap * 150)}%"></i></span><span class="mono r">${d.gap.toFixed(3)}</span><span class="dim r">${esc(nm(M, d.y.id))}</span><span class="mono dim r">Q${d.k + 1}</span></div>`).join("")}</div>`,
      "Faster driver, gap, slower driver, compared in the last part both reached.");
    return html;
  }

  // ---------- race (or sprint) ----------
  function raceBlock(R, Q, M) {
    if (!R || !R.race) return "";
    const id = R.slug === "sprint" ? "wk-sprint" : "wk-race", grid = Q && Q.quali ? Object.fromEntries(Q.quali.map((x) => [x.id, x.pos])) : {};
    const cols = "grid-template-columns:22px minmax(0,1fr) 34px 76px 34px";
    let html = block(id, R.slug === "sprint" ? "Sprint" : "Race · classification", "Results", `<div class="wk-table reveal"><div class="wk-th n1" style="${cols}"><span>#</span><span>Driver</span><span>Grid</span><span>Gap</span><span>Pts</span></div>
      ${R.race.map((x) => { const g = grid[x.id], d = g && x.pos ? g - x.pos : null;
        return `<div class="wk-tr" style="${cols};--tc:${tcol(M, x.id)}"><span class="mono dim">${x.pos || "–"}</span><b>${esc(nm(M, x.id))}</b><span class="mono r ${d > 0 ? "up" : d < 0 ? "down" : "dim"}">${g ? (d ? (d > 0 ? "▲" : "▼") + Math.abs(d) : "=") : ""}</span>
        <span class="mono r">${x.dnf ? "DNF" : x.dns ? "DNS" : x.pos === 1 ? "WIN" : x.gap != null && !isNaN(+x.gap) ? "+" + (+x.gap).toFixed(3) : esc(String(x.gap || ""))}</span><span class="mono r">${x.pts || ""}</span></div>`; }).join("")}</div>`,
      Q ? "Grid column: places gained or lost from the qualifying position." : "");
    const L = R.raceLaps || 1;
    html += block(id + "-strat", "Every stint", "Strategy", `<div class="wk-strat reveal">${R.race.map((x) => `<div><b>${esc(nm(M, x.id))}</b><span class="wk-bar">${R.stints.filter((s) => s.id === x.id).map((s) => `<i style="left:${(s.a - 1) / L * 100}%;width:${(s.b - s.a + 1) / L * 100}%;--ty:${TY[s.c] || "#888"}"></i>`).join("")}</span><span class="mono dim r">${Math.max(0, R.stints.filter((s) => s.id === x.id).length - 1)}</span></div>`).join("")}</div>`,
      `${L} laps; colour = compound (red soft, yellow medium, white hard); number = stops.`);
    if (R.pits.length) html += block(id + "-pits", "Pit lane time", "Fastest stops", `<div class="wk-table reveal">${R.pits.slice(0, 6).map((p, i) => `<div class="wk-tr wk-il-row" style="--tc:${tcol(M, p.id)}"><span class="mono dim">${i + 1}</span><b>${esc(nm(M, p.id))}</b><span class="mono r">${p.t.toFixed(1)}s</span><span class="mono dim r">lap ${p.lap}</span><span></span></div>`).join("")}</div>`);
    const fl = R.rows[0];
    if (fl) html += `<div class="wk-tiles reveal" style="margin-top:12px">${tile("Fastest lap", lapT(fl.best), esc(nm(M, fl.id)), "", tcol(M, fl.id))}${tile("Top speed", Math.max(...R.rows.map((r) => r.top || 0)), "km/h", "")}${tile("Safety cars", R.flags.filter((f) => /SAFETY/.test(f.msg)).length, "incl. VSC", "")}${tile("Red flags", R.flags.filter((f) => /^RED/.test(f.msg)).length, "", "")}</div>`;
    return html;
  }

  // ---------- view + mount ----------
  function parse(parts) { let meeting = null, slug = null; parts.slice(1).forEach((p) => { if (/^m\d+$/.test(p)) meeting = +p.slice(1); else if (SHORT[p]) slug = p; }); return { meeting, slug }; }
  function view(parts) {
    const { meeting, slug } = parse(parts), race = currentRace();
    if (slug) return `<a class="back" href="#/"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>Home</a>
      <div class="page-title reveal"><span class="kicker">${race.flag} ${esc(race.name)} · Round ${race.round}</span><h1>${esc(SHORT[slug])}</h1></div>
      <div id="wk-strip" class="wk-strip reveal" hidden></div><div id="wk-body" class="wk-body"><div class="wk-loading"><span class="dim">Loading ${esc(SHORT[slug])}…</span></div></div>`;
    return `<div class="page-title reveal"><span class="kicker">${meeting ? "Past weekend" : `Round ${race.round} · ${esc(race.place || "")}`} · OpenF1 timing</span><h1>${meeting ? "Race weekend" : race.flag + " " + esc(race.name)}</h1></div>
      <div id="wk-strip" class="wk-strip reveal"></div><div id="wk-body" class="wk-body"><div class="wk-loading"><span class="dim">Loading the weekend…</span></div></div>`;
  }
  function strip(sessions, loaded) {
    const now = Date.now();
    return sessions.map((s) => {
      const st = Date.parse(s.start), en = Date.parse(s.end), live = st <= now && now < en, done = now >= en, has = loaded[s.slug];
      const state = live ? "live" : done ? (has ? "done" : "wait") : "next";
      const when = live ? "LIVE" : done ? (has ? "✓ data" : "soon") : new Date(st).toLocaleString(undefined, { weekday: "short", hour: "2-digit", minute: "2-digit" });
      const target = { fp1: "wk-practice", fp2: "wk-practice", fp3: "wk-practice", sq: "wk-sq", sprint: "wk-sprint", q: "wk-q", race: "wk-race" }[s.slug];
      return `<button type="button" class="wk-chip ${state}" data-jump="${target}"><b>${esc(SH(s.slug) === "Q" ? "QUALI" : SH(s.slug))}</b><span class="mono">${esc(when)}</span></button>`;
    }).join("");
  }

  async function mount(app, parts) {
    const { meeting, slug } = parse(parts), race = currentRace();
    const body = app.querySelector("#wk-body"), stripEl = app.querySelector("#wk-strip");
    if (!body) return;
    const token = (mountedFor = location.hash + Date.now());
    clearInterval(refresh);
    stripEl.addEventListener("click", (e) => { const b = e.target.closest("[data-jump]"); const t = b && document.getElementById(b.dataset.jump); if (t) scrollTo({ top: t.getBoundingClientRect().top + scrollY - 70, behavior: "smooth" }); });
    let sessions, offline = false;
    try { sessions = await sessionsFor(meeting, race); if (!sessions.length) throw new Error("none"); }
    catch (e) { sessions = calendarSessions(race); offline = true; }
    if (token !== mountedFor) return;
    const got = {}, loaded = {};
    if (offline) {
      const P = (window.PRACTICE || {})[race.round];
      (P ? P.sessions : []).forEach((x) => { const slug = SLUG[x.name]; loaded[slug] = true;
        got[slug] = { slug, type: "Practice", rows: x.best.map(([id, t, n]) => ({ id, best: t, laps: n, s: [null, null, null], top: 0, deleted: 0 })),
          runs: x.longRuns.map(([id, tyre, pace, n]) => ({ id, tyre, pace, n, deg: 0 })), teams: [], fieldTyres: {}, flags: Array.from({ length: x.redFlags || 0 }, () => ({ msg: "RED FLAG" })), weather: null, totalLaps: x.best.reduce((a, b) => a + b[2], 0), sBest: [null, null, null], names: x.names || {}, colours: {} }; });
    }
    const draw = () => {
      if (token !== mountedFor || !document.body.contains(body)) return;
      stripEl.innerHTML = strip(sessions, loaded);
      const list = sessions.map((s) => got[s.slug]).filter(Boolean), M = meta(list);
      const P = list.filter((a) => a.type === "Practice");
      const Q = got.q || null, SQ = got.sq || null, R = got.race || null, SP = got.sprint || null;
      const next = sessions.find((s) => Date.now() < Date.parse(s.end));
      const nextTile = next ? `<div class="wk-next reveal"><span class="kicker">${Date.now() >= Date.parse(next.start) ? "Running now" : "Next session"}</span><b>${esc(SHORT[next.slug])}</b>
        <span class="mono">${new Date(next.start).toLocaleString(undefined, { weekday: "short", hour: "2-digit", minute: "2-digit" })}</span><span class="mono dim">${Date.now() >= Date.parse(next.start) ? "data a few min after the flag" : "your time"}</span></div>` : "";
      const anyDone = list.length;
      const lockNote = locked || offline ? `<p class="wk-lock reveal">Live timing is locked while a session runs. Showing the data saved on this phone; it refreshes by itself after the flag.</p>` : "";
      if (slug) {
        const a = got[slug], s = sessions.find((x) => x.slug === slug);
        let inner;
        if (!a) inner = `<div class="panel wk-wait"><p>${s && Date.now() < Date.parse(s.start) ? `${esc(SHORT[slug])} starts ${new Date(s.start).toLocaleString(undefined, { weekday: "long", hour: "2-digit", minute: "2-digit" })} your time.` : "Timing data lands a few minutes after the flag. This page checks again every 2 minutes."}</p></div>`;
        else if (a.quali) inner = keyTiles([], a, null, M) + qualiBlock(a, M) + practiceBlock([a], M, { label: "Qualifying", noTimes: true });
        else if (a.race) inner = keyTiles([], null, a, M) + raceBlock(a, got[slug === "sprint" ? "sq" : "q"] || null, M) + practiceBlock([a], M, { label: SHORT[slug], timesTitle: "Fastest laps" });
        else inner = keyTiles([a], null, null, M) + practiceBlock([a], M, { label: SHORT[slug] });
        const wf = a && !a.race && (a.quali || (a.rows && a.rows.length > 1));
        body.innerHTML = lockNote + (wf ? block("wk-where", "Telemetry · best laps", `Where ${esc(nm(M, a.quali ? a.quali[0].id : a.rows[0].id))} and ${esc(nm(M, a.quali ? a.quali[1].id : a.rows[1].id))} are fastest`, `<div id="wk-where-body"></div>`) : "") + inner + `<a class="wk-more reveal" href="#/">← Back to the weekend</a>`;
        body.querySelectorAll(".reveal").forEach((e) => e.classList.add("in"));
        if (wf && s && s.key) whereFastest(body.querySelector("#wk-where-body"), s, a);
        return;
      }
      body.innerHTML = nextTile + lockNote + (anyDone ? keyTiles(P, Q || SQ, R || SP, M) + raceBlock(R, Q, M) + qualiBlock(Q, M) + raceBlock(SP, SQ, M) + qualiBlock(SQ, M) + practiceBlock(P, M)
        : `<div class="panel wk-wait"><p>${offline ? "Can't reach the timing data right now (it is locked during live sessions). Trying again every 2 minutes." : "Nothing has run yet. Each session's numbers appear here a few minutes after it ends."}</p></div>`)
        + (!meeting ? `<a class="wk-more reveal" href="#/race/${race.round}">Track history and past races →</a>` : "");
      body.querySelectorAll(".reveal").forEach((e) => e.classList.add("in"));
    };
    draw();
    if (offline) { refresh = setInterval(() => { if (document.body.contains(body) && token === mountedFor) mount(app, parts); else clearInterval(refresh); }, 120e3); return; }
    const fetchDone = async () => {
      let changed = false;
      for (const s of sessions) {
        if (Date.now() < Date.parse(s.end) || loaded[s.slug]) continue;
        try { const a = await loadSession(s); if (a) { got[s.slug] = a; loaded[s.slug] = true; changed = true; } } catch (e) { /* not published yet */ }
        if (token !== mountedFor) return;
        if (changed) draw();
      }
      draw();
    };
    await fetchDone();
    refresh = setInterval(() => { if (!document.body.contains(body) || token !== mountedFor) { clearInterval(refresh); return; } fetchDone(); }, 120e3);
  }
  function stop() { clearInterval(refresh); mountedFor = ""; }

  // ---------- home page: the latest finished session of the current weekend, live ----------
  const agoTxt = (t) => { const m = Math.round((Date.now() - t) / 60e3); return m < 60 ? `${m} min ago` : m < 48 * 60 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
  async function homeLast(el, notBefore) {
    if (!el) return;
    const race = currentRace();
    let sessions; try { sessions = await sessionsFor(null, race); } catch (e) { return; }
    const last = sessions.filter((x) => Date.now() > Date.parse(x.end)).pop();
    if (!last || Date.parse(last.end) <= (notBefore || 0)) return;
    let a; try { a = await loadSession(last); } catch (e) { return; }
    if (!a || !document.body.contains(el)) return;
    const M = { names: a.names, colours: a.colours };
    const teamName = (id) => (driver[id] && team[driver[id].team] ? team[driver[id].team].name : "");
    const row = (pos, id, val, sub, win) => `<li class="ls-row ${win ? "win" : ""}" style="--tc:${tcol(M, id)}"><span class="ls-pos num">${pos}</span>
      <span class="ls-who"><b>${esc(nm(M, id))}</b><small>${esc(teamName(id))}</small></span><span class="ls-val"><b class="num">${val}</b>${sub ? `<small>${sub}</small>` : ""}</span></li>`;
    let rows = "", facts = [];
    if (a.race) {
      rows = a.race.slice(0, 3).map((x, i) => row(i + 1, x.id, i ? (x.gap != null && !isNaN(+x.gap) ? "+" + (+x.gap).toFixed(3) + "s" : esc(String(x.gap || ""))) : "WIN", "", !i)).join("");
    } else if (a.quali) {
      const lt = (x) => x.q.filter(Boolean).slice(-1)[0], p = lt(a.quali[0]);
      rows = a.quali.slice(0, 3).map((x, i) => row(i + 1, x.id, i ? "+" + (lt(x) - p).toFixed(3) : lapT(p), i ? "" : "pole lap", !i)).join("");
    } else {
      const r = a.rows, t0 = r[0] ? r[0].best : 0;
      rows = r.slice(0, 3).map((x, i) => row(i + 1, x.id, i ? "+" + (x.best - t0).toFixed(3) : lapT(x.best), `${x.laps} laps`, !i)).join("");
      if (a.runs[0]) facts.push(`Best long run: ${esc(nm(M, a.runs[0].id))} ${lapT(a.runs[0].pace)}`);
    }
    const red = a.flags.filter((f) => /^RED/.test(f.msg)).length; if (red) facts.push(`${red} red flag${red > 1 ? "s" : ""}`);
    el.innerHTML = `<a class="latest" href="#/weekend">
      <span class="ls-head"><span class="ls-latest">Latest session · ${agoTxt(Date.parse(last.end))}</span>
        <span class="kicker"><b class="pill">${esc(SHORT[last.slug])}</b> · Round ${race.round} · ${new Date(last.start).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}</span>
        <h1>${race.flag} ${esc(last.place || race.place || "")}</h1><span class="ls-go" aria-hidden="true">→</span></span>
      <ol class="ls-rows">${rows}</ol>${facts.length ? `<p class="ls-note mono">${facts.join(" · ")}</p>` : ""}</a>`;
  }

  // ---------- home page: every session of the current weekend, one chip each, data inline (v88) ----------
  async function homeWeekend(el) {
    if (!el) return;
    const race = currentRace();
    let sessions; try { sessions = await sessionsFor(null, race); } catch (e) { return; }
    const done = sessions.filter((x) => Date.now() > Date.parse(x.end));
    if (!done.length || !document.body.contains(el)) return;
    const got = {};
    let pick = null, all = false;
    const teamName = (id) => (driver[id] && team[driver[id].team] ? team[driver[id].team].name : "");
    const row = (M, pos, id, val, sub, cls) => `<li class="ls-row ${cls || ""}" style="--tc:${tcol(M, id)}"><span class="ls-pos num">${pos}</span>
      <span class="ls-who"><b>${esc(nm(M, id))}</b><small>${esc(teamName(id))}</small></span><span class="ls-val"><b class="num">${val}</b>${sub ? `<small>${sub}</small>` : ""}</span></li>`;
    const mini = (k, v, who) => `<div class="hw-t"><span class="kicker">${k}</span><b class="num">${v}</b><span>${who || ""}</span></div>`;
    const panel = (s, a) => {
      if (!a) return `<p class="note hw-wait">${Date.now() < Date.parse(s.start) ? `Starts ${new Date(s.start).toLocaleString(undefined, { weekday: "short", hour: "2-digit", minute: "2-digit" })} your time.` : "Timing data lands a few minutes after the flag."}</p>`;
      // v90: just the top three of the chosen session
      const M = { names: a.names, colours: a.colours };
      let rows = "";
      if (a.race) {
        rows = a.race.slice(0, 3).map((x, i) => row(M, x.pos || "–", x.id, x.dnf ? "DNF" : !i ? "WIN" : x.gap != null && !isNaN(+x.gap) ? "+" + (+x.gap).toFixed(3) : esc(String(x.gap || "")), "", !i ? "win" : "")).join("");
      } else if (a.quali) {
        const lt = (x) => x.q.filter(Boolean).slice(-1)[0], p = lt(a.quali[0]);
        rows = a.quali.slice(0, 3).map((x, i) => row(M, x.pos, x.id, i ? "+" + (lt(x) - p).toFixed(3) : lapT(p), "", !i ? "win" : "")).join("");
      } else {
        const r = a.rows, t0 = r[0] ? r[0].best : 0;
        rows = r.slice(0, 3).map((x, i) => row(M, i + 1, x.id, i ? "+" + (x.best - t0).toFixed(3) : lapT(x.best), "", !i ? "win" : "")).join("");
      }
      return `<a class="hw-link" href="#/weekend/${s.slug}"><ol class="ls-rows">${rows}</ol><span class="hw-go">Full ${esc(SHORT[s.slug].toLowerCase() === "qualifying" ? "qualifying" : SHORT[s.slug])} analysis →</span></a>`;
    };
    const draw = () => {
      if (!document.body.contains(el)) return;
      const s = sessions.find((x) => x.slug === pick) || done[done.length - 1];
      const chips = sessions.map((x) => { const fin = Date.now() > Date.parse(x.end), live = !fin && Date.now() >= Date.parse(x.start);
        return `<button type="button" class="hw-chip ${x === s ? "on" : ""} ${fin ? "done" : live ? "live" : ""}" data-hw="${x.slug}"><b>${esc(SH(x.slug) === "Q" ? "QUALI" : SH(x.slug))}</b><span class="mono">${fin ? (got[x.slug] ? "✓" : "…") : live ? "LIVE" : new Date(x.start).toLocaleString(undefined, { weekday: "short", hour: "2-digit", minute: "2-digit" })}</span></button>`; }).join("");
      // up next: the next session anywhere on the calendar (this weekend, or the next one once the race is done)
      const now = Date.now(), nr = S.CALENDAR.find((c) => (c.sessions || []).some((x) => Date.parse(x.end) > now));
      const nx = nr ? nr.sessions.find((x) => Date.parse(x.end) > now) : null, live = nx && Date.parse(nx.start) <= now;
      const LONG = { "Practice 1": "First practice", "Practice 2": "Second practice", "Practice 3": "Final practice", "Sprint Qualifying": "Sprint qualifying", Sprint: "Sprint", Qualifying: "Qualifying", Race: "Race" };
      const upnext = nx ? `<a class="hw-next" href="#/race/${nr.round}"><span class="kicker">${live ? "On track now" : "Up next"}${nr.round !== race.round ? ` · ${nr.flag} ${esc(nr.name)}` : ""}</span>
          <b>${esc(LONG[nx.name] || nx.name)}</b><span class="mono hw-count" data-start="${esc(nx.start)}"></span>
          <span class="mono dim">${live ? "results below a few minutes after the flag" : new Date(nx.start).toLocaleString(undefined, { weekday: "short", hour: "2-digit", minute: "2-digit" }) + " your time"}</span></a>` : "";
      el.innerHTML = `<section class="latest hw">
        <span class="ls-head"><span class="ls-latest">${race.flag} ${esc(race.name)} · Round ${race.round}</span></span>
        ${upnext}
        <div class="hw-chips">${chips}</div>
        <span class="kicker hw-sel"><b class="pill">${esc(SHORT[s.slug])}</b> · ${new Date(s.start).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}</span>
        ${locked ? `<p class="wk-lock">Live timing is locked during sessions; showing data saved on this phone.</p>` : ""}${panel(s, got[s.slug])}
        <div class="hw-foot"><span class="mono dim">Lights out ${esc(localStart ? localStart(race) : "")} your time</span>
          <button class="cal" type="button" data-ics="${race.round}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/></svg>Add to calendar</button></div></section>`;
      tick();
    };
    const tick = () => {
      const c = el.querySelector(".hw-count"); if (!c) return;
      const ms = Date.parse(c.dataset.start) - Date.now();
      if (ms <= 0) { c.textContent = "Live now"; return; }
      const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5), m = Math.floor((ms % 36e5) / 6e4);
      c.textContent = `${d ? d + "d " : ""}${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m`;
    };
    const timer = setInterval(() => { if (!document.body.contains(el)) { clearInterval(timer); return; } tick(); }, 30e3);
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-hw]"); if (b) { pick = b.dataset.hw; all = false; draw(); return; }
      if (e.target.closest("[data-hw-all]")) { all = !all; draw(); }
    });
    // newest first so the default view fills quickly
    for (const s of [...done].reverse()) {
      try { const a = await loadSession(s); if (a) got[s.slug] = a; } catch (e) { /* not out yet */ }
      if (!document.body.contains(el)) return;
      draw();
    }
    drawPredict(document.getElementById("home-predict"), race, got);
  }
  /* ---------- v114: win predictor (Home, below the weekend card) ----------
     Inputs per finished session of the current weekend: best laps (one-lap pace), long runs (race pace), qualifying (grid).
     Score = seconds a lap behind the best car on race day: 0.6 × long-run gap + 0.4 × one-lap gap (a driver with no long run gets
     his one-lap gap + 0.25s), + 0.05s per grid slot once qualifying is done, + up to 0.15s for weak recent form (last 5 races).
     Chance = softmax(−score / 0.3s): practice is noisy, so a 0.3s edge is roughly 2.7× the odds. Only drivers on the race entry (S.DRIVERS) count; stand-ins in practice are skipped. */
  const PW = { fp1: 1, fp2: 2, fp3: 1.5 };
  function predictWin(race, got) {
    const prac = Object.entries(got).filter(([k, a]) => PW[k] && a && a.rows && a.rows.length);
    if (!prac.length) return null;
    const ids = S.DRIVERS.map((d) => d.id), acc = {}, add = (id, k, v, w) => { const o = (acc[id] = acc[id] || { one: [0, 0], run: [0, 0] }); o[k][0] += v * w; o[k][1] += w; };
    for (const [k, a] of prac) {
      const t0 = Math.min(...a.rows.filter((r) => ids.includes(r.id)).map((r) => r.best));
      a.rows.forEach((r) => { if (ids.includes(r.id)) add(r.id, "one", Math.min(2, r.best - t0), PW[k]); });
      const runs = (a.runs || []).filter((r) => ids.includes(r.id) && r.n >= 8);
      if (runs.length >= 3) { const r0 = Math.min(...runs.map((r) => r.pace)); runs.forEach((r) => add(r.id, "run", Math.min(3, r.pace - r0), PW[k])); }
    }
    const q = got.q && got.q.quali ? got.q.quali : null, grid = {};
    if (q) q.forEach((x) => { grid[x.id] = x.pos; });
    const last5 = S.RESULTS.slice(-5), form = {};
    last5.forEach((res) => (res.race || []).forEach((x) => { form[x.id] = (form[x.id] || 0) + (x.points || 0); }));
    const fmax = Math.max(1, ...Object.values(form));
    const rows = Object.entries(acc).filter(([, o]) => o.one[1]).map(([id, o]) => {
      const one = o.one[0] / o.one[1], run = o.run[1] ? o.run[0] / o.run[1] : null;
      let sc = 0.6 * (run != null ? run : one + 0.25) + 0.4 * one + 0.15 * (1 - (form[id] || 0) / fmax);
      if (q) sc += 0.05 * ((grid[id] || 20) - 1);
      return { id, one, run, sc, form: form[id] || 0, grid: grid[id] };
    });
    const best = Math.min(...rows.map((r) => r.sc)), ex = rows.map((r) => Math.exp(-(r.sc - best) / 0.3)), tot = ex.reduce((x, y) => x + y, 0);
    rows.forEach((r, i) => { r.p = ex[i] / tot; });
    rows.sort((a, b) => b.p - a.p);
    const rank = (k) => { const o = rows.filter((r) => r[k] != null).sort((a, b) => a[k] - b[k]); return (id) => o.findIndex((r) => r.id === id) + 1; };
    return { rows, oneRank: rank("one"), runRank: rank("run"), stage: q ? "after qualifying" : got.fp3 ? "after FP3" : got.fp2 ? "after FP2" : "after FP1", sessions: prac.map(([k]) => k).sort().map(SH), q: !!q };
  }
  function drawPredict(el, race, got) {
    if (!el || !document.body.contains(el)) return;
    const P = predictWin(race, got);
    if (!P) { el.innerHTML = ""; return; }
    const pct = (p) => (p >= 0.995 ? ">99" : p < 0.01 ? "<1" : Math.round(p * 100)) + "%";
    const top = P.rows[0], o = (n) => n + (n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th");
    const why = [P.runRank(top.id) ? `${o(P.runRank(top.id))} on race pace` : "no long run yet", `${o(P.oneRank(top.id))} on one lap`, P.q && top.grid ? `starts P${top.grid}` : "", top.form ? `${top.form} pts in the last 5 races` : ""].filter(Boolean).join(" · ");
    const five = P.rows.slice(0, 5), rest = P.rows.slice(5).reduce((x, r) => x + r.p, 0), mx = five[0].p;
    const res = got.race && got.race.race && got.race.race[0] ? got.race.race[0].id : null;
    el.innerHTML = `<section class="wp" style="--tc:${tcol(null, top.id)}">
      <span class="kicker">Win predictor · ${esc(race.name)} · ${esc(P.stage)}</span>
      <div class="wp-top">${face(top.id, 72)}<div><span class="wp-l">Most likely winner</span><b>${esc(nm(null, top.id))}</b><span class="wp-why">${esc(why)}</span></div><em class="num">${pct(top.p)}</em></div>
      <ol class="wp-list">${five.map((r, i) => `<li style="--tc:${tcol(null, r.id)}"><span class="num">${i + 1}</span>${face(r.id, 30)}<b>${esc(nm(null, r.id))}</b>
        <span class="wp-bar"><i style="width:${Math.max(3, (r.p / mx) * 100)}%"></i></span><em class="num">${pct(r.p)}</em></li>`).join("")}
        ${rest >= 0.005 ? `<li class="wp-rest"><span></span><b>Everyone else</b><em class="num">${pct(rest)}</em></li>` : ""}</ol>
      ${res ? `<p class="wp-res">Result: <b>${esc(nm(got.race, res))}</b> won${res === top.id ? " — the predictor called it ✓" : ""}.</p>` : ""}
      <details class="wp-how"><summary>How it works</summary><p>Built from ${esc(P.sessions.join(", "))}${P.q ? " and qualifying" : ""}. Each driver gets a race-day score: 60% long-run pace (laps on the same tyres, traffic and pit laps removed) and 40% one-lap pace${P.q ? ", plus a penalty for each grid place" : ""}, with a small nudge for recent form. FP2 counts double: it runs at race time. Practice fuel loads and engine modes are unknown, so treat it as a guide, not a promise. It updates after every session.</p></details>
    </section>`;
  }
  // offline / first paint: practice.js (built by tools/build_practice.py) until the live sessions load
  function homePredict(el) {
    const race = currentRace(), P = (window.PRACTICE || {})[race.round];
    if (!el || !P || !P.sessions) return;
    const got = {};
    P.sessions.forEach((s) => { const k = SLUG[s.name]; if (!k) return;
      got[k] = { rows: s.best.map(([id, best]) => ({ id, best })), runs: (s.longRuns || []).map(([id, tyre, pace, n]) => ({ id, tyre, pace, n })) }; });
    drawPredict(el, race, got);
  }
  /* ---------- v115: where on the track P1 and P2 are fastest (session pages: practice and qualifying) ----------
     Each driver's best lap (deleted laps excluded): car_data speed integrated to distance and normalised to one lap, so both laps
     line up by fraction of the lap; location (x, y) of P1's lap draws the map. 24 equal mini-sectors, each coloured by the faster driver. */
  async function bestLapOf(s, n, target) {
    const laps = await get("laps", { session_key: s.key, driver_number: n });
    const ok = laps.filter((l) => l.lap_duration && l.date_start);
    return ok.find((l) => Math.abs(l.lap_duration - target) < 0.003) || ok.sort((a, b) => a.lap_duration - b.lap_duration)[0] || null;
  }
  async function traceOf(s, n, lap) {
    const t0 = Date.parse(lap.date_start), t1 = t0 + lap.lap_duration * 1000 + 300, iso = (t) => new Date(t).toISOString();
    const cd = await get("car_data", { session_key: s.key, driver_number: n, "date>": iso(t0 - 300), "date<": iso(t1) });
    const loc = await get("location", { session_key: s.key, driver_number: n, "date>": iso(t0 - 300), "date<": iso(t1) });
    const v = cd.map((c) => [(Date.parse(c.date) - t0) / 1000, c.speed]).filter(([t]) => t >= -0.3 && t <= lap.lap_duration + 0.3).sort((p, q) => p[0] - q[0]);
    const xy = loc.filter((p) => p.x || p.y).map((p) => [(Date.parse(p.date) - t0) / 1000, p.x, p.y]).filter(([t]) => t >= -0.3 && t <= lap.lap_duration + 0.3).sort((p, q) => p[0] - q[0]);
    if (v.length < 40 || xy.length < 40) throw new Error(`thin data ${n}: ${v.length} speed, ${xy.length} position samples`);
    return { v, xy, lap };
  }
  const interp = (xs, ys, x) => { let i = 1; while (i < xs.length - 1 && xs[i] < x) i++; const a = xs[i - 1], b = xs[i]; return b === a ? ys[i] : ys[i - 1] + (ys[i] - ys[i - 1]) * (x - a) / (b - a); };
  async function whereFastest(el, s, a) {
    if (!el) return;
    const order = a.quali ? a.quali.slice(0, 2).map((x) => ({ id: x.id, t: x.q.filter(Boolean).slice(-1)[0] })) : a.rows.slice(0, 2).map((x) => ({ id: x.id, t: x.best }));
    if (order.length < 2) return;
    const num = Object.fromEntries(a.rows.map((r) => [r.id, r.n]));
    const ck = `where4.${s.key}.${order[0].id}.${order[1].id}`;
    let W = memo[ck] || store.get(ck);
    if (!W) {
      el.innerHTML = `<p class="note">Loading both laps' telemetry…</p>`;
      try {
        const laps = await Promise.all(order.map((o) => bestLapOf(s, num[o.id], o.t)));
        if (laps.some((l) => !l)) throw new Error("no lap");
        const tr = [await traceOf(s, num[order[0].id], laps[0]), await traceOf(s, num[order[1].id], laps[1])];
        // distance from the speed trace, re-anchored at the two official sector boundaries and the line, so drift can't build up
        const prof = (x) => { const L = x.lap, T = L.lap_duration, s1 = L.duration_sector_1 || T / 3, s2 = s1 + (L.duration_sector_2 || T / 3);
          const ts = Array.from({ length: 401 }, (_, i) => (i * T) / 400), ds = [0];
          for (let i = 1; i < ts.length; i++) { const va = interp(x.v.map((p) => p[0]), x.v.map((p) => p[1]), ts[i - 1]), vb = interp(x.v.map((p) => p[0]), x.v.map((p) => p[1]), ts[i]); ds.push(ds[i - 1] + (ts[i] - ts[i - 1]) * (va + vb) / 7.2); }
          const dAt = (t) => interp(ts, ds, t); return { ts, ds, anch: [[0, 0], [s1, dAt(s1)], [s2, dAt(s2)], [T, dAt(T)]] }; };
        const pr = tr.map(prof), fr = pr[0].anch.map((p) => p[1] / pr[0].anch[3][1]);
        const fr_t = pr.map((p) => p.ts.map((t, i) => { const k = t <= p.anch[1][0] ? 1 : t <= p.anch[2][0] ? 2 : 3, [t0, d0] = p.anch[k - 1], [, d1] = p.anch[k];
          return fr[k - 1] + (fr[k] - fr[k - 1]) * (p.ds[i] - d0) / ((d1 - d0) || 1); }));
        const tAt = (i, f) => interp(fr_t[i], pr[i].ts, f), fAt = (i, t) => interp(pr[i].ts, fr_t[i], Math.max(0, Math.min(tr[i].lap.lap_duration, t)));
        const N = 24, F = Array.from({ length: 101 }, (_, i) => i / 100);
        const segs = Array.from({ length: N }, (_, k) => [0, 1].map((i) => tAt(i, (k + 1) / N) - tAt(i, k / N)));
        const spd = (i) => { const pts = tr[i].v.map(([t, sp]) => [fAt(i, t), sp]); return F.map((f) => Math.round(interp(pts.map((p) => p[0]), pts.map((p) => p[1]), f))); };
        const g = F.map((f) => tAt(1, f) - tAt(0, f));
        W = { ids: order.map((o) => o.id), segs, xy: tr[0].xy.map(([t, x, y]) => [fAt(0, t), x, y]), speed: [spd(0), spd(1)],
          gap: g.map((_, i) => { const win = g.slice(Math.max(0, i - 1), i + 2); return +(win.reduce((x, y) => x + y, 0) / win.length).toFixed(3); }),
          sectors: laps.map((l) => [l.duration_sector_1, l.duration_sector_2, l.duration_sector_3]), trap: laps.map((l) => l.st_speed || null), times: laps.map((l) => l.lap_duration) };
        memo[ck] = W; store.set(ck, W);
      } catch (e) { console.warn("where-fastest:", e && e.message); el.innerHTML = `<p class="note">The lap telemetry isn't available right now (OpenF1 locks it during live sessions). Try again after the flag.</p>`; return; }
    }
    if (!document.body.contains(el)) return;
    const [A, B] = W.ids, cA = tcol(a, A), cB0 = tcol(a, B), cB = cB0.toLowerCase() === cA.toLowerCase() ? "#F2F2F2" : cB0;
    const winA = W.segs.map(([x, y]) => x <= y), nA = winA.filter(Boolean).length;
    // map: P1's lap outline, each mini-sector in the faster driver's colour
    const P = W.xy; let map = "";
    if (P.length > 30) {
      const xs = P.map((p) => p[1]), ys = P.map((p) => p[2]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const sc = Math.min(300 / (x1 - x0 || 1), 190 / (y1 - y0 || 1)), ox = (320 - (x1 - x0) * sc) / 2, oy = (210 - (y1 - y0) * sc) / 2;
      const X = (x) => (ox + (x - x0) * sc).toFixed(1), Y = (y) => (210 - oy - (y - y0) * sc).toFixed(1);
      const paths = Array.from({ length: 24 }, (_, k) => { const seg = P.filter((p) => p[0] >= k / 24 - 0.005 && p[0] <= (k + 1) / 24 + 0.005);
        return seg.length > 1 ? `<polyline points="${seg.map((p) => X(p[1]) + "," + Y(p[2])).join(" ")}" stroke="${winA[k] ? cA : cB}" />` : ""; }).join("");
      const st = P[0];
      map = `<svg viewBox="0 0 320 210" class="wf-map"><polyline points="${P.map((p) => X(p[1]) + "," + Y(p[2])).join(" ")}" class="wf-base"/>${paths}<circle cx="${X(st[1])}" cy="${Y(st[2])}" r="4" fill="#fff"/><text x="${+X(st[1]) + 7}" y="${+Y(st[2]) - 6}" class="wf-ax">START</text></svg>`;
    }
    const secs = [0, 1, 2].map((i) => { const x = W.sectors[0][i], y = W.sectors[1][i]; if (!x || !y) return "";
      const w = x <= y ? A : B, d = Math.abs(x - y);
      return `<div class="wf-sec" style="--tc:${w === A ? cA : cB}"><span class="kicker">Sector ${i + 1}</span><b>${esc(nm(a, w))}</b><span class="num">−${d.toFixed(3)}s</span></div>`; }).join("");
    // speed trace + running gap, by distance round the lap
    const sx = (i) => (28 + i * 2.88).toFixed(1), vmax = Math.max(...W.speed.flat()), vmin = Math.min(...W.speed.flat());
    const sy = (v) => (8 + (1 - (v - vmin) / (vmax - vmin || 1)) * 112).toFixed(1);
    const line = (arr, col) => `<polyline points="${arr.map((v, i) => sx(i) + "," + sy(v)).join(" ")}" stroke="${col}" />`;
    const gmax = Math.max(0.05, ...W.gap.map(Math.abs)), gy = (g) => (170 - (g / gmax) * 34).toFixed(1);
    const trace = `<svg viewBox="0 0 320 214" class="wf-tr">
      <text x="2" y="${sy(vmax)}" class="wf-ax">${vmax}</text><text x="2" y="${sy(vmin) - 2}" class="wf-ax">${vmin}</text>
      ${line(W.speed[1], cB)}${line(W.speed[0], cA)}
      <line x1="28" x2="316" y1="170" y2="170" class="wf-zero"/><text x="2" y="150" class="wf-ax">${esc(A)}</text><text x="2" y="196" class="wf-ax">${esc(B)}</text>
      <polyline points="${W.gap.map((g, i) => sx(i) + "," + gy(g)).join(" ")}" stroke="#fff" class="wf-gap"/>
      <text x="28" y="212" class="wf-ax">START</text><text x="316" y="212" text-anchor="end" class="wf-ax">FINISH</text></svg>`;
    const big = (who) => { let bi = -1, bv = 0; for (let k = 0; k < 12; k++) { const g0 = W.gap[Math.round(k * 100 / 12)], g1 = W.gap[Math.round((k + 1) * 100 / 12)], d = who === A ? g1 - g0 : g0 - g1; if (d > bv) { bv = d; bi = k; } }
      return bi < 0 ? "" : `${Math.round(bi * 100 / 12)}–${Math.round((bi + 1) * 100 / 12)}% round the lap (+${bv.toFixed(3)}s)`; };
    el.innerHTML = `<div class="wf-legend"><span style="--tc:${cA}">${esc(nm(a, A))} · P1</span><span style="--tc:${cB}">${esc(nm(a, B))} · P2</span></div>
      <div class="wf-card">${map}<p class="wf-sum"><b class="num">${nA}</b> of 24 mini-sectors to ${esc(nm(a, A))}, <b class="num">${24 - nA}</b> to ${esc(nm(a, B))}.</p></div>
      <div class="wf-secs">${secs}</div>
      <div class="wf-card"><span class="kicker">Speed round the lap · km/h</span>${trace}
        <p class="note">Top: speed (${esc(nm(a, A))} in colour, ${esc(nm(a, B))} behind). Bottom: the running gap: above the line ${esc(nm(a, A))} is ahead.
        Biggest gain for ${esc(nm(a, A))}: ${esc(big(A))}. For ${esc(nm(a, B))}: ${esc(big(B) || "none")}.${W.trap[0] && W.trap[1] ? ` Speed trap: ${W.trap[0]} vs ${W.trap[1]} km/h.` : ""}</p></div>`;
  }
  // v98: one session of any round, for the Season tab's results list
  async function sessionData(round, slug) {
    const race = raceByRound[round]; if (!race) return null;
    const s = (await sessionsFor(null, race)).find((x) => x.slug === slug);
    return s ? loadSession(s) : null;
  }
  return { view, mount, stop, homeLast, homeWeekend, homePredict, sessionData };
};
