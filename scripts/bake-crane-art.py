"""Pack painted crane key poses with the same saddle and feather technique used for Côn.

Requires Pillow, NumPy and SciPy. The source sheets are kept losslessly in art-source/mounts/crane-source.
"""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps
from scipy.ndimage import find_objects, label

DENSITY = 2
WIDTH, HEIGHT = 208, 198
ORIGIN = (104, 155)
ATLAS_WIDTH = 2304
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
DIAGONAL_SEATS = ((251, 253), (778, 298), (1298, 249), (1862, 252))
EVOLUTION_SEATS = {
    "bach": (
        ((168, 89), (508, 109), (841, 89), (1177, 95)),
        ((167, 307), (506, 346), (833, 306), (1177, 316)),
        ((162, 548), (503, 579), (841, 549), (1180, 555)),
        ((170, 784), (529, 810), (846, 785), (1184, 792)),
        ((168, 1025), (505, 1049), (839, 1032), (1173, 1048)),
    ),
    "van": (
        ((168, 89), (508, 106), (839, 87), (1176, 94)),
        ((167, 307), (502, 343), (838, 304), (1176, 315)),
        ((162, 543), (500, 576), (838, 543), (1179, 554)),
        ((167, 784), (529, 803), (844, 783), (1182, 790)),
        ((167, 1024), (503, 1047), (838, 1030), (1174, 1047)),
    ),
    "tien": (
        ((167, 88), (502, 105), (838, 83), (1176, 90)),
        ((164, 306), (500, 341), (832, 301), (1176, 313)),
        ((162, 541), (502, 568), (838, 537), (1179, 546)),
        ((172, 770), (529, 787), (841, 768), (1179, 769)),
        ((165, 998), (502, 1022), (838, 1002), (1174, 1018)),
    ),
}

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

def diagonal_poses(path, original):
    art = connected_art(path)
    poses = []
    for key, seat in enumerate(DIAGONAL_SEATS):
        pose,(x,y) = connected_pose(art,seat)
        old,(_,old_y) = original[key]
        # Keep the standing toes on the ground, and match the wing spans in flight.
        scale = (old.height-old_y)/(pose.height-y) if key==0 else old.width/pose.width
        poses.append((pose,(x,y),scale))
    return poses

def evolved_poses(path, seats, original):
    art = connected_art(path)
    poses = []
    for seat_row, original_row in zip(seats, original):
        row = []
        for key, (seat, (old, (_, old_y), old_scale)) in enumerate(zip(seat_row, original_row)):
            sprite, anchor = connected_pose(art, seat)
            # Match the original contact height and keep the fully spread wings in frame.
            scale = ((old.height - old_y) / (sprite.height - anchor[1])
                     if key == 0 else old.width / sprite.width)
            row.append((sprite, anchor, old_scale * scale))
        poses.append(row)
    return poses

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
    red,green,blue,_=np.moveaxis(pixels,2,0)
    cloth=(green>red*.79) & (green>blue*1.04) & (green<173) & (red<167)
    light=(red+green+blue)/3
    if wild:
        pixels[:,:,:3][cloth]=np.stack((light+43,light+34,light+20),axis=2)[cloth]
    elif tier:
        cool=(blue>=red*.92) & (light<159) & ~cloth
        pixels[:,:,:3][cool]+=(-18,32,8)
        pixels[:,:,:3][cloth]+=(-11,19,8)
    return Image.fromarray(pixels.clip(0,255).astype(np.uint8))

def deform(tile, seat, row, key, deflect, phase, density):
    data=np.asarray(tile)
    row_pixels,column_pixels=np.indices(data.shape[:2],dtype=np.float32)
    x=(column_pixels-seat[0])/density
    y=(row_pixels-seat[1])/density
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
    sample_x=np.clip(np.round(column_pixels-dx*density),0,tile.width-1).astype(int)
    sample_y=np.clip(np.round(row_pixels-dy*density),0,tile.height-1).astype(int)
    return Image.fromarray(data[sample_y,sample_x])

