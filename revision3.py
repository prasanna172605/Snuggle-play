#!/usr/bin/env python3
"""1.0 build 390. Presentation-only repair; does not change media sources, access or endpoints."""
import pathlib,re,shutil,argparse
p=argparse.ArgumentParser();p.add_argument('source',type=pathlib.Path);p.add_argument('--native-smali-dir',type=pathlib.Path,required=True);a=p.parse_args();root=a.source.resolve();here=pathlib.Path(__file__).resolve().parent;w=root/'smali/com/reactnativecommunity/webview'
def edit(f,fn):
 s=f.read_text();n=fn(s)
 if n!=s:f.write_text(n)
def must(s,old,new):
 if old not in s:raise ValueError('Missing '+old[:120])
 return s.replace(old,new,1)
def method(s,name,body):
 start=s.index('.method '+name);stop=s.index('.end method',start)+len('.end method')
 return s[:start]+body+s[stop:]
edit(root/'apktool.yml',lambda s:must(s,'versionCode: 389','versionCode: 390'))
for f in w.glob('NM*.smali'):
 edit(f,lambda s:s.replace('APP_BUILD:I = 0x185','APP_BUILD:I = 0x186').replace('1.0 (Build 389)','1.0 (Build 390)'))
# Drop the old cached/geometric native observer as the new direct React gear listener owns suppression.
edit(w/'NMDisplayController.smali',lambda s:method(s,'public static syncAssistiveButton(',''' .method public static syncAssistiveButton(Landroid/app/Activity;)V
    .locals 0
    invoke-static {p0}, Lcom/reactnativecommunity/webview/SPQuickControls;->sync(Landroid/app/Activity;)V
    return-void
.end method'''.lstrip()))
# Landscape-only native player. Sensor-landscape allows 180 degree rotation, never portrait while playing.
edit(w/'PlayerOrientationHelper.smali',lambda s:method(s,'public static enterPlayer(',''' .method public static enterPlayer(Landroid/app/Activity;)V
    .locals 3
    if-eqz p0, :done
    const/4 v0, 0x1
    sput-boolean v0,Lcom/reactnativecommunity/webview/PlayerOrientationHelper;->sPlayerActive:Z
    sput-boolean v0,Lcom/reactnativecommunity/webview/PlayerOrientationHelper;->sIsLandscape:Z
    const/4 v0, 0x2
    sput v0,Lcom/reactnativecommunity/webview/PlayerOrientationHelper;->sLastSensorZone:I
    new-instance v1,Lcom/reactnativecommunity/webview/PlayerOrientationHelper$2;
    invoke-direct {v1,p0,v0},Lcom/reactnativecommunity/webview/PlayerOrientationHelper$2;-><init>(Landroid/app/Activity;I)V
    invoke-virtual {p0,v1},Landroid/app/Activity;->runOnUiThread(Ljava/lang/Runnable;)V
    :done
    return-void
.end method'''.lstrip()))
# Existing mode 2 enables orientation listener; do not allow sensor callback to switch to portrait.
edit(w/'PlayerOrientationHelper$1.smali',lambda s:method(s,'public onOrientationChanged(',''' .method public onOrientationChanged(I)V
    .locals 0
    return-void
.end method'''.lstrip()))
files=list(a.native_smali_dir.rglob('SPQuickControls*.smali'))
if len(files)<10:raise RuntimeError('Missing native Smali.')
for f in w.glob('SPQuickControls*.smali'): f.unlink()
for f in files:shutil.copyfile(f,w/f.name)
def js(s):
 s=must(s,'const NM_BUILD = 389;','const NM_BUILD = 390;')
 s=must(s,(here/'provider_revision.js').read_text(),(here/'provider_revision3.js').read_text())
 s=must(s,(here/'ui_revision2.js').read_text(),(here/'ui_revision3.js').read_text())
 # Replace incompatible detail-page pause toggle; keep the original Play/Resume action and player events.
 start=s.index('  function syncModalPlayButtonState(forceState) {')
 end=s.index('  function syncOttPlatformClasses()',start)
 s=s[:start]+'''  let spStartedPost = '';
  function syncModalPlayButtonState(forceState) {
    const modal = document.getElementById('exampleModalScrollable');
    const btn = modal && modal.querySelector('.model-btn-play');
    const lbl = btn && btn.querySelector('.btn-main-play');
    if (!lbl) return;
    const current = window.__NM_LAST_MODAL_POST__ && window.__NM_LAST_MODAL_POST__.id || '';
    if (forceState === 'playing' || forceState === 'buffering') spStartedPost = current;
    const prior = lbl.textContent.trim();
    const resume = (current && spStartedPost === current) || prior === 'Resume' || prior === 'Pause';
    lbl.textContent = resume ? 'Resume' : 'Play';
    const icon = btn.querySelector('.nm-playbtn-dyn-icon');
    if (icon) icon.style.display = 'none';
    const original = btn.querySelector('img');
    if (original) original.style.display = '';
  }
  function spPauseBeforeExit() {
    const p = document.getElementById('player');
    if (!p || p.classList.contains('hide')) return;
    if (typeof window.jwplayer === 'function') {
      try {
        const pl = window.jwplayer('jw');
        if (pl && typeof pl.pause === 'function') pl.pause(true);
      } catch (e) {}
    }
    for (const v of p.querySelectorAll('video')) {
      try { v.pause(); } catch(e) {}
    }
    syncModalPlayButtonState('closed');
  }

'''+s[end:]
 start=s.index("    const modalPlayBtn = modal.querySelector('.model-btn-play');")
 end=s.index("    const header = modal.querySelector('.modal-header');",start)
 s=s[:start]+'''    // The detail page never toggles Pause; clicking the existing control begins/resumes the player.
    const modalPlayBtn = modal.querySelector('.model-btn-play');
    if (modalPlayBtn && !modalPlayBtn._nmPlayHooked) {
      modalPlayBtn._nmPlayHooked = true;
      modalPlayBtn.addEventListener('click', function(e) {
        const p = document.getElementById('player');
        if (!p || p.classList.contains('hide')) return;
        e.preventDefault();e.stopImmediatePropagation();
        if (window.NetMirrorNative && typeof window.NetMirrorNative.enterVideoPlayer === 'function') {
          try { window.NetMirrorNative.enterVideoPlayer(); } catch(e) {}
        }
      },true);
    }

'''+s[end:]
 # In full-screen mode the expand/compress button closes back to details (as does original Back).
 start=s.index('      // Intercept JW Player bottom-right Expand/Compress icon')
 end=s.index("      if (e.target.closest('.model-btn-play2",start)
 s=s[:start]+'''      if (e.target.closest('#player .jw-icon-fullscreen')) {
        e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
        spPauseBeforeExit();
        const back = document.querySelector('#player .btn-payer-back') || document.querySelector('.btn-payer-back');
        if(back) back.click();
        else {
          const p = document.getElementById('player');
          if (p) p.classList.add('hide');
          document.body.classList.remove('overflow3','nm-player-landscape','nm-player-portrait','nm-player-inline');
          if(window.NetMirrorNative && typeof window.NetMirrorNative.exitVideoPlayer==='function')window.NetMirrorNative.exitVideoPlayer();
          setDockHidden(false);
        }
        return;
      }

'''+s[end:]
 s=must(s,"      if (e.target.closest('.btn-payer-back')) {\n        document.body.classList.remove", "      if (e.target.closest('.btn-payer-back')) {\n        spPauseBeforeExit();\n        document.body.classList.remove")
 s=must(s,"    if (isPlayerVisible || hasJw || (document.body && document.body.classList.contains('overflow3'))) {\n      document.body.classList.remove","    if (isPlayerVisible || hasJw || (document.body && document.body.classList.contains('overflow3'))) {\n      spPauseBeforeExit();\n      document.body.classList.remove")
 s=must(s,"    const isLandscape = window.innerWidth > window.innerHeight;\n    const isModalOpen = syncPlayerInlineBounds();\n    document.body.classList.toggle('nm-player-landscape', isLandscape);\n    document.body.classList.toggle('nm-player-portrait', !isLandscape);\n    document.body.classList.toggle('nm-player-inline', !isLandscape && isModalOpen);","    document.body.classList.add('nm-player-landscape');\n    document.body.classList.remove('nm-player-portrait','nm-player-inline');")
 s=must(s,"    body.nm-player-landscape #player {\n      inset:", "    body.nm-player-landscape #player {\n      position:fixed!important;\n      inset:")
 # Preserve native offline player controls but close full-screen on the exit icon.
 start=s.index("      el.querySelector('#nm-op-fs').onclick = function () {")
 end=s.index("      el.querySelector('#nm-op-rw')",start)
 s=s[:start]+"""      el.querySelector('#nm-op-fs').onclick = closeOfflinePlayer;
"""+s[end:]
 s=must(s,"watchBtn.innerHTML = ICONS.pause + '<span>Pause</span>';","watchBtn.innerHTML = ICONS.play + '<span>Resume</span>';")
 s=must(s,"          if (vid.paused) vid.play().catch(function () {});\n          else vid.pause();\n          return;","          if (window.NetMirrorNative && typeof window.NetMirrorNative.enterVideoPlayer==='function') window.NetMirrorNative.enterVideoPlayer();\n          return;")
 # A themed details page keeps Resume after the offline player is closed.
 s=must(s,"if (typeof window.__NM_SYNC_OFFLINE_WATCH_BTN__ === 'function') window.__NM_SYNC_OFFLINE_WATCH_BTN__('closed');","if (typeof window.__NM_SYNC_OFFLINE_WATCH_BTN__ === 'function') window.__NM_SYNC_OFFLINE_WATCH_BTN__('paused');")
 return s
edit(root/'assets/enhancer.js',js)
print('Build 390 source prepared: provider/navigation/search repair; single native controls; fullscreen UI and stop-on-close.')
