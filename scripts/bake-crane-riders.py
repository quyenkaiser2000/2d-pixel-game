"""Bake the full seated rider artwork for all five character appearances and eight directions."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

from runpy import run_path

art_tools=run_path(str(Path(__file__).with_name('bake-crane-art.py')))

RIDERS = ('nu-kiem-tu','thanh-van','nguyet-hoa','truc-anh','lam-phong')
VIEWS = art_tools['VIEWS']
CELL=192
SEAT=(96,126)
DIAGONAL_CELL=256
DIAGONAL_SEAT=(128,168)
DIAGONAL_HIPS=((241,403),(662,400),(1097,409),(1528,411),(1964,413))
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
    return resize_pose(cut,anchor,123/cut.height)

def resize_pose(image,anchor,scale):
    size=round(image.width*scale),round(image.height*scale)
    scaled=image.resize(size,Image.Resampling.LANCZOS)
    scaled.putalpha(scaled.getchannel('A').point(lambda value:max(0,min(255,round((value-18)*255/220)))))
    return scaled,tuple(round(coordinate*scale) for coordinate in anchor)

def bake():
    root=Path('assets/mounts')
    atlas=Image.new('RGBA',(CELL*len(VIEWS),CELL*len(RIDERS)))
    diagonal=art_tools['connected_art'](Path('art-source/mounts/crane-source')/'seated-diagonal.webp')
    diagonal_atlas=Image.new('RGBA',(DIAGONAL_CELL*2,DIAGONAL_CELL*len(RIDERS)))
    for row,name in enumerate(RIDERS):
        sheet,boxes=art_tools['sprite_sheet'](Path('art-source/mounts/crane-source')/f'{name}.webp',3,2)
        for col,(view,flip) in enumerate(VIEWS):
            art,(x,y)=pose(sheet,boxes,view,name)
            output,cell,seat=atlas,CELL,SEAT
            if view==1:
                sprite,anchor=art_tools['connected_pose'](diagonal,DIAGONAL_HIPS[row])
                art,(x,y)=resize_pose(sprite,anchor,y*DIAGONAL_CELL/(anchor[1]*CELL))
                output,cell,seat=diagonal_atlas,DIAGONAL_CELL,DIAGONAL_SEAT
                col=int(flip)
            if flip:
                art=ImageOps.mirror(art)
                x=art.width-1-x
            if view==1 and not (0<=seat[0]-x<=cell-art.width and 0<=seat[1]-y<=cell-art.height):
                raise ValueError(f'Diagonal rider exceeds the sprite tile for {name}')
            output.paste(art,(cell*col+seat[0]-x,cell*row+seat[1]-y))
    atlas.save(root/'crane-riders.webp',lossless=True,method=5)
    diagonal_atlas.save(root/'crane-diagonal-riders.webp',lossless=True,method=5)

if __name__=='__main__':
    bake()
