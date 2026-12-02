"""Builds greatraces.js (window.GREAT_RACES): five standout Grands Prix per decade for More → Great races.

Hand-written per race: headline, cover hook, setup, what happened, why it mattered, a timeline of key moments
(when, icon, text) and, where there was one, the controversy. From Jolpica, so the numbers match the record:
the full classification (grid, gaps, status), the championship standings going in (for title deciders, `stake`)
and, from 1996 on, lap-by-lap positions for the drivers the story is about (`focus` codes + the podium).

    python3 tools/build_great_races.py
"""
import json, os, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API = 'https://api.jolpi.ca/ergast/f1/'
UA = {'User-Agent': 'statlab-app/1.0 (fan project)'}

R = []
def race(year, match, title, hook, setup, what, why, moments, contro=None, stake=False, focus=(), wx=''):
    R.append(dict(year=year, match=match, title=title, hook=hook, setup=setup, what=what, why=why, moments=moments, contro=contro, stake=stake, focus=list(focus), wx=wx))

# ---------------- 1950s ----------------
race(1951, 'British', 'Ferrari beat the Alfas', 'FER',
     'Alfa Romeo had won every world championship race since the series began in 1950.',
     "Froilán González, in a Ferrari, took pole at Silverstone and beat Fangio's Alfa Romeo in a straight fight.",
     "It was Ferrari's first world championship win. The team has been winning ever since.",
     [('Qualifying', '⏱', "González puts the Ferrari on pole, ahead of Fangio's Alfa."),
      ('Early laps', '⚔️', 'González and Fangio swap the lead.'),
      ('Pit stops', '🔧', 'The thirsty Alfas need more fuel than the Ferraris. At his stop González offers his car to team leader Ascari, who waves him back out.'),
      ('Flag', '🏆', "González wins. Alfa's winning streak is over.")])
race(1953, 'French', 'The race of the century', 'HAW',
     'Reims was fast and flat, perfect for slipstreaming. Ferrari and Maserati were evenly matched.',
     "A pack of Ferraris and Maseratis fought for the lead all afternoon. By the end it was just Mike Hawthorn's Ferrari against Juan Manuel Fangio's Maserati.",
     'Hawthorn, 24, beat the master by out-braking him into the final hairpin. The British press called it the race of the century.',
     [('Start', '🏁', 'González runs light on fuel and builds an early lead.'),
      ('Mid-race', '⚔️', 'Ascari, Fangio, Hawthorn and others swap places lap after lap.'),
      ('Final laps', '⚔️', 'Hawthorn and Fangio go wheel to wheel, never more than a car length apart.'),
      ('Last lap', '🏆', 'Hawthorn brakes later into the last hairpin and wins by a second.')], wx='☀️')
race(1957, 'German', "Fangio's greatest drive", 'FAN',
     'Fangio started on pole in his Maserati, planning a stop for fuel and tyres. The Ferraris of Hawthorn and Collins planned to run non-stop.',
     'A slow pit stop left him almost a minute behind. He broke the lap record again and again around the 22 km Nürburgring and caught both Ferraris.',
     'The win sealed his fifth world title. He later said he had never driven like that before, and never wanted to again.',
     [('Early', '⚔️', 'Fangio takes the lead and pulls away on his light fuel load.'),
      ('Halfway', '🔧', 'A slow pit stop: he rejoins almost a minute behind Hawthorn and Collins.'),
      ('Chase', '⚡', 'Lap record after lap record on the 22 km Nordschleife.'),
      ('Final laps', '⚔️', 'He passes Collins, then Hawthorn on the second-to-last lap.'),
      ('Flag', '🏆', 'Wins, and seals his fifth world title.')])
race(1958, 'Moroccan', 'Champion by one point', 'HAW',
     'Hawthorn led Moss going into the final race. Moss needed to win, set fastest lap and hope Hawthorn finished no higher than third.',
     "Moss did everything he could: he won and set the fastest lap. But Hawthorn's team-mate Phil Hill slowed to let him through into second.",
     "Hawthorn became Britain's first world champion, by one point. Vanwall won the first constructors' title.",
     [('Start', '🏁', 'Moss takes the lead in his Vanwall.'),
      ('Race', '⚡', 'Moss sets the fastest lap: the extra point he needs.'),
      ('Late', '🤝', 'Phil Hill waves Hawthorn through into second.'),
      ('Crash', '🔥', 'Stuart Lewis-Evans crashes and is badly burned. He died six days later.'),
      ('Flag', '🏆', 'Moss wins the race; Hawthorn wins the title.')],
     contro="Moss lost the title by one point, and he had helped cause it. Earlier in the season at Porto, Hawthorn faced disqualification for pushing his car against traffic. Moss told the stewards Hawthorn had been off the track, and the points were kept.", stake=True)
race(1959, 'United States', 'Brabham pushed his car home', 'PUSH',
     'Brabham, Moss and Brooks went to the final round at Sebring all able to win the title.',
     "Moss's gearbox failed early. Brabham led most of the race, then ran out of fuel on the last lap and pushed his Cooper to the finish line.",
     'He finished fourth, enough for the title. His team-mate Bruce McLaren won, at 22 the youngest Grand Prix winner up to then.',
     [('Lap 1', '💥', 'Brooks is hit by team-mate von Trips and stops to check for damage.'),
      ('Early', '🔧', "Moss's gearbox fails. His title hopes are gone."),
      ('Most of the race', '🏁', 'Brabham leads, with team-mate McLaren behind.'),
      ('Last lap', '⛽', "Brabham's Cooper runs dry. McLaren goes by to win."),
      ('Flag', '🏆', 'Brabham pushes the car over the line in fourth: champion.')], stake=True)
