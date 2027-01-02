"""Decode frames and check every QR module against the encoded invitation."""
import sys, subprocess, json, hashlib
from pathlib import Path
DIR=Path(sys.argv[1])
site=Path('../../docs/research/infinite-evolution/living-singularity')
report=[]
for lang in ('EN','FR'):
    target='https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/living-singularity/index.html?lang='+lang.lower()+'&film=1'
    matrix=json.loads((DIR/('qr-'+lang+'.json')).read_text())
    for media in (site/(lang+'.mp4'),DIR/('Living-Singularity-'+lang+'.mp4')):
        m=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=codec_name,duration,nb_frames,width,height,channels:format_tags=title,comment','-of','json',media]))
        v,a=m['streams']
        assert (v['codec_name'],v['nb_frames'],v['width'],v['height'])==('h264','660',1080,1920)
        assert a['codec_name']=='aac' and a['channels']==2
        assert m['format']['tags']['comment']==target
        data=media.read_bytes()
        assert data.index(b'moov')<data.index(b'mdat')
        frame=subprocess.check_output(['ffmpeg','-loglevel','error','-ss','20.5','-i',media,'-frames:v','1','-f','rawvideo','-pix_fmt','gray','-'])
        n=len(matrix)
        for j in range(-4,n+4):
            for i in range(-4,n+4):
                pixel=frame[1080*(1154+(4+j)*8+4)+540-4*n+i*8+4]
                dark=0<=j<n and 0<=i<n and bool(matrix[j][i])
                assert (pixel<126)==dark
        report.append(dict(file=media.name,sha256=hashlib.sha256(data).hexdigest(),bytes=len(data),invitation=target,verifiedModules=(n+8)**2,tracks=[v,a]))
print(json.dumps(report,indent=2))
