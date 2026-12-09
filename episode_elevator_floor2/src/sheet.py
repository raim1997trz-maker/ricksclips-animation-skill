import sys,glob
from PIL import Image,ImageDraw
fs=sorted(glob.glob(sys.argv[1]+'/*.jpg'));cols=4;w,h=480,270
rows=(len(fs)+cols-1)//cols;S=Image.new('RGB',(cols*w,rows*h))
for i,f in enumerate(fs):
    im=Image.open(f).resize((w,h));d=ImageDraw.Draw(im);d.rectangle([0,0,90,22],fill='black');d.text((4,4),f"{int(f[-9:-4])/30:.1f}s",fill='white');S.paste(im,((i%cols)*w,(i//cols)*h))
S.save(sys.argv[2],quality=85)
