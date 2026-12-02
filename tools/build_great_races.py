"""Builds greatraces.js (window.GREAT_RACES): three standout Grands Prix per decade for the More tab.

The stories are written by hand below (setup, what happened, why it mattered). The numbers on the cards
(podium, gaps, the winner's grid slot, laps) come from Jolpica so they match the record.

    python3 tools/build_great_races.py
"""
import json, os, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API = 'https://api.jolpi.ca/ergast/f1/'
UA = {'User-Agent': 'statlab-app/1.0 (fan project)'}

# year, race-name match, headline, cover hook, setup, what happened, why it mattered
RACES = [
  (1951, 'British', 'Ferrari beat the Alfas', 'FER',
   'Alfa Romeo had won every championship race since the series began in 1950.',
   "Froilán González, in a Ferrari, took pole at Silverstone and then beat Juan Manuel Fangio's Alfa Romeo in a straight fight.",
   "It was Ferrari's first world championship win. The team has been winning ever since."),
  (1957, 'German', "Fangio's greatest drive", 'FAN',
   'Fangio started on pole in his Maserati, planning a pit stop for fuel and tyres. The Ferraris of Hawthorn and Collins planned to run non-stop.',
   'A slow pit stop left him almost a minute behind. He broke the lap record again and again around the 22 km Nürburgring, caught both Ferraris and passed Hawthorn on the second-to-last lap.',
   'The win sealed his fifth world title. He later said he had never driven like that before, and never wanted to again.'),
  (1959, 'United States', 'Brabham pushed his car home', 'PUSH',
   'Brabham, Moss and Brooks went to the final round at Sebring all able to win the title.',
   "Moss's gearbox failed early. Brabham led for most of the race, then ran out of fuel on the last lap and pushed his Cooper to the finish line.",
   'He finished fourth, enough for the title. His team-mate Bruce McLaren won, at 22 the youngest Grand Prix winner up to then.'),
  (1961, 'Monaco', 'Moss beat the Ferraris', 'MOS',
   "Ferrari's new 'sharknose' cars were far more powerful. Moss drove a year-old Lotus for a private team.",
   "On Monaco's tight streets he took pole, then held off Ginther's Ferrari, which closed in lap after lap.",
   'Driver skill beat horsepower. It is still remembered as one of the great drives.'),
  (1967, 'Italian', "Clark's impossible comeback", 'CLA',
   'Jim Clark led early at Monza in his Lotus 49.',
   'A puncture cost him a whole lap. He drove back through the field and retook the lead, then his fuel ran low on the last lap and he dropped back.',
   'Surtees and Brabham fought to the line for the win, and Clark held on for the podium. Many call it the best drive of his career.'),
  (1969, 'Italian', 'Four cars, one blink', 'STE',
   'Monza was all straights, so the leaders could slipstream each other for the whole race.',
   'The lead changed again and again. Coming out of the last corner on the last lap, four cars were side by side.',
   'Stewart won by less than a tenth of a second and became world champion.'),
  (1971, 'Italian', 'Won by 0.01 seconds', 'GET',
   'Monza again, still without chicanes: the fastest race on the calendar.',
   "A pack of cars swapped places right to the end. Peter Gethin dived to the front at the final corner.",
   'He won by one hundredth of a second, and the top five were split by six tenths. It was the closest finish in F1 history.'),
  (1976, 'Japanese', 'Hunt vs Lauda, in the rain', 'HUN',
   'Six weeks after his fiery crash at the Nürburgring, Niki Lauda led James Hunt by three points going into the final race.',
   'The race at Fuji started in torrential rain. Lauda pulled in after two laps, saying it was too dangerous. Hunt led, then had to pit for tyres late on and fought back through the field.',
   'Mario Andretti won the race. Hunt finished third and won the title by one point.'),
  (1979, 'French', 'The wheel-banging duel', 'VIL',
   "Renault's turbo car was finally fast enough to win.",
   "Jabouille won for Renault, but nobody watched him. Behind, Villeneuve's Ferrari and Arnoux's Renault fought for second, banging wheels and swapping places on almost every corner of the final laps.",
   'It is still the duel every great wheel-to-wheel fight is compared to.'),
  (1981, 'Spanish', 'Villeneuve held off a train', 'VIL',
   "Villeneuve's Ferrari was fast on the straights but slow in the corners.",
   'For most of the race he kept four quicker cars behind him on the narrow Jarama track, never putting a wheel wrong.',
   'The first five cars crossed the line little more than a second apart.'),
  (1984, 'Monaco', 'Senna arrives', 'SEN',
   'Heavy rain at Monaco. Rookie Ayrton Senna started 13th in the small Toleman team.',
   'He picked off car after car and was closing on leader Alain Prost by seconds a lap when the race was stopped early.',
   'Prost won with half points, and the world had seen Senna for the first time.'),
  (1986, 'Australian', 'A tyre decided the title', 'PRO',
   'Mansell, Piquet and Prost all went to the final race in Adelaide able to win the title. Mansell only needed third.',
   "Running comfortably in third, Mansell's rear tyre exploded at around 290 km/h. Williams pitted Piquet as a precaution.",
   'Prost won the race and took the title, the first driver in more than 25 years to win back-to-back championships.'),
  (1993, 'European', 'The lap of the gods', 'SEN',
   'Donington Park, wet and slippery. Senna started fourth in a McLaren slower than the Williams.',
   'He dropped to fifth at the start, then passed four cars on the opening lap to lead by the end of it.',
   'He went on to lap everyone except second place. That opening lap is often called the greatest ever.'),
  (1996, 'Spanish', "Schumacher's first Ferrari win", 'MSC',
   "Ferrari's car was not a winner, and the race in Barcelona started in heavy rain.",
   'Schumacher made a poor start, then lapped several seconds faster than everyone else in the wet.',
   "He won by over 45 seconds. It was the first win of his Ferrari era."),
  (1998, 'Belgian', 'Chaos at Spa', 'HIL',
   'Spa in the rain. At the first corner, a crash took out 13 cars and the race was stopped.',
   'After the restart, Schumacher led easily until he ran into the back of a slow Coulthard in the spray, losing a wheel.',
   "Damon Hill led Ralf Schumacher home for Jordan's first ever win, a one-two."),
  (2000, 'Belgian', 'The pass of the century', 'HAK',
   'Häkkinen chased Schumacher down at Spa, but the Ferrari would not let him by.',
   'Flat out at 300 km/h, they came up to lap Zonta. Schumacher went one side of him, Häkkinen dived down the other and took the lead.',
   'That one move won the race. It is still voted among the best overtakes ever.'),
  (2005, 'Japanese', 'From 17th to the win', 'RAI',
   'Rain in qualifying left Räikkönen 17th on the grid at Suzuka.',
   'He passed car after car in his McLaren, then caught leader Fisichella in the final laps.',
   'He passed him at the first corner of the final lap to win.'),
  (2008, 'Brazilian', 'Champion for 30 seconds', 'HAM',
   'Massa had to win at home, and Hamilton needed fifth to be champion.',
   'Massa won. Late rain dropped Hamilton to sixth, and Massa\'s family started celebrating. On the final lap, in the last corners, Hamilton passed Glock, who was still on dry tyres.',
   'He finished fifth and won the title by one point, the youngest champion at the time.'),
  (2011, 'Canadian', 'Last to first', 'BUT',
   'Rain, a two-hour stoppage and safety car after safety car: the longest race in F1 history, at over four hours.',
   'Button collided with team-mate Hamilton, took a drive-through penalty and pitted six times, and was last at one point. He then carved his way forward.',
   'On the final lap he pressured Vettel into a slide and took the win.'),
  (2012, 'Brazilian', 'Vettel survives', 'VET',
   'Vettel led Alonso by 13 points at the final race.',
   'On the first lap Vettel was hit, spun and dropped to last with a damaged car. In mixed weather he fought back to sixth.',
   'Alonso finished second, not enough: Vettel won his third title in a row by three points. Button won the race.'),
  (2019, 'German', 'Wet and wild at Hockenheim', 'VER',
   'Rain came and went all afternoon. Hamilton started on pole for Mercedes.',
   'Leaders crashed one after another, Hamilton slid off at the last corner and Mercedes had a terrible day. Vettel came from last to second, and Kvyat took a shock podium for Toro Rosso.',
   'Verstappen kept it on the road and won.'),
  (2020, 'Italian', "Gasly's shock win", 'GAS',
   'Mercedes looked in control at Monza.',
   "A penalty for pitting while the pit lane was closed sent Hamilton back. Then Leclerc's big crash stopped the race. Gasly's AlphaTauri restarted at the front.",
   "He held off Sainz's McLaren to the line by less than half a second. It was the team's first win in 12 years."),
  (2021, 'Abu Dhabi', 'One lap for the title', 'VER',
   'Verstappen and Hamilton arrived level on points. Whoever finished ahead would be champion.',
   'Hamilton led comfortably. A late safety car let Verstappen pit for fresh soft tyres. The race restarted for a single lap.',
   'Verstappen passed Hamilton at Turn 5 and won his first title. The restart decision is still argued about today.'),
  (2024, 'São Paulo', 'Verstappen from 17th', 'VER',
   'A wet weekend. An engine penalty and a red flag in qualifying left Verstappen 17th on the grid.',
   'In heavy rain he gained places at the start, timed a red flag well, and pulled away from everyone.',
   'He won by almost 20 seconds, his best drive of the season. Alpine took a surprise double podium.'),
]

