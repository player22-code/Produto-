import json, pathlib, wave, subprocess, tempfile, hashlib
from piper import PiperVoice
from imageio_ffmpeg import get_ffmpeg_exe

model = pathlib.Path('/tmp/faber/pt_BR-faber-medium.onnx')
expected = {'pt_BR-faber-medium.onnx':'75e913eb463db0b6ac7ddf68d3e4c9ac19ace36dc3b710a81039b448352b8ffc','pt_BR-faber-medium.onnx.json':'6b6801319e5a70aa4d75c63343515f55d1cd671ecd1ac511586bc16216812261'}
for filename, sha in expected.items():
    path = model.parent / filename
    if hashlib.sha256(path.read_bytes()).hexdigest() != sha:
        raise RuntimeError('Model differs from uploaded file: ' + filename)
voice = PiperVoice.load(str(model))
source = pathlib.Path('cyber-code.js').read_text(encoding='utf-8').split('export const MODULES = ',1)[1].strip().removesuffix(';')
modules = json.loads(source)
assert len(modules) == 8
out = pathlib.Path('assets/voice-faber'); out.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    for i, module in enumerate(modules, 1):
        text = module['description'].replace('Cookie', 'Cúqui').replace('Google', 'Gúgol')
        wav = pathlib.Path(tmp) / f'{i:02}.wav'
        with wave.open(str(wav),'wb') as f:
            voice.synthesize_wav(text, f)
        with wave.open(str(wav),'rb') as f:
            assert f.getnframes() > f.getframerate()
        mp3 = out / f'{i:02}.mp3'
        subprocess.run([get_ffmpeg_exe(),'-hide_banner','-loglevel','error','-y','-i',str(wav),'-af','loudnorm=I=-17:TP=-2:LRA=8','-ac','1','-ar','44100','-codec:a','libmp3lame','-b:a','80k',str(mp3)], check=True)
        assert mp3.stat().st_size > 4000
        print(f'{module["title"]}: {mp3.stat().st_size} bytes')
(out/'README.md').write_text('Cookie: Piper pt_BR-faber-medium. Model source: https://huggingface.co/rhasspy/piper-voices/tree/main/pt/pt_BR/faber/medium . Dataset CC0. Original model and config SHA-256 verified against supplied files. Audio generated from the public presentation script.\\n',encoding='utf-8')
