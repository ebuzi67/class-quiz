# 재난문자 대피 훈련소 아이콘 만들기
# 사용법: python3 tools/disaster-alert/make_icons.py disaster-alert/icons
from PIL import Image, ImageDraw
import sys
out=sys.argv[1]
def icon(size, maskable=False, rounded=True):
    S=size*4
    im=Image.new('RGBA',(S,S),(0,0,0,0))
    d=ImageDraw.Draw(im)
    red=(217,35,29,255)
    if maskable or not rounded: d.rectangle([0,0,S,S],fill=red)
    else: d.rounded_rectangle([0,0,S-1,S-1],radius=int(S*.22),fill=red)
    sc=.62 if maskable else .78
    w=S*sc*.56; h=S*sc
    x0=(S-w)/2; y0=(S-h)/2
    d.rounded_rectangle([x0,y0,x0+w,y0+h],radius=int(w*.18),fill=(27,29,34,255))
    m=w*.08
    d.rounded_rectangle([x0+m,y0+m,x0+w-m,y0+h-m],radius=int(w*.12),fill=(58,77,122,255))
    # alert card
    cx0=x0+m*1.6; cx1=x0+w-m*1.6; cy0=y0+h*.30; cy1=y0+h*.66
    d.rounded_rectangle([cx0,cy0,cx1,cy1],radius=int(w*.07),fill=(255,255,255,255))
    d.rounded_rectangle([cx0,cy0,cx1,cy0+(cy1-cy0)*.32],radius=int(w*.07),fill=(255,194,31,255))
    d.rectangle([cx0,cy0+(cy1-cy0)*.18,cx1,cy0+(cy1-cy0)*.32],fill=(255,194,31,255))
    # exclamation
    ex=(cx0+cx1)/2; bw=w*.07
    d.rounded_rectangle([ex-bw/2,cy0+(cy1-cy0)*.42,ex+bw/2,cy0+(cy1-cy0)*.74],radius=int(bw/2),fill=red)
    d.ellipse([ex-bw/2,cy0+(cy1-cy0)*.80,ex+bw/2,cy0+(cy1-cy0)*.80+bw],fill=red)
    return im.resize((size,size),Image.LANCZOS)
icon(192).save(f'{out}/icon-192.png')
icon(512).save(f'{out}/icon-512.png')
icon(180,rounded=False).convert("RGB").save(f"{out}/icon-180.png")
