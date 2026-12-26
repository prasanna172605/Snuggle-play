package com.reactnativecommunity.webview;

import android.app.Activity;
import android.graphics.*;
import android.os.SystemClock;
import android.view.*;
import android.webkit.WebView;
import android.widget.FrameLayout;
import org.json.*;
import java.lang.ref.WeakReference;
import java.util.Arrays;
import java.util.WeakHashMap;

/** Optical dock for Android WebView. Only local browse UI pixels are sampled in memory. */
public final class SPGlassDock {
  private static final WeakHashMap<Activity,LensView> views=new WeakHashMap<>();
  private static final String READY="document.documentElement.classList.add('sp-native-glass-ready');document.documentElement.setAttribute('data-sp-native-glass-ready','1')";
  private static final String CLEAR="document.documentElement.classList.remove('sp-native-glass-ready');document.documentElement.removeAttribute('data-sp-native-glass-ready')";
  private static int dp(Activity a,float x){return Math.round(x*a.getResources().getDisplayMetrics().density);}
  public static void update(Activity a,String json){
    if(a==null || json==null || json.length()>8192)return;
    a.runOnUiThread(()->{
      try {
        JSONObject o=new JSONObject(json);
        LensView old=views.get(a);
        if(!o.optBoolean("enabled")||a.isFinishing()||a.isDestroyed()||(a.getWindow().getAttributes().flags & WindowManager.LayoutParams.FLAG_SECURE)!=0){
          if(old!=null)old.disable();return;
        }
        View root=a.findViewById(android.R.id.content);
        if(!(root instanceof FrameLayout))return;
        WebView web=findWeb(root);
        if(web==null||web.getWidth()<100||web.getHeight()<100){if(old!=null)old.disable();return;}
        if(old==null||old.web.get()!=web||old.getParent()!=root){
          if(old!=null)old.disable();
          old=new LensView(a,web);
          ((FrameLayout)root).addView(old,new FrameLayout.LayoutParams(1,1,Gravity.TOP|Gravity.LEFT));
          views.put(a,old);
        }
        old.submit(o,(FrameLayout)root);
      }catch(Exception ignored){}
    });
  }
  private static WebView findWeb(View v){
    if(v instanceof WebView && v.isShown())return (WebView)v;
    if(v instanceof ViewGroup){
      ViewGroup g=(ViewGroup)v;WebView best=null;
      for(int i=0;i<g.getChildCount();i++){WebView x=findWeb(g.getChildAt(i));if(x!=null&&(best==null||x.getWidth()*x.getHeight()>best.getWidth()*best.getHeight()))best=x;}
      return best;
    }return null;
  }
  private static final class LensView extends View{
    final WeakReference<WebView> web;
    final Paint p=new Paint(Paint.ANTI_ALIAS_FLAG|Paint.FILTER_BITMAP_FLAG);
    final Path path=new Path();
    JSONObject state;
    float ratio=1, leftWeb,topWeb,offsetX,offsetY;
    int pad,pixelW,pixelH,canvasW,canvasH;
    Bitmap input,output;int[] from,to;
    long lastUpdate,lastCapture,lastStateChange;
    boolean armed,ready,scheduled,visualReady,visualPending;String key="";long visualToken=0;int frameScrollX=Integer.MIN_VALUE,frameScrollY=Integer.MIN_VALUE;
    final Runnable refresh=()->{scheduled=false;captureAndDraw();};
    LensView(Activity a,WebView w){super(a);web=new WeakReference<>(w);setClickable(false);setFocusable(false);setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);setVisibility(INVISIBLE);setElevation(dp(a,5));}
    @Override public boolean onTouchEvent(android.view.MotionEvent e){return false;}
    void disable(){
      removeCallbacks(refresh);scheduled=false;armed=false;ready=false;visualReady=false;visualPending=false;visualToken++;state=null;setVisibility(INVISIBLE);
      WebView w=web.get();if(w!=null)try{w.evaluateJavascript(CLEAR,null);}catch(Exception ignored){}
      if(input!=null)input.recycle();if(output!=null)output.recycle();input=null;output=null;from=null;to=null;
      if(getParent() instanceof ViewGroup)((ViewGroup)getParent()).removeView(this);
      views.remove((Activity)getContext());
    }
    float num(JSONArray a,int i){return (float)a.optDouble(i,0);}
    RectF rect(JSONArray a){
      if(a==null||a.length()!=4)return null;
      float x=num(a,0),y=num(a,1),w=num(a,2),h=num(a,3);
      if(!Float.isFinite(x)||!Float.isFinite(y)||!Float.isFinite(w)||!Float.isFinite(h)||w<=0||h<=0)return null;
      return new RectF((x-offsetX)*ratio,(y-offsetY)*ratio,(x+w-offsetX)*ratio,(y+h-offsetY)*ratio);
    }
    void submit(JSONObject o,FrameLayout root){
      WebView w=web.get();if(w==null)return;
      double vw=o.optDouble("vw",0),vh=o.optDouble("vh",0);
      if(vw<100||vh<150||vw>3000||vh>3000){disable();return;}
      ratio=(float)(w.getWidth()/vw);
      offsetX=(float)o.optDouble("offsetX",0);offsetY=(float)o.optDouble("offsetY",0);
      if(!Float.isFinite(offsetX)||!Float.isFinite(offsetY)||Math.abs(offsetX)>vw||Math.abs(offsetY)>vh){disable();return;}
      if(ratio<.5f||ratio>6f||Math.abs(vh*ratio-w.getHeight())>dp((Activity)getContext(),48)){disable();return;}
      RectF total=rect(o.optJSONArray("dock"));
      if(total==null||total.width()>w.getWidth()||total.height()>dp((Activity)getContext(),112)||
        total.left<0||total.top<w.getHeight()*.45f||total.right>w.getWidth()+4||total.bottom>w.getHeight()+8){disable();return;}
      int[] wc=new int[2],rc=new int[2];w.getLocationInWindow(wc);root.getLocationInWindow(rc);
      leftWeb=total.left;topWeb=total.top;
      canvasW=Math.max(1,Math.round(total.width()));canvasH=Math.max(1,Math.round(total.height()));
      FrameLayout.LayoutParams lp=(FrameLayout.LayoutParams)getLayoutParams();
      int l=Math.round(total.left)+wc[0]-rc[0],t=Math.round(total.top)+wc[1]-rc[1];
      if(lp.width!=canvasW||lp.height!=canvasH||lp.leftMargin!=l||lp.topMargin!=t){
        lp.width=canvasW;lp.height=canvasH;lp.leftMargin=l;lp.topMargin=t;setLayoutParams(lp);
      }
      lastUpdate=SystemClock.uptimeMillis();
      String k=o.optString("key");
      if(!k.equals(key)){key=k;lastStateChange=lastUpdate;removeCallbacks(refresh);scheduled=false;
        // Geometry/scroll changed: invalidate old sampled pixels immediately.
        // Retain the harmless neutral native shell while waiting on visual commit.
        ready=false;visualReady=false;visualToken++;visualPending=false;invalidate();
      }
      state=o;
      schedule(Math.max(16,64-(lastUpdate-lastCapture)));
    }
    void schedule(long ms){if(scheduled)return;scheduled=true;postDelayed(refresh,ms);}
    void allocate(int w,int h){
      if(input!=null&&pixelW==w&&pixelH==h)return;
      if(input!=null)input.recycle();if(output!=null)output.recycle();
      pixelW=w;pixelH=h;input=Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888);output=Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888);from=new int[w*h];to=new int[w*h];
    }
    private RectF localRect(JSONArray a){
      RectF x=rect(a);if(x!=null)x.offset(-leftWeb,-topWeb);return x;
    }
    private RectF sampleRect(JSONArray a,float scale){
      RectF r=localRect(a);if(r==null)return null;
      return new RectF((r.left+pad)*scale,(r.top+pad)*scale,(r.right+pad)*scale,(r.bottom+pad)*scale);
    }
    private boolean sampleUsable(){
      int alive=0;long sum=0,sum2=0;int n=0;
      for(int y=0;y<pixelH;y+=Math.max(1,pixelH/11))for(int x=0;x<pixelW;x+=Math.max(1,pixelW/31)){
        int c=from[y*pixelW+x];if((c>>>24)>230)alive++;
        int l=((c>>>16&255)*3+(c>>>8&255)*6+(c&255))/10;sum+=l;sum2+=(long)l*l;n++;
      }
      return n>0&&alive>n*.85&&sum2/(double)n-Math.pow(sum/(double)n,2)>1.1;
    }
    void captureAndDraw(){
      Activity a=(Activity)getContext();WebView w=web.get();long now=SystemClock.uptimeMillis();
      if(state==null||w==null||a.isFinishing()||a.isDestroyed()||now-lastUpdate>850||!w.isShown()||!w.hasWindowFocus()||
          (a.getWindow().getAttributes().flags & WindowManager.LayoutParams.FLAG_SECURE)!=0){disable();return;}
      // Never invoke full-window PixelCopy or capture protected video. Only this WebView's dock-area crop.
      try{
        int scrollX=w.getScrollX(),scrollY=w.getScrollY();
        // Direct View.draw lacks the scrolling transform Android's parent
        // normally applies. Native scroll coordinates are physical pixels,
        // while DOM bounding client rects were converted to viewport pixels.
        if(scrollX!=frameScrollX||scrollY!=frameScrollY){frameScrollX=scrollX;frameScrollY=scrollY;ready=false;visualReady=false;visualPending=false;visualToken++;invalidate();}
        if(!armed){
          // Hide DOM dock only before sampling and wait until WebView compositor
          // has committed that state; do not expose last-page pixels.
          armed=true;setVisibility(VISIBLE);invalidate();
          final long token=++visualToken;visualReady=false;visualPending=true;
          w.evaluateJavascript(READY,value->awaitVisual(w,token));schedule(120);return;
        }
        if(!visualReady){
          if(!visualPending){final long token=++visualToken;visualPending=true;awaitVisual(w,token);}
          schedule(80);return;
        }
        lastCapture=now;
        pad=dp(a,12);
        float scale=.58f;
        allocate(Math.max(1,Math.round((canvasW+2*pad)*scale)),Math.max(1,Math.round((canvasH+2*pad)*scale)));
        input.eraseColor(Color.TRANSPARENT);
        float capX=GlassOptics.captureLeft(leftWeb,scrollX,pad),capY=GlassOptics.captureTop(topWeb,scrollY,pad);
        Canvas cc=new Canvas(input);cc.scale(scale,scale);cc.translate(-capX,-capY);
        cc.clipRect(capX,capY,capX+canvasW+2*pad,capY+canvasH+2*pad);
        w.draw(cc);
        // Discard frame if View moved/scrolled while rendering.
        if(w.getScrollX()!=scrollX||w.getScrollY()!=scrollY){ready=false;visualReady=false;invalidate();schedule(48);return;}
        input.getPixels(from,0,pixelW,0,0,pixelW,pixelH);
        if(!sampleUsable()){ready=false;invalidate();schedule(200);return;}
        Arrays.fill(to,0);
        JSONArray[] shapes={state.optJSONArray("main"),state.optJSONArray("search")};
        for(JSONArray ar:shapes){RectF q=sampleRect(ar,scale);if(q!=null)GlassOptics.lens(from,pixelW,pixelH,to,q.left,q.top,q.right,q.bottom,dp(a,5)*scale);}
        output.setPixels(to,0,pixelW,0,0,pixelW,pixelH);
        ready=true;setVisibility(VISIBLE);invalidate();
        schedule(now-lastStateChange<600?96:250);
      }catch(Throwable err){if(armed||ready){try{w.evaluateJavascript(CLEAR,null);}catch(Exception ignored){}armed=false;ready=false;setVisibility(INVISIBLE);}schedule(500);}
    }
    private void awaitVisual(WebView w,long token){
      if(token!=visualToken||!armed||state==null)return;
      // Callback dates the next WebView draw to committed DOM/scroll state.
      w.postVisualStateCallback(token,new WebView.VisualStateCallback(){
        @Override public void onComplete(long id){
          if(id!=visualToken||!armed||state==null)return;
          visualPending=false;visualReady=true;removeCallbacks(refresh);scheduled=false;postOnAnimation(refresh);
        }
      });
    }
    @Override protected void onDraw(Canvas c){
      super.onDraw(c);if(!armed||state==null)return;
      p.setStyle(Paint.Style.FILL);p.setColor(Color.WHITE);p.setAlpha(255);
      if(ready&&output!=null)c.drawBitmap(output,null,new RectF(-pad,-pad,canvasW+pad,canvasH+pad),p);
      for(String id:new String[]{"main","search"}){
        RectF x=localRect(state.optJSONArray(id));if(x==null)continue;float radius=x.height()/2;
        if(!ready){p.setColor(0xf02b2a32);p.setStyle(Paint.Style.FILL);c.drawRoundRect(x,radius,radius,p);}
        p.setShader(new LinearGradient(x.left,x.top,x.right,x.bottom,new int[]{0x23ffffff,0x05ffffff,0x17000000},new float[]{0,.38f,1},Shader.TileMode.CLAMP));
        p.setStyle(Paint.Style.FILL);c.drawRoundRect(x,radius,radius,p);p.setShader(null);
        p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(Math.max(1,ratio*.9f));p.setColor(0x65ffffff);c.drawRoundRect(x,radius,radius,p);p.setStyle(Paint.Style.FILL);
      }
      RectF sel=localRect(state.optJSONArray("selector"));
      if(sel!=null){p.setColor(0x26ffffff);c.drawRoundRect(sel,sel.height()/2,sel.height()/2,p);p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(ratio*.7f);p.setColor(0x45ffffff);c.drawRoundRect(sel,sel.height()/2,sel.height()/2,p);p.setStyle(Paint.Style.FILL);}
      JSONArray items=state.optJSONArray("items");if(items!=null)for(int i=0;i<items.length();i++){
        JSONObject e=items.optJSONObject(i);if(e==null)continue;
        RectF r=localRect(e.optJSONArray("rect"));if(r==null)continue;
        String type=e.optString("type");boolean label=e.optBoolean("label");
        float cx=r.centerX(),cy=r.centerY()-(label?ratio*7:0);
        drawIcon(c,type,cx,cy,ratio*21,ratio*1.85f);
        if(label){p.setColor(Color.WHITE);p.setTextSize(ratio*10.5f);p.setTypeface(Typeface.create("sans-serif-medium",Typeface.NORMAL));p.setTextAlign(Paint.Align.CENTER);p.setStyle(Paint.Style.FILL);c.drawText(type,cx,cy+ratio*21,p);}
      }
    }
    void drawIcon(Canvas c,String type,float x,float y,float size,float stroke){
      c.save();c.translate(x-size/2,y-size/2);c.scale(size/24,size/24);
      p.setColor(Color.WHITE);p.setStrokeWidth(stroke*24/size);p.setStrokeCap(Paint.Cap.ROUND);p.setStrokeJoin(Paint.Join.ROUND);p.setStyle(Paint.Style.STROKE);path.reset();
      if("Home".equals(type)){path.moveTo(3,10);path.lineTo(12,3);path.lineTo(21,10);path.lineTo(21,21);path.lineTo(15,21);path.lineTo(15,14);path.lineTo(9,14);path.lineTo(9,21);path.lineTo(3,21);path.close();c.drawPath(path,p);}
      else if("Search".equals(type)){c.drawCircle(10,10,6.6f,p);c.drawLine(15,15,21,21,p);}
      else if("Movies".equals(type)){c.drawRoundRect(3,9,21,21,1.4f,1.4f,p);c.drawLine(3,9,21,9,p);c.drawLine(3,9,2,5,p);c.drawLine(2,5,20,1.8f,p);c.drawLine(20,1.8f,21,6,p);c.drawLine(7,4,9,8,p);c.drawLine(14,3,16,6.8f,p);path.moveTo(10,12);path.lineTo(15,15);path.lineTo(10,18);path.close();c.drawPath(path,p);}
      else{c.drawRoundRect(3,6,21,18,2,2,p);c.drawLine(9,21,15,21,p);c.drawLine(12,18,12,21,p);c.drawLine(8,2,12,6,p);c.drawLine(16,2,12,6,p);}
      p.setStyle(Paint.Style.FILL);c.restore();
    }
  }
}
