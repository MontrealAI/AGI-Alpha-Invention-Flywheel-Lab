'use strict';
// node tests/share-film.cjs films en media
// Transcode only the video stream for the repository. Keep the mixer audio.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync:exec}=require('node:child_process'),crypto=require('node:crypto');
const [base,lang,folder='media']=process.argv.slice(2);
assert(base&&['en','fr'].includes(lang));
const file='Stellar-Ascension-'+lang.toUpperCase()+'.mp4',original=path.resolve(base,file),output=path.resolve(folder,file);
const record=JSON.parse(fs.readFileSync(path.join(base,lang,'flight-film.json')));
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
assert.equal(sha(original),record.videoSha256);
assert(record.log.some(a=>a.pupil?.full&&a.pupil.stars>0));
assert.equal(record.log.at(-1).sectors,12);
assert.notEqual(output,original);fs.mkdirSync(folder,{recursive:true});
const seconds=record.frames/record.fps;
const peak=Math.min(1800,Math.floor(48000/seconds-175));
assert(peak>=800);
exec('ffmpeg',['-nostdin','-y','-v','error','-threads','1','-i',original,
 '-map','0:v:0','-map','0:a:0','-c:v','libx264','-crf','20','-preset','medium','-threads','2',
 '-maxrate',peak+'k','-bufsize','1700k','-pix_fmt','yuv420p','-movflags','+faststart','-c:a','copy',output]);
const streams=JSON.parse(exec('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height,channels,sample_rate,nb_frames,duration,avg_frame_rate','-of','json',output])).streams;
assert.equal(streams[0].codec_name,'h264');assert.equal(streams[1].codec_name,'aac');
assert.equal(+streams[0].nb_frames,record.frames);assert.equal(streams[1].channels,2);
assert(Math.abs(+streams[1].duration-seconds)<.1);
const vol=require('node:child_process').spawnSync('ffmpeg',['-nostdin','-v','info','-i',output,'-vn','-af','volumedetect','-f','null','-'],{encoding:'utf8'});
assert.equal(vol.status,0);
const levels=vol.stderr.match(/(?:mean|max)_volume: [-.0-9]+ dB/g);
assert(levels&&levels.length===2&&parseFloat(levels[1].split(' ')[1])>-45);
exec('ffmpeg',['-nostdin','-v','error','-xerror','-threads','1','-i',output,'-f','null','-']);
console.log(JSON.stringify({game:record.sha256,master:record.videoSha256,file,bytes:fs.statSync(output).size,sha256:sha(output),
  streams,levels,seconds,flights:record.total,peakKbps:peak,full:record.log.find(x=>x.pupil?.full).r},null,2))
