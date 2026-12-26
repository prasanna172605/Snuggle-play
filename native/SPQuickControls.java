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
    View old=balls.get(a);
    if(!on){if(old!=null&&old.getParent() instanceof ViewGroup)((ViewGroup)old.getParent()).removeView(old);balls.remove(a);return;}
    if(old!=null&&old.isAttachedToWindow()){old.setBackground(rounded(a,surface(a),26,accent(a)));old.invalidate();return;}
    View root=a.findViewById(android.R.id.content);if(!(root instanceof FrameLayout))return;
    Ball b=new Ball(a);
    b.setContentDescription("Open quick controls");
    b.setFocusable(true);b.setClickable(true);
    b.setBackground(rounded(a,surface(a),26,accent(a)));
    b.setElevation(dp(a,7));
    b.setOnClickListener(new View.OnClickListener(){public void onClick(View v){show(a);}});
    FrameLayout.LayoutParams lp=new FrameLayout.LayoutParams(dp(a,46),dp(a,46),Gravity.BOTTOM|Gravity.END);
    lp.setMargins(0,0,dp(a,16),dp(a,96));
    ((FrameLayout)root).addView(b,lp);balls.put(a,b);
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
  private static TextView action(Activity a,String text,View.OnClickListener click){
    TextView b=label(a,text,13,foreground(a),true);b.setGravity(Gravity.CENTER);b.setPadding(dp(a,8),dp(a,12),dp(a,8),dp(a,12));b.setBackground(rounded(a,light(a)?0xffeae5f0:0xff33343f,14,0));b.setClickable(true);b.setOnClickListener(click);return b;
  }
  private static void slider(Activity a,LinearLayout p,String title,int max,int value,final java.util.function.IntConsumer changed){
    LinearLayout line=new LinearLayout(a);line.setGravity(Gravity.CENTER_VERTICAL);line.setOrientation(LinearLayout.HORIZONTAL);
    TextView t=label(a,title,14,foreground(a),true);line.addView(t,new LinearLayout.LayoutParams(0,-2,1));
    TextView val=label(a,(int)Math.round(value*100.0/Math.max(1,max))+"%",12,accent(a),true);line.addView(val);
    p.addView(line);
    SeekBar bar=new SeekBar(a);bar.setMax(Math.max(1,max));bar.setProgress(Math.max(0,Math.min(max,value)));bar.setProgressTintList(ColorStateList.valueOf(accent(a)));bar.setThumbTintList(ColorStateList.valueOf(accent(a)));bar.setContentDescription(title);
    bar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener(){
      public void onProgressChanged(SeekBar b,int n,boolean from){val.setText((int)Math.round(n*100.0/Math.max(1,max))+"%");if(from)changed.accept(n);}
      public void onStartTrackingTouch(SeekBar b){} public void onStopTrackingTouch(SeekBar b){}
    });
    LinearLayout.LayoutParams bp=new LinearLayout.LayoutParams(-1,dp(a,44));bp.bottomMargin=dp(a,8);p.addView(bar,bp);
  }
  private static void show(Activity a){
    if(a.isFinishing())return;
    final Dialog d=new Dialog(a);
    d.requestWindowFeature(Window.FEATURE_NO_TITLE);
    LinearLayout panel=new LinearLayout(a);panel.setOrientation(LinearLayout.VERTICAL);panel.setPadding(dp(a,20),dp(a,18),dp(a,20),dp(a,18));panel.setBackground(rounded(a,surface(a),28,accent(a)));
    LinearLayout head=new LinearLayout(a);head.setGravity(Gravity.CENTER_VERTICAL);head.setOrientation(LinearLayout.HORIZONTAL);
    head.addView(label(a,"Quick controls",21,foreground(a),true),new LinearLayout.LayoutParams(0,-2,1));
    TextView close=action(a,"Close",v->d.dismiss());head.addView(close);panel.addView(head);
    TextView sub=label(a,"Display and playback",12,foreground(a),false);sub.setAlpha(.72f);sub.setPadding(0,dp(a,3),0,dp(a,18));panel.addView(sub);
    LinearLayout buttons=new LinearLayout(a);buttons.setOrientation(LinearLayout.HORIZONTAL);
    TextView cast=action(a,"Cast",v->{try{a.startActivity(new Intent("android.settings.CAST_SETTINGS"));d.dismiss();}catch(Exception e){Toast.makeText(a,"Cast settings unavailable",Toast.LENGTH_SHORT).show();}});
    TextView rotate=action(a,"Auto rotate",v->{a.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR);Toast.makeText(a,"Auto rotation enabled",Toast.LENGTH_SHORT).show();d.dismiss();});
    TextView lock=action(a,"Lock orientation",v->{a.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_LOCKED);Toast.makeText(a,"Orientation locked",Toast.LENGTH_SHORT).show();d.dismiss();});
    for(TextView b:new TextView[]{cast,rotate,lock}){LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,dp(a,58),1);lp.rightMargin=dp(a,7);buttons.addView(b,lp);}
    LinearLayout.LayoutParams bpl=new LinearLayout.LayoutParams(-1,-2);bpl.bottomMargin=dp(a,20);panel.addView(buttons,bpl);
    float f=a.getWindow().getAttributes().screenBrightness;
    if(f<0)try{f=Settings.System.getInt(a.getContentResolver(),Settings.System.SCREEN_BRIGHTNESS)/255f;}catch(Exception e){f=.5f;}
    slider(a,panel,"Screen brightness",100,Math.round(Math.max(.03f,Math.min(1f,f))*100),n->{WindowManager.LayoutParams w=a.getWindow().getAttributes();w.screenBrightness=Math.max(.03f,n/100f);a.getWindow().setAttributes(w);});
    AudioManager audio=(AudioManager)a.getSystemService(Context.AUDIO_SERVICE);
    if(audio!=null)slider(a,panel,"Media volume",audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC),audio.getStreamVolume(AudioManager.STREAM_MUSIC),n->{try{audio.setStreamVolume(AudioManager.STREAM_MUSIC,n,0);}catch(Exception ignored){}});
    d.setContentView(panel);d.show();
    Window win=d.getWindow();if(win!=null){win.setBackgroundDrawableResource(android.R.color.transparent);win.addFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND);win.setDimAmount(.48f);win.setLayout(Math.min(a.getResources().getDisplayMetrics().widthPixels-dp(a,28),dp(a,390)),WindowManager.LayoutParams.WRAP_CONTENT);}
  }
}
