#!/usr/bin/env python3
"""1.0 build 389: device feedback correction; no streaming endpoint, access, or playback changes."""
import pathlib,re,sys,shutil,argparse
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('source',type=pathlib.Path);p.add_argument('--native-smali-dir',type=pathlib.Path,required=True);a=p.parse_args();root=a.source.resolve();here=pathlib.Path(__file__).resolve().parent;w=root/'smali/com/reactnativecommunity/webview'
def edit(f,fn):
 s=f.read_text();n=fn(s)
 if n!=s:f.write_text(n)
def must(s,old,new):
 if old not in s:raise ValueError("Missing "+old[:80])
 return s.replace(old,new,1)
# Keep user-visible 1.0 and increase update build number. Force rebuild resources at package time.
edit(root/'apktool.yml',lambda s:re.sub(r'(?m)^  versionCode: .*','  versionCode: 389',s))
shutil.copyfile(here/'splash_v2.html',root/'assets/nm_intro.html')
# Both hidden upstream N splash bitmaps were still embedded in the APK; remove the old logo completely.
for f in [root/'res/drawable/splash.png',root/'res/drawable-mdpi/assets_splash.png']:
 size=Image.open(f).size
 Image.new('RGBA',size,(0,0,0,0)).save(f)
# Three exclusive modes: internal legacy default id remains compatible, displayed as Liquid Glass.
def ui_state(s):
 s=must(s,'const-string v0, "default"\n\n    iput-object v0, p0, Lcom/reactnativecommunity/webview/NMSettingsStore$UiState;->appUiStyle:Ljava/lang/String;','const-string v2, "material"\n\n    iput-object v2, p0, Lcom/reactnativecommunity/webview/NMSettingsStore$UiState;->appUiStyle:Ljava/lang/String;\n\n    const/4 v0, 0x0')
 # Preserve integer register v0 expected by subsequent constructor code.
 return must(s,'iput-boolean v1, p0, Lcom/reactnativecommunity/webview/NMSettingsStore$UiState;->lgEnabled:Z','iput-boolean v0, p0, Lcom/reactnativecommunity/webview/NMSettingsStore$UiState;->lgEnabled:Z')
edit(w/'NMSettingsStore$UiState.smali',ui_state)
def store(s):
 a=s.index('.method public static load(');b=s.index('.end method',a);part=s[a:b]
 part=must(part,'const-string v3, "default"','const-string v3, "material"')
 # On every return, force persisted lens state to agree with current interface mode.
 pos=part.rfind('    return-object v7')
 if pos<0:raise ValueError('Cannot locate load return')
 part=part[:pos]+'''    const-string v0, "default"
    iget-object v1,v7,Lcom/reactnativecommunity/webview/NMSettingsStore$UiState;->appUiStyle:Ljava/lang/String;
    invoke-virtual {v0,v1},Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v0
    iput-boolean v0,v7,Lcom/reactnativecommunity/webview/NMSettingsStore$UiState;->lgEnabled:Z
'''+part[pos:]
 s=s[:a]+part+s[b:]
 a=s.index('.method public static save(');b=s.index('.end method',a);part=s[a:b]
 part=must(part,'    :cond_0\n    :try_start_0','''    :cond_0
    const-string v2, "default"
    iget-object v3,p1,Lcom/reactnativecommunity/webview/NMSettingsStore$UiState;->appUiStyle:Ljava/lang/String;
    invoke-virtual {v2,v3},Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v3
    iput-boolean v3,p1,Lcom/reactnativecommunity/webview/NMSettingsStore$UiState;->lgEnabled:Z
    :try_start_0''')
 return s[:a]+part+s[b:]
edit(w/'NMSettingsStore.smali',store)
def controller(s):
 s=s.replace('const-string v11, "Default"','const-string v11, "Liquid Glass"').replace('Crimson-lit One UI cards with floating Liquid Glass dock','Optical refraction with floating glass controls')
 # Native appearance hub must display Material You, not Default, when material has been selected.
 anchor='''    iget-object v0, v0, Lcom/reactnativecommunity/webview/NMSettingsStore$UiState;->appUiStyle:Ljava/lang/String;

    const-string v1, "nothing"

    invoke-virtual {v1, v0}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result v0'''
 replacement='''    iget-object v0, v0, Lcom/reactnativecommunity/webview/NMSettingsStore$UiState;->appUiStyle:Ljava/lang/String;
    const-string v1, "material"
    invoke-virtual {v1,v0},Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v1
    if-eqz v1,:sp_theme_not_material
    const-string v0,"Material You"
    goto :goto_2
    :sp_theme_not_material
    const-string v1,"nothing"
    invoke-virtual {v1,v0},Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v0'''
 s=must(s,anchor,replacement).replace('const-string v0, "Default"','const-string v0, "Liquid Glass"')
 # Keep actual selected style for the two original radio rows (material must not select glass).
 anchor='''    const-string v11, "nothing"

    invoke-virtual {v11, v6}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result v6

    const-string v12, "default"

    if-eqz v6, :cond_0

    move-object v6, v11

    goto :goto_0

    :cond_0
    move-object v6, v12

    .line 2118
    :goto_0'''
 replacement='''    const-string v11, "nothing"
    const-string v12, "default"
    .line 2118
    :goto_0'''
 s=must(s,anchor,replacement)
 s=must(s,'const-string v11, "SYSTEM"','''iget-object v11,v7,Lcom/reactnativecommunity/webview/NMSettingsController;->uiState:Lcom/reactnativecommunity/webview/NMSettingsStore$UiState;
    iget-object v11,v11,Lcom/reactnativecommunity/webview/NMSettingsStore$UiState;->appUiStyle:Ljava/lang/String;
    const-string v15,"material"
    invoke-virtual {v15,v11},Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v15
    if-eqz v15,:sp_mat_unselected
    const-string v11,"SELECTED"
    goto :sp_mat_label_done
    :sp_mat_unselected
    const-string v11,"SYSTEM"
    :sp_mat_label_done''')
 return s
