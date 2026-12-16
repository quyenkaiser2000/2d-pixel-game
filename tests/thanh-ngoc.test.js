import test from 'node:test';
import assert from 'node:assert/strict';
import {characterAppearance,restoreCharacterAppearance} from '../src/characters/appearance.js';
import {characterSkins,characterSkinArtwork} from '../src/characters/heroine-previews.js';
import {costumeArtKeys} from '../src/characters/costume-art.js';
import {drawJadeWalk} from '../src/characters/jade-walk.js';

for (const appearance of ['male','female']) {
  test('Thanh Ngọc preserves the original choices and renders eight views: '+appearance,()=>{
    const original={appearance,name:'Minh An',skin:'default'};
    const player={...original,skin:'thanh-ngoc'};
    assert.deepEqual(characterAppearance({appearance,name:player.name}),original);
    assert.deepEqual(characterAppearance(player),player);
    assert.deepEqual(restoreCharacterAppearance(player),player);
    const prior=appearance==='male'?['default','lam-phong']:['default','nguyet-hoa','truc-anh'];
    assert.deepEqual(characterSkins[appearance].map(s=>s.id),[...prior,player.skin]);
    assert.ok(characterSkinArtwork(player).figure.endsWith('/'+appearance+'.webp'));
    const [idle,walk]=costumeArtKeys(player);
    const atlases={[idle]:idle,[walk]:walk};
    const views=new Set();
    let flip,frame;
    const ctx={getTransform:()=>({a:3,d:3,e:5.25,f:2.75}),
      translate(x,y){assert.equal(x,-0.25/3);assert.equal(y,0.25/3);},
      save(){flip=false;},restore(){},scale(x){if(x<0)flip=true;},
      drawImage(sheet,x,y){assert.equal(this.imageSmoothingEnabled,false);frame={sheet,x,y,flip};}};
    for (const direction of [1,2,3,4,-1,-2,-3,-4]) {
      drawJadeWalk(ctx,{player,direction,stride:0},atlases);
      assert.deepEqual(frame,{sheet:idle,x:-12,y:-46,flip:false});
      for(let i=0;i<4;i++){
        drawJadeWalk(ctx,{player,direction,stride:1+14*i},atlases);
        assert.equal(frame.sheet,walk);
        views.add(JSON.stringify(frame));
      }
    }
    assert.equal(views.size,32);
    const small={...ctx,getTransform:()=>({a:1.75556,d:1.75556,e:0,f:0}),
      translate(){},drawImage(){
        assert.equal(this.imageSmoothingEnabled,true);
        assert.equal(this.imageSmoothingQuality,'high');
      }};
    for (const stride of [0,15]) drawJadeWalk(small,{player,direction:1,stride},atlases);
  });
}