# ---------------- 1960s ----------------
race(1961, 'Monaco', 'Moss beat the Ferraris', 'MOS',
     "Ferrari's new 'sharknose' cars were far more powerful. Moss drove a year-old Lotus for a private team.",
     "On Monaco's tight streets he took pole, then held off the chasing Ferraris for the whole race.",
     'Driver skill beat horsepower. It is still remembered as one of the great drives.',
     [('Qualifying', '⏱', 'Moss puts the underpowered Lotus on pole.'),
      ('Before the start', '🔧', 'The side panels come off his car to keep him cool in the heat.'),
      ('Early', '⚔️', 'Ginther leads away; Moss takes over the lead.'),
      ('Final laps', '⚡', 'Ginther closes in lap after lap, setting fastest laps.'),
      ('Flag', '🏆', 'Moss holds on to win by 3.6 seconds.')])
race(1964, 'Mexican', 'Three-way title decider', 'SUR',
     'Graham Hill, John Surtees and Jim Clark all arrived in Mexico able to win the title.',
     "Clark dominated from pole and was champion on the road, until his engine failed on the second-to-last lap. Hill had been knocked out of contention by Surtees' team-mate Bandini.",
     'Ferrari slowed Bandini so Surtees could take second, enough to win the title by one point. Surtees is still the only world champion on two wheels and four.',
     [('Start', '🏁', 'Clark leads from pole.'),
      ('Mid-race', '💥', "Bandini hits Hill's BRM, damaging it. Hill drops out of contention."),
      ('Second-to-last lap', '🔧', "Clark's engine fails. Gurney takes the win."),
      ('Last lap', '🤝', 'Bandini lets Surtees into second.'),
      ('Flag', '🏆', 'Surtees: champion by one point.')],
     contro="Was Bandini's hit on Hill an accident? Hill thought not. Surtees's Ferrari also ran in American blue and white that day, because Ferrari was in a row with the Italian motor-racing authority.", stake=True)
race(1967, 'Italian', "Clark's impossible comeback", 'CLA',
     'Jim Clark started on pole at Monza in his Lotus 49.',
     'A puncture cost him a whole lap. He drove back through the field and retook the lead, then his fuel ran low on the last lap and he dropped back.',
     'Surtees and Brabham fought to the line for the win, and Clark held on for the podium. Many call it the best drive of his career.',
     [('Early', '⚔️', 'Clark leads in a slipstreaming pack.'),
      ('Puncture', '🔧', 'He pits for a new tyre and rejoins a full lap down.'),
      ('Comeback', '⚡', 'He unlaps himself and carves through the whole field.'),
      ('Late', '🏁', 'Clark retakes the lead.'),
      ('Last lap', '⛽', 'Fuel runs low. Surtees beats Brabham by 0.2s; Clark coasts home third.')])
race(1968, 'German', 'Four minutes in the fog', 'STE',
     'Rain and thick fog at the 22 km Nürburgring. Jackie Stewart was racing with a broken wrist.',
     'He took the lead early and drove away into the mist, while others crashed or crawled.',
     'He won by over four minutes, one of the largest winning margins ever.',
     [('Start', '🌧', 'Rain and fog. Visibility in places is just a few metres.'),
      ('Lap 1', '⚔️', 'Stewart takes the lead.'),
      ('Race', '⚡', 'He pulls away by seconds every kilometre.'),
      ('Flag', '🏆', 'Wins by more than four minutes from Graham Hill.')], wx='🌧')
race(1969, 'Italian', 'Four cars, one blink', 'STE',
     'Monza was all straights, so the leaders could slipstream each other for the whole race.',
     'The lead changed again and again. Coming out of the last corner on the last lap, four cars were side by side.',
     'Stewart won by less than a tenth of a second and became world champion.',
     [('Before the race', '🔧', "Stewart picks a gear ratio so he won't need an extra gear change in a sprint to the line."),
      ('Race', '⚔️', 'Stewart, Rindt, Hulme, Beltoise and McLaren swap the lead.'),
      ('Last lap', '⚡', 'Four cars arrive at the final corner together.'),
      ('Flag', '🏆', 'Stewart by 0.08s. The top four are split by 0.19s. He is champion.')])
# ---------------- 1970s ----------------
race(1970, 'Monaco', 'The last-corner mistake', 'RIN',
     'Jack Brabham, 44, took the lead when Stewart retired and was cruising. Jochen Rindt was in an old Lotus 49.',
     'Rindt charged in the closing laps, cutting seconds off the lead each lap. On the last lap, under pressure and lapping traffic, Brabham locked his brakes at the final corner and slid into the barrier.',
     'Rindt won. Brabham recovered to finish second, by just over 20 seconds.',
     [('Early', '🏁', 'Stewart leads from pole until his engine fails. Brabham takes over.'),
      ('Final laps', '⚡', 'Rindt sets lap records, closing by seconds a lap.'),
      ('Last corner', '💥', 'Brabham locks up and slides into the barrier.'),
      ('Flag', '🏆', 'Rindt wins. Brabham limps home second.')])
