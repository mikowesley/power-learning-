import { circuitChallenge } from './circuit.js';
import { batteryGame, wattsGame, sortGame } from './basic.js';

export const GAMES = { circuit: circuitChallenge, battery: batteryGame, watts: wattsGame, sort: sortGame };
export function registerGames(more) { Object.assign(GAMES, more); }
