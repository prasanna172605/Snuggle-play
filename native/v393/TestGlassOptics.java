package com.reactnativecommunity.webview;
import java.awt.image.BufferedImage;
import java.io.File;
import javax.imageio.ImageIO;

public final class TestGlassOptics {
  static int clip(int v){return Math.max(0,Math.min(255,v));}
  static int pattern(int x,int y) {
    // Deterministic photo-like, colorful poster rows and soft background textures.
    int row=y/180,col=x/104;
    float a=(float)(.54+.30*Math.sin((x+col*21)*.054)*Math.cos((y+row*27)*.038)+.11*Math.sin((x+y)*.24));
    int[] palette={0xffbf4c44,0xff304b97,0xff39886c,0xffc4a357,0xff6558ab,0xffa65f94};
    int c=palette[(row*3+col)%palette.length];
    int r=clip(Math.round((c>>>16&255)*a+25)),g=clip(Math.round((c>>>8&255)*a+20)),b=clip(Math.round((c&255)*a+23));
    // Broad bright row title/border just to make any scroll error easy to see.
    if(y%180<5)return 0xffd8d0ca;
    if(x%104<3)return 0xff1b1821;
    return 0xff000000|(r<<16)|(g<<8)|b;
  }
  static int[] crop(int w,int h,int left,int top,int sx,int sy,int pad) {
    int[] p=new int[w*h];int capX=Math.round(GlassOptics.captureLeft(left,sx,pad)),capY=Math.round(GlassOptics.captureTop(top,sy,pad));
    for(int y=0;y<h;y++)for(int x=0;x<w;x++)p[y*w+x]=pattern(capX+x,capY+y);
    return p;
  }
  static void require(boolean ok,String msg){if(!ok)throw new AssertionError(msg);}
  static void preview(int[] source,int[] lens,int w,int h,String path)throws Exception{
    BufferedImage out=new BufferedImage(w,h*2+12,BufferedImage.TYPE_INT_ARGB);
    for(int y=0;y<h;y++)for(int x=0;x<w;x++){int i=y*w+x;out.setRGB(x,y,source[i]);int v=lens[i];out.setRGB(x,y+h+12,(v>>>24)==0?source[i]:v);}
    ImageIO.write(out,"png",new File(path));
  }
  public static void main(String[] args)throws Exception{
    int w=364,h=110;int[] src=new int[w*h],warped=new int[w*h],flat=new int[w*h];
    for(int y=0;y<h;y++)for(int x=0;x<w;x++){int v=((x/8+y/9)&1)==0?32:218;src[y*w+x]=0xff000000|(v<<16)|(v<<8)|v;}
    GlassOptics.lens(src,w,h,warped,14,18,280,90,5);
    GlassOptics.lens(src,w,h,flat,14,18,280,90,0);
    int edge=0,mid=0,out=0;
    for(int y=0;y<h;y++)for(int x=0;x<w;x++)if(warped[y*w+x]!=flat[y*w+x]){
      if(y>45&&y<63&&x>90&&x<190)mid++;else if(x<14||x>280||y<18||y>90)out++;else edge++;
    }
    require(edge>1000&&mid==0&&out==0,"edge="+edge+" center="+mid+" outside="+out);
    final int left=22,top=620,pad=14,sx=11;
    int[] before=crop(w,h,left,top,sx,0,pad),after=crop(w,h,left,top,sx,456,pad);
    // Center must sample exact fresh document point including both axes, not
    // stale pre-scroll location. Offset check uses production capture helper.
    int ix=155,iy=45,i=iy*w+ix;
    require(after[i]==pattern(left+sx-pad+ix,top+456-pad+iy),"incorrect document coordinate");
    require(after[i]!=before[i],"stale pre-scroll crop");
    int[] afterWarp=new int[w*h],afterFlat=new int[w*h];
    GlassOptics.lens(after,w,h,afterWarp,14,18,280,90,5);
    GlassOptics.lens(after,w,h,afterWarp,294,18,354,78,5);
    GlassOptics.lens(after,w,h,afterFlat,14,18,280,90,0);
    GlassOptics.lens(after,w,h,afterFlat,294,18,354,78,0);
    require(afterWarp[i]==afterFlat[i],"distorted center");
    int v=afterWarp[i];int lum=(v>>>16&255)+(v>>>8&255)+(v&255);
    require(lum<3*185,"white icon contrast too weak");
    // Actual production FrameGate: simulate six seconds of continuously
    // scrolling captures and heartbeat jitter, with transient missed frames.
    GlassOptics.FrameGate gate=new GlassOptics.FrameGate();
    float previous=0,minSteady=1,maxStep=0;
    for(long ms=0;ms<=6200;ms+=16){
      if(ms%128==0)gate.sample(!(ms>=1600&&ms<1984)&&!(ms>=3600&&ms<3904),ms);
      float alpha=gate.tick(ms);
      if(ms>900)minSteady=Math.min(minSteady,alpha);
      maxStep=Math.max(maxStep,Math.abs(alpha-previous));previous=alpha;
    }
    require(minSteady>.89f,"scroll/heartbeat mode flapped: "+minSteady);
    require(maxStep<.08f,"abrupt optical transition: "+maxStep);
    // Long failure fades gradually rather than going suddenly black, then
    // two consecutive valid samples recover with an equally smooth rise.
    for(long ms=6216;ms<=8400;ms+=16)gate.tick(ms);
    require(gate.tick(8420)<.01f,"sustained failure did not settle to shell");
    gate.sample(true,8440);require(gate.tick(8440)<.01f,"single valid sample rearmed");
    gate.sample(true,8568);for(long ms=8568;ms<=9000;ms+=16)gate.tick(ms);
    require(gate.tick(9001)>.89f,"stable samples did not recover");
    System.out.println("Production FrameGate continuous six-second scroll simulation: steady min alpha "+minSteady+", max frame alpha step "+maxStep+", sustained failure and two-sample recovery PASS");
    if(args.length>0)preview(after,afterWarp,w,h,args[0]);
    System.out.println("Native displacement: "+edge+" edge pixels; "+mid+" center / "+out+" outside changed; scrolled photo-like crop matched exact doc X/Y; stale pre-scroll crop differed; neutral center retained.");
  }
}
