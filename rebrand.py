#!/usr/bin/env python3
"""Apply branding and Android identity changes to an authorized NetMirror checkout.
No streaming, access-control or playback code is changed by this script.
"""
import argparse, base64, io, re, pathlib, xml.etree.ElementTree as ET
from PIL import Image, ImageDraw, ImageFont, ImageFilter
p=argparse.ArgumentParser(); p.add_argument('source',type=pathlib.Path); a=p.parse_args(); root=a.source.resolve()
old='app.netmirror.nmv2'; new='com.prasanna.snuggleplay'; android='{http://schemas.android.com/apk/res/android}'

def change(path, transform):
    s=path.read_bytes().decode('utf-8'); out=transform(s)
    if s!=out: path.write_bytes(out.encode('utf-8'))

# Preserve compiled class names while giving the app uniquely scoped manifest identities.
manifest=root/'AndroidManifest.xml'
change(manifest,lambda s:s.replace(f'package="{old}"',f'package="{new}"',1).replace(f'{old}.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION',f'{new}.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION').replace(f'{old}.fileprovider',f'{new}.fileprovider').replace(f'{old}.androidx-startup',f'{new}.androidx-startup'))
change(root/'res/values/strings.xml',lambda s:s.replace('<string name="app_name">NetMirror</string>','<string name="app_name">Snuggle Play</string>'))
change(root/'apktool.yml',lambda s:re.sub(r'(?m)^apkFileName: .*?\r?$', 'apkFileName: Snuggle-Play.apk',s))

# Original vector-like glass play icon, independent of the upstream NetMirror trademark.
N=512
base=Image.new('RGBA',(N,N),(0,0,0,0))
d=ImageDraw.Draw(base); d.rounded_rectangle((20,20,492,492),radius=116,fill='#15141e',outline='#77445a',width=5)
glow=Image.new('RGBA',(N,N)); g=ImageDraw.Draw(glow); g.ellipse((80,70,429,410),fill=(218,41,83,135)); glow=glow.filter(ImageFilter.GaussianBlur(85)); base=Image.alpha_composite(base,glow)
d=ImageDraw.Draw(base); d.rounded_rectangle((91,91,421,421),radius=97,fill='#a9214e',outline='#ff9aa8',width=5); d.rounded_rectangle((108,105,404,151),radius=21,fill='#e65f79'); d.polygon([(205,164),(205,348),(356,256)],fill='#fff4f6'); d.polygon([(205,164),(205,182),(340,256),(356,256)],fill='#ffc7d1');
icon=base
# Adaptive foreground has safe padding; round/legacy icons retain original dimensions.
for f in sorted((root/'res').glob('mipmap-*/ic_launcher*.png')):
    with Image.open(f) as oldimg: sz=oldimg.size
    if '_foreground' in f.name:
        canvas=Image.new('RGBA',(N,N)); z=icon.resize((340,340),Image.Resampling.LANCZOS); canvas.alpha_composite(z,(86,86)); out=canvas
    else: out=icon
    out.resize(sz,Image.Resampling.LANCZOS).save(f)
bio=io.BytesIO(); icon.save(bio,format='PNG'); uri='data:image/png;base64,'+base64.b64encode(bio.getvalue()).decode()
(root/'art/icon.png').write_bytes(bio.getvalue())
for name in ['nm_n_logo.jpg']:
    f=root/'assets'/name
    if f.exists():
        background=Image.new('RGB',icon.size,'black'); background.paste(icon,mask=icon.getchannel('A')); background.save(f,quality=95)

def ui(s):
    for var in ('NM_N_LOGO_SRC','NM_APP_ICON_URI'):
        s=re.sub(r"(const "+var+r"\s*=\s*)'[^']*'",lambda m:m.group(1)+"'"+uri+"'",s,count=1)
    for old_text,new_text in {
      'on NetMirror':'on Snuggle Play','alt="NetMirror"':'alt="Snuggle Play"','alt="NetMirror Icon"':'alt="Snuggle Play Icon"','Loading NetMirror':'Loading Snuggle Play','Connecting NetMirror v':'Connecting Snuggle Play v','Netmirror Activated Successfully':'Snuggle Play Activated Successfully','>NetMirror</div>':'>Snuggle Play</div>','>NetMirror v${NM_VERSION}':'>Snuggle Play v${NM_VERSION}',"img.alt = 'NetMirror'":"img.alt = 'Snuggle Play'", "app.netmirror.nmv2":"com.prasanna.snuggleplay"}.items():
        s=s.replace(old_text,new_text)
    # Update only the client release repository, not media endpoints.
    return s.replace('smartworldarafath/Netmirror','prasanna172605/Snuggle-play')
change(root/'assets/enhancer.js',ui)
for name in ['nm_intro.html','offline.html']:
    change(root/'assets'/name,lambda s:s.replace('NetMirror','Snuggle Play'))
# Change visible app names, and release updater repository; leave internal bridge and class names intact.
for f in (root/'smali/com/reactnativecommunity/webview').glob('NM*.smali'):
    def smali(s):
        s=s.replace('"app.netmirror.nmv2"','"com.prasanna.snuggleplay"')
        s=s.replace('smartworldarafath/Netmirror','prasanna172605/Snuggle-play')
        s=re.sub(r'(?m)(const-string(?:/jumbo)?\s+\w+,\s+")NetMirror(?=[ "_])',r'\1Snuggle Play',s)
        s=s.replace('Allow NetMirror to install updates','Allow Snuggle Play to install updates')
        return s
    change(f,smali)
# Validate globally namespaced manifest resources and preserve explicit upstream component classes.
m=ET.parse(manifest).getroot(); assert m.get('package')==new
for tag in ('permission','uses-permission','provider'):
    for e in m.iter(tag):
        for key in ('name','authorities'):
            assert not (e.get(android+key,'').startswith(old+'.') and ('PERMISSION' in e.get(android+key,'') or key=='authorities'))
print('Applied separate package, provider authorities, app label, original icon, and client branding.')
