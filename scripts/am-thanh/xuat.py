"""Chép nhạc và tiếng vừa dựng vào assets/audio, ghi lại mốc cắt trong src/effects/sound-bank.js."""
import json,shutil,glob,os
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(HERE)); AUDIO=ROOT+'/assets/audio/'
for f in glob.glob(HERE+'/nhac/*.mp3'): shutil.copy(f,AUDIO+'nhac/')
if not all(os.path.exists(f'{HERE}/tieng/{n}.json') for n in('chieu','quai')): raise SystemExit('Đã chép nhạc. Chưa dựng tiếng chiêu nên giữ nguyên tiếng cũ.')
out=[]
for n in('chieu','quai'):
    shutil.copy(f'{HERE}/tieng/{n}.mp3',AUDIO); d=json.load(open(f'{HERE}/tieng/{n}.json'))
    out.append(f"  {n}:{{"+','.join(f"'{k}':[{a},{l}]" for k,(a,l) in d.items())+'}')
open(ROOT+'/src/effects/sound-bank.js','w').write("""// Do scripts/am-thanh tạo ra, đừng sửa tay. Mỗi tiếng: [giây bắt đầu, độ dài] trong assets/audio/<bộ>.mp3.
// Giây 0,1 của mỗi tệp có một tiếng tách để đo độ lệch khi trình duyệt giải mã.
export const syncAt=.1;
export const soundBank=Object.freeze({
"""+',\n'.join(out)+'\n});\n')
