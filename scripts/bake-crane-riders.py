"""Bake the full seated rider artwork for all five character appearances and eight directions."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageEnhance, ImageOps

from runpy import run_path

art_tools=run_path(str(Path(__file__).with_name('bake-crane-art.py')))

RIDERS = ('nu-kiem-tu','thanh-van','nguyet-hoa','truc-anh','lam-phong')
VIEWS = art_tools['VIEWS']
CELL=128
SEAT=(64,84)
# Marks are made on the artist sheets, at the pelvis rather than at the bottom of the robe.
PELVIS={
    'thanh-van': ((134,164),(365,169),(639,165),(126,420),(383,417)),
    'nu-kiem-tu': ((128,150),(371,160),(637,160),(133,412),(389,409)),
    'truc-anh': ((131,152),(389,158),(651,161),(139,413),(388,420)),
    'lam-phong': ((133,150),(388,156),(643,152),(143,411),(390,408)),
    'nguyet-hoa': ((128,154),(378,162),(646,162),(134,416),(389,421)),
}

def pose(sheet,boxes,view,name):
    x0,y0,x1,y1=boxes[view//3][view%3]
    image=sheet.crop((x0,y0,x1,y1))
    pixels=np.asarray(image).copy()
    groups,count=art_tools['label'](pixels[:,:,3]>0,structure=np.ones((3,3)))
    if not count: raise ValueError(f'Missing seated angle {view} for {name}')
    areas=np.bincount(groups.ravel())
    areas[0]=0
    pixels[groups!=areas.argmax()]=0
    image=Image.fromarray(pixels)
    bounds=image.getbbox()
    cut=image.crop(bounds)
    mark=PELVIS[name][view]
    factor=sheet.width/780
    anchor=(mark[0]*factor-x0-bounds[0],mark[1]*factor-y0-bounds[1])
    scale=82/cut.height
    size=round(cut.width*scale),round(cut.height*scale)
    scaled=cut.resize(size,Image.Resampling.LANCZOS)
    result=ImageEnhance.Sharpness(scaled.convert('RGB')).enhance(1.27)
    result.putalpha(scaled.getchannel('A').point(lambda v:0 if v<96 else 255))
    return result,tuple(round(coordinate*scale) for coordinate in anchor)

def bake():
    root=Path('assets/mounts')
    atlas=Image.new('RGBA',(CELL*len(VIEWS),CELL*len(RIDERS)))
    for row,name in enumerate(RIDERS):
        sheet,boxes=art_tools['sprite_sheet'](root/'crane-source'/f'{name}.webp',3,2)
        for col,(view,flip) in enumerate(VIEWS):
            art,(x,y)=pose(sheet,boxes,view,name)
            if flip:
                art=ImageOps.mirror(art)
                x=art.width-1-x
            atlas.paste(art,(CELL*col+SEAT[0]-x,CELL*row+SEAT[1]-y))
    atlas.save(root/'crane-riders.webp',lossless=True,method=5)

if __name__=='__main__':
    bake()
