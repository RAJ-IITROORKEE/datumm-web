'use client';
import {Button} from '../ui/button';
import type {WallResult} from '@/lib/wall-change.mjs';
import type {useWallChange} from './use-wall-change';
import styles from './plan-edit-panel.module.css';

function WallPreview({result}:{result:WallResult}){
  const lines=[result.beforeWall,result.afterWall],points=lines.flatMap(wall=>[wall.start,wall.end]);
  const xs=points.map(p=>p[0]),ys=points.map(p=>-p[1]);
  const width=Math.max(...xs)-Math.min(...xs),height=Math.max(...ys)-Math.min(...ys);
  const pad=Math.max(width,height)*.08;
  if(!pad)return null;
  return <svg className={styles.wallPreview} viewBox={[Math.min(...xs)-pad,Math.min(...ys)-pad,width+2*pad,height+2*pad].join(' ')}
    role="img" aria-label={'Original and proposed wall positions, '+Math.abs(result.offsetMm)+' millimetres apart'}>
    {lines.map((wall,i)=><line key={i} x1={wall.start[0]} y1={-wall.start[1]} x2={wall.end[0]} y2={-wall.end[1]}
      stroke={i?'var(--accent)':'currentColor'} opacity={i?1:.5} vectorEffect="non-scaling-stroke" strokeWidth={i?3:1.5} strokeDasharray={i?undefined:'4 3'}/>)}
  </svg>;
}

export function WallAreas({areas}:{areas:WallResult['areas']}){
  return <table className={styles.wallAreas} aria-label="Affected room areas"><thead><tr><th>Room</th><th>Before</th><th>After</th></tr></thead>
    <tbody>{areas.map(room=><tr key={room.key}><th scope="row">{room.name}</th>
      <td>{room.beforeM2.toLocaleString(undefined,{maximumFractionDigits:4})} m²</td>
      <td>{room.afterM2.toLocaleString(undefined,{maximumFractionDigits:4})} m²</td></tr>)}</tbody></table>;
}

export function WallChangeCard({change,focusWall,onApply,onScreen}:{change:ReturnType<typeof useWallChange>;onScreen:boolean;focusWall:()=>void;onApply:(operationId:string)=>void}){
  const {draft}=change;
  if(!draft)return null;
  const pending=draft.state==='checking'||draft.state==='saving';
  return <section className={styles.confirm} aria-label="Wall change preview" aria-busy={pending}>
    <strong>{draft.request.prompt}</strong>
    <p role="status">{draft.state==='checking'?'Checking the selected wall…':draft.state==='saving'?'Saving the wall change…':
      draft.state==='preview'?'Wall change preview · Version '+draft.request.version:''}</p>
    {draft.message&&<p role="alert">{draft.message}</p>}
    {draft.result&&<><WallPreview result={draft.result}/><p>{Math.abs(draft.result.offsetMm)} mm · {draft.result.areas.map(a=>a.name).join(' / ')}</p>
      <WallAreas areas={draft.result.areas}/></>}
    <div className={styles.buttons}>
      {draft.result&&<Button size="sm" disabled={pending||!onScreen} onClick={()=>{onApply(draft.request.operationId);void change.apply();}}>Apply change</Button>}
      {draft.state==='conflict'&&<Button size="sm" onClick={()=>void change.refresh()}>Review fresh preview</Button>}
      {(draft.state==='error'||!onScreen)&&<Button size="sm" variant="secondary" onClick={focusWall}>Show selected wall</Button>}
      <Button size="sm" variant="secondary" disabled={pending} onClick={event=>{const composer=event.currentTarget.closest('#workspace-chat')?.querySelector<HTMLTextAreaElement>('textarea');change.keep();composer?.focus();}}>Keep current</Button>
    </div>
  </section>;
}