race(1971, 'Italian', 'Won by 0.01 seconds', 'GET',
     'Monza again, still without chicanes: the fastest race on the calendar.',
     'A pack of cars swapped places right to the end. Peter Gethin dived to the front at the final corner.',
     'He won by one hundredth of a second, and the top five were split by six tenths. It is still the closest finish in F1 history.',
     [('Race', '⚔️', 'A slipstreaming pack of up to eight cars swaps the lead.'),
      ('Last lap', '⚡', 'Gethin, fourth into the final lap, dives down the inside at the last corner.'),
      ('Line', '🏆', 'Gethin beats Peterson by 0.01s. Top five within 0.61s.')])
race(1976, 'British', "Hunt's win, taken away", 'HUN',
     'Brands Hatch, packed with British fans. James Hunt chased Niki Lauda in the title fight.',
     "Ferrari team-mates Regazzoni and Lauda touched at the first corner, Hunt was caught up, and the race was stopped. Officials tried to stop Hunt from restarting. The crowd booed until he was allowed back.",
     'Hunt won on the road, then lost the win months later on appeal. Lauda was given the victory.',
     [('First corner', '💥', 'Regazzoni hits Lauda; Hunt is launched into the air.'),
      ('Red flag', '🛑', 'The race is stopped. Hunt\'s car is damaged.'),
      ('Restart row', '📣', 'Officials want to exclude Hunt. The crowd erupts, and he is allowed to restart.'),
      ('Race', '⚔️', 'Hunt passes Lauda and wins.'),
      ('September', '⚖️', 'Ferrari appeals. Hunt is disqualified; Lauda gets the win.')],
     contro="Had Hunt's car still been moving when the race was stopped? The rules said only cars running at the red flag could restart. Hunt took a shortcut back to the pits. Ferrari's appeal won, and the points nearly decided the championship.", focus=('HUN',))
race(1976, 'Japanese', 'Hunt vs Lauda, in the rain', 'HUN',
     'Six weeks after his fiery crash at the Nürburgring, Niki Lauda led James Hunt by three points going into the final race.',
     'The race at Fuji started in torrential rain. Lauda pulled in after two laps, saying it was too dangerous. Hunt led, then had to pit for tyres late on and fought back through the field.',
     'Mario Andretti won the race. Hunt finished third and won the title by one point.',
     [('Start', '🌧', 'Torrential rain and standing water.'),
      ('Lap 2', '🛑', "Lauda pulls in: 'My life is worth more than a title.'"),
      ('Race', '🏁', 'Hunt leads as the track dries.'),
      ('Late', '🔧', 'His tyres are worn out; he stops and falls to fifth.'),
      ('Final laps', '⚔️', 'He passes Jones and Regazzoni: third place.'),
      ('Flag', '🏆', 'Hunt: champion by one point.')], stake=True, wx='🌧')
race(1979, 'French', 'The wheel-banging duel', 'VIL',
     "Renault's turbo car was finally fast enough to win.",
     "Jabouille won for Renault, but nobody watched him. Behind, Villeneuve's Ferrari and Arnoux's Renault fought for second, banging wheels and swapping places on almost every corner of the final laps.",
     'It is still the duel every great wheel-to-wheel fight is compared to.',
     [('Start', '🏁', 'Villeneuve takes the lead from the second row.'),
      ('Mid-race', '⚔️', "Jabouille passes him: the first turbo car to lead and win."),
      ('Final 3 laps', '💥', 'Villeneuve and Arnoux swap second again and again, touching wheels.'),
      ('Flag', '🏆', 'Villeneuve keeps second by 0.24s. Renault wins at home.')])
# ---------------- 1980s ----------------
race(1981, 'Spanish', 'Villeneuve held off a train', 'VIL',
     "Villeneuve's Ferrari was fast on the straights but slow in the corners.",
     'For most of the race he kept four quicker cars behind him on the narrow Jarama track, never putting a wheel wrong.',
     'The first five cars crossed the line little more than a second apart.',
     [('Start', '🏁', 'Villeneuve jumps from seventh to third.'),
      ('Early', '💥', 'Leader Alan Jones spins off; Villeneuve takes the lead.'),
      ('Race', '🛡', 'Laffite, Watson, Reutemann and de Angelis queue up behind him.'),
      ('Flag', '🏆', 'Villeneuve wins. The top five are covered by 1.24s.')])
race(1982, 'Austrian', 'Lotus by a nose', 'DEA',
     "Lotus hadn't won a race for four years.",
     "Elio de Angelis led late on, with Keke Rosberg's Williams closing fast. On the final lap Rosberg pulled alongside on the run to the line.",
     "De Angelis held on by 0.05s. Team boss Colin Chapman threw his cap in the air, as he did for every Lotus win.",
     [('Race', '🔧', 'The turbo Brabhams and Renaults fail one after another.'),
      ('Late', '⚡', 'Rosberg closes in on de Angelis.'),
      ('Last lap', '⚔️', 'Side by side to the line.'),
      ('Flag', '🏆', 'De Angelis by 0.05s.')])
