import json, numpy as np, pathlib as pt, subprocess as sp
p=pt.Path(__import__('sys').argv[1])
s=48000
def decode(src):
 return np.frombuffer(sp.check_output(['ffmpeg','-loglevel','error','-i',str(src),'-ar','48000','-ac','2','-f','f32le','-']),np.float32).reshape(-1,2)
music=decode('light.mp3')[:22*s].copy()
t=np.arange(len(music))/s
music*=np.minimum(1,np.minimum((22-t)/.5,t/.008))[:,None]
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
for i,kind,pilot in json.loads((p/'EN.json').read_text()):
 at=i/30
 pan=.39*np.sin(2.4*pilot)
 if kind=='heart':
  strike(at,pan);flash(at+.017);chirp(at,.35,82,40,.19)
 elif kind=='birth':
  chirp(at,.155,465,1220,.15,pan,.04,1);chirp(at+.062,.17,1280,1640,.10,-pan,.035,1)
 else:chirp(at,.16,960+pilot*7,530,.09,pan,.02,.65)
chirp(.015,.52,150,76,.112);chirp(.41,.50,196,1564,.135,0,.43)
for at in [3.28,7.17,15.94,17.85]:strike(at)
for at in [5.33,7.10,9.33,12.59,15.88,17.78]:chirp(at-.063,.32,360,99,.135,0,.72)
chirp(6.57,.31,398,160,.094,0,.1)
flash(15.97);chirp(16.02,1.55,146,55,.13,.16,.032);flash(17.91)
for shift,level in [(.075,.15),(.165,.117),(.315,.06)]:
 n=round(s*shift);out[n:]+=out[:-n,::-1]*level
mix=np.tanh((music*.86+out*.86)*1.29)*.94
(p/'mix.raw').write_bytes(mix.astype('<f4').tobytes())
print('peak',np.max(np.abs(mix)), 'rms',np.mean(mix**2)**.5)
