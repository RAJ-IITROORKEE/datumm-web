'use client';
import {useRef,useState} from 'react';
import {savedDrawingPath} from '@/lib/plan-edits.mjs';
import {matchesWallRequest,type WallRequest,type WallResult} from '@/lib/wall-change.mjs';
import type {DrawingVersion} from '../plan-canvas';
import type {Run} from './use-workspace-state';

type Scope={key:string;generation:number};
type Context={
  scope:Scope; taskId:string; projectId?:string; current:(scope:Scope)=>boolean;
  api:<T>(path:string,method?:string,body?:unknown)=>Promise<T>;
  setRun:(run:Run)=>void; setDrawing:(drawing:DrawingVersion)=>void;
  setBusy:(value:boolean)=>void; setError:(message:string)=>void;
};
type Draft={request:WallRequest; result?:WallResult; state:'checking'|'preview'|'saving'|'error'|'conflict'; message?:string};
export function useWallChange(ctx:Context){
  const [record,setRecord]=useState<{scope:Scope;draft:Draft}|null>(null);
  const lock=useRef<Scope|null>(null);
  const draft=record&&ctx.current(record.scope)?record.draft:null;
  const write=(value:Draft|null)=>{
    if(ctx.current(ctx.scope))setRecord(value?{scope:ctx.scope,draft:value}:null);
  };
  const readDrawing=async(ref:Pick<DrawingVersion,'planId'|'version'|'fingerprint'>)=>{
    const path=savedDrawingPath(ref,ctx.taskId,ctx.projectId);
    const drawing=await ctx.api<DrawingVersion>(path);
    if(drawing.planId!==ref.planId||drawing.version!==ref.version||drawing.fingerprint!==ref.fingerprint)
      throw new Error('This drawing does not match the saved revision.');
    return drawing;
  };
  const run=async(request:WallRequest,phase:'preview'|'apply',validated?:WallResult)=>{
    if(!ctx.current(ctx.scope)||lock.current&&ctx.current(lock.current))return false;
    lock.current=ctx.scope;ctx.setBusy(true);ctx.setError('');
    write({request,state:phase==='apply'?'saving':'checking',result:validated});
    try{
      const {planId,version,...body}=request;
      const path='variable/plans/'+encodeURIComponent(planId)+'/versions/'+version+'/wall-edits/'+phase;
      const result=await ctx.api<unknown>(path,'POST',body);
      if(!matchesWallRequest(result,request,phase==='apply'?'committed':'validated'))
        throw new Error('The wall change could not be confirmed for this drawing.');
      if(phase==='preview')write({request,result,state:'preview'});
      else{
        const saved=await ctx.api<Run>('tasks/'+encodeURIComponent(request.taskId));
        if(saved.id!==request.taskId||!(saved.wallEditResults??[]).some(row=>matchesWallRequest(row,request,'committed')))
          throw new Error('The saved change could not be confirmed in this chat. Retry Apply change.');
        if(ctx.current(ctx.scope)){ctx.setRun(saved);write(null);}
      }
      return true;
    }catch(error){
      const failure=error as Error&{status?:number};
      const conflict=failure.status===409;
      write({request,state:conflict?'conflict':'error',message:failure.message,result:conflict||failure.status===422?undefined:validated});
      return false;
    }finally{
      if(lock.current===ctx.scope)lock.current=null;
      if(ctx.current(ctx.scope))ctx.setBusy(false);
    }
  };
  const open=async(ref:Pick<DrawingVersion,'planId'|'version'|'fingerprint'>)=>{
    if(lock.current&&ctx.current(lock.current))return false;
    lock.current=ctx.scope;ctx.setBusy(true);
    try{
      const drawing=await readDrawing(ref);
      if(!ctx.current(ctx.scope))return false;
      ctx.setDrawing(drawing);return true;
    }catch(error){if(ctx.current(ctx.scope))ctx.setError((error as Error).message);return false;}
    finally{if(lock.current===ctx.scope)lock.current=null;if(ctx.current(ctx.scope))ctx.setBusy(false);}
  };
  const refresh=async()=>{
    if(!draft||lock.current&&ctx.current(lock.current))return;
    lock.current=ctx.scope;ctx.setBusy(true);
    try{
      const saved=await ctx.api<Run>('tasks/'+encodeURIComponent(draft.request.taskId));
      const ref=saved.currentPlanRef;
      if(saved.id!==draft.request.taskId||!ref||ref.planId!==draft.request.planId||ref.briefId!==draft.request.briefId)
        throw new Error('The selected design changed. Open its current drawing and select a wall.');
      const drawing=await readDrawing(ref);
      if(!ctx.current(ctx.scope))return;
      ctx.setRun(saved);ctx.setDrawing(drawing);
      if(!drawing.graph.walls?.some(w=>w.key===draft.request.wallKey)||drawing.graph.level?.key!==draft.request.levelKey)
        throw new Error('The selected wall changed. Select it again on the current drawing.');
      lock.current=null;
      await run({...draft.request,operationId:crypto.randomUUID(),version:ref.version,fingerprint:ref.fingerprint},'preview');
    }catch(error){write({...draft,state:'error',result:undefined,message:(error as Error).message});}
    finally{if(lock.current===ctx.scope)lock.current=null;if(ctx.current(ctx.scope))ctx.setBusy(false);}
  };
  return {draft,preview:(request:WallRequest)=>run(request,'preview'),
    apply:()=>draft?.result&&run(draft.request,'apply',draft.result),refresh,open,
    keep:()=>{if(!lock.current||!ctx.current(lock.current))write(null);}};
}
