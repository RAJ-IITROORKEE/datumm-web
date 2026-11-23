'use client';
import {useCallback,useEffect,useRef,useState,type ReactNode} from 'react';
import {SignIn,useAuth} from '@clerk/nextjs';
import {authGateState} from '@/lib/auth-gate.mjs';
import {
  changeLog,graphsByVersion,isAccepted,packageAssumptions,parsePackage,revisionPackageHref,type PackageRequest,
} from '@/lib/revision-package.mjs';
import type {DrawingVersion} from '../plan-canvas';
import {Button} from '../ui/button';
import {RevisionPackageView,type RevisionPackageViewProps} from './revision-package-view';
import styles from './revision-package.module.css';

type View=Omit<RevisionPackageViewProps,'onPrint'|'cadDownload'>&{cadHref?:string};
type State={status:'loading'}|{status:'error';message:string}|{status:'ready';view:View};
const LOAD_FAILED='The revision package could not be loaded. Try again in a moment.';
type TaskRead={id?:string;title?:string;projectId?:string}|null;

async function getJson(path:string,signal:AbortSignal):Promise<unknown>{
  const response=await fetch('/api/service/'+path,{signal});
  if(response.status===404)throw new Error(
    'This revision package was not found. It may belong to another account.');
  if(!response.ok)throw new Error(LOAD_FAILED);
  return response.json();
}

function isDrawing(value:unknown):value is DrawingVersion{
  const row=value as Partial<DrawingVersion>|null;
  return typeof row?.planId==='string'&&Number.isInteger(row.version)
    &&typeof row.fingerprint==='string'&&typeof row.svg==='string'&&Array.isArray(row.graph?.rooms);
}

const failed=(message:string):State=>({status:'error',message});

async function load({planId,version,taskId,projectId,fingerprint}:PackageRequest,signal:AbortSignal):Promise<State>{
  const base=`variable/plans/${encodeURIComponent(planId)}/versions`;
  const scope=new URLSearchParams();
  if(taskId)scope.set('taskId',taskId);
  if(projectId)scope.set('projectId',projectId);
  const query=scope.size?`?${scope}`:'';
  const dataPath=`${base}/${version}/package${query}`;
  const pkg=parsePackage(await getJson(dataPath,signal));
  if(!pkg||pkg.planId!==planId||pkg.version!==version){
    return failed('This revision package is in a format this page does not recognise.');
  }
  const original=pkg.versions[0],requested=pkg.versions[pkg.versions.length-1];
  const mismatch='The package and drawing do not match the requested revision.';
  if(fingerprint&&requested.fingerprint!==fingerprint)return failed(mismatch);
  const [first,current]=await Promise.all([
    getJson(`${base}/${original.version}${query}`,signal),
    original.version===version?null:getJson(`${base}/${version}${query}`,signal),
  ]);
  const last=original.version===version?first:current;
  if(!isDrawing(first)||!isDrawing(last)){
    return failed('The saved drawings for this package could not be read.');
  }
  if(first.planId!==planId||first.version!==original.version||first.fingerprint!==original.fingerprint
    ||last.planId!==planId||last.version!==version||last.fingerprint!==requested.fingerprint){
    return failed(mismatch);
  }
  // Acceptance and the title are optional: the page still works if the task cannot be read.
  const read=taskId
    ?await getJson(`tasks/${encodeURIComponent(taskId)}`,signal).catch(()=>null):null;
  const task=read&&(read as TaskRead)?.id===taskId?read as TaskRead:null;
  const deliveryQuery=new URLSearchParams(scope);
  if(!projectId&&task?.projectId)deliveryQuery.set('projectId',task.projectId);
  deliveryQuery.set('fingerprint',last.fingerprint);
  const cadHref=pkg.deliveryAvailable&&taskId
    ?`/api/service/${base}/${version}/delivery?${deliveryQuery}`:undefined;
  return {status:'ready',view:{
    title:task?.title||'Floor plan',pkg,first,last,
    log:changeLog(pkg,graphsByVersion(pkg,first.graph,last.graph)),
    accepted:isAccepted(task,last),assumptions:packageAssumptions(task,pkg),
    dataHref:`/api/service/${dataPath}`,cadHref,
  }};
}

function Frame({children}:{children:ReactNode}){
  return <main className={styles.page}><div className={styles.sheet}>{children}</div></main>;
}

