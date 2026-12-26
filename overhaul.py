#!/usr/bin/env python3
"""Apply the Snuggle Play UI update after rebrand.py. Does not alter media URLs or access controls."""
import argparse,base64,io,pathlib,re
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('source',type=pathlib.Path);a=p.parse_args();root=a.source.resolve();here=pathlib.Path(__file__).resolve().parent
w=root/'smali/com/reactnativecommunity/webview'
def edit(path,fn):
 s=path.read_text();v=fn(s)
 if v!=s:path.write_text(v)
def replace(s,old,new):
 if old not in s:raise RuntimeError('Expected source fragment missing: '+old[:80])
 return s.replace(old,new,1)

# Use the supplied symbol, without the wordmark, in all local icon resources.
im=Image.open(io.BytesIO(base64.b64decode((here/'snuggle-mark.base64').read_text()))).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
bg=Image.new('RGBA',(512,512),'#08070b');bg.alpha_composite(im)
for f in sorted((root/'res').glob('mipmap-*/ic_launcher*.png')):
 size=Image.open(f).size
 if '_foreground' in f.name:
  b=Image.new('RGBA',(512,512));m=im.resize((390,390),Image.Resampling.LANCZOS);b.alpha_composite(m,(61,61))
 else:b=bg
 b.resize(size,Image.Resampling.LANCZOS).save(f)
bg.save(root/'art/icon.png');bg.convert('RGB').save(root/'assets/nm_n_logo.jpg',quality=95)
buf=io.BytesIO();im.save(buf,format='PNG');uri='data:image/png;base64,'+base64.b64encode(buf.getvalue()).decode()
# Update real Android application version to allow same-key upgrade.
edit(root/'apktool.yml',lambda s:re.sub(r'(?m)^  versionCode: 386\s*$', '  versionCode: 387',s).replace('versionName: 3.8.6-beta.2','versionName: 3.8.7'))
# Native developer info and truthful security label.
edit(w/'NMSettingsMediaPages.smali',lambda s:s.replace('"smartworldarafath"','"Prasanna"').replace('"Audited (No screen capture, no mic, zero trackers)"','"Review the permissions in Android Settings"'))
# Native Material You persistence (existing picker previously displayed only a toast).
def store(s):
 s=replace(s,'''    invoke-virtual {v2, v4}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z\n\n    move-result v4\n\n    if-eqz v4, :cond_5\n\n    goto :goto_2\n\n    :cond_5\n    move-object v2, v3\n\n    :goto_2\n    iput-object v2, v7, Lcom/reactnativecommunity/webview/NMSettingsStore$UiState;->appUiStyle:Ljava/lang/String;''','''    iput-object v4, v7, Lcom/reactnativecommunity/webview/NMSettingsStore$UiState;->appUiStyle:Ljava/lang/String;''')
 # Save appUiStyle without truncating material value; other v4 references remain intact.
 a=s.index('    const-string v2, "appUiStyle"',s.index('.method public static save('))
 b=s.index('    :try_start_1',a)
 s=s[:a]+'''    const-string v2, "appUiStyle"\n    iget-object v3, p1, Lcom/reactnativecommunity/webview/NMSettingsStore$UiState;->appUiStyle:Ljava/lang/String;\n    :try_end_0\n    .catchall {:try_start_0 .. :try_end_0} :catchall_0\n    const-string v4, "default"\n'''+s[b:]
 a=s.index('    .line 189',s.index('.method public static save('));b=s.index('    .line 190',a)
 s=s[:a]+'''    iget-object v0, p1, Lcom/reactnativecommunity/webview/NMSettingsStore$UiState;->appUiStyle:Ljava/lang/String;\n    invoke-static {v0}, Lorg/json/JSONObject;->quote(Ljava/lang/String;)Ljava/lang/String;\n    move-result-object p1\n\n'''+s[b:]
 return s