race(1984, 'Monaco', 'Senna arrives', 'SEN',
     'Heavy rain at Monaco. Rookie Ayrton Senna started 13th in the small Toleman team.',
     'He picked off car after car and was closing on leader Alain Prost by seconds a lap when the race was stopped early.',
     'Prost won with half points, and the world had seen Senna for the first time.',
     [('Start', '🌧', 'Pouring rain. Cars spin all over the circuit.'),
      ('Early', '💥', 'Mansell leads, then crashes out.'),
      ('Race', '⚡', 'Senna climbs from 13th, catching Prost by seconds a lap.'),
      ('Lap 31', '🛑', 'Prost waves for the race to stop. It is red-flagged just as Senna catches him.'),
      ('Result', '🏆', 'Prost wins with half points.')],
     contro="Clerk of the course Jacky Ickx stopped the race without asking the stewards. Ickx drove sports cars for Porsche, and Porsche built Prost's engine. He was suspended afterwards. Half points also cost Prost the title that year, by half a point.", wx='🌧')
race(1986, 'Australian', 'A tyre decided the title', 'PRO',
     'Mansell, Piquet and Prost all went to the final race in Adelaide able to win the title. Mansell only needed third.',
     "Running comfortably in third, Mansell's rear tyre exploded at around 290 km/h. Williams pitted Piquet as a precaution.",
     'Prost won the race and took the title, the first driver in more than 25 years to win back-to-back championships.',
     [('Start', '🏁', 'Rosberg, in his last race, leads.'),
      ('Earlier', '🔧', 'Prost pits with a puncture and fights back.'),
      ('Lap 63', '🔧', 'Rosberg stops with a tyre failure.'),
      ('Lap 64', '💥', "Mansell's tyre explodes at full speed. His title is gone."),
      ('Late', '🔧', 'Williams calls Piquet in for safety.'),
      ('Flag', '🏆', 'Prost wins, low on fuel: champion.')], stake=True)
race(1989, 'Japanese', 'Senna vs Prost, collision 1', 'SEN',
     "McLaren team-mates who couldn't stand each other. Prost led the title; Senna had to win.",
     'Senna dived down the inside at the chicane. Prost turned in, and the two locked wheels. Prost climbed out; Senna got a push, rejoined through the escape road, pitted for a new nose and won.',
     'He was disqualified for missing the chicane. Prost was champion, and the feud became F1 legend.',
     [('Start', '🏁', 'Prost beats pole-sitter Senna away.'),
      ('Lap 47', '💥', 'Senna dives inside at the chicane. They collide.'),
      ('Seconds later', '🔧', 'Senna gets a push, rejoins through the escape road and pits for a new nose.'),
      ('Late', '⚔️', 'He passes Nannini and wins on the road.'),
      ('After', '⚖️', 'Senna is disqualified. Nannini wins. Prost is champion.')],
     contro="Was it Prost turning in on purpose, or Senna diving in too late? Senna was disqualified for cutting the chicane, and later fined and given a suspended ban for 'dangerous driving'. He said the title had been stolen.", stake=True)
# ---------------- 1990s ----------------
race(1990, 'Japanese', 'Senna vs Prost, collision 2', 'SEN',
     'A year later, the roles were reversed: Senna (McLaren) led Prost (now Ferrari). If neither finished, Senna was champion.',
     'Senna took pole but was put on the dirty side of the grid, and the officials refused to move it. Prost got the better start. At the first corner, at around 270 km/h, Senna drove into him.',
     'Both were out, and Senna was champion. A year later he admitted it had been deliberate.',
     [('Saturday', '📣', 'Senna asks for pole to be moved to the clean side of the track. Refused.'),
      ('Start', '🏁', 'Prost gets ahead.'),
      ('Turn 1', '💥', 'Senna does not lift. Both cars are out.'),
      ('Result', '🏆', 'Piquet leads a Benetton 1-2. Senna is champion.')],
     contro="Revenge for 1989. Senna admitted in 1991 that he had decided to crash into Prost if he lost the start: 'If you no longer go for a gap that exists, you are no longer a racing driver.'", stake=True)
race(1993, 'European', 'The lap of the gods', 'SEN',
     'Donington Park, wet and slippery. Senna started fourth in a McLaren slower than the Williams.',
     'He dropped to fifth at the start, then passed four cars on the opening lap to lead by the end of it.',
     'He went on to lap everyone except second place. That opening lap is often called the greatest ever.',
     [('Start', '🌧', 'Rain. Senna is squeezed to fifth at the first corner.'),
      ('Lap 1', '⚡', 'He passes Schumacher, Wendlinger, Hill and Prost.'),
      ('Race', '🔧', 'Showers come and go. Prost makes seven pit stops.'),
      ('Flag', '🏆', 'Senna wins by over a minute and laps everyone except Hill.')], wx='🌧')
