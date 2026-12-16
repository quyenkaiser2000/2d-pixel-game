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
    const ctx={save(){flip=false;},restore(){},scale(x){if(x<0)flip=true;},
      drawImage(sheet,x,y){frame={sheet,x,y,flip};}};
    for (const direction of [1,2,3,4,-1,-2,-3,-4]) {
      drawJadeWalk(ctx,{player,direction,stride:0},atlases);
      assert.equal(frame.sheet,idle);
      for(let i=0;i<4;i++){
        drawJadeWalk(ctx,{player,direction,stride:1+14*i},atlases);
        assert.equal(frame.sheet,walk);
        views.add(JSON.stringify(frame));
      }
    }
    assert.equal(views.size,32);
  });
}
