import { circuitChallenge } from './circuit.js';
import { batteryGame, wattsGame, sortGame } from './basic.js';
import { breakerGame } from './house.js';
import { crankGame, damGame, solarGame, mixGame, storageGame } from './power.js';
import { linesGame, gridGame, dcGame } from './grid.js';
import { comboGame, outletGame, versusGame, billGame, orderGame } from './extra.js';

export const GAMES = {
  circuit: circuitChallenge, battery: batteryGame, watts: wattsGame, sort: sortGame,
  breaker: breakerGame, combo: comboGame, outlet: outletGame, versus: versusGame, bill: billGame, order: orderGame,
  crank: crankGame, dam: damGame, solar: solarGame, mix: mixGame, storage: storageGame,
  lines: linesGame, grid: gridGame, datacenter: dcGame,
};
export function registerGames(more) { Object.assign(GAMES, more); }
