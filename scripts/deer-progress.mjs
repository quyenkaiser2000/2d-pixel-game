import {deerBranch} from '../src/characters/deer.js';
import {applyGroundAction} from './ground-progress.mjs';

export const applyDeerAction=(player,command)=>applyGroundAction(deerBranch,player,command);
