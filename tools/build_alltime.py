"""Builds alltime.js (window.ALLTIME): career stats for every podium finisher and every team, 1950 to now, from Jolpica.

    python3 tools/build_alltime.py          # resumes: skips what is already saved in tools/.alltime_cache.json
    python3 tools/build_alltime.py --fresh  # start over

Per season: full driver standings (points, position, wins, team), race results P2 and P3 (podiums), grid P1 (poles,
i.e. who started first), constructor standings (1958+). Then race starts for each podium finisher and the current grid.
Jolpica allows ~500 requests an hour without a key, so a full build takes about an hour; progress is cached.
"""
import json, os, sys, time, urllib.request, urllib.error
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, 'tools', '.alltime_cache.json')
UA = {'User-Agent': 'statlab-app/1.0 (fan project)'}
API = 'https://api.jolpi.ca/ergast/f1/'

def get(path):
    for i in range(8):
        try:
            time.sleep(1.3)
            return json.load(urllib.request.urlopen(urllib.request.Request(API + path, headers=UA), timeout=60))['MRData']
        except urllib.error.HTTPError as e:
            wait = 60 if e.code == 429 else 5 + 5 * i
            print('  retry', e.code, path, 'in', wait, 's', file=sys.stderr, flush=True); time.sleep(wait)
        except Exception as e:
            print('  retry', e, path, file=sys.stderr, flush=True); time.sleep(5 + 5 * i)
    raise SystemExit('failed: ' + path)

def main():
    C = {} if '--fresh' in sys.argv or not os.path.exists(CACHE) else json.load(open(CACHE))
    save = lambda: json.dump(C, open(CACHE, 'w'))
    years = list(range(1950, date.today().year + 1))
    for y in years:
        k = str(y)
        if k in C.get('seasons', {}):
            continue
        st = get(f'{y}/driverStandings/?limit=100')['StandingsTable']['StandingsLists']
        if not st:
            print(y, 'no standings yet'); continue
        rows = [{'id': x['Driver']['driverId'], 'n': x['Driver']['givenName'] + ' ' + x['Driver']['familyName'], 'nat': x['Driver'].get('nationality', ''),
                 'dob': x['Driver'].get('dateOfBirth', ''), 'pos': int(x.get('position') or x.get('positionText', '0').isdigit() and x['positionText'] or 0) if x.get('position') else 0,
                 'pts': float(x['points']), 'w': int(x['wins']), 'team': [c['name'] for c in x.get('Constructors', [])]} for x in st[0]['DriverStandings']]
        res = {}
        for tag, path in (('p2', f'{y}/results/2/?limit=100'), ('p3', f'{y}/results/3/?limit=100'), ('pole', f'{y}/grid/1/results/?limit=100')):
            res[tag] = [r['Results'][0]['Driver']['driverId'] for r in get(path)['RaceTable']['Races'] if r.get('Results')]
        cons = []
        if y >= 1958:
            cs = get(f'{y}/constructorStandings/?limit=100')['StandingsTable']['StandingsLists']
            if cs:
                cons = [{'id': x['Constructor']['constructorId'], 'n': x['Constructor']['name'], 'nat': x['Constructor'].get('nationality', ''),
                         'pos': int(x['position']) if x.get('position') else 0, 'pts': float(x['points']), 'w': int(x['wins'])} for x in cs[0]['ConstructorStandings']]
        C.setdefault('seasons', {})[k] = {'rounds': int(st[0]['round']), 'drivers': rows, 'cons': cons, **res, 'final': y < date.today().year}
        save(); print(y, len(rows), 'drivers', flush=True)
    # who gets a career page: every podium finisher, every champion, and everyone in the latest season
    seasons = C['seasons']
    latest = max(seasons, key=int)
    keep = set(seasons[latest] and [d['id'] for d in seasons[latest]['drivers']])
    for s in seasons.values():
        keep.update(s['p2']); keep.update(s['p3'])
        keep.update(d['id'] for d in s['drivers'] if d['w'] > 0 or d['pos'] == 1)
    for i, d in enumerate(sorted(keep)):
        if d in C.get('starts', {}):
            continue
        C.setdefault('starts', {})[d] = int(get(f'drivers/{d}/results/?limit=1')['total'])
        if i % 10 == 0:
            save(); print('starts', i, '/', len(keep), flush=True)
    save()
    build(C, keep)

def build(C, keep):
    seasons = C['seasons']
    drivers, teams = {}, {}
    for y in sorted(seasons, key=int):
        s = seasons[y]
        for d in s['drivers']:
            if d['id'] not in keep:
                continue
            x = drivers.setdefault(d['id'], {'n': d['n'], 'nat': d['nat'], 'dob': d['dob'], 'seasons': [], 'teams': [], 'titles': [], 'wins': 0, 'podiums': 0, 'poles': 0, 'pts': 0, 'best': 99, 'by': {}})
            x['seasons'].append(int(y)); x['wins'] += d['w']; x['pts'] += d['pts']
            if d['pos']:
                x['best'] = min(x['best'], d['pos'])
            if d['pos'] == 1 and s.get('final'):
                x['titles'].append(int(y))
            for t in d['team']:
                if t not in x['teams']:
                    x['teams'].append(t)
            x['by'][y] = [d['pos'], d['w'], d['pts']]
        for tag in ('p2', 'p3'):
            for did in s[tag]:
                if did in drivers:
                    drivers[did]['podiums'] += 1
        for did in s['pole']:
            if did in drivers:
                drivers[did]['poles'] += 1
        for c in s['cons']:
            t = teams.setdefault(c['id'], {'n': c['n'], 'nat': c['nat'], 'seasons': [], 'titles': [], 'wins': 0, 'pts': 0, 'best': 99})
            t['seasons'].append(int(y)); t['wins'] += c['w']; t['pts'] += c['pts']; t['best'] = min(t['best'], c['pos'] or 99)
            if c['pos'] == 1 and s.get('final'):
                t['titles'].append(int(y))
    for x in drivers.values():
        x['podiums'] += x['wins']; x['pts'] = round(x['pts'], 1)
    for k, x in drivers.items():
        x['starts'] = C.get('starts', {}).get(k, 0)
    for t in teams.values():
        t['pts'] = round(t['pts'], 1)
    out = {'from': min(map(int, seasons)), 'to': max(map(int, seasons)), 'drivers': drivers, 'teams': teams}
    with open(os.path.join(ROOT, 'alltime.js'), 'w', encoding='utf-8') as f:
        f.write('// Generated by tools/build_alltime.py (Jolpica). Do not edit by hand.\n')
        f.write('window.ALLTIME = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('wrote alltime.js:', len(drivers), 'drivers,', len(teams), 'teams')

if __name__ == '__main__':
    main()
