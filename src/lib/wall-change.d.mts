export type WallRequest = {
  operationId:string; projectId:string|null; taskId:string; briefId:string;
  planId:string; version:number; fingerprint:string; levelKey:string; wallKey:string; prompt:string;
};
export type WallResult = {
  operationId:string; planId:string; baseVersion:number; version:number; fingerprint:string;
  status:'validated'|'committed'; wallKey:string; levelKey:string; offsetMm:number;
  beforeWall:{start:number[];end:number[]}; afterWall:{start:number[];end:number[]};
  areas:{key:string;name:string;beforeM2:number;afterM2:number}[];
  baseFingerprint?:string; prompt:string; taskId:string; projectId:string|null; briefId:string;
};
export function requestsWallMove(text:string):boolean;
export function wallDragPrompt(graph:{
  walls?:{key:string;start:number[];end:number[];roomKeys?:string[];curve?:unknown}[];
  rooms:{key:string;name:string;rect:number[]}[];
},wallKey:string,offsetMm:number):string|null;
export function isWallResult(value:unknown):value is WallResult;
export function matchesWallRequest(value:unknown,request:WallRequest,phase:WallResult['status']):value is WallResult;
