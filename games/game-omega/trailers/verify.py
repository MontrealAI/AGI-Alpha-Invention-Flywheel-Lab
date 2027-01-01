import json, subprocess as sp, sys, os, hashlib, re, base64
from pathlib import Path
def read(cmd):
    return sp.check_output(cmd)
def emit(tag,data):
    s=base64.b64encode(data).decode('ascii')
    print('PREVIEW',tag,len(s))
    for i in range(0,len(s),3600):
        print('JPEG', tag, s[i:i+3600])
def check(lang):
    file='GAME-OMEGA-X-'+lang+'.mp4'
    raw=Path(file).read_bytes()
    obj=json.loads(read(['ffprobe','-v','error','-show_streams','-show_format','-of','json',file]))
    v,a=obj['streams']
    assert [v['codec_name'],v['pix_fmt'],v['width'],v['height'],v['avg_frame_rate'],v['nb_frames']]==['h264','yuv420p',1080,1920,'30/1','720']
    assert [a['codec_name'],a['channels'],a['sample_rate'],a['profile']]==['aac',2,'48000','LC']
    assert abs(float(obj['format']['duration'])-24)<0.05
    assert 0<raw.find(b'moov')<raw.find(b'mdat') and len(raw)<35000000
    assert a['tags']['language']=={'EN':'eng','FR':'fra'}[lang]
    report=sp.run(['ffmpeg','-hide_banner','-nostats','-xerror','-i',file,'-vf','blackdetect=d=0.08:pic_th=0.99:pix_th=0.05,freezedetect=n=-58dB:d=0.6','-af','ebur128=peak=true:framelog=verbose','-f','null','-'],capture_output=True,text=True,check=True).stderr
    alerts=[line for line in report.splitlines() if 'freeze_' in line or 'black_start:' in line]
    print('Motion report',lang,alerts[:10])
    loud=float(re.findall(r'I:\s+([\d.-]+) LUFS',report)[-1])
    peak=float(re.findall(r'Peak:\s+([\d.-]+) dBFS',report)[-1])
    assert -17 < loud < -12 and peak < 0.0, (loud,peak)
    hashcode=hashlib.sha256(raw).hexdigest()
    print('MASTER',file,len(raw),v['profile'],v['nb_frames'],v['avg_frame_rate'],v['bit_rate'],a['bit_rate'],loud,peak,hashcode)
    sheet=read(['ffmpeg','-v','error','-i',file,'-vf',"select='eq(n,0)+eq(n,14)+eq(n,33)+eq(n,50)+eq(n,69)+eq(n,140)+eq(n,221)+eq(n,302)+eq(n,377)+eq(n,465)+eq(n,562)+eq(n,618)+eq(n,665)+eq(n,719)',scale=198:352,tile=7x2",'-frames:v','1','-q:v','3','-f','image2pipe','-c:v','mjpeg','-'])
    emit('encoded'+lang,sheet)
    if lang=='EN':
        audio=read(['ffmpeg','-v','error','-i',file,'-vn','-ac','1','-ar','32000','-c:a','libmp3lame','-b:a','96k','-f','mp3','-'])
        emit('listen',audio)
    assert not alerts, alerts[:5]
    return dict(filename=file,bytes=len(raw),sha256=hashcode,integrated_lufs=loud,true_peak=peak,video=v['codec_name'],fps=v['avg_frame_rate'],frames=int(v['nb_frames']),audio=a['codec_name'],duration=obj['format']['duration'])
masters=[check(l) for l in ('EN','FR')]
Path('masters.json').write_text(json.dumps(masters,indent=2)+'\n')
