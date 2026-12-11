"""Bake the hand-posed, eight-direction crane sprites. Requires NumPy and Pillow.

Regenerate from the repository root:
    python scripts/paint-crane-sprites.py assets/mounts --seat-module src/characters/crane-sprite-seats.js
"""
import argparse
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

WIDTH, HEIGHT = 160, 154
ORIGIN_X, ORIGIN_Y = WIDTH // 2, 123
DIRECTIONS = (2, 3, 1, 4, -2, -3, -1, -4)
# Each pose supplies body height, pitch, reach of the neck, hip/knee/toe extension,
# opening of the wings, elevation of the upper wing and flex at the wrist.
POSES = (
    (36, 0, 0, 0, 0, 0, 0),       # Stand
    (33, -10, .23, .02, .24, 28, 8),
    (37, 11, .41, .20, .78, 58, 18),
    (46, 18, .72, .63, 1, -10, -20),
    (52, 11, .94, .94, .97, -42, -17),
    (54, 4, 1, 1, .93, -32, -13),   # Flap
    (54, 1, 1, 1, .86, -3, -25),
    (53, -3, 1, 1, .85, 34, -12),
    (53, -2, 1, 1, .98, 58, 15),
    (55, 4, 1, 1, 1, 16, 30),
    (57, 6, 1, 1, 1, -25, 8),
    (55, 0, 1, 1, 1, 9, 9),        # Glide
    (54, -2, 1, 1, .97, 4, 11),
    (50, 14, .86, .75, 1, 28, 27),  # Land
    (43, 22, .62, .38, .97, -14, 22),
    (36, 11, .32, .07, .64, 34, 17),
    (34, -5, .10, 0, .26, 16, 17),
)
WIND = (
    (52, 20, .80, .86, 1, 60, 25),
    (56, 15, .97, 1, 1, 17, 30),
    (58, 10, 1, 1, 1, -44, -6),
    (56, -1, 1.17, 1, 1, 5, 16),
    (55, -3, 1.1, 1, 1, 13, 14),
)

WILD = (POSES[0], (27, -12, .10, .01, .18, -4, 1))

PALETTES = (
    dict(white='#f7f3de', pearl='#d5ded7', shade='#a1b7b9', black='#32495b',
         dark='#253849', gold='#b58a53', gold_light='#e7bf78', red='#b84442',
         saddle='#375955', leather='#816657', leg='#5d4b4a', eye='#232a32'),
    dict(white='#fbf5df', pearl='#d7e9de', shade='#92c8c1', black='#3d7f8a',
         dark='#305968', gold='#c9954e', gold_light='#ffe4a0', red='#d19b50',
         saddle='#286e68', leather='#785848', leg='#756357', eye='#1f3f48'),
)


def rgb(code):
    return tuple(bytes.fromhex(code[1:]))


def unit(vector):
    vector = np.asarray(vector, dtype=float)
    return vector / np.linalg.norm(vector)


def mix(start, end, amount):
    return np.asarray(start) * (1 - amount) + np.asarray(end) * amount


def ring_faces(mesh, rings, material):
    for near, far in zip(rings, rings[1:]):
        for i in range(len(near)):
            j = (i + 1) % len(near)
            mesh.append((near[i], near[j], far[j], material))
            mesh.append((near[i], far[j], far[i], material))


def oval(mesh, center, radii, material, basis=None, bands=8, sides=12):
    matrix = np.eye(3) if basis is None else np.asarray(basis).T
    rings = []
    for angle in np.linspace(-math.pi / 2, math.pi / 2, bands + 1):
        band = []
        for heading in np.arange(sides) * 2 * math.pi / sides:
            point = [math.cos(angle)*math.cos(heading), math.cos(angle)*math.sin(heading), math.sin(angle)]
            band.append(center + matrix @ (np.asarray(point) * radii))
        rings.append(band)
    ring_faces(mesh, rings, material)


def tube(mesh, spine, widths, material, sides=8):
    points = np.asarray(spine, dtype=float)
    rings = []
    for i, (point, radius) in enumerate(zip(points, widths)):
        forward = unit(points[min(len(points)-1,i+1)] - points[max(0,i-1)])
        guide = (0,1,0) if abs(forward[1]) < .95 else (0,0,1)
        side = unit(np.cross(guide, forward))
        up = np.cross(forward, side)
        rings.append([point + radius*(side*math.cos(a)+up*math.sin(a))
                      for a in np.arange(sides) * 2 * math.pi / sides])
    ring_faces(mesh, rings, material)


