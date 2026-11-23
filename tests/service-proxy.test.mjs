import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import ts from 'typescript';

// @lat: [[contracts#Hosted contract tests#Ask and Plan proxy routes]]
test('Ask, Plan and project controls reach v2 without opening native routes or changing Azure routing',async()=>{
  const calls=[];
  const backend=async(path,init)=>{calls.push({path,init});return Response.json(path==='/v2/tasks/saved-build'?{executionId:'original-execution'}:{ok:true});};
  const source=readFileSync(new URL('../src/app/api/service/[...path]/route.ts',import.meta.url),'utf8');
  const context={exports:{},Response,Headers,URL,Buffer,console,require:name=>{
    if(name==='@/lib/backend')return {backend};
    if(name==='@/lib/request-body')return {requestBody:request=>request.text()};
    if(name==='@/lib/project-sources.mjs')return {};
    if(name==='@/lib/plan-pdf')return {};
    throw Error(`Unexpected import: ${name}`);
  }};
  runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,context);
  const proxy=async(path,method='POST')=>context.exports[method](new Request(`https://preview.example/api/service/${path}?after=3`,{method,body:method==='GET'?undefined:'{"answer":"Keep the plan"}'}),{params:Promise.resolve({path:path.split('/')})});
  for(const [action,method] of [['questions/answer','POST'],['cancel','POST'],['queue','POST'],['queue/resume','POST'],['queue/1234-abcd','DELETE'],['design-review','POST'],['commands','POST'],['events','GET'],['title','POST'],['project','POST'],['share','POST'],['share','GET'],['share','DELETE'],['goal','POST'],['feedback','GET'],['feedback','POST'],['steps','GET']]){
    calls.length=0;
    assert.equal((await proxy(`tasks/canary-task/${action}`,method)).status,200,action);
    assert.equal(calls.length,1);
    assert.equal(calls[0].path,`/v2/tasks/canary-task/${action}?after=3`);
    assert.equal(calls[0].init.method,method);
    assert.equal(calls[0].init.body,method==='GET'?undefined:'{"answer":"Keep the plan"}');
  }
  for(const [path,method] of [['projects','GET'],['projects','POST'],['projects/abc-123/title','POST'],['projects/abc-123/history/archive','POST'],['projects/abc-123/history/archive','DELETE']]){
    calls.length=0;
    assert.equal((await proxy(path,method)).status,200,path);
    assert.equal(calls[0].path,`/v2/${path}?after=3`);
  }
  for(const path of ['projects/abc-123','projects/abc-123/workspace','projects/a/b/c']){
    calls.length=0;
    const status=(await proxy(path,'GET')).status;
    assert.equal(status,path==='projects/abc-123'?200:404,path);
  }
  for(const [path,method] of [['device-authorizations/request_123','GET'],['device-authorizations/request_123/approve','POST']]){
    calls.length=0;
    assert.equal((await proxy(path,method)).status,200,path);
    assert.equal(calls[0].path,`/v1/${path}?after=3`);
  }
  for(const path of ['device-authorizations','device-authorizations/request_123/token']){
    calls.length=0;
    assert.equal((await proxy(path)).status,404,path);
    assert.equal(calls.length,0,'Connector start/token claims are not browser proxy routes');
  }
  for(const action of ['build/approve','design/build','queue/not-a-hex-id','questions/unknown','unknown','history/done','goal/extra','feedback/extra','steps/extra']){
    calls.length=0;
    assert.equal((await proxy(`tasks/canary-task/${action}`)).status,404,action);
    assert.equal(calls.length,0);
  }
  calls.length=0;
  const blocked=await proxy('tasks/canary-task/history/done');
  assert.equal(blocked.status,404);
  assert.match(blocked.headers.get('content-type'),/application\/json/);
  assert.deepEqual(await blocked.json(),{code:'DATUMM_PROXY_NOT_ALLOWED',detail:'This web build does not expose that route.'});
  calls.length=0;
  assert.equal((await proxy('runs/saved-build/cancel')).status,200);
  assert.deepEqual(calls.map(call=>call.path),['/v2/tasks/saved-build','/v1/runs/original-execution/cancel?after=3']);
});


test('CAD delivery is a private read-only ZIP proxy for one exact version', async()=>{
  const calls=[];
  const bytes=Uint8Array.of(0x50,0x4b,0x03,0x04);
  let upstream=()=>new Response(bytes,{headers:{
    'Content-Type':'application/zip',
    'Content-Disposition':'attachment; filename="plan-a-v2.zip"',
    'Cache-Control':'public, max-age=600',
  }});
  const backend=async(path,init)=>{calls.push({path,init});return upstream();};
  const source=readFileSync(new URL('../src/app/api/service/[...path]/route.ts',import.meta.url),'utf8');
  const context={exports:{},Response,Headers,URL,Buffer,console,require(name){
    if(name==='@/lib/backend')return {backend};
    if(name==='@/lib/request-body')return {requestBody:request=>request.text()};
    return {};
  }};
  runInNewContext(ts.transpileModule(source,{compilerOptions:{
    module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,
  }}).outputText,context);
  const path='variable/plans/a/versions/2/delivery';
  const query='taskId=task&projectId=project&fingerprint='+'f'.repeat(64);
  const send=(method,route=path)=>context.exports[method](
    new Request(`https://preview.example/api/service/${route}?${query}`,{method}),
    {params:Promise.resolve({path:route.split('/')})},
  );
  assert.equal((await send('POST')).status,405);
  assert.equal((await send('GET',path+'/extra')).status,404);
  assert.equal(calls.length,0);
  const success=await send('GET');
  assert.equal(calls[0].path,`/v1/${path}?${query}`);
  assert.equal(calls[0].init.method,'GET');
  assert.deepEqual(new Uint8Array(await success.arrayBuffer()),bytes);
  assert.equal(success.headers.get('content-type'),'application/zip');
  assert.match(success.headers.get('content-disposition'),/^attachment/);
  assert.equal(success.headers.get('cache-control'),'private, no-store');
  assert.equal(success.headers.get('x-content-type-options'),'nosniff');
  upstream=()=>Response.json({detail:'Unrelated project'},{status:404});
  assert.equal((await send('GET')).status,404);
  upstream=()=>Response.json({detail:'Unexpected content'});
  assert.equal((await send('GET')).status,502);
});
