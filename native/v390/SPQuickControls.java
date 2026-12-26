package com.reactnativecommunity.webview;

import android.app.Activity;
import android.app.Dialog;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.res.Configuration;
import android.content.res.ColorStateList;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Color;
import android.os.SystemClock;
import android.view.ViewTreeObserver;
import android.webkit.WebView;
import android.graphics.drawable.RippleDrawable;
import java.lang.ref.WeakReference;
import android.graphics.drawable.GradientDrawable;
import android.media.AudioManager;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.SeekBar;
import android.widget.TextView;
import android.widget.Toast;
import java.util.WeakHashMap;
import org.json.JSONObject;

/** Independent native quick-controls UI. No media, network or account operations. */
public final class SPQuickControls {
  private static final WeakHashMap<Activity, View> balls = new WeakHashMap<>();
  private static final WeakHashMap<Activity, ViewTreeObserver.OnPreDrawListener> legacyWatchers = new WeakHashMap<>();
  private static final int[] GEAR={0xe8b8,0xf013,0xf0493,0xf08bb,0xee6c,0xee6d,0xee6e,0xeb75,0xeb76,0xeb77,0xf1d3,0xf118,0xf15c,0xf25e,0xe09a,0x2699};
  private static boolean gear(View v){
    if(v instanceof TextView){
      CharSequence txt=((TextView)v).getText();
      if(txt!=null){String t=txt.toString().trim();if(t.codePointCount(0,t.length())==1)for(int c:GEAR)if(t.codePointAt(0)==c)return true;}
    }
    CharSequence desc=v.getContentDescription();
    if(desc!=null){String d=desc.toString().toLowerCase(java.util.Locale.ROOT);if(d.equals("settings")||d.equals("assistive button")||d.equals("quick settings")||d.equals("s-button"))return true;}
    if(v instanceof ViewGroup && !(v instanceof WebView)){
      ViewGroup g=(ViewGroup)v;for(int i=0;i<g.getChildCount();i++)if(gear(g.getChildAt(i)))return true;
    }return false;
  }
  // Target only an independently mounted React Native gear in the lower-right corner.
  // Do not alter WebView content, video controls, dialogs, headers, or non-gear native views.
  private static void hideLegacy(Activity a,View v,View root){
    if(v==null||v instanceof WebView||v instanceof Ball)return;
    if(v instanceof ViewGroup){
      ViewGroup g=(ViewGroup)v;
      if(v.getClass().getName().contains("ReactViewGroup") && g.getChildCount()<=4){
        int w=v.getWidth(),h=v.getHeight();int[] xy=new int[2],rxy=new int[2];
        v.getLocationOnScreen(xy);root.getLocationOnScreen(rxy);
        int x=xy[0]-rxy[0],y=xy[1]-rxy[1];
        boolean floating=w>=dp(a,38)&&w<=dp(a,84)&&h>=dp(a,38)&&h<=dp(a,84)&&Math.abs(w-h)<=dp(a,8)
          &&x>root.getWidth()*.62f&&y>root.getHeight()*.55f&&x+w>=root.getWidth()-dp(a,52);
        if(floating&&gear(g)){
          if(v.getVisibility()!=View.INVISIBLE)v.setVisibility(View.INVISIBLE);
          if(v.getAlpha()!=0f)v.setAlpha(0f);
          if(v.isEnabled())v.setEnabled(false);
          if(v.isClickable())v.setClickable(false);
          v.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
          return;
        }
      }
      for(int i=0;i<g.getChildCount();i++)hideLegacy(a,g.getChildAt(i),root);
    }
  }
  private static void watchLegacy(Activity a,View root){
    if(legacyWatchers.containsKey(a))return;
    final WeakReference<Activity> ref=new WeakReference<>(a);
    final WeakReference<View> rv=new WeakReference<>(root);
    ViewTreeObserver.OnPreDrawListener l=new ViewTreeObserver.OnPreDrawListener(){
      long next=0;
      public boolean onPreDraw(){
        Activity act=ref.get();View r=rv.get();
        if(act==null||r==null||act.isFinishing()||act.isDestroyed()){if(r!=null&&r.getViewTreeObserver().isAlive())r.getViewTreeObserver().removeOnPreDrawListener(this);return true;}
        long now=SystemClock.uptimeMillis();if(now>=next){next=now+180;hideLegacy(act,r,r);}return true;
      }
    };
    legacyWatchers.put(a,l);root.getViewTreeObserver().addOnPreDrawListener(l);
    hideLegacy(a,root,root);
  }
  private static int dp(Context c,float v){return (int)(v*c.getResources().getDisplayMetrics().density+.5f);}
  private static boolean light(Activity a){
    try {JSONObject prefs=new JSONObject(a.getSharedPreferences("NetMirrorSettings",0).getString("nm_ui_prefs","{}"));if(!prefs.optBoolean("followSystem",false)&&prefs.has("theme"))return "light".equals(prefs.optString("theme"));} catch(Exception ignored){}
    return (a.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_NO;
  }
  private static String theme(Activity a){
    try{return new JSONObject(a.getSharedPreferences("NetMirrorSettings",0).getString("nm_ui_prefs","{}")).optString("appUiStyle","material");}
    catch(Exception e){return "material";}
  }
  private static int accent(Activity a){
    String t=theme(a);if("nothing".equals(t))return 0xffd71921;if("default".equals(t))return 0xffee5379;
    try{int id=a.getResources().getIdentifier(light(a)?"system_accent1_600":"system_accent1_200","color","android");if(id!=0)return a.getColor(id);}catch(Exception ignored){}
    return light(a)?0xff6750a4:0xffd0bcff;
  }
  private static int surface(Activity a){return "nothing".equals(theme(a))?0xff111111:light(a)?0xfff8f4f9:0xff202027;}
  private static int foreground(Activity a){return light(a)&&!"nothing".equals(theme(a))?0xff201d23:Color.WHITE;}
  private static GradientDrawable rounded(Activity a,int fill,int radius,int border){
    GradientDrawable x=new GradientDrawable();x.setColor(fill);x.setCornerRadius(dp(a,radius));if(border!=0)x.setStroke(dp(a,1),border);return x;
  }
  public static void sync(final Activity a){
    if(a==null)return;
    a.runOnUiThread(new Runnable(){public void run(){syncUi(a);}});
  }
  private static void syncUi(Activity a){
    if(a.isFinishing() || a.isDestroyed())return;
    boolean on=a.getSharedPreferences("NetMirrorSettings",0).getBoolean("assistive_s_button",false);
    View root=a.findViewById(android.R.id.content);if(!(root instanceof FrameLayout))return;
    watchLegacy(a,root);
    View old=balls.get(a);
    if(!on){if(old!=null&&old.getParent() instanceof ViewGroup)((ViewGroup)old.getParent()).removeView(old);balls.remove(a);return;}
    if(old!=null&&old.isAttachedToWindow()){old.setBackground(ballBackground(a));old.invalidate();return;}
    Ball b=new Ball(a);
    b.setContentDescription("Open quick controls");
    b.setFocusable(true);b.setClickable(true);
    b.setBackground(ballBackground(a));
    b.setElevation(dp(a,7));
    b.setOnClickListener(new View.OnClickListener(){public void onClick(View v){show(a);}});
    FrameLayout.LayoutParams lp=new FrameLayout.LayoutParams(dp(a,48),dp(a,48),Gravity.BOTTOM|Gravity.END);
    lp.setMargins(0,0,dp(a,16),dp(a,96));
    ((FrameLayout)root).addView(b,lp);balls.put(a,b);
  }
  private static GradientDrawable ballBackground(Activity a){
    GradientDrawable x=new GradientDrawable(GradientDrawable.Orientation.TL_BR,new int[]{surface(a),light(a)?0xffe0dbea:0xff16161b});
    x.setCornerRadius(dp(a,28));x.setStroke(dp(a,1),accent(a));return x;
  }
  private static final class Ball extends View{
    private final Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);
    Ball(Activity a){super(a);}
    @Override protected void onDraw(Canvas c){
      super.onDraw(c);Activity a=(Activity)getContext();p.setColor(accent(a));p.setStrokeWidth(dp(a,2));p.setStrokeCap(Paint.Cap.ROUND);
      float w=getWidth(),h=getHeight();
      for(int i=0;i<3;i++){float y=h*(.29f+i*.21f);c.drawLine(w*.24f,y,w*.76f,y,p);float x=w*(i==1?.61f:.42f);p.setStyle(Paint.Style.FILL);c.drawCircle(x,y,dp(a,3.1f),p);}
    }
  }
  private static TextView label(Activity a,String text,float size,int color,boolean bold){
    TextView t=new TextView(a);t.setText(text);t.setTextSize(size);t.setTextColor(color);if(bold)t.setTypeface(android.graphics.Typeface.DEFAULT,android.graphics.Typeface.BOLD);return t;
  }
  private static int tile(Activity a){return "nothing".equals(theme(a))?0xff292929:light(a)?0xffe9e5ef:0xff303039;}
  private static TextView action(Activity a,String text,View.OnClickListener click){
    TextView b=label(a,text,12,foreground(a),true);b.setGravity(Gravity.CENTER);b.setPadding(dp(a,8),dp(a,8),dp(a,8),dp(a,8));
    b.setBackground(new RippleDrawable(ColorStateList.valueOf(accent(a)&0x33ffffff),rounded(a,tile(a),16,0),null));b.setClickable(true);b.setOnClickListener(click);return b;
  }
  private static LinearLayout quickTile(Activity a,String symbol,String text,View.OnClickListener click){
    LinearLayout box=new LinearLayout(a);box.setOrientation(LinearLayout.VERTICAL);box.setGravity(Gravity.CENTER);
    box.setPadding(dp(a,5),dp(a,9),dp(a,5),dp(a,9));box.setBackground(rounded(a,tile(a),20,0));
    TextView ico=label(a,symbol,22,accent(a),true);ico.setGravity(Gravity.CENTER);box.addView(ico,new LinearLayout.LayoutParams(-1,dp(a,33)));
    TextView lab=label(a,text,11,foreground(a),true);lab.setGravity(Gravity.CENTER);box.addView(lab,new LinearLayout.LayoutParams(-1,-2));
    box.setClickable(true);box.setFocusable(true);box.setContentDescription(text);box.setOnClickListener(click);return box;
  }
  private static void slider(Activity a,LinearLayout p,String title,int max,int value,final java.util.function.IntConsumer changed){
    LinearLayout card=new LinearLayout(a);card.setOrientation(LinearLayout.VERTICAL);card.setPadding(dp(a,13),dp(a,11),dp(a,13),dp(a,5));card.setBackground(rounded(a,tile(a),18,0));
    LinearLayout.LayoutParams cp=new LinearLayout.LayoutParams(-1,-2);cp.bottomMargin=dp(a,8);p.addView(card,cp);
    LinearLayout line=new LinearLayout(a);line.setGravity(Gravity.CENTER_VERTICAL);line.setOrientation(LinearLayout.HORIZONTAL);
    TextView t=label(a,title,14,foreground(a),true);line.addView(t,new LinearLayout.LayoutParams(0,-2,1));
    TextView val=label(a,(int)Math.round(value*100.0/Math.max(1,max))+"%",12,accent(a),true);line.addView(val);
    card.addView(line);
    SeekBar bar=new SeekBar(a);bar.setMax(Math.max(1,max));bar.setProgress(Math.max(0,Math.min(max,value)));bar.setProgressTintList(ColorStateList.valueOf(accent(a)));bar.setThumbTintList(ColorStateList.valueOf(accent(a)));bar.setContentDescription(title);
    bar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener(){
      public void onProgressChanged(SeekBar b,int n,boolean from){val.setText((int)Math.round(n*100.0/Math.max(1,max))+"%");if(from)changed.accept(n);}
      public void onStartTrackingTouch(SeekBar b){} public void onStopTrackingTouch(SeekBar b){}
    });
    LinearLayout.LayoutParams bp=new LinearLayout.LayoutParams(-1,dp(a,44));bp.bottomMargin=dp(a,8);card.addView(bar,bp);
  }
  private static void show(Activity a){
    if(a.isFinishing())return;
    final Dialog d=new Dialog(a);
    d.requestWindowFeature(Window.FEATURE_NO_TITLE);
    LinearLayout panel=new LinearLayout(a);panel.setOrientation(LinearLayout.VERTICAL);panel.setPadding(dp(a,18),dp(a,18),dp(a,18),dp(a,10));panel.setBackground(rounded(a,surface(a),30,0));
    LinearLayout head=new LinearLayout(a);head.setGravity(Gravity.CENTER_VERTICAL);head.setOrientation(LinearLayout.HORIZONTAL);
    head.addView(label(a,"Quick controls",24,foreground(a),true),new LinearLayout.LayoutParams(0,-2,1));
    TextView close=action(a,"Done",v->d.dismiss());head.addView(close);panel.addView(head);
    TextView sub=label(a,"Display and playback",12,foreground(a),false);sub.setAlpha(.72f);sub.setPadding(0,dp(a,3),0,dp(a,18));panel.addView(sub);
    LinearLayout buttons=new LinearLayout(a);buttons.setOrientation(LinearLayout.HORIZONTAL);
    LinearLayout cast=quickTile(a,"◫","Cast",v->{try{a.startActivity(new Intent("android.settings.CAST_SETTINGS"));d.dismiss();}catch(Exception e){Toast.makeText(a,"Cast settings unavailable",Toast.LENGTH_SHORT).show();}});
    LinearLayout rotate=quickTile(a,"↻","Auto rotate",v->{a.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR);Toast.makeText(a,"Auto rotation enabled",Toast.LENGTH_SHORT).show();d.dismiss();});
    LinearLayout lock=quickTile(a,"▣","Lock screen",v->{a.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_LOCKED);Toast.makeText(a,"Orientation locked",Toast.LENGTH_SHORT).show();d.dismiss();});
    for(LinearLayout b:new LinearLayout[]{cast,rotate,lock}){LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,dp(a,86),1);lp.rightMargin=dp(a,6);buttons.addView(b,lp);}
    LinearLayout.LayoutParams bpl=new LinearLayout.LayoutParams(-1,-2);bpl.bottomMargin=dp(a,20);panel.addView(buttons,bpl);
    float f=a.getWindow().getAttributes().screenBrightness;
    if(f<0)try{f=Settings.System.getInt(a.getContentResolver(),Settings.System.SCREEN_BRIGHTNESS)/255f;}catch(Exception e){f=.5f;}
    slider(a,panel,"Screen brightness",100,Math.round(Math.max(.03f,Math.min(1f,f))*100),n->{WindowManager.LayoutParams w=a.getWindow().getAttributes();w.screenBrightness=Math.max(.03f,n/100f);a.getWindow().setAttributes(w);});
    AudioManager audio=(AudioManager)a.getSystemService(Context.AUDIO_SERVICE);
    if(audio!=null)slider(a,panel,"Media volume",audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC),audio.getStreamVolume(AudioManager.STREAM_MUSIC),n->{try{audio.setStreamVolume(AudioManager.STREAM_MUSIC,n,0);}catch(Exception ignored){}});
    d.setContentView(panel);d.show();
    Window win=d.getWindow();if(win!=null){win.setBackgroundDrawableResource(android.R.color.transparent);win.addFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND);win.setDimAmount(.42f);win.setGravity(Gravity.BOTTOM|Gravity.CENTER_HORIZONTAL);WindowManager.LayoutParams wp=win.getAttributes();wp.y=dp(a,24);win.setAttributes(wp);win.setLayout(Math.min(a.getResources().getDisplayMetrics().widthPixels-dp(a,28),dp(a,390)),WindowManager.LayoutParams.WRAP_CONTENT);}
  }
}
