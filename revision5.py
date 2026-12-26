#!/usr/bin/env python3
"""392 visual-only follow-up: legacy layout, local loading decoration and native optics."""
import argparse,pathlib,shutil,base64
p=argparse.ArgumentParser();p.add_argument('source',type=pathlib.Path);p.add_argument('--native-smali-dir',type=pathlib.Path,required=True);a=p.parse_args()
root=a.source.resolve();here=pathlib.Path(__file__).resolve().parent;w=root/'smali/com/reactnativecommunity/webview'
def must(s,old,new):
 if old not in s:raise ValueError('Missing '+old[:100])
 return s.replace(old,new,1)
def edit(f,fn):
 s=f.read_text();n=fn(s)
 if n!=s:f.write_text(n)
edit(root/'apktool.yml',lambda s:must(s,'versionCode: 391','versionCode: 392'))
for f in w.glob('NM*.smali'):edit(f,lambda s:s.replace('APP_BUILD:I = 0x187','APP_BUILD:I = 0x188').replace('1.0 (Build 391)','1.0 (Build 392)'))
classes=[f for f in a.native_smali_dir.rglob('*.smali') if f.name.startswith(('SPGlassDock','GlassOptics'))]
if len(classes)<3:raise RuntimeError('Native optical classes missing')
for f in w.glob('SPGlassDock*.smali'):f.unlink()
for f in w.glob('GlassOptics*.smali'):f.unlink()
for f in classes:shutil.copyfile(f,w/f.name)
def js(s):
 s=must(s,'const NM_BUILD = 391;','const NM_BUILD = 392;')
 s=must(s,(here/'provider_revision4.js').read_text(),(here/'provider_revision5.js').read_text())
 s=must(s,(here/'native_glass_dock.js').read_text(),(here/'native/v392/native_glass_dock.js').read_text())
 mark='data:image/png;base64,'+base64.b64encode((root/'assets/sp_mark.png').read_bytes()).decode()
 return s+'\n'+(here/'player_brand_revision5.js').read_text().replace('__SP_LOADING_MARK__',mark)+'\n'
edit(root/'assets/enhancer.js',js)
print('Prepared Build 392 local visual patch.')
