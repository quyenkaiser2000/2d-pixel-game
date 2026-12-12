"""Pack painted crane key poses with the same saddle and feather technique used for Côn.

Requires Pillow, NumPy and SciPy. The source sheets are kept losslessly in assets/mounts/crane-source.
"""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps
from scipy.ndimage import find_objects, label

DENSITY = 2
WIDTH, HEIGHT = 208*DENSITY, 198*DENSITY
ORIGIN = (104, 155)
ATLAS_WIDTH = 2048
PREFIXES = ("crane", "linh-crane", "bach-crane", "van-crane", "tien-crane")
# Read across the artwork: front, front-right, right, back-right and rear.
# Landmarks are measured on a 900px copy of the painted reference.
SEATS = (
    ((115, 61), (341, 64), (563, 61), (789, 61)),
    ((115, 221), (339, 230), (552, 224), (776, 222)),
    ((113, 387), (330, 398), (549, 388), (784, 394)),
    ((115, 550), (344, 561), (555, 557), (790, 558)),
    ((112, 722), (330, 717), (553, 718), (784, 719)),
)
# Flight keys: rested, wings up, wings down, wings extended. Heights are relative to the seat at rest.
# The wing extremities follow the wrist a fraction later while neck and legs settle independently.
POSES = (
    (0, 0, 0, 0), (0, -2, -.05, 0), (1, 5, .08, .20), (1, 11, .02, .48),
    (3, 15, .04, .58), (2, 15, .06, .75), (2, 14, -.14, .92), (3, 15, -.07, 1.32),
    (1, 17, -.11, 1.68), (1, 16, .08, 2.02), (3, 15, .06, 2.37),
    (3, 14, 0, 2.62), (3, 13, 0, 2.86),
    (1, 11, -.03, 3.1), (2, 7, -.07, 3.4), (3, 3, -.03, 3.62), (0, 0, .07, 3.90),
)
WIND = ((1, 17, -.1, 4.1), (3, 23, 0, 4.48), (2, 24, .12, 4.8),
        (3, 21, .02, 5.2), (3, 20, -.02, 5.5))
SWEEPS = ((3, 15, -.43, 1.60), (3, 15, .44, 2.45))
VIEWS = ((0,False),(1,False),(2,False),(3,False),(4,False),(3,True),(2,True),(1,True))
SPIRIT_SEATS = (
    ((166, 87), (493, 91), (813, 88), (1140, 88)),
    ((162, 326), (487, 327), (811, 327), (1139, 326)),
    ((165, 560), (485, 570), (804, 565), (1137, 568)),
    ((179, 790), (504, 801), (811, 804), (1145, 799)),
    ((162, 1040), (481, 1042), (810, 1041), (1135, 1039)),
)
REAR_FLIGHT_SEATS = ((317, 320), (1006, 323), (1736, 321))

def strip_key(image):
    pixels = np.asarray(image.convert("RGB"), dtype=np.int16)
    red, green, blue = np.moveaxis(pixels, 2, 0)
    alpha = np.where((green - red > 31) & (green - blue > 20), 0, 255)
    rgba = np.dstack((pixels, alpha)).astype(np.uint8)
    rgba[alpha == 0, :3] = 0
    return Image.fromarray(rgba)

def sprite_sheet(path, columns, rows):
    image = Image.open(path).convert("RGBA")
    if image.getchannel("A").getextrema() == (255,255):
        image = strip_key(image)
    w,h = image.size
    return image, [[(round(col*w/columns),round(row*h/rows),round((col+1)*w/columns),round((row+1)*h/rows))
                    for col in range(columns)] for row in range(rows)]

def painted_pose(sheet, boxes, row, key):
    x0,y0,x1,y1 = boxes[row][key]
    image = sheet.crop((x0,y0,x1,y1))
    pixels=np.array(image)
    groups,count=label(pixels[:,:,3]>0,structure=np.ones((3,3)))
    if not count:
        raise ValueError(f'Missing source pose {row}, {key}')
    areas=np.bincount(groups.ravel())
    areas[0]=0
    pixels[groups!=areas.argmax()]=0
    image=Image.fromarray(pixels)
    bbox=image.getbbox()
    sx, sy = SEATS[row][key]
    factor = sheet.width/900
    return image.crop(bbox), (sx*factor-x0-bbox[0],sy*factor-y0-bbox[1])

def connected_art(path):
    pixels = np.array(Image.open(path).convert("RGBA"))
    groups,_ = label(pixels[:,:,3]>0,structure=np.ones((3,3)))
    return pixels,groups,find_objects(groups)

def connected_pose(art, seat):
    pixels,groups,bounds = art
    sx,sy = seat
    group = groups[sy,sx]
    if group == 0:
        raise ValueError(f'Missing crane saddle at {seat}')
    rows,columns = bounds[group-1]
    sprite = pixels[rows,columns].copy()
    sprite[groups[rows,columns]!=group] = 0
    return Image.fromarray(sprite),(sx-columns.start,sy-rows.start)

