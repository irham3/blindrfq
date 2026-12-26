# Fades the renders out around the cabinets, cuts them into the two views and writes the overlay coordinates.
import json,os,re,sys
import numpy as np
from PIL import Image
S=os.environ['BOX_DIR'].rstrip('/')+'/box/'; W=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../src/')
PAGE=np.array([11,12,14],float); X=940; D=(440,230,940,560)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
yy,xx=np.mgrid[0:960,0:1800].astype(float)
# The cabinets stay whole. The floor around them is a pool of light that runs out before the picture ends.
pool=np.clip(1-((xx-895)/895)**2-np.where(yy<735,(yy-735)/430,(yy-735)/222)**2,0,1)**1.7
shut=np.asarray(Image.open(S+'z-closed.png').convert('RGB'),float)
def join(im,x0=0,y0=0):  # the floor right of the open door matches the right half, so the cut does not show
    a=np.asarray(im.convert('RGB'),float); h,w=a.shape[:2]; t=ss(917,937,xx[y0:y0+h,x0:x0+w])[...,None]
    return Image.fromarray((a*(1-t)+shut[y0:y0+h,x0:x0+w]*t).astype('uint8'))
def alpha(n): return np.asarray(Image.open(S+f'm-{n}.png').getchannel('A'),float)/255
def lift(im): return PAGE+np.asarray(im.convert('RGB'),float)*(255-PAGE)/255  # black becomes the page colour
def cut(im,m):   # stills are transparent where the light ends, so no edge or tint can show
    return Image.fromarray(np.dstack([lift(im),m*255]).round().astype('uint8'),'RGBA')
def flat(im,m):  # door frames cover the still below them, so they carry the page colour themselves
    return Image.fromarray((PAGE+(lift(im)-PAGE)*m[...,None]).round().astype('uint8'))
for src,out,box in (('z-open','open-red',(0,0,X,960)),('z-open-w','open-white',(0,0,X,960)),('z-closed','closed',(0,0,X,960)),('z-closed','chain',(X,0,1800,960))):
    cut(join(Image.open(S+src+'.png')),np.maximum(pool,alpha('open' if 'open' in src else 'closed'))).crop(box).save(W+f'assets/box/{out}.webp',quality=86,method=6)
p2=pool[D[1]:D[3],D[0]:D[2]]
for c,n in (('r','red'),('w','white')):
    for i in range(1,12): flat(join(Image.open(S+f'z-{c}{i:02d}.png'),D[0],D[1]),np.maximum(p2,alpha(f'r{i:02d}'))).save(W+f'assets/box/{n}-{i:02d}.webp',quality=74,method=6)
M=json.loads(re.search(r'MAP (.*)',open(S+'z.log').read()).group(1))
def mat(q,w,h,dx):
    (ax,ay),(bx,by),(cx,cy)=q; r=lambda v:f'{v:.4f}'
    return f'matrix({r((bx-ax)/w)} {r((by-ay)/w)} {r((cx-ax)/h)} {r((cy-ay)/h)} {ax-dx:.1f} {ay:.1f})'
def view(k,dx):
    p=M['plates'][k*4:k*4+4]
    return ("    plates: [\n"+''.join(f'      "{mat(q,114,41,dx)}",\n' for q in p)+"    ],\n    slots: [\n"+''.join(f'      "{mat(q,104,8.5,dx)}",\n' for q in M['slots'][k])+"    ],\n    lamps: [\n"+''.join(f'      {{ cx: {x-dx:.1f}, cy: {y} }},\n' for x,y in M['lamps'][k])+"    ],\n")
open(W+'lib/photo.ts','w').write(f'''/**
 * Where things sit in the photo of the two cabinets, in its own pixels.
 * Written by web/scripts/render/pack.py from the 3D scene, so words land exactly on the plates and the card.
 */
export type Side = "you" | "chain";

/** The photo is cut here into the left and the right cabinet. */
export const SPLIT = {X};
/** The part of the left picture that the door frames cover. */
export const DOOR = {{ x: {D[0]}, y: {D[1]}, width: {D[2]-D[0]}, height: {D[3]-D[1]} }};

export const PHOTOS = {{
  you: {{
    width: SPLIT,
    height: 960,
{view(0,0)}    card: "{mat(M['card'],150,92,0)}",
  }},
  chain: {{
    width: {1800-X},
    height: 960,
{view(1,X)}    card: undefined,
  }},
}};
''')