race(1996, 'Spanish', "Schumacher's first Ferrari win", 'MSC',
     "Ferrari's car was not a winner, and the race in Barcelona started in heavy rain.",
     'Schumacher made a poor start, then lapped several seconds faster than everyone else in the wet.',
     'He won by over 45 seconds. It was the first win of his Ferrari era.',
     [('Start', '🌧', 'Schumacher bogs down and drops back.'),
      ('Early', '⚡', 'He laps 3–4 seconds faster than anyone in the rain.'),
      ('Lap 12', '⚔️', 'He passes Villeneuve for the lead.'),
      ('Flag', '🏆', 'Wins by 45 seconds. Ferrari are back.')], focus=('MSC', 'VIL'), wx='🌧')
race(1997, 'European', 'Schumacher hits Villeneuve', 'VIL',
     'Schumacher (Ferrari) led Jacques Villeneuve (Williams) by one point at the final race in Jerez.',
     'Villeneuve, who had been closing, dived down the inside. Schumacher turned in and hit him, but it was Schumacher who ended up stuck in the gravel.',
     'Villeneuve nursed his damaged car to third and became champion. Schumacher was thrown out of the 1997 championship.',
     [('Qualifying', '⏱', 'Villeneuve, Schumacher and Frentzen all set exactly 1:21.072.'),
      ('Start', '🏁', 'Schumacher takes the lead.'),
      ('Lap 48', '💥', 'Villeneuve dives inside. Schumacher turns in on him and beaches his own car.'),
      ('Last lap', '🤝', 'Villeneuve lets the McLarens by. Häkkinen takes his first win.'),
      ('Flag', '🏆', 'Villeneuve: champion.')],
     contro="The FIA ruled Schumacher's move deliberate and stripped him of second place in the championship. Ferrari's and McLaren's tactics on the last lap were also questioned.", stake=True, focus=('VIL', 'MSC'))
race(1998, 'Belgian', 'Chaos at Spa', 'HIL',
     'Spa in the rain. At the first corner, a crash took out 13 cars and the race was stopped.',
     'After the restart, Schumacher led easily until he ran into the back of a slow Coulthard in the spray, losing a wheel.',
     "Damon Hill led Ralf Schumacher home for Jordan's first ever win, a one-two.",
     [('Start', '💥', 'Coulthard spins at the first corner: 13 cars crash.'),
      ('Restart', '🏁', 'Häkkinen spins out at the first corner.'),
      ('Lap 25', '💥', 'Leader Schumacher hits Coulthard in the spray and loses a wheel.'),
      ('Pit lane', '📣', 'Schumacher storms into the McLaren garage to confront Coulthard.'),
      ('Flag', '🏆', 'Hill wins. Jordan one-two.')],
     contro="Schumacher accused Coulthard of slowing on purpose to cause a crash. Coulthard said he was letting him by. Years later Coulthard admitted he had made a mistake in slowing on the racing line.", focus=('MSC',), wx='🌧')
# ---------------- 2000s ----------------
race(2000, 'Belgian', 'The pass of the century', 'HAK',
     'Häkkinen chased Schumacher down at Spa, but the Ferrari would not let him by.',
     'Flat out at 300 km/h, they came up to lap Zonta. Schumacher went one side of him, Häkkinen dived down the other and took the lead.',
     'That one move won the race. It is still voted among the best overtakes ever.',
     [('Start', '🏁', 'Häkkinen leads from pole.'),
      ('Lap 13', '💥', 'He spins on a damp kerb; Schumacher takes the lead.'),
      ('Lap 40', '⚔️', 'Schumacher blocks him at 300 km/h.'),
      ('Lap 41', '⚡', 'Both come up on Zonta. Häkkinen goes one side, Schumacher the other: Häkkinen leads.'),
      ('Flag', '🏆', 'Häkkinen wins by 1.1s.')], focus=('HAK', 'MSC'))
race(2003, 'Brazilian', 'The win given days later', 'FIS',
     'Torrential rain at Interlagos. A river ran across the track at Turn 3.',
     'Car after car aquaplaned off. Webber crashed heavily, then Alonso hit the debris. The race was stopped, and Räikkönen was declared the winner.',
     'Days later, the FIA found Fisichella had been leading when the race was stopped. He got his first win, and the trophy at the next race.',
     [('Start', '🌧', 'Behind the safety car, in torrential rain.'),
      ('Turn 3', '💥', 'A stream across the track: Montoya, Schumacher and others go off.'),
      ('Lap 54', '💥', 'Webber crashes; Alonso hits the wreckage.'),
      ('Red flag', '🛑', 'Räikkönen is declared the winner.'),
      ('Days later', '⚖️', 'Fisichella had started another lap: he is the winner.')],
     contro="The timing data was read wrongly on the day. Results were taken from two laps before the red flag; Fisichella had passed Räikkönen and started lap 56, so the count-back gave him the win.", focus=('FIS', 'RAI'), wx='🌧')
race(2005, 'Japanese', 'From 17th to the win', 'RAI',
     'Rain in qualifying left Räikkönen 17th on the grid at Suzuka.',
     'He passed car after car in his McLaren, then caught leader Fisichella in the final laps.',
     'He passed him at the first corner of the final lap to win.',
     [('Start', '🏁', 'Räikkönen starts 17th.'),
      ('Race', '⚡', 'He passes car after car, including Schumacher round the outside of 130R.'),
      ('Final laps', '⚔️', 'He takes a second a lap out of Fisichella.'),
      ('Last lap', '⚡', 'Turn 1: Räikkönen passes Fisichella for the lead.'),
      ('Flag', '🏆', 'Wins from 17th on the grid.')], focus=('RAI', 'FIS'))
