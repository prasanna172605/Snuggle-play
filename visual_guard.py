#!/usr/bin/env python3
"""Bounded visual transition guard for known catalog pages; never hides verification/player pages."""
import pathlib,sys
root=pathlib.Path(sys.argv[1]);w=root/'smali/com/reactnativecommunity/webview'
(w/'SPVisualGuard$Reveal.smali').write_text(''' .class final Lcom/reactnativecommunity/webview/SPVisualGuard$Reveal;
.super Ljava/lang/Object;
.implements Ljava/lang/Runnable;
.field private final view:Landroid/webkit/WebView;
.method public constructor <init>(Landroid/webkit/WebView;)V
    .locals 0
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V
    iput-object p1,p0,Lcom/reactnativecommunity/webview/SPVisualGuard$Reveal;->view:Landroid/webkit/WebView;
    return-void
.end method
.method public run()V
    .locals 2
    iget-object v0,p0,Lcom/reactnativecommunity/webview/SPVisualGuard$Reveal;->view:Landroid/webkit/WebView;
    const/high16 v1, 0x3f800000
    invoke-virtual {v0,v1},Landroid/view/View;->setAlpha(F)V
    return-void
.end method
'''.lstrip())
(w/'SPVisualGuard.smali').write_text('''.class public final Lcom/reactnativecommunity/webview/SPVisualGuard;
.super Ljava/lang/Object;
.field private static final pending:Ljava/util/WeakHashMap;
.method static constructor <clinit>()V
    .locals 1
    new-instance v0,Ljava/util/WeakHashMap;
    invoke-direct {v0},Ljava/util/WeakHashMap;-><init>()V
    sput-object v0,Lcom/reactnativecommunity/webview/SPVisualGuard;->pending:Ljava/util/WeakHashMap;
    return-void
.end method
.method private static eligible(Ljava/lang/String;)Z
    .locals 2
    if-eqz p0,:no
    const-string v0,"/mobile/home"
    invoke-virtual {p0,v0},Ljava/lang/String;->contains(Ljava/lang/CharSequence;)Z
    move-result v1
    if-nez v1,:yes
    const-string v0,"/mobile/series"
    invoke-virtual {p0,v0},Ljava/lang/String;->contains(Ljava/lang/CharSequence;)Z
    move-result v1
    if-nez v1,:yes
    const-string v0,"/mobile/movies"
    invoke-virtual {p0,v0},Ljava/lang/String;->contains(Ljava/lang/CharSequence;)Z
    move-result v1
    if-nez v1,:yes
    :no
    const/4 v0,0x0
    return v0
    :yes
    const/4 v0,0x1
    return v0
.end method
.method private static schedule(Landroid/webkit/WebView;J)V
    .locals 3
    sget-object v0,Lcom/reactnativecommunity/webview/SPVisualGuard;->pending:Ljava/util/WeakHashMap;
    invoke-virtual {v0,p0},Ljava/util/WeakHashMap;->remove(Ljava/lang/Object;)Ljava/lang/Object;
    move-result-object v1
    check-cast v1,Ljava/lang/Runnable;
    if-eqz v1,:new
    invoke-virtual {p0,v1},Landroid/view/View;->removeCallbacks(Ljava/lang/Runnable;)Z
    :new
    new-instance v1,Lcom/reactnativecommunity/webview/SPVisualGuard$Reveal;
    invoke-direct {v1,p0},Lcom/reactnativecommunity/webview/SPVisualGuard$Reveal;-><init>(Landroid/webkit/WebView;)V
    invoke-virtual {v0,p0,v1},Ljava/util/WeakHashMap;->put(Ljava/lang/Object;Ljava/lang/Object;)Ljava/lang/Object;
    invoke-virtual {p0,v1,p1,p2},Landroid/view/View;->postDelayed(Ljava/lang/Runnable;J)Z
    return-void
.end method
.method public static start(Landroid/webkit/WebView;Ljava/lang/String;)V
    .locals 2
    invoke-static {p1},Lcom/reactnativecommunity/webview/SPVisualGuard;->eligible(Ljava/lang/String;)Z
    move-result v0
    if-eqz v0,:visible
    const/4 v0,0x0
    invoke-virtual {p0,v0},Landroid/view/View;->setAlpha(F)V
    const-wide/16 v0,0x5dc
    invoke-static {p0,v0,v1},Lcom/reactnativecommunity/webview/SPVisualGuard;->schedule(Landroid/webkit/WebView;J)V
    return-void
    :visible
    const/high16 v0,0x3f800000
    invoke-virtual {p0,v0},Landroid/view/View;->setAlpha(F)V
    return-void
.end method
.method public static finish(Landroid/webkit/WebView;Ljava/lang/String;)V
    .locals 2
    invoke-static {p1},Lcom/reactnativecommunity/webview/SPVisualGuard;->eligible(Ljava/lang/String;)Z
    move-result v0
    if-eqz v0,:visible
    const-wide/16 v0,0xf0
    invoke-static {p0,v0,v1},Lcom/reactnativecommunity/webview/SPVisualGuard;->schedule(Landroid/webkit/WebView;J)V
    return-void
    :visible
    const/high16 v0,0x3f800000
    invoke-virtual {p0,v0},Landroid/view/View;->setAlpha(F)V
    return-void
.end method
''')
p=w/'i.smali';s=p.read_text()
for method,action in [('onPageStarted','start'),('onPageFinished','finish')]:
 a=s.index('.method public '+method+'('); b=s.index('.end method',a);part=s[a:b]
 line='    invoke-static {p1, p2}, Lcom/reactnativecommunity/webview/UIEnhancer;->inject(Landroid/webkit/WebView;Ljava/lang/String;)V'
 hook=f'    invoke-static {{p1, p2}}, Lcom/reactnativecommunity/webview/SPVisualGuard;->{action}(Landroid/webkit/WebView;Ljava/lang/String;)V'
 assert line in part
 part=part.replace(line,hook+'\n\n'+line if action=='start' else line+'\n\n'+hook,1);s=s[:a]+part+s[b:]
p.write_text(s)
print('Added bounded native catalog transition mask.')