edit(w/'NMSettingsStore.smali',store)
def click(s):
 start=s.index('.method public onClick(');end=s.index('.end method',start)
 return s[:start]+'''.method public onClick(Landroid/view/View;)V
    .locals 3
    iget-object v0, p0, Lcom/reactnativecommunity/webview/NMSettingsController$76;->this$0:Lcom/reactnativecommunity/webview/NMSettingsController;
    invoke-static {v0}, Lcom/reactnativecommunity/webview/NMSettingsController;->access$1600(Lcom/reactnativecommunity/webview/NMSettingsController;)Lcom/reactnativecommunity/webview/NMSettingsStore$UiState;
    move-result-object v1
    const-string v2, "material"
    iput-object v2, v1, Lcom/reactnativecommunity/webview/NMSettingsStore$UiState;->appUiStyle:Ljava/lang/String;
    iget-object p1, p0, Lcom/reactnativecommunity/webview/NMSettingsController$76;->val$ctx:Landroid/content/Context;
    const/4 v2, 0x1
    invoke-static {p1, v1, v2}, Lcom/reactnativecommunity/webview/NMSettingsStore;->save(Landroid/content/Context;Lcom/reactnativecommunity/webview/NMSettingsStore$UiState;Z)V
    invoke-virtual {v0}, Lcom/reactnativecommunity/webview/NMSettingsController;->refreshAllTheme()V
    return-void
'''+s[end:]
edit(w/'NMSettingsController$76.smali',click)
# Actual system accent and neutral palette on Android 12+; fallback on older devices.
names=['system_accent1_600','system_accent1_200','system_neutral1_10','system_neutral1_900','system_neutral2_100','system_neutral2_800']
fallback=['0xff6750a4','0xffd0bcff','0xfffffbfe','0xff1c1b1f','0xffe7e0ec','0xff49454f']
lines=['.class public final Lcom/reactnativecommunity/webview/SPThemeColors;','.super Ljava/lang/Object;','.method public static color(Landroid/content/Context;I)I','    .locals 4']
for i in range(6):
 lines+=['    const/4 v0, 0x%x'%i, f'    if-ne p1, v0, :next{i}',f'    const-string v1, "{names[i]}"',f'    const v2, {fallback[i]}','    goto :resolve',f'    :next{i}']
lines+=['    const v2, 0xff6750a4','    return v2','    :resolve','    :try_start_0','    invoke-virtual {p0}, Landroid/content/Context;->getResources()Landroid/content/res/Resources;','    move-result-object v0','    const-string v3, "color"','    const-string p1, "android"','    invoke-virtual {v0, v1, v3, p1}, Landroid/content/res/Resources;->getIdentifier(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)I','    move-result v1','    if-eqz v1, :fallback','    invoke-virtual {p0}, Landroid/content/Context;->getTheme()Landroid/content/res/Resources$Theme;','    move-result-object v3','    invoke-virtual {v0, v1, v3}, Landroid/content/res/Resources;->getColor(ILandroid/content/res/Resources$Theme;)I','    move-result v2','    :try_end_0','    .catchall {:try_start_0 .. :try_end_0} :caught','    :fallback','    return v2','    :caught','    move-exception v0','    return v2','.end method']
(w/'SPThemeColors.smali').write_text('\n'.join(lines)+'\n')
def palette(s):
 s+='''\n.method public constructor <init>(ZZLandroid/content/Context;)V
    .locals 3
    const/4 v0, 0x0
    invoke-direct {p0,p1,p2,v0}, Lcom/reactnativecommunity/webview/NMSettingsWidgets$ThemePalette;-><init>(ZZZ)V
    if-nez p1, :light
    const/4 v0, 0x1
    const/4 v1, 0x5
    goto :apply
    :light
    const/4 v0, 0x0
    const/4 v1, 0x4
    :apply
    invoke-static {p3,v0}, Lcom/reactnativecommunity/webview/SPThemeColors;->color(Landroid/content/Context;I)I
    move-result v2
    iput v2,p0,Lcom/reactnativecommunity/webview/NMSettingsWidgets$ThemePalette;->accentColor:I
    invoke-static {p3,v1}, Lcom/reactnativecommunity/webview/SPThemeColors;->color(Landroid/content/Context;I)I
    move-result v2
    iput v2,p0,Lcom/reactnativecommunity/webview/NMSettingsWidgets$ThemePalette;->cardFill:I
    iput v2,p0,Lcom/reactnativecommunity/webview/NMSettingsWidgets$ThemePalette;->pillFill:I
    iput v2,p0,Lcom/reactnativecommunity/webview/NMSettingsWidgets$ThemePalette;->dropdownFill:I
    return-void
.end method
'''
 return s