race(2007, 'Brazilian', 'From 7 points behind', 'RAI',
     'Rookie Hamilton led Alonso by 4 points and Räikkönen by 7 at the final race.',
     "Hamilton dropped back at the start, then a gearbox problem sent him down to 18th. Räikkönen got ahead of team-mate Massa at the pit stops and won.",
     'Räikkönen was champion by one point. Hamilton recovered only to seventh.',
     [('Start', '🏁', 'Massa leads; Hamilton loses places.'),
      ('Lap 8', '🔧', "Hamilton's gearbox glitches; he drops to 18th."),
      ('Pit stops', '🔧', 'Räikkönen jumps Massa for the lead.'),
      ('Flag', '🏆', 'Räikkönen wins and takes the title by one point.')],
     contro="After the race, the stewards found fuel that was too cold in the Williams and BMW cars ahead of Hamilton. McLaren appealed to have them thrown out, which would have made Hamilton champion. The appeal was rejected.", stake=True, focus=('RAI', 'HAM', 'MAS', 'ALO'))
race(2008, 'Brazilian', 'Champion for 30 seconds', 'HAM',
     'Massa had to win at home, and Hamilton needed fifth to be champion.',
     "Massa won. Late rain dropped Hamilton to sixth, and Massa's family started celebrating. On the final lap, in the last corners, Hamilton passed Glock, who was still on dry tyres.",
     'He finished fifth and won the title by one point, the youngest champion at the time.',
     [('Start', '🌧', 'A rain shower before the start.'),
      ('Race', '🏁', 'Massa controls from pole. Hamilton runs fifth.'),
      ('Lap 69', '🌧', 'Rain again. Hamilton stops for wet tyres; Glock stays out.'),
      ('Lap 70', '⚔️', 'Vettel passes Hamilton: he is sixth and losing the title.'),
      ('Last corners', '⚡', 'Glock is crawling on dry tyres. Hamilton passes him: fifth.'),
      ('Flag', '🏆', 'Massa wins; Hamilton is champion by one point.')], stake=True, focus=('HAM', 'MAS', 'GLO', 'VET'), wx='🌧')
# ---------------- 2010s ----------------
race(2010, 'Abu Dhabi', 'The title nobody expected', 'VET',
     'Four drivers could win the title. Alonso led, Vettel was third, 15 points behind.',
     "Ferrari pitted Alonso early to cover Webber. He came out behind Petrov's Renault and couldn't get past for the rest of the race.",
     'Vettel won the race and the title. It was the first time all year he had led the championship.',
     [('Start', '🏁', 'Vettel leads from pole.'),
      ('Lap 1', '🟡', 'Schumacher spins and Liuzzi lands on his car: safety car.'),
      ('Lap 15', '🔧', 'Ferrari pits Alonso to cover Webber.'),
      ('Rest of the race', '🛡', "Alonso is stuck behind Petrov's Renault."),
      ('Flag', '🏆', 'Vettel wins. Champion at 23, the youngest ever.')],
     contro="Ferrari's strategy was blamed for losing the title. Their head of race strategy left the team soon after.", stake=True, focus=('VET', 'ALO', 'WEB', 'PET'))
race(2011, 'Canadian', 'Last to first', 'BUT',
     'Rain, a two-hour stoppage and safety car after safety car: the longest race in F1 history, at over four hours.',
     'Button collided with team-mate Hamilton, took a drive-through penalty and made six trips to the pit lane. He was last at one point, then carved his way forward.',
     'On the final lap he pressured Vettel into a slide and took the win.',
     [('Lap 8', '💥', 'Button and Hamilton collide on the main straight. Hamilton is out.'),
      ('Penalty', '⚖️', 'Button gets a drive-through for speeding behind the safety car.'),
      ('Lap 25', '🛑', 'Red flag. Two hours of waiting in the rain.'),
      ('Restart', '💥', 'Button tangles with Alonso and drops to last.'),
      ('Last lap', '⚡', 'He hunts Vettel down; Vettel slides wide. Button wins.')], focus=('BUT', 'VET'), wx='🌧')
race(2012, 'Brazilian', 'Vettel survives', 'VET',
     'Vettel led Alonso by 13 points at the final race.',
     'On the first lap Vettel was hit, spun and dropped to last with a damaged car. In mixed weather he fought back to sixth.',
     'Alonso finished second, not enough: Vettel won his third title in a row by three points. Button won the race.',
     [('Lap 1', '💥', 'Vettel is hit by Senna, spins and drops to last.'),
      ('Race', '⚡', 'Damaged car, changing weather. He fights back.'),
      ('Late', '🟡', 'Di Resta crashes; the race finishes behind the safety car.'),
      ('Flag', '🏆', 'Button wins; Vettel sixth is enough for the title.')], stake=True, focus=('VET', 'ALO', 'BUT'), wx='🌦')
