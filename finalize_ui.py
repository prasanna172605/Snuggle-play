#!/usr/bin/env python3
"""Finalize settings labels and theme persistence without enabling undeployed services."""
import pathlib,sys,re,shutil
root=pathlib.Path(sys.argv[1]);here=pathlib.Path(__file__).resolve().parent
w=root/'smali/com/reactnativecommunity/webview'
def edit(p,fn):
 s=p.read_text();p.write_text(fn(s))
def controller(s):
 s=s.replace('"BETA TESTING"','"WATCH TOGETHER"').replace('const-string v30, "Beta Testing"','const-string v30, "Group Enjoy"').replace('"Experimental beta features & early previews"','"Synchronize authorized playback with friends"').replace('"beta testing experimental preview"','"group enjoy watch together rooms"')
 a=s.index('.method private buildGroupEnjoyPage(');b=s.index('.end method',a)
 part=s[a:b].replace('"WATCH PARTY (BETA)"','"WATCH PARTY"').replace('"BETA"','"SETUP"').replace('Synchronized watch-party rooms for enjoying movies and series together with friends in real time. Room creation, invite codes, and live playback sync are coming in upcoming beta builds.','Group Enjoy room service is not configured yet. A separately deployed, authorized room server and verified video player integration are required before live rooms are available.')
 return s[:a]+part+s[b:]
edit(w/'NMSettingsController.smali',controller)
edit(w/'NMSettingsController$23.smali',lambda s:s.replace('->access$1400(','->access$2700(').replace('"beta"','"group_enjoy"'))
def js(s):
 s=s.replace("appUiStyle: localStorage.getItem('nm_app_ui_style') === 'nothing' ? 'nothing' : 'default',","appUiStyle: ['default','nothing','material'].includes(localStorage.getItem('nm_app_ui_style')) ? localStorage.getItem('nm_app_ui_style') : 'default',")
 s=s.replace('data-sec="beta">Beta Testing','data-sec="beta">Watch Together').replace('<div class="nm-item-title">Beta Testing</div>','<div class="nm-item-title">Group Enjoy</div>')
 s=s.replace("      syncBetaUI();\n      openSubpage('nm-sub-beta');","      const group = document.getElementById('nm-sub-group-enjoy');\n      if (group) group.classList.add('active');")
 # Existing group screen has no active backend; keep disabled status honest.
 s=re.sub(r'(?i)Watch movies &amp; series together in sync \(Beta\)','Synchronize authorized playback with friends',s)
 s=s.replace('Room creation, invite codes, and live playback sync are coming in upcoming beta builds.','Room service is not configured. Live playback requires an authorized deployed room server.').replace('Room codes and live playback sync are coming in upcoming beta builds.','Room service is not configured. Live playback requires an authorized deployed room server.').replace('>BETA</span>','>SETUP</span>')
 s+='\n(function(){const s=document.createElement("style");s.textContent="#nm-beta-toggle-row{display:none!important}";(document.head||document.documentElement).appendChild(s)})();\n'
 return s
edit(root/'assets/enhancer.js',js)
# Exact DotGothic16 font already present in both app and Snuggle Musix; retain its OFL notice.
f=here/'fonts/DotGothic16-OFL.txt'
if f.exists():shutil.copyfile(f,root/'assets/fonts/DotGothic16-OFL.txt')
print('Group Enjoy is a setup status, not falsely marked live. Beta entry removed.')
