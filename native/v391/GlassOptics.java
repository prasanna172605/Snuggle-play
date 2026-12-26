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
  /** Shape [left,top,right,bottom] in sampled bitmap coordinates. Edge normal bends the sample inwards. */
  public static void lens(int[] source,int width,int height,int[] output,float l,float t,float r,float b,float amount){
    final float cy=(t+b)*.5f,cx=(l+r)*.5f,rad=(b-t)*.5f,straight=Math.max(0,(r-l)*.5f-rad);
    final float band=Math.max(5,rad*.50f);
    final int x0=clamp((int)Math.floor(l),width-1),y0=clamp((int)Math.floor(t),height-1);
    final int x1=clamp((int)Math.ceil(r),width-1),y1=clamp((int)Math.ceil(b),height-1);
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
      float dx=x-cx,dy=y-cy,ax=dx-Math.max(-straight,Math.min(straight,dx));
      float len=(float)Math.sqrt(ax*ax+dy*dy);float dist=rad-len;
      if(dist<-.75f)continue;float edge=Math.max(0,Math.min(1,1-dist/band));
      float alpha=Math.max(0,Math.min(1,dist+.75f));
      float nX=len>0?ax/len:0,nY=len>0?dy/len:0;
      // A convex glass edge displaces actual content samples, not merely opacity/blur.
      float bend=amount*edge*edge*(.74f+.26f*edge);
      float sx=x-nX*bend,sy=y-nY*bend;
      int center=edge<=.001f?source[y*width+x]:sample(source,width,height,sx,sy);
      // Very subtle dispersion is confined to the refracting edge.
      int rr=(edge<=.001f?center:sample(source,width,height,sx+nX*edge*1.45f,sy+nY*edge*1.45f))>>>16&255;
      int gg=center>>>8&255;
      int bb=(edge<=.001f?center:sample(source,width,height,sx-nX*edge*1.45f,sy-nY*edge*1.45f))&255;
      float lum=(rr*.2126f+gg*.7152f+bb*.0722f),sat=1.19f;
      float glint=26*edge*edge*Math.max(0,-nY+.27f*nX),tint=0.88f;
      rr=clamp(Math.round((lum+(rr-lum)*sat)*tint+glint+7),255);
      gg=clamp(Math.round((lum+(gg-lum)*sat)*tint+glint+8),255);
      bb=clamp(Math.round((lum+(bb-lum)*sat)*tint+glint+11),255);
      output[y*width+x]=(Math.round(alpha*255)<<24)|(rr<<16)|(gg<<8)|bb;
    }
  }
}