race(2016, 'Spanish', "Verstappen's first win at 18", 'VER',
     'Max Verstappen had just been promoted to Red Bull, swapping seats with Kvyat.',
     'The two Mercedes drivers, Hamilton and Rosberg, crashed into each other on the first lap. Verstappen and Räikkönen were left to fight it out.',
     'Verstappen held off Räikkönen to win his first race for the team, at 18: the youngest winner in F1 history.',
     [('Lap 1', '💥', 'Rosberg and Hamilton collide. Both out.'),
      ('Strategy', '🔧', 'Red Bull put Verstappen on two stops.'),
      ('Last 30 laps', '🛡', 'Räikkönen sits right behind him on fresher tyres.'),
      ('Flag', '🏆', 'Verstappen wins at 18 years, 228 days.')], focus=('VER', 'RAI'))
race(2019, 'German', 'Wet and wild at Hockenheim', 'VER',
     'Rain came and went all afternoon. Hamilton started on pole for Mercedes.',
     'Leaders crashed one after another, Hamilton slid off at the last corner and Mercedes had a terrible day. Vettel came from last to second, and Kvyat took a shock podium for Toro Rosso.',
     'Verstappen kept it on the road and won.',
     [('Start', '🌧', 'A wet start behind the safety car.'),
      ('Lap 29', '💥', 'Leclerc slides into the barrier.'),
      ('Same lap', '💥', 'Hamilton hits the wall, pits for a new nose and gets a penalty for entering the pits the wrong way.'),
      ('Late', '⚡', 'Vettel climbs from last to second. Kvyat gambles on slicks.'),
      ('Flag', '🏆', 'Verstappen wins. Kvyat third.')], focus=('VER', 'VET', 'KVY', 'HAM'), wx='🌦')
# ---------------- 2020s ----------------
race(2020, 'Italian', "Gasly's shock win", 'GAS',
     'Mercedes looked in control at Monza.',
     "A penalty for pitting while the pit lane was closed sent Hamilton back. Then Leclerc's big crash stopped the race. Gasly's AlphaTauri restarted at the front.",
     "He held off Sainz's McLaren to the line by less than half a second. It was the team's first win in 12 years.",
     [('Lap 19', '🟡', 'Safety car. Hamilton pits while the pit lane is closed.'),
      ('Lap 24', '🛑', 'Leclerc crashes heavily: red flag.'),
      ('Restart', '⚖️', 'Hamilton serves a 10-second stop-go. Gasly is in front.'),
      ('Final laps', '⚔️', 'Sainz closes in.'),
      ('Flag', '🏆', 'Gasly by 0.415s.')], focus=('GAS', 'SAI', 'HAM'))
race(2021, 'British', 'Copse corner', 'HAM',
     'Verstappen led the title. On lap 1 at Silverstone, Hamilton went down the inside at Copse, one of the fastest corners on the calendar.',
     'They touched, and Verstappen hit the barrier at 51G. He was taken to hospital for checks. Hamilton got a 10-second penalty, served it, and chased down Leclerc.',
     'Hamilton passed Leclerc with two laps to go to win. Red Bull were furious, and the rivalry turned bitter.',
     [('Lap 1', '💥', 'Hamilton and Verstappen touch at Copse. Verstappen crashes at 51G.'),
      ('Red flag', '🛑', 'The race is stopped while the barrier is repaired.'),
      ('Penalty', '⚖️', 'Hamilton gets 10 seconds for causing the collision.'),
      ('Chase', '⚡', 'He drops to fourth after serving it, then reels in Leclerc.'),
      ('Lap 50', '⚔️', 'Hamilton passes Leclerc at Copse and wins.')],
     contro="Red Bull said the penalty was far too light for putting their driver in hospital, and asked for a review. The FIA said there was no new evidence.", focus=('HAM', 'LEC', 'VER'))
race(2021, 'Abu Dhabi', 'One lap for the title', 'VER',
     'Verstappen and Hamilton arrived level on points. Whoever finished ahead would be champion.',
     'Hamilton led comfortably. A late safety car let Verstappen pit for fresh soft tyres. The race restarted for a single lap.',
     'Verstappen passed Hamilton at Turn 5 and won his first title.',
     [('Lap 1', '⚔️', 'Verstappen dives at Turn 6; Hamilton cuts the corner and keeps the lead.'),
      ('Race', '🏁', 'Hamilton leads comfortably.'),
      ('Lap 53', '🟡', 'Latifi crashes: safety car. Verstappen pits for fresh softs.'),
      ('Lap 57', '⚖️', 'Only the lapped cars between the two are waved through. Restart: one lap.'),
      ('Last lap', '⚡', 'Verstappen passes Hamilton at Turn 5.'),
      ('Flag', '🏆', 'Verstappen: champion.')],
     contro="Race director Michael Masi let only the five lapped cars between Hamilton and Verstappen unlap themselves, and restarted the race a lap early. Mercedes' protests were rejected, the FIA later said the rules had been applied wrongly, and Masi was removed from the job.", stake=True, focus=('VER', 'HAM'))