def feather(mesh, start, end, width, material):
    start, end = np.asarray(start), np.asarray(end)
    axis = unit(end - start)
    side = unit(np.cross((0,0,1), axis))
    middle = mix(start, end, .55)
    shoulder = mix(start, end, .22)
    tip = mix(start, end, .86)
    tip_a = tip + side*width*.30
    tip_b = tip - side*width*.43
    ridge = middle + np.array([0,0,1.25])
    outline = (start, shoulder + side*width*.36, middle + side*width*.48, tip_a,
               end, tip_b, middle - side*width*.49, shoulder - side*width*.42)
    for a, b in zip(outline, outline[1:] + outline[:1]):
        mesh.append((a, b, ridge, material))


def wing(mesh, side, opened, angle, wrist_angle, palette, evolved):
    root = np.array([8, side*8, 3.])
    a, b = math.radians(angle), math.radians(angle + wrist_angle)
    # Upper arm follows the shoulder, then the primaries fan out from the wrist.
    elbow = root + np.array([-8-8*(1-opened), side*(3+20*opened*math.cos(a)), 20*opened*math.sin(a)])
    wrist = elbow + np.array([1-9*(1-opened), side*(2+17*opened*math.cos(b)), 17*opened*math.sin(b)])
    wing_tip = wrist + np.array([-15,side*(2+20*opened*math.cos(b)), 20*opened*math.sin(b)-2])
    joint_axis = unit(elbow-root)
    joint_cross = unit(np.cross((0,0,1),joint_axis))
    joint_top = np.cross(joint_axis,joint_cross)
    oval(mesh, mix(root,elbow,.38), [13,7,4.5], palette['pearl'],
         (joint_axis,joint_cross,joint_top), bands=5, sides=8)

    for i in range(6):
        # Contour feathers form a continuous surface from arm to wrist.
        t = i / 5
        start = mix(root,elbow,t)
        feather(mesh,start + (1,0,2),start + (-16,side*(2+opened*3),-3),9,palette['pearl'])
        start = mix(elbow,wrist,t)
        feather(mesh,start + (1,0,2),start + (-13,side*(2+opened*4),-3),8,palette['pearl'])

    for i in range(7):
        t = i/6
        begin = mix(elbow,wrist,.15+t*.77)
        target = mix(wrist,wing_tip,.1+t*.9)
        target[0] -= 18-7*t
        target[2] -= 4+3*(1-t)
        if evolved:
            target += np.array([-5,side*opened*2,1])
        feather(mesh, begin, target, 5.5-.9*t, palette['black'])
        feather(mesh, begin + (0,0,.65), mix(begin,target,.64), 5.1, palette['white'] if i%2 else palette['pearl'])

    for i in range(8):
        t=i/7
        begin=mix(root,elbow,t)
        target=begin + np.array([-18-8*t, side*(1+opened*3*t), -4+9*opened*math.sin(a)*t])
        feather(mesh, begin, target, 6.4, palette['dark'] if i<2 else palette['shade'])
        feather(mesh, begin + (0,0,.8), mix(begin,target,.65), 6.1, palette['pearl'])
        feather(mesh, begin + (0,0,1.65), mix(begin,target,.43), 4.1, palette['white'])

    for i in range(6):
        begin=mix(elbow,wrist,i/6)
        feather(mesh, begin+(0,0,1), begin+(-10,side*(3+opened*5),.2), 5.5, palette['white'])