edit(w/'NMSettingsWidgets$ThemePalette.smali',palette)
def controller(s):
 s=s.replace('"Material UI"','"Material You"').replace('"UNDER DEV"','"SYSTEM"').replace('"Material 3 Expressive look \\u2022 Under development"','"Android dynamic colors and rounded surfaces"').replace('monospace headers','dot-matrix headers')
 a=s.index('.method private static resolvePalette(');b=s.index('.end method',a)
 part=s[a:b].replace('.locals 4','.locals 6',1).replace('    .line 2550','    move-object v4, p0\n    const-string v5, "material"\n    iget-object v3, p1, Lcom/reactnativecommunity/webview/NMSettingsStore$UiState;->appUiStyle:Ljava/lang/String;\n    invoke-virtual {v5,v3}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z\n    move-result v5\n    .line 2550',1)
 part=part.replace('    invoke-direct {v3, p0, v1, v0},','    if-eqz v5, :normal_palette\n    invoke-direct {v3,p0,v1,v4}, Lcom/reactnativecommunity/webview/NMSettingsWidgets$ThemePalette;-><init>(ZZLandroid/content/Context;)V\n    return-object v3\n    :normal_palette\n    invoke-direct {v3, p0, v1, v0},',1)
 return s[:a]+part+s[b:]
edit(w/'NMSettingsController.smali',controller)
edit(w/'NetMirrorBridge.smali',lambda s:s+'''\n.method public getMaterialColor(I)I
    .locals 1
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation
    iget-object v0,p0,Lcom/reactnativecommunity/webview/NetMirrorBridge;->mActivity:Landroid/app/Activity;
    invoke-static {v0,p1},Lcom/reactnativecommunity/webview/SPThemeColors;->color(Landroid/content/Context;I)I
    move-result v0
    return v0
.end method
''')
# WebView material mode mirrors the native persisted option, not a fake "coming soon" tile.
def ui(s):
 for var in ('NM_N_LOGO_SRC','NM_APP_ICON_URI'):
  s=re.sub(r"(const "+var+r"\s*=\s*)'[^']*'",lambda m:m.group(1)+"'"+uri+"'",s,count=1)
 s=s.replace("p.appUiStyle === 'nothing' ? 'nothing' : 'default'","p.appUiStyle === 'material' ? 'material' : (p.appUiStyle === 'nothing' ? 'nothing' : 'default')")
 s=s.replace("styleName === 'nothing' ? 'nothing' : 'default'","styleName === 'material' ? 'material' : (styleName === 'nothing' ? 'nothing' : 'default')")
 s=s.replace("if (localStorage.getItem('nm_app_ui_style') === 'nothing') initial = 'nothing';","if (localStorage.getItem('nm_app_ui_style') === 'nothing') initial = 'nothing';\n    else if (localStorage.getItem('nm_app_ui_style') === 'material') initial = 'material';")
 s=s.replace("    ensureBackdropEl();\n  };\n\n  var initial",'''    ensureBackdropEl();
    if (s === 'material') {
      var isLight = document.documentElement.classList.contains('nm-theme-light');
      var get = function(i,fallback){try{return '#'+(window.NetMirrorNative.getMaterialColor(i)>>>0).toString(16).slice(-6)}catch(e){return fallback}};
      document.documentElement.style.setProperty('--sp-material-primary',get(isLight?0:1,isLight?'#6750a4':'#d0bcff'));
      document.documentElement.style.setProperty('--sp-material-bg',get(isLight?2:3,isLight?'#fffbfe':'#1c1b1f'));
      document.documentElement.style.setProperty('--sp-material-card',get(isLight?4:5,isLight?'#e7e0ec':'#49454f'));
    }
  };

  var initial''')
 s=s.replace("    safeRun(setupProfileClickHook);","    // Profile control removed in Snuggle Play.")
 s=s.replace("function nmPress() {","function nmPress() {\n    if (typeof window.__SP_CLOSE_MODAL__ === 'function' && window.__SP_CLOSE_MODAL__()) return true;",1)
 s+= "\nwindow.__SP_BRAND_MARK__ = "+repr(uri)+";\n"
 s+="\n"+(here/'ui_overhaul.js').read_text()+"\n"
 s+="\n"+(here/'theme_overhaul.js').read_text()+"\n"
 return s
edit(root/'assets/enhancer.js',ui)
print('Applied Snuggle Play UI, symbol-only mark and Material You support.')
