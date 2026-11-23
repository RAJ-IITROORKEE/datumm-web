/** Only an explicit selected-wall command enters the browser drafting lane. */
export const requestsWallMove = text => /^\s*(?:please\s+)?(?:move|shift|offset)\s+(?:(?:this|the selected|the|that)\s+)?wall\b/i.test(text);

export function wallDragPrompt(graph, wallKey, offsetMm) {
  if (!Number.isSafeInteger(offsetMm) || !offsetMm) return null;
  const wall = graph.walls?.find(row => row.key === wallKey);
  if (!wall || wall.curve || wall.roomKeys?.length !== 2) return null;
  const vertical = wall.start[0] === wall.end[0];
  if (vertical === (wall.start[1] === wall.end[1])) return null;
  const axis = vertical ? 0 : 1;
  const rooms = graph.rooms.filter(room => wall.roomKeys.includes(room.key));
  if (rooms.length !== 2) return null;
  const side = room => Math.sign((room.rect[axis] + room.rect[axis + 2]) / 2 - wall.start[axis]);
  const target = rooms.find(room => side(room) === Math.sign(offsetMm));
  if (!target || !rooms.some(room => side(room) === -Math.sign(offsetMm))) return null;
  const label = rooms[0].name === rooms[1].name ? target.key : target.name;
  return `Move this wall ${Math.abs(offsetMm)} mm toward ${label}.`;
}

const point = value => Array.isArray(value) && value.length === 2 && value.every(Number.isFinite);
const segment = value => point(value?.start) && point(value?.end);
export function isWallResult(value) {
  return Boolean(value && ['validated','committed'].includes(value.status) &&
    (value.projectId === null || typeof value.projectId === 'string') &&
    ['taskId','briefId','prompt','operationId','planId','wallKey','levelKey','fingerprint'].every(key => typeof value[key] === 'string' && value[key]) &&
    Number.isSafeInteger(value.baseVersion) && value.baseVersion > 0 &&
    Number.isSafeInteger(value.version) && (value.status === 'committed' ? value.version > value.baseVersion : value.version === value.baseVersion) &&
    Number.isFinite(value.offsetMm) && segment(value.beforeWall) && segment(value.afterWall) &&
    Array.isArray(value.areas) && value.areas.length >= 2 && value.areas.every(area =>
      typeof area?.name === 'string' && typeof area.key === 'string' && Number.isFinite(area.beforeM2) && Number.isFinite(area.afterM2)));
}
export function matchesWallRequest(value, request, phase) {
  return isWallResult(value) && value.status === phase && value.operationId === request.operationId &&
    value.taskId === request.taskId && value.projectId === request.projectId && value.briefId === request.briefId &&
    value.prompt === request.prompt && value.planId === request.planId && value.baseVersion === request.version &&
    value.wallKey === request.wallKey && value.levelKey === request.levelKey &&
    (phase === 'validated' ? value.fingerprint === request.fingerprint : value.baseFingerprint === request.fingerprint);
}
