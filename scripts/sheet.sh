#!/bin/sh
# scripts/sheet.sh SEED VIEWS.js OUT.jpg COLS : pictures from the dev page on one sheet
cd "$(dirname "$0")/.."; rm -f shots/t-*.png; timeout 150 node scripts/shot.mjs shots/t.png $1 "$(cat $2)" 2>&1 | tail -${LOG:-14}; ${PY:-python3} - "$3" "${4:-2}" <<'P'
import sys,glob; from PIL import Image,ImageDraw
f=sorted(glob.glob('shots/t-*.png'),key=lambda p:__import__('os').path.getmtime(p)); c=int(sys.argv[2]); a=[Image.open(p).convert('RGB') for p in f]; w,h=a[0].size; W=Image.new('RGB',(c*w,((len(a)-1)//c+1)*h)); d=ImageDraw.Draw(W)
for i,p in enumerate(a): W.paste(p,(i%c*w,i//c*h)); d.text((i%c*w+6,i//c*h+4),f[i][8:-4],fill='white')
W.save(sys.argv[1],quality=87)
P
