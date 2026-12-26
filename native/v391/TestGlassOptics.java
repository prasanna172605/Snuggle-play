package com.reactnativecommunity.webview;
public final class TestGlassOptics {
  public static void main(String[] args){
    int w=364,h=110;int[] src=new int[w*h],warped=new int[w*h],flat=new int[w*h];
    for(int y=0;y<h;y++)for(int x=0;x<w;x++){int v=((x/8+y/9)&1)==0?32:218;src[y*w+x]=0xff000000|(v<<16)|(v<<8)|v;}
    GlassOptics.lens(src,w,h,warped,14,18,280,90,14);
    GlassOptics.lens(src,w,h,flat,14,18,280,90,0);
    int edge=0,mid=0,out=0;
    for(int y=0;y<h;y++)for(int x=0;x<w;x++)if(warped[y*w+x]!=flat[y*w+x]){
      if(y>45&&y<63&&x>90&&x<190)mid++;else if(x<14||x>280||y<18||y>90)out++;else edge++;
    }
    if(edge<1000||mid!=0||out!=0)throw new AssertionError("edge="+edge+" center="+mid+" outside="+out);
    System.out.println("Native optical sample displacement verified: "+edge+" edge pixels changed; "+mid+" center and "+out+" outside pixels changed.");
  }
}
