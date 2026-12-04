// Hand-written "burning" stories for the home page row. The row is sorted newest first across ALL stories
// (these, plus the automatic latest-session, standings, next-race and news stories built in app.js).
// Each: id (change it to make the story show as unseen again), date ("YYYY-MM-DD" or a full ISO time, used for the order),
// label (headline under the circle, 2 lines max, ~26 characters), color (ring/slide accent),
// cover: {helmet: "ANT", hook: "−36"}, {chart: "gap", race: 21, text: "<1s"}, {text: "FIA", hook: "2027", bg: "#..."}, {img},
// round: N (a preview of that round: replaces the automatic "next race" story),
// news: ["id-prefix", …] (news items this story already covers: they get no story of their own),
// slides: [{kicker, title, text, stat, statLabel, helmet, small, img, rows: [[n, "ID", "value"]], countdown: ISO,
//           chart: {type: "gap", race, mark, caption}, link, linkText}].
// Top-story themes: the next Grand Prix, driver contracts, rule announcements, midweek fallout from the last race.
window.STORIES = [
  {
    id: "abu-dhabi-fp2-2026", date: "2026-12-04T15:30:00Z", label: "FP2: Norris beats Max", cover: { helmet: "NOR", hook: "P1" }, color: "#FF8A1F",
    slides: [
      { kicker: "Abu Dhabi GP · second practice", title: "Norris fastest at dusk", helmet: "NOR", stat: "1:25.178", statLabel: "on softs: 0.141s clear of Verstappen", text: "FP2 runs at the same time of day as qualifying and the race, so it is the best guide of the weekend so far." },
      { kicker: "FP2 · best laps", title: "Then a big gap", rows: [[1, "NOR", "1:25.178"], [2, "VER", "+0.141"], [3, "RUS", "+0.592"], [4, "LEC", "+0.676"], [5, "ANT", "+0.812"], [6, "HAD", "+0.836"]], text: "Russell, back in his car after missing FP1, was nearly half a second behind the top two." },
      { kicker: "Race pace · long runs on softs", title: "Verstappen strongest over a stint", rows: [[1, "VER", "1:29.444"], [2, "NOR", "1:29.761"], [3, "RUS", "1:30.030"]], text: "Typical lap over runs of 11–15 laps. Verstappen was about 0.3s a lap quicker than Norris. Piastri did 1:29.960 on the harder tyre. Fuel loads are unknown, so treat it as a guide." },
      { kicker: "Stewards", title: "Two impeding cases", text: "Gasly and Hülkenberg at Turn 4, and Stroll and Piastri at Turn 2, are investigated after the session. 92 laps were deleted for track limits. Lindblad did only seven laps." },
      { kicker: "Next · Saturday", title: "FP3, then qualifying", text: "Track temperature was 29–32°C, cooler than FP1. FP3 is at 10:30 GMT and qualifying at 14:00 GMT. Timing data from OpenF1.", link: "#/season/results/23/fp2", linkText: "Full FP2 timesheet" },
    ],
  },
  {
    id: "abu-dhabi-fp1-2026", date: "2026-12-04T11:30:00Z", label: "FP1: Verstappen on top", cover: { helmet: "VER", hook: "P1" }, color: "#3B6FD8",
    slides: [
      { kicker: "Abu Dhabi GP · first practice", title: "Verstappen fastest, on mediums", helmet: "VER", stat: "1:26.381", statLabel: "his best lap: 0.254s clear of Leclerc", text: "Most of the top eight set their best times on softs. Verstappen did it on the harder medium tyre." },
      { kicker: "FP1 · best laps", title: "Ferrari second and third", rows: [[1, "VER", "1:26.381"], [2, "LEC", "+0.254"], [3, "HAM", "+0.292"], [4, "PIA", "+0.326"], [5, "IWA", "+0.342", "Iwasa", "#3B6FD8"], [6, "ANT", "+0.346"]] },
      { kicker: "The stand-ins", title: "Iwasa fifth in Hadjar's car", text: "Ayumu Iwasa, also on mediums, was fifth. Frederik Vesti was seventh in Russell's Mercedes. Aston Martin ran Stoffel Vandoorne and Jak Crawford, 20th and 21st." },
      { kicker: "Track limits", title: "43 laps deleted", stat: "29", statLabel: "of them at Turn 1", text: "Norris lost a 1:26.494, which would have been second, for running wide at Turn 16. He finished eighth. Bottas did only seven laps." },
      { kicker: "Next · FP2, today 13:00 GMT", title: "The session that counts", text: "Track temperature was 36–39°C in FP1. FP2 runs at the same time of day as qualifying and the race, so it is the better guide. Timing data from OpenF1.", link: "#/season/results/23/fp1", linkText: "Full FP1 timesheet" },
    ],
  },
  {
    id: "abu-dhabi-preview-2026", date: "2026-12-02T10:00:00Z", round: 23, news: ["abu-dhabi-finale-title-settled"], label: "Abu Dhabi: the last fights", cover: { text: "🇦🇪", hook: "FINAL" }, color: "#C8102E",
    slides: [
      { kicker: "Season finale · Yas Marina · 4–6 Dec", title: "One race left", countdown: "2026-12-06T13:00:00Z", text: "Antonelli is already champion. But three fights are still open on Sunday." },
      { kicker: "Fight 1 · third in the drivers' standings", title: "Russell, Hamilton, Norris", rows: [[3, "RUS", "282"], [4, "HAM", "275"], [5, "NOR", "274"]], text: "Eight points cover three drivers. If Russell finishes second he keeps third, whoever wins." },
      { kicker: "Fight 2 · third in the constructors'", title: "McLaren and Red Bull: level", rows: [[3, "MCL", "456", "McLaren", "#FF8A1F"], [3, "RBR", "456", "Red Bull", "#3B6FD8"]], text: "Exactly the same points with one race to go. Whoever scores more on Sunday takes third. Mercedes (709) and Ferrari (531) are first and second." },
      { kicker: "Fight 3 · records", title: "Antonelli wants win 11", helmet: "ANT", stat: "10", statLabel: "wins so far in 2026", text: "No one else has more than four (Verstappen). His last one was Qatar, by 31 seconds." },
      { kicker: "The track", title: "Max's best track", helmet: "VER", stat: "5/6", statLabel: "Abu Dhabi wins for Verstappen in the last six years", text: "Pirelli brings its three softest tyres: C3, C4 and C5." },
    ],
  },
  {
    id: "abu-dhabi-friday-swaps", date: "2026-12-02T16:00:00Z", news: ["verstappen-skips-the-abu-dhabi", "russell-sits-out-abu-dhabi"], label: "Who's out on Friday", cover: { text: "FP1", hook: "SWAPS", bg: "#27E0C2" }, color: "#27E0C2",
    slides: [
      { kicker: "Abu Dhabi · first practice, Fri 4 Dec", title: "Vesti in for Russell", helmet: "RUS", text: "Every team must run a rookie in practice. Mercedes picked Russell's car: Frederik Vesti drives it in FP1, his fourth outing of the year." },
      { kicker: "Red Bull", title: "Iwasa in for Hadjar", helmet: "HAD", text: "Ayumu Iwasa takes Hadjar's car in FP1. Hadjar moves to Pirelli's tyre-testing duties after the race." },
      { kicker: "The test · Tue 8 Dec", title: "Verstappen skips it", helmet: "VER", text: "The one-day test at Yas Marina is for young drivers and 2027 tyres. Red Bull gives its running to Iwasa and Hadjar instead." },
      { kicker: "Cadillac", title: "No test for Herta", text: "Cadillac picked Felipe Drugovich for the young-driver run and Zhou Guanyu for the tyre car, leaving Colton Herta out." },
    ],
  },
  {
    id: "ferrari-pact-qatar", date: "2026-11-30T18:00:00Z", news: ["leclerc-hints-hamilton-broke"], label: "Ferrari's secret pact row", cover: { helmet: "LEC", hook: "0.483" }, color: "#E8102E",
    slides: [
      { kicker: "Qatar GP · lap 1", title: "Hamilton passes Leclerc", helmet: "HAM", text: "Before the race the Ferrari drivers had agreed rules for racing each other. Hamilton went past Leclerc on the first lap." },
      { kicker: "The radio", title: "Was the deal still on?", helmet: "LEC", text: "Leclerc asked the team on the radio. He later hinted Hamilton had broken the deal. Hamilton said his move was fair and there was no problem between them." },
      { kicker: "Two laps to go", title: "Hold position", rows: [[6, "HAM", "+57.518"], [7, "LEC", "+58.001"]], text: "Ferrari told both to hold position. Hamilton kept sixth by 0.483s. Leclerc said he weaved behind him at the end because he was “bored”." },
      { kicker: "The boss", title: "Vasseur snaps", stat: "P2", statLabel: "constructors' place Ferrari sealed in Qatar", text: "Team principal Fred Vasseur grew tired of questions about the pact: “You are only focused on this.” He admitted he had been tough on both drivers." },
    ],
  },
  {
    id: "qatar-debris-russell-v2", date: "2026-11-30T12:00:00Z", news: ["antonelli-wins-in-qatar-as-debris", "wolff-you-d-need-a-chainsaw"], label: "How debris cost Russell", cover: { helmet: "RUS", hook: "+31s" }, color: "#27E0C2",
    slides: [
      { kicker: "Qatar GP · result", title: "A Mercedes 1-2, but not the one planned", rows: [[1, "ANT", "Winner"], [2, "RUS", "+31.476"], [3, "PIA", "+33.017"]], text: "Russell started on pole and led for more than half the race." },
      { kicker: "What went wrong", title: "Damage you'd need a chainsaw for", helmet: "RUS", stat: "0.75s", statLabel: "a lap lost to the damage, Wolff says", text: "Debris picked up early in the race got stuck under his car. Toto Wolff called the damage massive. Russell's second stop on lap 34 also ran long, and Antonelli pitted a lap later and came out in front." },
      { kicker: "Russell's view", title: "Russell was furious", helmet: "RUS", text: "He called it unacceptable, asked why there was no virtual safety car to clear the debris, said he did not want to be handed the win, and called his 2026 season “atrocious”." },
      { kicker: "The radio", title: "Antonelli offered it back", helmet: "ANT", text: "Near the end Antonelli offered to let Russell through. Mercedes said no: they were happy with the order, as Russell was too far behind." },
      { kicker: "But the pace was real", title: "A second a lap faster", helmet: "ANT", stat: "1:25.407", statLabel: "fastest lap, 0.7s quicker than anyone else", text: "In the final stint Antonelli lapped about 0.9s faster than Norris, Piastri and Verstappen. The time came in the fast corners, not on the straights.", link: "#/season/r/22", linkText: "Qatar in the Season tab" },
    ],
  },
  {
    id: "lambiase-misses-qatar", date: "2026-11-27T12:00:00Z", label: "Max without Lambiase", cover: { helmet: "VER", hook: "HART" }, color: "#3B6FD8",
    news: ["lambiase-misses-qatar"],
    slides: [
      { kicker: "Red Bull · Qatar weekend", title: "Lambiase is not in Qatar", helmet: "VER", text: "Verstappen's long-time race engineer Gianpiero Lambiase is missing the weekend for personal reasons. Tom Hart is on the radio instead." },
      { kicker: "Not a stranger", title: "Hart already won with him", text: "Hart engineered Verstappen in Austin, São Paulo and Las Vegas, and Vegas was his first win as a race engineer. He is set to take the job full time next season." },
      { kicker: "What's next", title: "Back for Abu Dhabi?", text: "Red Bull expects Lambiase back for the finale if his circumstances allow. He is expected to go on gardening leave during 2027." },
    ],
  },
  {
    id: "engine-freeze-2028", date: "2026-11-27T10:00:00Z", label: "Engines frozen from 2028", cover: { text: "V8", hook: "2030", bg: "#1F3C88" }, color: "#4FA3FF",
    news: ["fia-freezes-current-f1-engines"],
    slides: [
      { kicker: "Rules · FIA · 27 Nov", title: "Today's engines get frozen", stat: "R13", statLabel: "of 2028: performance work on the current V6 hybrids stops there", text: "Manufacturers can still fix reliability after the freeze, but not add power." },
      { kicker: "Holding the V8 back", title: "No early V8 testing", text: "No single-cylinder V8 on a dyno before 1 October 2027, and no full V8 before 1 July 2028. New entrants such as General Motors are exempt." },
      { kicker: "Why", title: "Cost, and a level start", text: "The FIA wants to stop manufacturers spending on two engines at once or jumping to the V8 early. Still open: changes to ADUO, the catch-up help for weaker engines. “We are a bit late on the ADUO side,” said Nikolas Tombazis." },
    ],
  },
  {
    id: "bearman-haas-2027", date: "2026-11-26T14:00:00Z", news: ["haas-confirm-bearman"], label: "Bearman stays for 2027", cover: { helmet: "BEA", hook: "2027" }, color: "#B6BAC0",
    slides: [
      { kicker: "Contracts · confirmed 26 Nov", title: "Bearman signs for 2027", helmet: "BEA", text: "Haas confirmed him on Thursday, ahead of Qatar, ending a wait that dragged on all season. Team boss Ayao Komatsu called it a “natural decision”." },
      { kicker: "Why it took so long", title: "Ferrari had to say yes", text: "Bearman is a Ferrari driver on loan, so Ferrari had to approve the deal. He was openly frustrated about the delay in Las Vegas. Even now he says a Ferrari race seat is still the goal, and that Haas has “unfinished business”." },
      { kicker: "His team-mate", title: "Câmara replaces Ocon", rows: [[87, "BEA", "2027"], [51, "CAM", "2027+"]], text: "Rafael Câmara, another Ferrari junior, takes Esteban Ocon's seat full time. Haas is the only team changing its line-up." },
      { kicker: "Silly season is over", title: "The 2027 grid is complete", stat: "22/22", statLabel: "seats confirmed for 2027", link: "#/driver/BEA", linkText: "Bearman's season" },
    ],
  },
  {
    id: "cost-cap-2025-verdicts", date: "2026-11-25T16:00:00Z", label: "Williams & Alpine fined", cover: { text: "£627k", bg: "#4FA3FF" }, color: "#4FA3FF",
    news: ["williams-and-alpine-breached"],
    slides: [
      { kicker: "Rules · FIA cost cap · 2025 accounts", title: "Two teams in breach", text: "The FIA's review of the 2025 budgets found Williams overspent and Alpine filed inaccurate reports. Both teams accepted the findings (an Accepted Breach Agreement), so there is no hearing." },
      { kicker: "Williams", title: "A small overspend", stat: "£627k", statLabel: "over the cap, about 0.48%", text: "Williams says it came from admin costs when it changed its company structure, which it believed sat outside the cap. The FIA says it acted in good faith." },
      { kicker: "Williams · the penalty", title: "Less wind tunnel time", stat: "−1.5%", statLabel: "wind tunnel and CFD testing for 12 months, plus a fine", text: "Small, but it lands while the team develops its 2027 car." },
      { kicker: "Alpine", title: "A paperwork breach", text: "Alpine's spending was under the cap. Its breach was procedural (errors in what it reported). It pays a fine and the investigation costs by 12 December, with no sporting penalty.", link: "#/news", linkText: "All news" },
    ],
  },
  {
    id: "hadjar-wing-vegas", date: "2026-11-25T12:00:00Z", news: ["hadjar-s-front-wing", "hadjar-penalised"], label: "Hadjar's wing “exploded”", cover: { helmet: "HAD", hook: "P3→15" }, color: "#3B6FD8",
    slides: [
      { kicker: "Las Vegas fallout · Red Bull", title: "A podium that fell apart", helmet: "HAD", stat: "P3 → P15", statLabel: "fourth on the grid, a podium place at half-distance, then out of the points" },
      { kicker: "What happened", title: "The wing collapsed at Turn 5", text: "Running third after the safety-car restart, Hadjar's front wing gave way on the approach to Turn 5. He thinks it failed as the wing switched back to its closed position just as he hit a bump." },
      { kicker: "Red Bull's verdict", title: "“Most likely on us”", text: "Laurent Mekies took the blame for the team. Red Bull has not fully explained it yet and is strengthening the front wing for Qatar." },
      { kicker: "And then a penalty", title: "Slowing behind the safety car", text: "The stewards also found he deliberately backed up the field so Red Bull could double-stack its pit stops. “It's just ruining my motivation to drive,” Hadjar said.", link: "#/race/21", linkText: "Race analysis" },
    ],
  },
  {
    id: "ferrari-vegas-clash", date: "2026-11-24T12:00:00Z", label: "Ferrari's team-mate crash", cover: { helmet: "LEC", hook: "+10s" }, color: "#E8102E",
    news: ["vasseur-blames-leclerc", "leclerc-embarrassed"],
    slides: [
      { kicker: "Las Vegas fallout · Ferrari", title: "Lap 38, Turn 7", text: "Fighting for sixth, Leclerc dived up the inside of Hamilton and they touched. Hamilton spun and dropped from sixth to tenth." },
      { kicker: "The stewards", title: "Leclerc to blame", rows: [[7, "HAM", "spun"], [10, "LEC", "+10s"]], text: "Leclerc got a 10-second penalty and finished tenth. Hamilton recovered to seventh, despite his own 10 seconds for passing Norris off the track." },
      { kicker: "On the radio", title: "“I want to see you after the race”", helmet: "LEC", small: true, text: "Fred Vasseur called the move “completely unacceptable” and backed the stewards. Leclerc said he was embarrassed for the team and did not contest the penalty." },
      { kicker: "What changes in Qatar", title: "No team orders, for now", text: "Vasseur still won't impose orders. He says it's about professionalism, and that Ferrari will “respond as a team” in Qatar. Ferrari is second in the constructors' championship.", link: "#/race/21", linkText: "Race analysis" },
    ],
  },
  {
    id: "fia-permanent-stewards-2027", date: "2026-11-20T12:00:00Z", news: ["fia-to-hire-full-time"], label: "Full-time F1 stewards from 2027", cover: { text: "FIA", hook: "2027", bg: "#1F3C88" }, color: "#4FA3FF",
    slides: [
      { kicker: "Rules · announced 20 Nov", title: "Full-time stewards are coming", text: "The FIA will hire its first full-time F1 stewards during 2027, aiming for more consistent decisions from race to race." },
      { kicker: "How big", title: "A department of 12 to 15", stat: "12–15", statLabel: "full-time stewards in the long run, starting small in 2027 and growing from 2028" },
      { kicker: "What stays", title: "Driver stewards keep their seat", text: "Today's part-time stewards and the ex-driver stewards stay. The new team links up with the FIA's Remote Operations Centre in Biggin Hill. The number of stewards at each race is not changing for now." },
    ],
  },
  {
    id: "vegas-under-one-second", date: "2026-11-23", label: "Never 1 second apart", cover: { chart: "gap", race: 21, text: "<1s" }, color: "#E10600",
    slides: [
      { kicker: "Las Vegas GP · the gap", title: "Never more than a second apart", stat: "43/43", statLabel: "green-flag laps with P1 and P2 under 1 second", chart: { type: "gap", race: 21 } },
      { kicker: "Las Vegas GP · the gap", title: "The closest it got", stat: "0.030s", statLabel: "Verstappen's lead at the end of lap 8", chart: { type: "gap", race: 21, mark: 8, caption: "Lap 8 · 0.030s" } },
      { kicker: "Why so close?", title: "A cold track, low tyre wear and long straights", text: "14°C on the track, almost no degradation, and one of the longest flat-out laps of the year kept the leaders glued together.", link: "#/race/21", linkText: "Open race analysis" },
    ],
  },
  {
    id: "antonelli-battery-vegas", date: "2026-11-23", label: "How Antonelli lost P2", cover: { helmet: "ANT", hook: "−36" }, color: "#27E0C2",
    news: ["antonelli-explains-the-battery"],
    slides: [
      { kicker: "Las Vegas GP · final lap", title: "P2 to P4 on the last straight", helmet: "ANT", text: "Antonelli was second starting the final lap. Norris and Piastri both passed him before Turn 1." },
      { kicker: "The telemetry", title: "Flat out, and still slower", stat: "−36 km/h", statLabel: "Antonelli's top speed against Piastri's, both at full throttle (OpenF1)" },
      { kicker: "In his words", title: "“Probably it was a mistake on my side.”", text: "He lifted early to keep Overtake Mode, then ran out of electric power out of the chicane.", link: "#/race/21", linkText: "See the race" },
    ],
  },
];