def composite(source,anchor,ground,pose,row,tier,wild=False,source_scale=1,density=DENSITY,painted=False):
    key,lift,deflect,phase=pose
    scale=.46*density*(1+tier*.028)*source_scale
    scaled=source.resize((max(1,round(source.width*scale)),max(1,round(source.height*scale))),Image.Resampling.LANCZOS)
    # Keep coverage along thin toes, beaks and feather tips while removing faint resampling halos.
    scaled.putalpha(scaled.getchannel('A').point(lambda value:max(0,min(255,round((value-18)*255/220)))))
    chosen=scaled if painted else spirit_colors(scaled,tier,wild)
    sx,sy=ORIGIN[0]*density,round((ground-lift)*density)
    tile=Image.new("RGBA",(WIDTH*density,HEIGHT*density))
    tile.paste(chosen,(round(sx-anchor[0]*scale),round(sy-anchor[1]*scale)))
    if key: tile=deform(tile,(sx,sy),row,key,deflect,phase,density)
    if painted:
        left,top,right,bottom=tile.getbbox()
        if left==0 or top==0 or right==tile.width or bottom==tile.height:
            raise ValueError(f'Clipped painted crane: rank {tier}, row {row}, pose {pose}, bounds {tile.getbbox()}')
    # Depth group nearest the camera. The head and shoulders should cover part
    # of the rider's far leg. Never cut across the rider's torso.
    pixels=np.asarray(tile).copy()
    y,x=np.indices(pixels.shape[:2],dtype=np.float32)
    x=(x-sx)/density
    y=(y-sy)/density
    if row == 0:
        band=(y>=-10) & (y<=24) & (abs(x)<=4+np.maximum(0,y)*.22)
    elif row == 1:
        # The curved saddle lip can overlap the far thigh. Leave the knee and both boots readable.
        band=(y>1) & (y<4) & (x>3) & (x<12)
    else:
        band=(y>4) & (y<17) & (x>1) & (x<12)
    pixels[~band]=0
    front=Image.fromarray(pixels)
    return tile,front,[sx/density-ORIGIN[0],sy/density-ORIGIN[1]]

def atlas_sprite(image,density):
    bounds=image.getbbox()
    if bounds:
        left,top,_,_=bounds
        return image.crop(bounds),(left-ORIGIN[0]*density,top-ORIGIN[1]*density,density)

def pack_atlas(sprites):
    rects=[None]*len(sprites)
    order=sorted((i for i,sprite in enumerate(sprites) if sprite),
                 key=lambda i:sprites[i][0].height,reverse=True)
    x=y=shelf=used_width=0
    for index in order:
        image,(left,top,density)=sprites[index]
        width,height=image.size
        if x+width+2>ATLAS_WIDTH:
            x,y,shelf=0,y+shelf,0
        rects[index]=[x+1,y+1,width,height,left,top,density]
        x+=width+2
        shelf=max(shelf,height+2)
        used_width=max(used_width,x)
    if y+shelf>4096:
        raise ValueError('Crane atlas exceeds the 4096-pixel texture limit')
    atlas=Image.new('RGBA',(used_width,y+shelf))
    for index in order:
        atlas.paste(sprites[index][0],tuple(rects[index][:2]))
    return atlas,rects

def resting_seat(sprite,anchor,scale,tier):
    return ORIGIN[1]-round((sprite.height-anchor[1])*.46*(1+tier*.028)*scale)

def lift_black_matte(image):
    pixels=np.asarray(image.convert("RGB"),dtype=np.float32)
    alpha=np.clip((pixels.max(axis=2)-24)/165,0,1)
    rgb=np.clip(pixels/np.maximum(alpha[:,:,None],.42),0,255)
    rgb[alpha==0]=0
    return Image.fromarray(np.dstack((rgb,alpha*255)).round().astype(np.uint8))

