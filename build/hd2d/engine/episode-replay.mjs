import {buildDuelHistory, directedSample, visibleDuelState} from './presentation.mjs';
import {routeAt} from './timeline.mjs';

export function createEpisodeReplay(episode) {
 const history = buildDuelHistory(episode);
 // Display draws at the authoritative snapshot boundary. A few visual arrivals
 // precede the corresponding state change by a fraction of a frame.
 for (const [index, draw] of episode.draws.entries()) {
  const snapshot = episode.states.find(state => state.drawCount >= index + 1);
  if (!snapshot || snapshot.at <= draw.arrival) continue;
  const row = history.find(item => item.at === draw.arrival && item.kind === 'Draw · ' + draw.source);
  if (row) row.at = snapshot.at;
 }
 history.sort((a, b) => a.at - b.at);

 return {
  history,
  sample(time, camera, options) {
   const model = directedSample(episode, time, {...options, perspective:'y'});
   const stage = model.hudState.stage;
   const narrative = stage === 'cinematic' || stage === 'grid' || model.ending;
   model.acceleration = (routeAt(episode, time + .08).speed - routeAt(episode, time - .08).speed) / .16;
   model.replay = {
    time:model.t, shot:model.shot.id, camera, narrative,
    zones:visibleDuelState(episode, model, history),
    audioTime:Math.max(0, model.t - episode.audio.shift),
    audioAvailable:model.t >= episode.audio.start && model.t < episode.audio.end
   };
   return model;
  }
 };
}