edit(w/'NMSettingsController.smali',controller)
# Version display metadata, never mutate an unrelated resource or stream URL.
for f in w.glob('NM*.smali'):
 edit(f,lambda s:s.replace('APP_BUILD:I = 0x184','APP_BUILD:I = 0x185').replace('1.0 (Build 388)','1.0 (Build 389)'))
# Replace legacy React Native quick ball with a native independently designed small controls panel.
def display(s):
 a=s.index('.method private static applyAssistiveState(');b=s.index('.end method',a)
 part=s[a:b];part=must(part,'    .locals 2','    .locals 2\n\n    const/4 p1, 0x0');s=s[:a]+part+s[b:]
 a=s.index('.method public static syncAssistiveButton(');b=s.index('.end method',a)
 part=s[a:b]
 target='    invoke-virtual {p0, v0}, Landroid/app/Activity;->runOnUiThread(Ljava/lang/Runnable;)V'
 part=must(part,target,target+'\n\n    invoke-static {p0}, Lcom/reactnativecommunity/webview/SPQuickControls;->sync(Landroid/app/Activity;)V')
 return s[:a]+part+s[b:]
edit(w/'NMDisplayController.smali',display)
files=list(a.native_smali_dir.rglob('SPQuickControls*.smali'))
if len(files)<2:raise RuntimeError('Native quick controls smali missing')
for f in files:shutil.copyfile(f,w/f.name)
# Old provider overlay or global page styling must not forcibly hide native provider-specific categories.
def js(s):
 s=s.replace("const NM_BUILD = 388;","const NM_BUILD = 389;")
 s=s.replace("var initial = 'default';","var initial = 'material';")
 s=s.replace("else if (localStorage.getItem('nm_app_ui_style') === 'material') initial = 'material';","else if (localStorage.getItem('nm_app_ui_style') === 'default') initial = 'default';\n    else if (localStorage.getItem('nm_app_ui_style') === 'material') initial = 'material';")
 s=s.replace("appUiStyle: ['default','nothing','material'].includes(localStorage.getItem('nm_app_ui_style')) ? localStorage.getItem('nm_app_ui_style') : 'default'","appUiStyle: ['default','nothing','material'].includes(localStorage.getItem('nm_app_ui_style')) ? localStorage.getItem('nm_app_ui_style') : 'material'")
 s=s.replace("root.classList.toggle('nm-liquid-glass', !!c.enabled && c.scope === 'selected');","root.classList.toggle('nm-liquid-glass', (localStorage.getItem('nm_app_ui_style') || 'material') === 'default');")
 s=s.replace("enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_LG_CONFIG.enabled,","enabled: (localStorage.getItem('nm_app_ui_style') || 'material') === 'default',")
 s=s.replace("enabled: raw ? (function () { try { const p = JSON.parse(raw); return typeof p.enabled === 'boolean' ? p.enabled : true; } catch (e) { return true; } })() : true","enabled: (localStorage.getItem('nm_app_ui_style') || 'material') === 'default'")
 s=s.replace("    enabled: true,\n    scope: 'selected'","    enabled: false,\n    scope: 'selected'",1)
 # Replace presentation modules, keeping the original native/provider page behavior unchanged.
 s=must(s,(here/'ui_revision.js').read_text(),(here/'provider_revision.js').read_text()+'\n'+(here/'theme_exclusive.js').read_text()+'\n'+(here/'ui_revision2.js').read_text())
 s=must(s,(here/'theme_revision.js').read_text(),'')
 # Explicitly suppress only obsolete remote logo image placeholders by known src/alt, never auth dialogs.
 s+='\n'+'''(function(){const st=document.createElement("style");st.id="sp-startup-brand-guard";st.textContent='img[alt="NetMirror" i]:not([data-nm-app-icon="1"]):not(.sp-brand-icon){visibility:hidden}';(document.head||document.documentElement).appendChild(st);})();'''+ '\n'
 return s
edit(root/'assets/enhancer.js',js)
print('Applied three exclusive modes, provider and layout repair, single branded intro, and native quick controls.')