def rear_flight_poses(path, original):
    art = connected_art(path)
    poses = [original[0]]
    for key, seat in enumerate(REAR_FLIGHT_SEATS,1):
        pose,(left,neck_height) = connected_pose(art,seat)
        right = pose.width-1-left
        if min(left,right)<max(left,right)*.90:
            raise ValueError(f'Uneven wing spans in rear flight pose {key}')
        old, (_,old_y) = original[key]
        horizontal = old.width/pose.width
        vertical = old_y/neck_height
        pose = pose.resize((old.width,round(pose.height*vertical)),Image.Resampling.LANCZOS)
        poses.append((pose,(left*horizontal,old_y)))
    return poses

def spirit_colors(image, tier, wild=False):
    pixels=np.asarray(image).astype(np.float32).copy()
    red,green,blue,alpha=np.moveaxis(pixels,2,0)
    warm=(red>green+7) & (green>blue+3)
    cloth=(green>red*.79) & (green>blue*1.04) & (green<173) & (red<167)
    light=(red+green+blue)/3
    warm=warm & (red<225) & (light>82)
    if wild:
        pixels[:,:,:3][cloth]=np.stack((light+43,light+34,light+20),axis=2)[cloth]
    elif tier:
        cool=(blue>=red*.92) & (light<159) & ~cloth
        swatches=((-18,32,8),(1,18,48),(14,13,57),(14,30,53))
        dye=((-11,19,8),(0,10,50),(30,-3,41),(14,30,40))
        pixels[:,:,:3][cool]+=swatches[tier-1]
        pixels[:,:,:3][cloth]+=dye[tier-1]
        if tier>=2:
            neutral=(red>133) & (green>124) & (blue>111)
            pixels[:,:,:3][neutral]+=[-2,3,14] if tier<4 else [10,6,8]
        if tier==4:
            pins=cool & (light>119)
            pixels[:,:,:3][pins]+=[35,24,-11]
            pixels[:,:,:3][warm]+=[16,9,-3]
    pixels[:,:,3]=alpha
    return Image.fromarray(pixels.clip(0,255).astype(np.uint8))

def deform(tile, seat, row, key, deflect, phase):
    data=np.asarray(tile)
    row_pixels,column_pixels=np.indices(data.shape[:2],dtype=np.float32)
    x=(column_pixels-seat[0])/DENSITY
    y=(row_pixels-seat[1])/DENSITY
    # Wing controls pull outward from fixed shoulder roots. The near wrist leads in profile;
    # the far feather tips follow later. The grip at the saddle never slides.
    limb=np.clip((np.hypot(x,y)-12)/27,0,1)**1.5
    side=np.sign(x)
    angle=np.cos(phase-.52-np.where(x>0,.42,0))
    broad=row in (0,4)
    wing=np.clip((-y+11)/25,0,1) if key==1 else np.clip((np.abs(x)-12)/25,0,1)
    if row==4 and key==1: wing*=np.clip((np.abs(x)-9)/19,0,1)
    if key==0: wing=0
    front=np.exp(-((x-(0 if broad else 31))/14)**2-(y/21)**2)
    legs=0 if row==4 else np.clip((y-14)/26,0,1)*(1-wing)
    dx=limb*(side*wing*(deflect*8+angle*.9)+legs*np.sin(phase-1.3)*1.5-front*np.sin(phase-.3)*.65)
    dy=limb*(wing*(deflect*27+angle*1.5)+legs*np.sin(phase-1.85)*1.7+front*np.cos(phase-.6)*.8)
    sample_x=np.clip(np.round(column_pixels-dx*DENSITY),0,WIDTH-1).astype(int)
    sample_y=np.clip(np.round(row_pixels-dy*DENSITY),0,HEIGHT-1).astype(int)
    return Image.fromarray(data[sample_y,sample_x])

def composite(source,anchor,ground,pose,row,tier,wild=False):
    key,lift,deflect,phase=pose
    scale=.46*DENSITY*(1+tier*.028)
    scaled=source.resize((max(1,round(source.width*scale)),max(1,round(source.height*scale))),Image.Resampling.LANCZOS)
    # Keep coverage along thin toes, beaks and feather tips while removing faint resampling halos.
    scaled.putalpha(scaled.getchannel('A').point(lambda value:max(0,min(255,round((value-18)*255/220)))))
    chosen=spirit_colors(scaled,tier,wild)
    sx,sy=ORIGIN[0]*DENSITY,round((ground-lift)*DENSITY)
    tile=Image.new("RGBA",(WIDTH,HEIGHT))
    tile.paste(chosen,(round(sx-anchor[0]*scale),round(sy-anchor[1]*scale)))
    if key: tile=deform(tile,(sx,sy),row,key,deflect,phase)
    # Depth group nearest the camera. The head and shoulders should cover part
    # of the rider's far leg. Never cut across the rider's torso.
    pixels=np.asarray(tile).copy()
    y,x=np.indices(pixels.shape[:2],dtype=np.float32)
    x=(x-sx)/DENSITY
    y=(y-sy)/DENSITY
    if row == 0:
        band=(y>=-10) & (y<=24) & (abs(x)<=4+np.maximum(0,y)*.22)
    else:
        band=(y>4) & (y<17) & (x>1) & (x<12)
    pixels[~band]=0
    front=Image.fromarray(pixels)
    return tile,front,[sx/DENSITY-ORIGIN[0],sy/DENSITY-ORIGIN[1]]