def get(path):
    for i in range(6):
        try:
            time.sleep(1.3)
            return json.load(urllib.request.urlopen(urllib.request.Request(API + path, headers=UA), timeout=60))['MRData']
        except Exception as e:
            print('retry', path, e); time.sleep(10 * (i + 1))
    raise SystemExit('failed ' + path)

def main():
    out, seasons = [], {}
    for year, match, title, hook, setup, what, why in RACES:
        if year not in seasons:
            seasons[year] = get(f'{year}/races/?limit=100')['RaceTable']['Races']
        race = next(r for r in seasons[year] if match in r['raceName'])
        res = get(f"{year}/{race['round']}/results/?limit=100")['RaceTable']['Races'][0]['Results']
        def row(r):
            d = r['Driver']
            gap = r.get('Time', {}).get('time') if r['position'] != '1' else 'Winner'
            if not gap: gap = r['status']
            return {'pos': int(r['position']), 'code': d.get('code') or d['familyName'][:3].upper(), 'name': d['givenName'] + ' ' + d['familyName'],
                    'team': r['Constructor']['name'], 'grid': int(r['grid'] or 0), 'gap': gap, 'pts': float(r['points'])}
        win = row(res[0])
        out.append({'year': year, 'round': int(race['round']), 'race': race['raceName'], 'circuit': race['Circuit']['circuitName'], 'date': race['date'],
                    'title': title, 'hook': hook, 'setup': setup, 'what': what, 'why': why, 'laps': int(res[0]['laps']),
                    'winTime': res[0].get('Time', {}).get('time'), 'podium': [row(r) for r in res[:3]], 'winner': win, 'starters': len(res)})
        print(year, race['raceName'], '→', win['name'], 'from P', win['grid'], '|', [p['gap'] for p in out[-1]['podium']])
    with open(os.path.join(ROOT, 'greatraces.js'), 'w', encoding='utf-8') as f:
        f.write('// Generated by tools/build_great_races.py (stories hand-written; results from Jolpica). Do not edit by hand.\n')
        f.write('window.GREAT_RACES = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('wrote', len(out), 'races')

if __name__ == '__main__':
    main()