race(2023, 'Australian', 'Three red flags', 'VER',
     'Albert Park. Verstappen was the big favourite.',
     'Three red flags. The last came with two laps to go, after a restart turned into a demolition derby: Sainz hit Alonso and the Alpines crashed into each other.',
     'The race finished behind the safety car in the order of the previous restart. Verstappen won; Sainz dropped out of the points with a penalty.',
     [('Lap 1', '💥', 'Leclerc is spun out at Turn 3.'),
      ('Lap 7', '🛑', 'Albon crashes: red flag. Verstappen is later stuck behind the Mercedes.'),
      ('Lap 54', '🛑', 'Magnussen hits the wall: red flag two.'),
      ('Restart', '💥', 'Sainz hits Alonso; the Alpines collide: red flag three.'),
      ('Final lap', '🟡', 'Finish behind the safety car. Verstappen wins.')],
     contro="Sainz's 5-second penalty for hitting Alonso dropped him from fourth to 12th. Ferrari's appeal was rejected. Teams also argued over how the final restart order was decided.", focus=('VER', 'HAM', 'ALO', 'SAI'))
race(2024, 'São Paulo', 'Verstappen from 17th', 'VER',
     'A wet weekend. An engine penalty and a red flag in qualifying left Verstappen 17th on the grid.',
     'In heavy rain he gained places at the start, timed a red flag well, and pulled away from everyone.',
     'He won by almost 20 seconds, his best drive of the season. Alpine took a surprise double podium.',
     [('Start', '🌧', 'Verstappen gains six places on the first lap.'),
      ('Mid-race', '🔧', 'Others pit under a virtual safety car; he stays out.'),
      ('Red flag', '🛑', "Colapinto crashes and the race is stopped. Verstappen gets new tyres for free."),
      ('Restart', '⚔️', 'He passes Ocon for the lead.'),
      ('Flag', '🏆', 'Wins by 19.5s. Ocon and Gasly complete the podium.')], focus=('VER', 'NOR', 'OCO', 'GAS'), wx='🌧')

def get(path):
    for i in range(6):
        try:
            time.sleep(1.3)
            return json.load(urllib.request.urlopen(urllib.request.Request(API + path, headers=UA), timeout=60))['MRData']
        except Exception as e:
            print('retry', path, e); time.sleep(10 * (i + 1))
    raise SystemExit('failed ' + path)

CACHE = os.path.join(ROOT, 'tools', '.great_cache.json')
def main():
    C = json.load(open(CACHE)) if os.path.exists(CACHE) else {}
    def cget(path):
        if path not in C: C[path] = get(path); json.dump(C, open(CACHE, 'w'))
        return C[path]
    out = []
    for r in R:
        races = cget(f"{r['year']}/races/?limit=100")['RaceTable']['Races']
        rc = next(x for x in races if r['match'] in x['raceName'])
        rnd = int(rc['round'])
        res = cget(f"{r['year']}/{rnd}/results/?limit=100")['RaceTable']['Races'][0]['Results']
        rows = []
        for x in res:
            d = x['Driver']; code = d.get('code') or d['familyName'].replace(' ', '')[:3].upper()
            gap = 'Winner' if x['position'] == '1' else (x.get('Time', {}).get('time') or x['status'])
            rows.append({'pos': int(x['position']), 'txt': x['positionText'], 'id': d['driverId'], 'code': code, 'name': d['givenName'] + ' ' + d['familyName'],
                         'team': x['Constructor']['name'], 'grid': int(x['grid'] or 0), 'gap': gap, 'laps': int(x['laps'] or 0), 'status': x['status'], 'pts': float(x['points'])})
        item = {k: r[k] for k in ('year', 'title', 'hook', 'setup', 'what', 'why', 'contro', 'wx')}
        item.update(round=rnd, race=rc['raceName'], circuit=rc['Circuit']['circuitName'], place=rc['Circuit']['Location']['locality'], date=rc['date'],
                    laps=rows[0]['laps'], results=rows, moments=[list(m) for m in r['moments']])
        if r['stake'] and rnd > 1:
            st = cget(f"{r['year']}/{rnd - 1}/driverStandings/")['StandingsTable']['StandingsLists'][0]['DriverStandings']
            item['stake'] = [{'code': next((y['code'] for y in rows if y['id'] == s['Driver']['driverId']), s['Driver']['familyName'][:3].upper()),
                              'name': s['Driver']['familyName'], 'pts': float(s['points']), 'team': s['Constructors'][0]['name'] if s.get('Constructors') else ''} for s in st[:4]]
        if r['year'] >= 1996:
            want = [x['code'] for x in rows[:3]] + [c for c in r['focus'] if c not in [x['code'] for x in rows[:3]]]
            lc = {}
            for c in want[:6]:
                row = next((x for x in rows if x['code'] == c), None)
                if not row: print('  no driver', c); continue
                lp = cget(f"{r['year']}/{rnd}/drivers/{row['id']}/laps/?limit=100")['RaceTable']['Races']
                lc[c] = [int(l['Timings'][0]['position']) for l in lp[0]['Laps']] if lp else []
            item['lapchart'] = lc
        out.append(item)
        w = rows[0]; print(r['year'], rc['raceName'], '→', w['name'], 'P', w['grid'], '|', rows[1]['gap'], '| stake' if 'stake' in item else '', '| laps' if item.get('lapchart') else '')
    with open(os.path.join(ROOT, 'greatraces.js'), 'w', encoding='utf-8') as f:
        f.write('// Generated by tools/build_great_races.py (stories hand-written; results from Jolpica). Do not edit by hand.\n')
        f.write('window.GREAT_RACES = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('wrote', len(out), 'races')

if __name__ == '__main__':
    main()
