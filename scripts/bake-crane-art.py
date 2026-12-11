"""Pack painted crane key poses with the same saddle and feather technique used for Côn.

Requires Pillow, NumPy and SciPy. The source sheets are kept losslessly in assets/mounts/crane-source.
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter, ImageOps
from scipy.ndimage import find_objects, label

WIDTH, HEIGHT = 208, 198
ORIGIN = (104, 155)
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
VIEWS = ((0,False),(1,False),(2,False),(3,False),(4,False),(3,True),(2,True),(1,True))
REAR_FLIGHT_SEATS = ((766, 304), (1281, 306), (1828, 303))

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

def rear_flight_poses(path, original):
    pixels = np.array(Image.open(path).convert("RGBA"))
    groups,_ = label(pixels[:,:,3]>0,structure=np.ones((3,3)))
    bounds = find_objects(groups)
    poses = [original[0]]
    for key, (sx,sy) in enumerate(REAR_FLIGHT_SEATS,1):
        group = groups[sy,sx]
        if group == 0:
            raise ValueError(f'Missing saddle in rear flight pose {key}')
        rows,columns = bounds[group-1]
        left,right = sx-columns.start,columns.stop-1-sx
        if min(left,right)<max(left,right)*.90:
            raise ValueError(f'Uneven wing spans in rear flight pose {key}')
        sprite = pixels[rows,columns].copy()
        sprite[groups[rows,columns]!=group] = 0
        pose = Image.fromarray(sprite)
        old, (_,old_y) = original[key]
        horizontal = old.width/pose.width
        vertical = old_y/(sy-rows.start)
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
    y,x=np.indices(data.shape[:2],dtype=np.float32)
    x-=seat[0]
    y-=seat[1]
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
    sample_x=np.clip(np.round(x+seat[0]-dx),0,WIDTH-1).astype(int)
    sample_y=np.clip(np.round(y+seat[1]-dy),0,HEIGHT-1).astype(int)
    return Image.fromarray(data[sample_y,sample_x])

def composite(source,anchor,ground,pose,row,tier,flipped=False,wild=False):
    key,lift,deflect,phase=pose
    scale= .46*(1+tier*.028)
    scaled=source.resize((max(1,round(source.width*scale)),max(1,round(source.height*scale))),Image.Resampling.LANCZOS)
    alpha=scaled.getchannel("A")
    color=scaled.convert("RGB").filter(ImageFilter.UnsharpMask(radius=.7,percent=155,threshold=6))
    color.putalpha(alpha.point(lambda v:0 if v<112 else 255))
    chosen=spirit_colors(color,tier,wild)
    sx,sy=round(ORIGIN[0]), round(ground-lift)
    tile=Image.new("RGBA",(WIDTH,HEIGHT))
    tile.paste(chosen,(round(sx-anchor[0]*scale),round(sy-anchor[1]*scale)))
    if key: tile=deform(tile,(sx,sy),row,key,deflect,phase)
    if flipped:
        tile=ImageOps.mirror(tile)
        sx=WIDTH-1-sx
    # Depth group nearest the camera. The head and shoulders should cover part
    # of the rider's far leg. Never cut across the rider's torso.
    pixels=np.asarray(tile).copy()
    if row == 0:
        y,x=np.indices(pixels.shape[:2])
        band=(y>=sy-10) & (y<=sy+24) & (abs(x-sx)<=4+np.maximum(0,y-sy)*.22)
    else:
        y,x=np.indices(pixels.shape[:2])
        facing=-1 if flipped else 1
        band=(y>sy+4) & (y<sy+17) & ((x-sx)*facing>1) & ((x-sx)*facing<12)
    pixels[~band]=0
    front=Image.fromarray(pixels)
    return tile,front,[sx-ORIGIN[0],sy-ORIGIN[1]]

def bake(poses_path, portraits_path, rear_path, output, module):
    poses, boxes=sprite_sheet(poses_path,4,5)
    portraits, portrait_boxes=sprite_sheet(portraits_path,3,2)
    source=[[painted_pose(poses,boxes,row,key) for key in range(4)] for row in range(5)]
    source[4]=rear_flight_poses(rear_path,source[4])
    anchors=[]
    for tier,prefix in enumerate(PREFIXES):
        frames=POSES+(WIND if tier else ((0,0,0,0),(0,-6,0,0)))
        sheet=Image.new("RGBA",(WIDTH*len(frames),HEIGHT*16))
        seats=[]
        for direction,(row,flipped) in enumerate(VIEWS):
            ground=ORIGIN[1]-round((source[row][0][0].height-source[row][0][1][1])*.46*(1+tier*.028))
            row_seats=[]
            for frame,pose in enumerate(frames):
                sprite,anchor=source[row][pose[0]]
                tile,foreground,seat=composite(sprite,anchor,ground,pose,row,tier,flipped,wild=not tier and frame>=17)
                sheet.paste(tile,(frame*WIDTH,direction*HEIGHT))
                sheet.paste(foreground,(frame*WIDTH,(direction+8)*HEIGHT))
                row_seats.append(seat)
            seats.append(row_seats)
        anchors.append(seats)
        sheet.save(output/(prefix+"-body.webp"),lossless=True,method=3)
        image=portraits.crop(portrait_boxes[tier//3][tier%3])
        art=image.crop(image.getbbox())
        art.thumbnail((360,250),Image.Resampling.LANCZOS)
        portrait=Image.new("RGBA",(380,260))
        portrait.paste(art,((380-art.width)//2,(260-art.height)//2))
        portrait.save(output/(prefix+"-portrait.webp"),lossless=True)
    lines=["// Seat landmarks generated by scripts/bake-crane-art.py.",""]
    for index,rows in enumerate(anchors,1):
        lines.extend((f"export const craneSeats{index} = [",",\n".join("  "+str(row) for row in rows),"];",""))
    module.write_text("\n".join(lines))

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source",type=Path,default=Path("assets/mounts/crane-source"))
    parser.add_argument("--output",type=Path,default=Path("assets/mounts"))
    parser.add_argument("--seat-module",type=Path,default=Path("src/characters/crane-sprite-seats.js"))
    args=parser.parse_args()
    bake(args.source/"poses.webp",args.source/"portraits.webp",args.source/"rear-flight.webp",args.output,args.seat_module)
