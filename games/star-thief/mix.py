import json, numpy as np, pathlib as pt, subprocess as sp
p=pt.Path(__import__('sys').argv[1])
s=48000
def decode(src):
 return np.frombuffer(sp.check_output(['ffmpeg','-loglevel','error','-i',str(src),'-ar','48000','-ac','2','-f','f32le','-']),np.float32).reshape(-1,2)
music=decode('chase.mp3')[4*s:22*s].copy()
t=np.arange(len(music))/s
music*=np.minimum(1,np.minimum((18-t)/.5,t/.008))[:,None]
out=np.zeros_like(music,dtype=np.float64)
rng=np.random.default_rng(8202)
def chirp(at,seconds,f0,f1,power=.1,pan=0,noise=0,ring=0):
 i=round(at*s)
 if i<0 or i>=len(out):return
 n=min(round(s*seconds),len(out)-i)
 a=np.arange(n)/s/seconds
 v=np.cumsum(2*np.pi/s*f0*(f1/f0)**a)
 env=(1-a)**(2.5 if not ring else 1.6)*np.minimum(1,a*seconds*240)
 z=np.sin(v)+ring*.24*np.sin(v*2.01)
 if noise:
  u=rng.normal(0,1,n)
  z=z*(1-noise)+noise*np.convolve(u,np.ones(7)/4,mode='same')
 out[i:i+n]+=((power*env*z)[:,None]*np.array([np.sqrt(1-pan),np.sqrt(1+pan)])[None,:])
def strike(at,pan=0):
 chirp(at,.285,135,39,.3,pan,.03);chirp(at,.2,840,98,.16,pan,.7)
 chirp(at+.03,.45,345,1400,.11,-pan,0,.6)
def flash(at):
 chirp(at,.32,340,1610,.105,.22,.04,1);chirp(at+.05,.45,670,1800,.1,-.22,.03,1)
for at,kind,pilot,n in json.loads((p/'timing-EN.json').read_text()):
 pan=.45 if pilot else -.45
 if kind=='take':chirp(at,.2,790,1410,.11,pan,.02,1)
 if kind=='bank':
  strike(at,pan)
  if not pilot:flash(at+.012)
 if kind=='steal':
  strike(at,pan)
  chirp(at-.12,.39,185,1455,.19,pan,.57)
  chirp(at,.44,1480 if pilot else 330,154 if pilot else 1900,.172,-pan,.02,1)
music*=np.interp(t,[0,2.6,2.84,3.78,4,9.9,10.28,11.2,11.5,17,18],[1,1,.19,.21,1,1,.31,.3,1,1,0])[:,None]
strike(0);chirp(2.8,1.5,1750,140,.2,0,.44)
for i in range(11):chirp(2.78+i*.1,.14,1520-i*110,240,.13,(i%2-.5)*1.1,.2)
strike(4);flash(4);chirp(10.6,.37,92,42,.37);chirp(11.03,.42,84,42,.36)
for at in [12.55,14.02]:strike(at);flash(at+.02);chirp(at+.05,.9,106,50,.19,0,.07)
for shift,level in [(.076,.18),(.167,.117),(.329,.065)]:
 n=round(s*shift);out[n:]+=out[:-n,::-1]*level
mix=np.tanh((music*.94+out*.98)*1.26)*.93
(p/'mix.raw').write_bytes(mix.astype('<f4').tobytes())
print('peak',np.max(np.abs(mix)), 'rms',np.mean(mix**2)**.5)
