import json, pathlib, wave, subprocess, tempfile, hashlib, struct, math, re
import numpy as np
from piper import PiperVoice, SynthesisConfig
from imageio_ffmpeg import get_ffmpeg_exe
model=pathlib.Path('/tmp/faber/pt_BR-faber-medium.onnx')
expected={'pt_BR-faber-medium.onnx':'75e913eb463db0b6ac7ddf68d3e4c9ac19ace36dc3b710a81039b448352b8ffc','pt_BR-faber-medium.onnx.json':'6b6801319e5a70aa4d75c63343515f55d1cd671ecd1ac511586bc16216812261'}
for filename,sha in expected.items():
    assert hashlib.sha256((model.parent/filename).read_bytes()).hexdigest()==sha
voice=PiperVoice.load(str(model))
config=SynthesisConfig(length_scale=1.09, noise_scale=0.48, noise_w_scale=0.45)
# Inspect the existing model without modifying the original binary.
with open('assets/panda.glb','rb') as f:
    header=f.read(12); size,kind=struct.unpack('<II',f.read(8)); gltf=json.loads(f.read(size))
print('PANDA NODES:',json.dumps([n.get('name','') for n in gltf.get('nodes',[])],ensure_ascii=False))
print('PANDA MORPHS:',json.dumps([{'name':m.get('name'),'targets':m.get('extras',{}).get('targetNames',[]),'count':max([len(p.get('targets',[])) for p in m.get('primitives',[])]+[0])} for m in gltf.get('meshes',[])],ensure_ascii=False))
texts=json.loads(pathlib.Path('scripts/cookie-narration.json').read_text(encoding='utf-8'))
out=pathlib.Path('assets/voice-faber-v2');out.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    for i,text in enumerate(texts,1):
        wav=pathlib.Path(tmp)/f'{i:02}.wav'
        with wave.open(str(wav),'wb') as f: voice.synthesize_wav(text,f,syn_config=config)
        with wave.open(str(wav),'rb') as f:
            rate=f.getframerate(); pcm=np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').astype(np.float32)/32768
        assert len(pcm)>rate and np.isfinite(pcm).all()
        hop=round(rate/60); win=round(rate*.036); rms=[]; zcr=[]
        for n in range(0,len(pcm),hop):
            x=pcm[max(0,n-win//2):min(len(pcm),n+win//2)]
            rms.append(float(np.sqrt(np.mean(x*x))))
            zcr.append(float(np.mean(x[1:]*x[:-1]<0)) if len(x)>1 else 0.)
        ref=max(.035,float(np.percentile(rms,90))); frames=[]; old=0.
        for r,z in zip(rms,zcr):
            target=min(1,max(0,(r/ref-.075)/.85))**.62
            old+=(target-old)*(.64 if target>old else .47)
            frames.append([round(old,3),round(min(1,z*6),3)])
        duration=len(pcm)/rate
        (out/f'{i:02}.json').write_text(json.dumps({'fps':rate/hop,'duration':duration,'frames':frames},separators=(',',':')),encoding='utf-8')
        mp3=out/f'{i:02}.mp3'
        subprocess.run([get_ffmpeg_exe(),'-hide_banner','-loglevel','error','-y','-i',str(wav),'-af','loudnorm=I=-17:TP=-2:LRA=8','-ac','1','-ar','44100','-codec:a','libmp3lame','-b:a','96k',str(mp3)],check=True)
        assert mp3.stat().st_size>4000 and max(v[0] for v in frames)>.5
        print(f'{i:02}: {duration:.2f}s; {len(frames)} lip frames; {mp3.stat().st_size} bytes')
(out/'README.md').write_text('Faber original, arquivos verificados por SHA-256. Dicção revisada, ritmo 9% mais lento, envelope de voz a 60 Hz.\\n',encoding='utf-8')