def bake_effects(source_dir, output):
    columns, frame_width, frame_height = 4, 384, 288
    strips = (("effects.webp",(132,377,631)),("formations.webp",(169,501,833)))
    atlas=Image.new("RGBA",(columns*frame_width,6*frame_height))
    row=0
    for filename, centers in strips:
        formation=filename=="formations.webp"
        height=frame_height if formation else 200
        source=Image.open(source_dir/filename).convert("RGBA")
        if formation:
            source=lift_black_matte(source)
        for center in centers:
            strip=source.crop((0,center-height//2,atlas.width,center+height//2))
            if not formation:
                # Clear the diffuse glow around the painted trails.
                strip.putalpha(strip.getchannel("A").point(
                    lambda alpha: max(0,min(255,round((alpha-84)*255/112)))))
            atlas.paste(strip,(0,row*frame_height+(frame_height-height)//2))
            row+=1
    atlas.save(output/"crane-effects.webp",lossless=True,method=6)

def bake(poses_path, spirit_path, portraits_path, rear_path, diagonal_path, output, module):
    poses, boxes=sprite_sheet(poses_path,4,5)
    portraits, portrait_boxes=sprite_sheet(portraits_path,3,2)
    spirit=connected_art(spirit_path)
    source=[[connected_pose(spirit,seat) for seat in row] for row in SPIRIT_SEATS]
    source[4]=rear_flight_poses(rear_path,source[4])
    poses_with_scale=[[(*pose,1) for pose in row] for row in source]
    poses_with_scale[1]=diagonal_poses(diagonal_path,source[1])
    atlases=[]
    for tier,prefix in enumerate(PREFIXES):
        evolution=prefix.removesuffix("-crane")
        painted=evolution in EVOLUTION_SEATS
        shapes_by_row=(evolved_poses(spirit_path.with_name(f"{evolution}-evolved.webp"),
                                    EVOLUTION_SEATS[evolution],poses_with_scale)
                       if painted else poses_with_scale)
        frames=POSES+(WIND if tier else ((0,0,0,0),(0,-6,0,0)))+SWEEPS
        sprites=[]
        frame_rows=[]
        # Left-facing bodies reuse the matching right-facing frames at render time.
        for row,shapes in enumerate(shapes_by_row):
            ground=resting_seat(*shapes[0],tier)
            wild_standing=(*painted_pose(poses,boxes,row,0),1) if tier==0 else None
            frame_row=[]
            for frame,pose in enumerate(frames):
                wild=tier==0 and frame in (17,18)
                sprite,anchor,scale=wild_standing if wild else shapes[pose[0]]
                density=(3 if pose[0] else 4) if row==1 and not wild else DENSITY
                floor=resting_seat(*wild_standing,0) if wild else ground
                tile,foreground,seat=composite(sprite,anchor,floor,pose,row,tier,wild,scale,density,painted)
                frame_row.append((seat,len(sprites)))
                sprites.extend((atlas_sprite(tile,density),atlas_sprite(foreground,density)))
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
           "// Rectangles use source x, y, width, height, destination offsets and pixel density.",
           "export const craneSpriteFrames = ["]
    for rows in atlases:
        lines.append("  [")
        lines.extend("    "+json.dumps(row,separators=(',',':'))+"," for row in rows)
        lines.append("  ],")
    module.write_text("\n".join(lines+["];",""]))
    bake_effects(spirit_path.parent,output)

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source",type=Path,default=Path("art-source/mounts/crane-source"))
    parser.add_argument("--output",type=Path,default=Path("assets/mounts"))
    parser.add_argument("--frame-module",type=Path,default=Path("src/characters/crane-sprite-frames.js"))
    args=parser.parse_args()
    bake(args.source/"poses.webp",args.source/"spirit-poses.webp",args.source/"portraits.webp",
         args.source/"rear-flight.webp",args.source/"diagonal.webp",args.output,args.frame_module)
