#!/usr/bin/env python3
"""Build 393: consolidated local UI shell and stable native glass; no new media/provider endpoints."""
import argparse,pathlib,shutil,base64
p=argparse.ArgumentParser();p.add_argument('source',type=pathlib.Path);p.add_argument('--native-smali-dir',type=pathlib.Path,required=True);a=p.parse_args()
root=a.source.resolve();here=pathlib.Path(__file__).resolve().parent;w=root/'smali/com/reactnativecommunity/webview'
def must(s,old,new):
 if old not in s:raise ValueError('Missing '+old[:100])
 return s.replace(old,new,1)
def edit(f,fn):
 s=f.read_text();n=fn(s)
 if n!=s:f.write_text(n)
edit(root/'apktool.yml',lambda s:must(s,'versionCode: 392','versionCode: 393'))
for f in w.glob('NM*.smali'):edit(f,lambda s:s.replace('APP_BUILD:I = 0x188','APP_BUILD:I = 0x189').replace('1.0 (Build 392)','1.0 (Build 393)'))
classes=[f for f in a.native_smali_dir.rglob('*.smali') if f.name.startswith(('SPGlassDock','GlassOptics'))]
if len(classes)<3:raise RuntimeError('Native optical classes missing')
for f in w.glob('SPGlassDock*.smali'):f.unlink()
for f in w.glob('GlassOptics*.smali'):f.unlink()
for f in classes:shutil.copyfile(f,w/f.name)
def js(s):
 s=must(s,'const NM_BUILD = 392;','const NM_BUILD = 393;')
 s=must(s,(here/'provider_revision5.js').read_text(),(here/'provider_revision393.js').read_text())
 s=must(s,(here/'ui_revision4.js').read_text(),(here/'ui_revision393.js').read_text())
 s=must(s,(here/'native/v392/native_glass_dock.js').read_text(),(here/'native/v393/native_glass_dock.js').read_text())
 # Only one optical renderer on Android; SVG filter is retained as reference in source for browser demos.
 s=must(s,(here/'glass_refraction.js').read_text(),'/* Build 393 Android uses native optical dock only. */')
 mark='data:image/png;base64,'+base64.b64encode((root/'assets/sp_mark.png').read_bytes()).decode()
 old=(here/'player_brand_revision5.js').read_text().replace('__SP_LOADING_MARK__',mark)
 new=(here/'player_brand_revision6.js').read_text().replace('__SP_LOADING_MARK__',mark)
 return must(s,old,new)
edit(root/'assets/enhancer.js',js)
print('Prepared Build 393 consolidated local shell.')
