import assert from 'node:assert/strict';
import {createRoachProfile,ROACH_SPECIES} from './roach-profile.mjs';
for(const controller of ['player','ai']){
 for(const [archetypeId,speciesId] of [['fast','german'],['agile','german'],['fly','american']]){
  const profile=createRoachProfile({archetypeId,speciesId,controller});
  assert.equal(profile.speciesId,speciesId);
  assert.equal(profile.controller,controller);
  assert.equal(profile.canFly,archetypeId==='fly');
  assert.equal(profile.modelId,'procedural-roach-v1');
  assert.ok(Object.isFrozen(profile));
  const incompatible=speciesId==='german'?'american':'german';
  assert.throws(()=>createRoachProfile({archetypeId,speciesId:incompatible,controller}),RangeError);
 }
}
for(const archetypeId of ['unknown','constructor','__proto__',null])assert.throws(()=>createRoachProfile({archetypeId}),RangeError);
for(const controller of ['remote','constructor',null])assert.throws(()=>createRoachProfile({controller}),RangeError);
assert.throws(()=>createRoachProfile({modelId:'realistic-roach'}),RangeError);
assert.throws(()=>createRoachProfile({speciesId:'unknown'}),RangeError);
assert.throws(()=>{ROACH_SPECIES.german.canFly=true},TypeError);
assert.equal(createRoachProfile().canFly,false);
console.log('PASS: both controllers share validated species/build compatibility; invalid IDs/combinations/models rejected; immutable capabilities. Data checks only, no species model or WebGL validation.');