def atlas_sprite(image):
    bounds=image.getbbox()
    if bounds:
        left,top,_,_=bounds
        return image.crop(bounds),(left-ORIGIN[0]*DENSITY,top-ORIGIN[1]*DENSITY)

def pack_atlas(sprites):
    rects=[None]*len(sprites)
    order=sorted((i for i,sprite in enumerate(sprites) if sprite),
                 key=lambda i:sprites[i][0].height,reverse=True)
    x=y=shelf=used_width=0
    for index in order:
        image,(left,top)=sprites[index]
        width,height=image.size
        if x+width+2>ATLAS_WIDTH:
            x,y,shelf=0,y+shelf,0
        rects[index]=[x+1,y+1,width,height,left,top]
        x+=width+2
        shelf=max(shelf,height+2)
        used_width=max(used_width,x)
    if y+shelf>4096:
        raise ValueError('Crane atlas exceeds the 4096-pixel texture limit')
    atlas=Image.new('RGBA',(used_width,y+shelf))
    for index in order:
        atlas.paste(sprites[index][0],tuple(rects[index][:2]))
    return atlas,rects

def resting_seat(standing, tier):
    sprite,(_,y) = standing
    return ORIGIN[1]-round((sprite.height-y)*.46*(1+tier*.028))

def bake(poses_path, spirit_path, portraits_path, rear_path, output, module):
    poses, boxes=sprite_sheet(poses_path,4,5)
    portraits, portrait_boxes=sprite_sheet(portraits_path,3,2)
    spirit=connected_art(spirit_path)
    source=[[connected_pose(spirit,seat) for seat in row] for row in SPIRIT_SEATS]
    source[4]=rear_flight_poses(rear_path,source[4])
    atlases=[]
    for tier,prefix in enumerate(PREFIXES):
        frames=POSES+(WIND if tier else ((0,0,0,0),(0,-6,0,0)))+SWEEPS
        sprites=[]
        frame_rows=[]
        # Left-facing bodies reuse the matching right-facing frames at render time.
        for row in range(len(source)):
            ground=resting_seat(source[row][0],tier)
            wild_standing=painted_pose(poses,boxes,row,0) if tier==0 else None
            frame_row=[]
            for frame,pose in enumerate(frames):
                wild=tier==0 and frame in (17,18)
                sprite,anchor=wild_standing if wild else source[row][pose[0]]
                tile,foreground,seat=composite(sprite,anchor,resting_seat(wild_standing,0) if wild else ground,pose,row,tier,wild)
                frame_row.append((seat,len(sprites)))
                sprites.extend((atlas_sprite(tile),atlas_sprite(foreground)))
            frame_rows.append(frame_row)
        sheet,rects=pack_atlas(sprites)
        atlases.append([[seat+[rects[index],rects[index+1]] for seat,index in row] for row in frame_rows])
        sheet.save(output/(prefix+"-body.webp"),lossless=True,method=6)
        image=portraits.crop(portrait_boxes[tier//3][tier%3])
        art=image.crop(image.getbbox())
        art=ImageOps.contain(art,(720,500),Image.Resampling.LANCZOS)
        portrait=Image.new("RGBA",(760,520))
        portrait.paste(art,((760-art.width)//2,(520-art.height)//2))
        portrait.save(output/(prefix+"-portrait.webp"),lossless=True)
    lines=["// Generated by scripts/bake-crane-art.py. Each frame: seat, body rectangle and front rectangle.",
           "// Rectangles use source x, y, width, height and destination offsets at atlas density.",
           f"export const craneSpriteDensity = {DENSITY};","export const craneSpriteFrames = ["]
    for rows in atlases:
        lines.append("  [")
        lines.extend("    "+json.dumps(row,separators=(',',':'))+"," for row in rows)
        lines.append("  ],")
    module.write_text("\n".join(lines+["];",""]))

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source",type=Path,default=Path("assets/mounts/crane-source"))
    parser.add_argument("--output",type=Path,default=Path("assets/mounts"))
    parser.add_argument("--frame-module",type=Path,default=Path("src/characters/crane-sprite-frames.js"))
    args=parser.parse_args()
    bake(args.source/"poses.webp",args.source/"spirit-poses.webp",args.source/"portraits.webp",
         args.source/"rear-flight.webp",args.output,args.frame_module)
