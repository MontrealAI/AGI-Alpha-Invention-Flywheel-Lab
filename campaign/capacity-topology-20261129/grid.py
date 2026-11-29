"""Retain the original DC constructor; load explicit source snapshots/topologies."""
from pathlib import Path
import hashlib
import json
import sys
import numpy as np

HERE = Path(__file__).resolve().parent
GENESIS = HERE.parent / 'capacity-genesis-20261129'
sys.path.insert(0, str(GENESIS))
from probe import Grid as OriginalGrid

REVISION = '2d770f48cb79cd8e5eae662a780edcb3ecec6c14'
INPUTS = {
    '16h/maryland_model.json': 'd39ff477630a7c6376adf68be4e63d0664add2093796567e1c3e33f73b4a5410',
    '16h/maryland_ac_results.json': '6f5788e11f85cce4523ab031a0a21bed1a5ce4c9403bc0580deb33ca1363ba06',
    '04h/maryland_model.json': '378bb05267d9b8e9bdd5bda4e8f4e96c5ae8ce60033b83fc4e2e0d6c26b6d7ed',
    '04h/maryland_ac_results.json': 'd3b5d822520dfde8b1b36adcfa28acacabdc9a04cf2201327218ccd4ecda4632',
}

class Grid(OriginalGrid):
    def __init__(self, hour='16h', removed=(), cache=None):
        if hour not in ('16h', '04h'):
            raise ValueError('Unknown registered snapshot')
        cache = Path(cache or HERE / '.cache')
        self.state = 'maryland-' + hour
        self.hour = hour
        self.removed = tuple(removed)
        def read(kind):
            name = f'{hour}/maryland_{kind}.json'
            raw = (cache / name.replace('/', '-')).read_bytes()
            if hashlib.sha256(raw).hexdigest() != INPUTS[name]:
                raise ValueError('Pinned input hash mismatch: ' + name)
            return json.loads(raw)
        self.d, self.ac = read('model'), read('ac_results')
        if self.d['dcline']:
            raise ValueError('This registered case excludes HVDC links')
        if len(set(removed)) != len(removed):
            raise ValueError('Repeated removed branch')
        for k in removed:
            b = self.d['branch'].get(str(k))
            if not b or not b['br_status']:
                raise ValueError('Removed branch is not originally active')
            b['br_status'] = 0
        self.ids = sorted(self.d['bus'], key=int)
        self.ix = {int(b): i for i, b in enumerate(self.ids)}
        self.buses = [self.d['bus'][b] for b in self.ids]
        self.gids = sorted((k for k,v in self.d['gen'].items() if v['gen_status']), key=int)
        self.gens = [self.d['gen'][k] for k in self.gids]
        self.br = [v for k,v in sorted(self.d['branch'].items(), key=lambda kv:int(kv[0])) if v['br_status']]
        self.n, self.m, self.base = len(self.ids), len(self.gens), self.d['baseMVA']
        self.P, self.Q = np.zeros(self.n), np.zeros(self.n)
        for l in self.d['load'].values():
            if l.get('status', 1):
                self.P[self.ix[l['load_bus']]] += l['pd']
                self.Q[self.ix[l['load_bus']]] += l['qd']
        self.G = np.zeros((self.n, self.m))
        for i,g in enumerate(self.gens): self.G[self.ix[g['gen_bus']], i] = 1
        self.inc = np.zeros((len(self.br), self.n))
        for i,b in enumerate(self.br):
            self.inc[i, self.ix[b['f_bus']]] = 1
            self.inc[i, self.ix[b['t_bus']]] = -1
        self.b = np.array([1 / b['br_x'] / b.get('tap', 1) for b in self.br])
        self.phase = np.array([b.get('shift', 0) for b in self.br])
        self.rate = np.array([b['rate_a'] for b in self.br])
        self.refs = [i for i,b in enumerate(self.buses) if b['bus_type'] == 3] or [0]
        self.genbounds = [(g['pmin'], g['pmax']) for g in self.gens]
        self.dcids, self.dclines, self.cache = [], [], {}
