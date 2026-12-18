import re,base64,io,hashlib,os,sys,shutil
from PIL import Image,ImageDraw,ImageFont
src,out,title,desc=sys.argv[1:5]
shutil.rmtree(out,ignore_errors=True); os.makedirs(out+'/img')
h=open(src).read()
cache={}
def rep(m):
    raw=base64.b64decode(m.group(2))
    k=hashlib.md5(raw).hexdigest()[:10]
    if k not in cache:
        im=Image.open(io.BytesIO(raw)).convert('RGB')
        if im.width>1100: im=im.resize((1100,round(im.height*1100/im.width)),Image.LANCZOS)
        p=f'img/{k}.jpg'; im.save(out+'/'+p,quality=80,optimize=True,progressive=True); cache[k]=p
    return cache[k]
h=re.sub(r'data:image/(\w+);base64,([A-Za-z0-9+/=]+)',rep,h)
h=re.sub(r'<img (?![^>]*loading=)',r'<img loading="lazy" decoding="async" ',h)
h=re.sub(r'<title>.*?</title>',f'<title>{title}</title>',h)
meta=f'''<meta name="description" content="{desc}">
<meta property="og:type" content="website"><meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:image" content="og.jpg"><meta property="og:locale" content="ko_KR">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#ffffff"><link rel="icon" href="favicon.png">
'''
h=h.replace('</title>','</title>\n'+meta,1)
open(out+'/index.html','w').write(h)
F='/tmp/fonts/package/dist/public/static/'
og=Image.new('RGB',(1200,630),'white'); d=ImageDraw.Draw(og)
d.rectangle([0,0,1200,14],fill=(43,69,255))
d.text((80,120),'대세영어학원 지축캠퍼스 고등부',font=ImageFont.truetype(F+'Pretendard-Bold.otf',40),fill=(43,69,255))
d.text((80,200),'2027 겨울방학 특강',font=ImageFont.truetype(F+'Pretendard-ExtraBold.otf',92),fill=(11,16,48))
d.text((80,330),'단어 · 어법 · 내신 · 윈터스쿨',font=ImageFont.truetype(F+'Pretendard-Bold.otf',54),fill=(11,16,48))
d.text((80,470),'고양동산고 · 신원고 전담 원장 직강',font=ImageFont.truetype(F+'Pretendard-SemiBold.otf',36),fill=(109,115,139))
og.save(out+'/og.jpg',quality=88)
fv=Image.new('RGB',(64,64),(43,69,255)); d=ImageDraw.Draw(fv); d.text((14,6),'대',font=ImageFont.truetype(F+'Pretendard-ExtraBold.otf',40),fill='white'); fv.save(out+'/favicon.png')
tot=sum(os.path.getsize(os.path.join(r,f)) for r,_,fs in os.walk(out) for f in fs)
print(len(cache),'imgs',os.path.getsize(out+'/index.html'),'html',tot,'total')
