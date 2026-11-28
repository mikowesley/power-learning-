import { circuitChallenge } from './circuit.js';
import { batteryGame, wattsGame, sortGame } from './basic.js';
import { breakerGame } from './house.js';
import { comboGame, outletGame, versusGame, billGame, orderGame } from './extra.js';

export const GAMES = {
  circuit: circuitChallenge, battery: batteryGame, watts: wattsGame, sort: sortGame,
  breaker: breakerGame, combo: comboGame, outlet: outletGame, versus: versusGame, bill: billGame, order: orderGame,
};
export function registerGames(more) { Object.assign(GAMES, more); }
