import {centeredView} from '../../engine/player-camera.js';
import {clamp} from '../../engine/pixels.js';
import {createViewZoom,viewZoomFloor} from '../../engine/view-zoom.js';
import {mountZoomTarget} from '../mount-camera.js';
import {mapWidth,mapHeight,rooms,iceGates,iceCrystal,temple,projectY} from './layout.js';

function smooth(value){
  const u=clamp(value,0,1);
  return u*u*(3-2*u);
}

// Use the projected feet for both the camera and the painter's sort. This
// keeps the nameplate under the crown when the hero reaches the last tread.
export function createIceCamera(){
  const viewZoom=createViewZoom({response:5});
  return (hero,view,pixels,user,dt,reduced)=>{
    const range=Math.hypot(hero.x-temple.x,hero.y-temple.y);
    const entrance=smooth((607-range)/414);
    const mine=smooth((470-Math.hypot(hero.x-iceCrystal.x,hero.y-iceCrystal.y-80))/267);
    const gate=iceGates.bats;
    const veil=smooth((535-Math.hypot(hero.x-gate.x,hero.y-gate.y))/345);
    const arena=smooth((2560-hero.y)/620);
    const approach=smooth((hero.y-rooms.lake.y-130)/375);
    // The game uses 360 logical units vertically. Frame the tall gate and
    // the reveal across the lake in world units, independent of render DPI.
    // Keep a bounded tile budget and the normal wheel/mount limits within it.
    const normal=360/viewZoomFloor;
    const target=normal+mine*(608-normal)+veil*(744-normal)+entrance*(894-normal)+arena*(572+394*approach-normal);
    const frame=Math.min(1,Math.max(view.height/target,view.width/2160)/viewZoomFloor);
    const follow=Math.min(view.width/(view.width<view.height?540:1040),view.height/620);
    const scene=follow*(1-entrance*.28-arena*(.32+.12*approach));
    const zoom=frame*viewZoom({scene,mount:mountZoomTarget(hero),user,
      fit:Math.max(view.width/mapWidth,view.height/mapHeight)/frame,dt,reduced});
    const width=view.width/zoom,height=view.height/zoom,density=pixels/width;
    const foot=projectY(hero.x,hero.y);
    const lead=Math.min(232,height*(.085+.149*entrance+.113*mine+.03*veil));
    const ahead=lead*(1-arena)+arena*Math.min(308,height*.249)*approach;
    const {cx:left,cy:top}=centeredView({x:hero.x,y:foot-ahead},
      width,height,mapWidth,mapHeight,density,-360);
    return {foot,density,bounds:{left,top,right:left+width,bottom:top+height}};
  };
}
