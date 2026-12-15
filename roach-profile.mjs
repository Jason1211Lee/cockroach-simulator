// Species references and gameplay builds are separate; this is not a species model.
// Biology/source: docs/SPECIES_REFERENCE.md. Speed/turning remain game tuning.
export const ROACH_SPECIES=Object.freeze({
 german:Object.freeze({name:'德國蟑螂',scientificName:'Blattella germanica',canFly:false}),
 american:Object.freeze({name:'美洲蟑螂',scientificName:'Periplaneta americana',canFly:true})
});
const builds=Object.freeze({fast:'german',agile:'german',fly:'american'});
export function createRoachProfile({archetypeId='fast',speciesId,modelId='procedural-roach-v1',controller='player'}={}){
 if(!Object.hasOwn(builds,archetypeId))throw new RangeError('Unknown roach archetype');
 const expected=builds[archetypeId];
 if(speciesId!==undefined&&speciesId!==expected)throw new RangeError('Incompatible roach species and archetype');
 if(modelId!=='procedural-roach-v1')throw new RangeError('Unknown roach model');
 if(!['player','ai'].includes(controller))throw new RangeError('Unknown roach controller');
 return Object.freeze({archetypeId,speciesId:expected,modelId,controller,canFly:archetypeId==='fly'&&ROACH_SPECIES[expected].canFly});
}
