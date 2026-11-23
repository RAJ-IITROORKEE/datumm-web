import test from 'node:test';
import assert from 'node:assert/strict';
import {matchesWallRequest,requestsWallMove,wallDragPrompt} from '../src/lib/wall-change.mjs';

test('a selected wall preview remains bound to the submitted revision, level and wall',()=>{
  assert.equal(requestsWallMove('Move this wall 300 mm toward the dining room.'),true);
  assert.equal(requestsWallMove('What if we move the wall?'),false);
  const request={taskId:'t',briefId:'b',projectId:null,prompt:'Move this wall',operationId:'op',planId:'plan',version:1,fingerprint:'v1',levelKey:'l1',wallKey:'kitchen'};
  const result={...request,status:'validated',baseVersion:1,beforeWall:{start:[0,0],end:[0,4000]},
    afterWall:{start:[300,0],end:[300,4000]},offsetMm:300,
    areas:[{name:'Kitchen',key:'k',beforeM2:12,afterM2:13.2},{name:'Dining',key:'d',beforeM2:15,afterM2:13.8}]};
  assert.equal(matchesWallRequest(result,request,'validated'),true);
  for(const mismatch of [{taskId:'another'},{projectId:'another'},{briefId:'another'},{prompt:'another'},{wallKey:'another'},{levelKey:'another'},{baseVersion:2},{operationId:'another'},{fingerprint:'v2'},{areas:[]}]){
    assert.equal(matchesWallRequest({...result,...mismatch},request,'validated'),false);
  }
  const committed={...result,status:'committed',version:2,fingerprint:'v2',baseFingerprint:'v1'};
  assert.equal(matchesWallRequest(committed,request,'committed'),true);
  assert.equal(matchesWallRequest({...committed,baseFingerprint:'other'},request,'committed'),false);
});

// @lat: [[architecture#Hosted workspace#Plan viewer#Plan edits]]
test('a drag moves toward the adjoining room on its model axis',()=>{
  const rooms=[{key:'k',name:'Kitchen',rect:[0,0,3000,4000]},
    {key:'d',name:'Dining',rect:[3000,0,6000,4000]}];
  const wall={key:'shared',start:[3000,4000],end:[3000,0],roomKeys:['d','k']};
  const prompt=(offset,edge=wall,spaces=rooms)=>wallDragPrompt({walls:[edge],rooms:spaces},'shared',offset);
  assert.equal(prompt(300),'Move this wall 300 mm toward Dining.');
  assert.equal(prompt(-200),'Move this wall 200 mm toward Kitchen.');
  const transpose=coords=>coords.length===2?[coords[1],coords[0]]:[coords[1],coords[0],coords[3],coords[2]];
  assert.equal(prompt(300,{...wall,start:transpose(wall.end),end:transpose(wall.start)},
    rooms.map(room=>({...room,rect:transpose(room.rect)}))),'Move this wall 300 mm toward Dining.');
  for(const offset of [0,NaN,Infinity,1.5])assert.equal(prompt(offset),null);
  for(const edge of [{roomKeys:['k']},{curve:{}},{end:[2000,0]},{end:wall.start}])
    assert.equal(prompt(100,{...wall,...edge}),null);
  assert.equal(prompt(100,wall,[rooms[0]]),null);
});
