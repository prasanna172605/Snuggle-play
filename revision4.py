#!/usr/bin/env python3
"""Build 391: provider layout, real touch routing and native, local optical dock.
Existing sources/access/streaming endpoints are not changed.
"""
import pathlib,argparse,shutil
p=argparse.ArgumentParser();p.add_argument('source',type=pathlib.Path);p.add_argument('--native-smali-dir',type=pathlib.Path,required=True);a=p.parse_args();root=a.source.resolve();here=pathlib.Path(__file__).resolve().parent;w=root/'smali/com/reactnativecommunity/webview'
def must(s,old,new):
 if old not in s:raise ValueError("Missing "+old[:100])
 return s.replace(old,new,1)
def edit(f,fn):
 s=f.read_text();n=fn(s)
 if n!=s:f.write_text(n)
edit(root/'apktool.yml',lambda s:must(s,'versionCode: 390','versionCode: 391'))
for f in w.glob('NM*.smali'):
 edit(f,lambda s:s.replace('APP_BUILD:I = 0x186','APP_BUILD:I = 0x187').replace('1.0 (Build 390)','1.0 (Build 391)'))
classes=[f for f in a.native_smali_dir.rglob('*.smali') if f.name.startswith(('SPGlassDock','GlassOptics'))]
if len(classes)<3:raise RuntimeError('Native optical classes missing')
for f in classes:shutil.copyfile(f,w/f.name)
def bridge(s):
 if '->setNativeGlassDock(' in s or '.method public setNativeGlassDock(' in s:raise RuntimeError('Native optical bridge already exists.')
 s=must(s,'    iget-object v0, p0, Lcom/reactnativecommunity/webview/NetMirrorBridge;->mActivity:Landroid/app/Activity;\n\n    invoke-static {v0}, Lcom/reactnativecommunity/webview/PlayerOrientationHelper;->enterPlayer(Landroid/app/Activity;)V','    iget-object v0, p0, Lcom/reactnativecommunity/webview/NetMirrorBridge;->mActivity:Landroid/app/Activity;\n\n    const-string v1,"{\\"enabled\\":false}"\n    invoke-static {v0,v1},Lcom/reactnativecommunity/webview/SPGlassDock;->update(Landroid/app/Activity;Ljava/lang/String;)V\n\n    invoke-static {v0}, Lcom/reactnativecommunity/webview/PlayerOrientationHelper;->enterPlayer(Landroid/app/Activity;)V')
 return s+'''
.method public setNativeGlassDock(Ljava/lang/String;)V
    .locals 1
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation
    iget-object v0,p0,Lcom/reactnativecommunity/webview/NetMirrorBridge;->mActivity:Landroid/app/Activity;
    invoke-static {v0,p1},Lcom/reactnativecommunity/webview/SPGlassDock;->update(Landroid/app/Activity;Ljava/lang/String;)V
    return-void
.end method
'''
edit(w/'NetMirrorBridge.smali',bridge)
def js(s):
 s=must(s,'const NM_BUILD = 390;','const NM_BUILD = 391;')
 s=must(s,(here/'provider_revision3.js').read_text(),(here/'provider_revision4.js').read_text())
 s=must(s,(here/'ui_revision3.js').read_text(),(here/'ui_revision4.js').read_text())
 # Reduce purely visual provider switch wait; no changes to original server calls or access.
 s=must(s,'new Promise(function (res) { setTimeout(res, 290); }),','new Promise(function (res) { setTimeout(res, 90); }),')
 return s+'\n'+(here/'native_glass_dock.js').read_text()+'\n'
edit(root/'assets/enhancer.js',js)
print('Prepared 391 independent provider rail, touchscreen dock, and native optical renderer.')
