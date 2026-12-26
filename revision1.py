#!/usr/bin/env python3
"""Snuggle Play 1.0 UI correction; preserves the Android signing/application identity."""
import base64, pathlib, re,sys,shutil
root=pathlib.Path(sys.argv[1]);here=pathlib.Path(__file__).resolve().parent;w=root/'smali/com/reactnativecommunity/webview'
def edit(p,fn):
 s=p.read_text();t=fn(s)
 if s!=t:p.write_text(t)
# Visible independent version; monotonically increase code from 387 for installing over 3.8.7.
edit(root/'apktool.yml',lambda s:re.sub(r'(?m)^  versionCode: .*','  versionCode: 388',re.sub(r'(?m)^  versionName: .*','  versionName: "1.0"',s)))
# Original S mark and clean animation, preserve native completion bridge.
(root/'assets/sp_mark.png').write_bytes(base64.b64decode((here/'snuggle-mark.base64').read_text()))
shutil.copyfile(here/'splash_v1.html',root/'assets/nm_intro.html')
for f in w.glob('NM*.smali'):
 def native(s):
  s=s.replace('3.8.6 (Build 386)','1.0 (Build 388)').replace('3.8.6 (Beta 2)','1.0 (Stable)').replace('3.8.6','1.0').replace('NetMirror v1.0','Snuggle Play v1.0').replace('Beta 2','Stable')
  if f.name=='NMSettingsStore.smali':s=s.replace('APP_BUILD:I = 0x182','APP_BUILD:I = 0x184')
  if f.name=='NMUpdateManager.smali':s=s.replace('NetMirror-Android/3.6.8','SnugglePlay-Android/1.0').replace('const-string p0, "3.6.8"','const-string p0, "1.0"')
  return s
 edit(f,native)
def js(s):
 s=s.replace("const NM_VERSION = '3.8.5-beta.1';","const NM_VERSION = '1.0';").replace('const NM_BUILD = 385;','const NM_BUILD = 388;').replace("const NM_CHANNEL = 'Beta 1';","const NM_CHANNEL = 'Stable';").replace("'NetMirror v' + NM_VERSION","'Snuggle Play v' + NM_VERSION")
 # Existing front-end controls stay intact; replace only the previous custom presentation overlay.
 old=(here/'ui_overhaul.js').read_text()
 new=(here/'ui_revision.js').read_text()
 if old in s:s=s.replace(old,new,1)
 elif new not in s:raise RuntimeError('Could not locate previous presentation overlay')
 # Reinstall the theme styles as an overlay with the Android colors already supplied by the native bridge.
 oldtheme=(here/'theme_overhaul.js').read_text()
 newtheme=(here/'theme_revision.js').read_text()
 if oldtheme in s:s=s.replace(oldtheme,newtheme,1)
 elif newtheme not in s: s+='\n'+newtheme+'\n'
 glass=here/'glass_refraction.js'
 if glass.exists() and glass.read_text() not in s:s+='\n'+glass.read_text()+'\n'
 return s
edit(root/'assets/enhancer.js',js)
print('Version 1.0 / code 388 and new launch animation applied.')
