package com.reactnativecommunity.webview;
/** Pure local raster refraction of a sampled interface background; no network or file access. */
public final class GlassOptics {
  private GlassOptics(){}
  static int clamp(int x,int max){return Math.max(0,Math.min(max,x));}
  static int sample(int[] src,int w,int h,float x,float y){
    int x0=clamp((int)Math.floor(x),w-1),y0=clamp((int)Math.floor(y),h-1);
    int x1=clamp(x0+1,w-1),y1=clamp(y0+1,h-1);
    float fx=Math.max(0,Math.min(1,x-x0)),fy=Math.max(0,Math.min(1,y-y0));
    int a=src[y0*w+x0],b=src[y0*w+x1],c=src[y1*w+x0],d=src[y1*w+x1];
    int r=0;for(int k=0;k<=24;k+=8){float q=(a>>>k&255)*(1-fx)*(1-fy)+(b>>>k&255)*fx*(1-fy)+(c>>>k&255)*(1-fx)*fy+(d>>>k&255)*fx*fy;r|=clamp(Math.round(q),255)<<k;}return r;
  }
  /**
   * Stable native compositor luminance/opacity. Scroll/heartbeat updates do
   * not invalidate an accepted frame. Only sustained failed captures fade
   * gradually back to the same neutral optical shell; no DOM/CSS handoff.
   */
  public static final class FrameGate {
    private long lastGood=-1,lastTick=-1;
    private int consecutiveGood=0;
    private boolean opticalTarget=false;
    private float alpha=0;
    public void sample(boolean usable,long now){
      if(usable){if(lastGood<0||now-lastGood>850)consecutiveGood=0;lastGood=now;consecutiveGood++;if(consecutiveGood>=2)opticalTarget=true;}
      else consecutiveGood=0;
    }
    public float tick(long now){
      if(lastGood<0||now-lastGood>850){opticalTarget=false;consecutiveGood=0;}
      long dt=lastTick<0?0:Math.max(0,Math.min(100,now-lastTick));lastTick=now;
      float target=opticalTarget?.90f:0;
      float rate=opticalTarget?dt/280f:dt/720f;
      alpha=target>alpha?Math.min(target,alpha+rate):Math.max(target,alpha-rate);
      return alpha;
    }
    public boolean animating(){return opticalTarget?alpha<.90f:alpha>0;}
    public void clear(){lastGood=-1;lastTick=-1;consecutiveGood=0;opticalTarget=false;alpha=0;}
  }
  /** Android parent drawing translates a scrolling View by -scrollX/Y.
   * Reproduce that transform for a direct View.draw(Canvas) crop. */
  static float captureLeft(float viewportX,int scrollX,float pad){return viewportX+scrollX-pad;}
  static float captureTop(float viewportY,int scrollY,float pad){return viewportY+scrollY-pad;}
  static int softSample(int[] src,int w,int h,float x,float y){
    int a=sample(src,w,h,x,y),b=sample(src,w,h,x-1.2f,y),c=sample(src,w,h,x+1.2f,y);
    int d=sample(src,w,h,x,y-1.2f),e=sample(src,w,h,x,y+1.2f);
    int out=0;for(int k=0;k<32;k+=8){int q=((a>>>k&255)*4+(b>>>k&255)+(c>>>k&255)+(d>>>k&255)+(e>>>k&255)+4)/8;out|=q<<k;}return out;
  }
  /** Shape [left,top,right,bottom] in sampled bitmap coordinates. Edge normal bends the sample inwards. */
  public static void lens(int[] source,int width,int height,int[] output,float l,float t,float r,float b,float amount){
    final float cy=(t+b)*.5f,cx=(l+r)*.5f,rad=(b-t)*.5f,straight=Math.max(0,(r-l)*.5f-rad);
    final float band=Math.max(3,rad*.35f);
    final int x0=clamp((int)Math.floor(l),width-1),y0=clamp((int)Math.floor(t),height-1);
    final int x1=clamp((int)Math.ceil(r),width-1),y1=clamp((int)Math.ceil(b),height-1);
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
      float dx=x-cx,dy=y-cy,ax=dx-Math.max(-straight,Math.min(straight,dx));
      float len=(float)Math.sqrt(ax*ax+dy*dy);float dist=rad-len;
      if(dist<-.75f)continue;float edge=Math.max(0,Math.min(1,1-dist/band));
      float alpha=Math.max(0,Math.min(1,dist+.75f));
      float nX=len>0?ax/len:0,nY=len>0?dy/len:0;
      // A convex glass edge displaces actual content samples, not merely opacity/blur.
      float bend=amount*edge*edge*(.62f+.38f*edge);
      float sx=x-nX*bend,sy=y-nY*bend;
      // Gentle blur and a dark neutral optical tint throughout the pill.
      // RGB is sampled together to avoid the artificial rainbow fringe.
      int center=softSample(source,width,height,sx,sy);
      int rr=center>>>16&255,gg=center>>>8&255,bb=center&255;
      float lum=rr*.2126f+gg*.7152f+bb*.0722f,sat=.92f;
      float glint=13*edge*edge*Math.max(0,-nY+.18f*nX),tint=.64f;
      rr=clamp(Math.round((lum+(rr-lum)*sat)*tint+glint+8),255);
      gg=clamp(Math.round((lum+(gg-lum)*sat)*tint+glint+10),255);
      bb=clamp(Math.round((lum+(bb-lum)*sat)*tint+glint+13),255);
      output[y*width+x]=(Math.round(alpha*255)<<24)|(rr<<16)|(gg<<8)|bb;
    }
  }
}
