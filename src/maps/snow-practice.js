import {randomFrom} from '../engine/pixels.js';
import {createTrainingTargets} from '../npcs/training-target.js';

export function createSnowPractice(objects) {
  const fight = { index:-1, age:0, queued:[], direction:1, freeze:0, hits:0 };
  const motes = Array.from({length:96}, () => ({age:1, life:0}));
  const fxRandom = randomFrom(34822);
  const trainingPosts=createTrainingTargets([[395,316],[495,316],[445,258],[445,377]]);
  objects.push(...trainingPosts);
  objects.sort((a,b)=>a.y-b.y);

  return {fight, motes, fxRandom, trainingPosts};
}
