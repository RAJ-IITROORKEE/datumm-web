import type {WallResult} from '@/lib/wall-change.mjs';
import type {PlanGraph} from './plan-canvas';

export function WallChangeOverlay({graph,wallKey,result,working}:{graph:PlanGraph;wallKey:string;result?:WallResult;working:boolean}){
  const wall=graph.walls?.find(row=>row.key===wallKey);
  if(!wall)return null;
  const depth=graph.site.depthMm,t=graph.wallThicknessMm;
  const path=(line:typeof wall)=>'M '+line.start[0]+' '+(depth-line.start[1])+' L '+line.end[0]+' '+(depth-line.end[1]);
  const next=result?.afterWall??wall;
  const x=(next.start[0]+next.end[0])/2,y=depth-(next.start[1]+next.end[1])/2;
  const room=graph.rooms.find(r=>r.name.toLowerCase().includes('kitchen')&&wall.roomKeys?.includes(r.key));
  const label=working?'Moving '+(room?'kitchen ':'selected ')+'wall':Math.abs(result?.offsetMm??0)+' mm';
  return <g pointerEvents="none" role="img" aria-label={label}>
    {result&&<><path d={path(wall)} stroke="var(--pd-paper, white)" strokeWidth={t+10}/>
      <path d={path(wall)} stroke="var(--pd-ink, currentColor)" opacity=".38" strokeWidth={t*.65} strokeDasharray={t+' '+t/2}/></>}
    <path d={path({...wall,...next})} stroke="var(--pd-accent, currentColor)" strokeWidth={t} fill="none"/>
    {result&&<line x1={(wall.start[0]+wall.end[0])/2} y1={depth-(wall.start[1]+wall.end[1])/2}
      x2={x} y2={y} stroke="var(--pd-accent, currentColor)" strokeWidth={t*.5}/>}
    <text x={x+t} y={y-t} fontSize={Math.max(220,graph.site.depthMm/60)} fontWeight="bold"
      style={{paintOrder:'stroke',stroke:'var(--pd-paper, white)',strokeWidth:t*.55,fill:'var(--pd-accent, currentColor)'}}>{label}</text>
  </g>;
}