def crane(pose, evolved, *, ridden=True):
    z, pitch, reach, tuck, opened, wing_angle, wrist_angle = pose
    turn = math.radians(pitch)
    pitch_basis = np.array([[math.cos(turn),0,-math.sin(turn)], [0,1,0], [math.sin(turn),0,math.cos(turn)]])
    palette = {key:rgb(color) for key,color in PALETTES[evolved].items()}
    mesh = []
    oval(mesh, np.array([-2,0,0]), [22,10.7,10.5], palette['white'])
    oval(mesh, np.array([8,0,-1]), [14,10.3,10.5], palette['pearl'])
    oval(mesh, np.array([-11,0,4]), [12,10,8], palette['white'])

    for index in range(-3,4):
        end = [-32-3*(1-abs(index)/3)-(7 if evolved else 0), index*2.85, -8-abs(index)*1.2]
        feather(mesh, [-14,index*.65,4], end, 5.7, palette['dark'])
        feather(mesh, [-14,index*.65,5.0], mix([-14,index*.65,5],end,.68), 4.3, palette['black'])

    points = [(12,0,2),(18+reach*3,0,8),(21+reach*11,0,16-reach*6),
              (20+reach*21,0,25-reach*16),(20+reach*30,0,35-reach*25)]
    tube(mesh,points,[6.1,5,4.05,3.35,3.1],palette['pearl'], sides=12)
    for index, (center, radii) in enumerate(zip(points[1:], [(5.5,4.7,5.8),(4.4,3.6,4.6),(3.9,3.4,4.6),(3.9,3.4,4.4)])):
        oval(mesh,np.asarray(center),radii,palette['white' if index != 1 else 'pearl'],bands=6,sides=10)
    head = np.asarray(points[-1]) + (1,0,1)
    oval(mesh,head,[6.5,4.5,4.5],palette['white'])
    oval(mesh,head+(-.7,0,3),[4.6,3.05,1.85],palette['red'],bands=5)
    bill = [head+(3.5,0,-.4),head+(10,0,-.9),head+(17 if evolved else 15,0,-1.8)]
    tube(mesh,bill,[2.3,1.21,.07],palette['gold'],sides=8)
    for side in [-1,1]:
        oval(mesh,head+(2.25,side*3.65,.35),[.95,.84,.78],palette['eye'],bands=4,sides=8)
        if evolved:
            feather(mesh,head+(-.5,side*1.1,3.7),head+(-9,side*2.7,7.5),3.4,palette['gold_light'])

    seat = np.array([-6,0,13.4])
    if ridden:
        oval(mesh,seat+(0,0,-3.1),[11.2,9.1,1.6],palette['gold'],bands=5)
        oval(mesh,seat+(0,0,-2.45),[9.5,7.6,1.35],palette['saddle'],bands=5)
        for side in [-1,1]:
            tube(mesh,[(-4,side*5.8,9.4),(-3,side*10.5,3.5),(-1,side*9.3,-3.5)],
                 [1.55,1.1,.85],palette['leather'])
            oval(mesh,np.array([-1,side*9,-3.9]),[2,1.4,2.8],palette['gold' if evolved else 'leather'],bands=5)

    for side in [-1,1]:
        start = np.array([-4,side*5,-6.])
        knee = mix([-7+side*3,side*6,-20],[-18,side*6,-10],tuck)
        # Keep planted toes on the ground independently of the body's pitch.
        planted = pitch_basis.T @ np.array([-2+side*5,side*7,-z+1.2])
        ankle = mix(planted,[-34,side*5,-6],tuck)
        tube(mesh,[start,knee,ankle],[2,1.36,.95],palette['leg'])
        oval(mesh,knee,[1.6,1.55,1.7],palette['leg'],bands=4,sides=8)
        for toe in [-1,0,1]:
            target = ankle + mix([5-abs(toe),toe*2.3,-1],[-5+abs(toe),toe*1.4,.5],tuck)
            tube(mesh,[ankle,target],[.64,.15],palette['leg'],sides=5)

    for side in [-1,1]:
        wing(mesh,side,opened,wing_angle,wrist_angle,palette,evolved)
        if evolved:
            for index in range(4):
                feather(mesh,[-20,side*(2+index),1],[-47-index*2,side*(6+index*3),-5-index],
                        4.6,palette['shade' if index%2 else 'black'])

    matrix = pitch_basis * (1.04 if evolved else 1)
    offset = (0,0,z)
    vertices=np.array([face[:3] for face in mesh]) @ matrix.T + offset
    colors=np.array([face[3] for face in mesh])
    return vertices, colors, matrix @ seat + offset