function Package({request}:{request:PackageRequest}){
  const [state,setState]=useState<State>({status:'loading'}),[attempt,setAttempt]=useState(0);
  const [downloadPending,setDownloadPending]=useState(false);
  const [downloadError,setDownloadError]=useState('');
  const download=useRef<AbortController|null>(null);
  const {planId,version,taskId,projectId,fingerprint}=request;
  useEffect(()=>{
    const controller=new AbortController();
    setState({status:'loading'});
    load({planId,version,taskId,projectId,fingerprint},controller.signal).then(result=>{
      if(!controller.signal.aborted)setState(result);
    }).catch(failure=>{
      if(!controller.signal.aborted)setState(failed(failure instanceof Error?failure.message:LOAD_FAILED));
    });
    return()=>{
      controller.abort();
      download.current?.abort();
    };
  },[planId,version,taskId,projectId,fingerprint,attempt]);
  const print=useCallback(()=>window.print(),[]);
  const cadHref=state.status==='ready'?state.view.cadHref:undefined;
  const downloadCad=async()=>{
    if(!cadHref||download.current)return;
    const controller=new AbortController();
    download.current=controller;
    setDownloadPending(true);
    setDownloadError('');
    try{
      const response=await fetch(cadHref,{signal:controller.signal});
      if(!response.ok||response.headers.get('Content-Type')?.split(';')[0]!=='application/zip'){
        const unavailable=[401,403,404,409,412,422].includes(response.status);
        setDownloadError(unavailable
          ?'CAD delivery is unavailable for this revision. Reopen its package from Review.'
          :'The CAD package could not be downloaded. Try again.');
        return;
      }
      const archive=await response.blob();
      if(controller.signal.aborted)return;
      const objectUrl=URL.createObjectURL(archive);
      try{
        const link=document.createElement('a');
        link.href=objectUrl;
        link.download=`plan-${planId}-v${version}.zip`;
        link.click();
      }finally{
        window.setTimeout(()=>URL.revokeObjectURL(objectUrl),1000);
      }
    }catch{
      if(!controller.signal.aborted)setDownloadError('The CAD package could not be downloaded. Try again.');
    }finally{
      download.current=null;
      if(!controller.signal.aborted)setDownloadPending(false);
    }
  };
  if(state.status==='ready')return <RevisionPackageView {...state.view} onPrint={print}
    cadDownload={cadHref?{pending:downloadPending,error:downloadError,start:downloadCad}:undefined}/>;
  return <Frame><h1>Revision package</h1>
    {state.status==='loading'
      ?<p className={styles.note} role="status">Loading the revision package…</p>
      :<div role="alert"><p className={styles.error}>{state.message}</p>
        <div className={styles.controls}>
          <Button type="button" variant="secondary" onClick={()=>setAttempt(value=>value+1)}>
            Try again</Button>
        </div></div>}
  </Frame>;
}

function SignedIn({request}:{request:PackageRequest}){
  const {isLoaded,userId}=useAuth(),gate=authGateState(true,isLoaded,userId);
  if(gate==='loading'){
    return <Frame><h1>Revision package</h1><p role="status">Loading your account…</p></Frame>;
  }
  if(gate==='signed-out'){
    const back=revisionPackageHref(request);
    return <Frame><h1>Sign in to open this revision package</h1>
      <SignIn routing="hash" forceRedirectUrl={back} signUpForceRedirectUrl={back}/></Frame>;
  }
  return <Package key={JSON.stringify([userId,request])} request={request}/>;
}

const home=<a href="/">Back to workspace</a>;

type PageProps={request:PackageRequest|null;authConfigured:boolean};

/** Signed-out visitors get the normal sign-in; the plan is read only through the owner proxy. */
export function RevisionPackagePage({request,authConfigured}:PageProps){
  if(!request){
    return <Frame><h1>Revision package</h1>
      <p>This link is incomplete. Open the package from the Review screen in your workspace.</p>
      {home}</Frame>;
  }
  if(!authConfigured){
    return <Frame><h1>Account sign-in is unavailable</h1>
      <p>This DATUMM environment has not configured account sign-in, so the revision package
        cannot open here.</p>
      {home}</Frame>;
  }
  return <SignedIn request={request}/>;
}
