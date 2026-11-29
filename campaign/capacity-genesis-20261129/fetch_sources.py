"""Fetch bounded, pinned MIT research inputs and verify exact bytes."""
from pathlib import Path
from urllib.request import urlopen
import hashlib

ROOT=Path(__file__).resolve().parent / '.cache'
ROOT.mkdir(exist_ok=True)
REV='2d770f48cb79cd8e5eae662a780edcb3ecec6c14'
FILES={
 '16h/rhode_island_model.json':'26f6b7ce643d9e7cfd278e46450d8be80b9f494422ca92cab2203a3d373af840',
 '16h/rhode_island_ac_results.json':'5f257ce2ca48fa6f9d432687c36bff5e791788ceb59622fb705b710ef7ddbfe7',
 '16h/delaware_model.json':'fab5604bf00906d83db7fd4951e8f7c43c663bebf715a87d0ab3f10cb9d301a0',
 '16h/delaware_ac_results.json':'d1f1a3840cf84a32c9474ea4a98299488e84f85a128190190374765eb7733dc9',
 '16h/maryland_model.json':'d39ff477630a7c6376adf68be4e63d0664add2093796567e1c3e33f73b4a5410',
 '16h/maryland_ac_results.json':'6f5788e11f85cce4523ab031a0a21bed1a5ce4c9403bc0580deb33ca1363ba06',
 'LICENSE':'13b0fc4e2bf771907f8d65a841e13963799e09a2656945ba7cdb92ce8bef55d7',
}
for name,sha in FILES.items():
    p=ROOT/name.replace('/','-')
    if p.exists() and hashlib.sha256(p.read_bytes()).hexdigest()==sha:continue
    b=urlopen(f'https://huggingface.co/datasets/microsoft/GridSFM_US_power_grid/resolve/{REV}/{name}',timeout=30).read(500001)
    if hashlib.sha256(b).hexdigest()!=sha:raise ValueError('Source hash mismatch: '+name)
    p.write_bytes(b);print(name,len(b))