def draw_tile(model, row):
    vertices, colors, seat = model
    heading = row * math.pi/4
    s, c = math.sin(heading), math.cos(heading)
    camera = np.array([.893*c,-.893*s,.45])
    light = unit([.20,.43,.91])
    normals=np.cross(vertices[:,1]-vertices[:,0],vertices[:,2]-vertices[:,0])
    lengths=np.linalg.norm(normals,axis=1)
    normals /= np.maximum(lengths[:,None],1e-9)
    # Two-sided feather surfaces reflect the same light as the down on the body.
    normals[normals @ camera < 0] *= -1
    lightness=np.round((.68+.32*np.maximum(0,normals@light))*12)/12
    shaded=np.multiply(colors,lightness[:,None]).astype(np.uint8)
    right = np.array([s,c,0])
    down = np.array([.45*c,-.45*s,-.893])
    points=np.stack((vertices@right+ORIGIN_X,vertices@down+ORIGIN_Y,vertices@camera),axis=2)
    depth = np.full((HEIGHT,WIDTH),-np.inf)
    pixels = np.zeros((HEIGHT,WIDTH,4),dtype=np.uint8)
    for triangle, color in zip(points,shaded):
        a,b,c = triangle
        lower=np.maximum(np.floor(triangle[:,:2].min(axis=0)).astype(int),0)
        upper=np.minimum(np.ceil(triangle[:,:2].max(axis=0)).astype(int),[WIDTH-1,HEIGHT-1])
        x0,y0=lower
        x1,y1=upper+1
        if x0>=x1 or y0>=y1:
            continue
        v,w=b-a,c-a
        area=v[0]*w[1]-v[1]*w[0]
        if abs(area) < 1e-6:
            continue
        yy,xx=np.ogrid[y0:y1,x0:x1]
        sx,sy=xx+.5-a[0],yy+.5-a[1]
        u=(sx*w[1]-sy*w[0])/area
        t=(sy*v[0]-sx*v[1])/area
        new_depth=a[2]+u*v[2]+t*w[2]
        target=depth[y0:y1,x0:x1]
        mask=(u>=0)&(t>=0)&(u+t<=1)&(new_depth>target)
        target[mask]=new_depth[mask]
        pixels[y0:y1,x0:x1][mask]=[*color,255]

    art=Image.fromarray(pixels)
    outline=Image.new('RGBA',(WIDTH,HEIGHT),'#253540')
    outline.putalpha(art.getchannel('A').filter(ImageFilter.MaxFilter(3)))
    outline.alpha_composite(art)
    # Convert the rider depth to a plane rising from the saddle. Restore only
    # feathers/anatomy between that plane and camera after drawing the rider.
    x,y=round(seat@right+ORIGIN_X),round(seat@down+ORIGIN_Y)
    ys=np.indices(depth.shape)[0]
    foreground=Image.fromarray(np.where((depth > seat@camera-1+(y-ys)*.51)[:,:,None],pixels,0).astype(np.uint8))
    return outline,foreground,[x-ORIGIN_X,y-ORIGIN_Y]


def bake(output, preview=False, seat_module=None):
    anchors = {}
    for evolved in [False,True]:
        terms = POSES + (WIND if evolved else WILD)
        prefix = 'linh-crane' if evolved else 'crane'
        if preview:
            frames = (0,2,4,8,10,11,15)
            sheet=Image.new('RGBA',(WIDTH*len(frames),HEIGHT*2),'#587372')
            for i,frame in enumerate(frames):
                model=crane(terms[frame],evolved)
                for row,angle in enumerate([1,2]):
                    art,_,_=draw_tile(model,angle)
                    sheet.alpha_composite(art,(i*WIDTH,row*HEIGHT))
            sheet.save(output/f'{prefix}-preview.png')
            continue

        sheet=Image.new('RGBA',(WIDTH*len(terms),HEIGHT*len(DIRECTIONS)*2))
        seats=[[] for _ in DIRECTIONS]
        for frame, pose in enumerate(terms):
            ridden = evolved or frame < len(POSES)
            model=crane(pose,evolved,ridden=ridden)
            for row in range(len(DIRECTIONS)):
                art,foreground,seat=draw_tile(model,row)
                sheet.paste(art,(frame*WIDTH,row*HEIGHT))
                sheet.paste(foreground,(frame*WIDTH,(row+len(DIRECTIONS))*HEIGHT))
                if ridden:
                    seats[row].append(seat)
                if row==1 and frame==11:
                    crop = art.crop(art.getbbox())
                    paint=Image.new('RGBA',(360,220))
                    crop=crop.resize((crop.width*2,crop.height*2),Image.Resampling.NEAREST)
                    paint.alpha_composite(crop,((360-crop.width)//2,(220-crop.height)//2))
                    paint.save(output/f'{prefix}-portrait.webp',lossless=True)
        sheet.save(output/f'{prefix}-body.webp',lossless=True)
        anchors['craneLinhSeats' if evolved else 'craneGroundSeats'] = seats
        print(prefix, len(terms)*len(DIRECTIONS), 'poses', flush=True)
    if seat_module and not preview:
        source = ['// Saddle anchors from scripts/paint-crane-sprites.py, relative to the ground origin.', '']
        for name, seats in anchors.items():
            source.extend((f'export const {name} = [', ',\n'.join('  '+str(row) for row in seats), '];', ''))
        seat_module.write_text('\n'.join(source))


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output',type=Path)
    parser.add_argument('--preview',action='store_true')
    parser.add_argument('--seat-module',type=Path)
    args=parser.parse_args()
    args.output.mkdir(parents=True,exist_ok=True)
    bake(args.output, args.preview, args.seat_module)
