import { STAGE1 } from './stage1.js';
import { STAGE2 } from './stage2.js';
import { STAGE3 } from './stage3.js';
import { STAGE4 } from './stage4.js';
import { STAGE5 } from './stage5.js';
import { STAGE6, STAGE6_INFO, STAGE6_OUTLINE } from '../battery/stage6.js';

export const STAGES = [
  { n: 1, title: 'Small things', e: '💡', color: ['#E8B341', '#9C7420'], blurb: 'Bulbs, batteries, your phone' },
  { n: 2, title: 'Your house', e: '🏠', color: ['#7FD3FF', '#2B7BB0'], blurb: 'Outlets, breakers, your bill' },
  { n: 3, title: 'Where power comes from', e: '🏭', color: ['#E08A3C', '#94561F'], blurb: 'Generators, dams, sun, wind' },
  { n: 4, title: 'Getting power to you', e: '🗼', color: ['#5FB8D6', '#2B6F8A'], blurb: 'Lines, the grid, AI demand' },
  { n: 5, title: 'The business', e: '💼', color: ['#6FD08C', '#2E7D4F'], blurb: 'Utilities, solar deals, your company' },
  STAGE6_INFO, // bonus stage (js/battery/)
];

// Titles for every level so the map can show what's coming.
const OUTLINE = [
  [1, 1, 'The light bulb', '💡'], [2, 1, 'Batteries', '🔋'], [3, 1, 'Your phone', '📱'], [4, 1, 'Circuits', '🔀'],
  [5, 2, 'The outlet in your wall', '🔌'], [6, 2, 'Inside your walls', '🧰'], [7, 2, 'Your electric bill', '🧾'], [8, 2, 'Safety', '⛑️'],
  [9, 3, 'Magnets & generators', '🧲'], [10, 3, 'Dams', '🌊'], [11, 3, 'Solar panels', '☀️'], [12, 3, 'Wind, gas, coal & nuclear', '🌬️'], [13, 3, 'Giant batteries', '🔋'],
  [14, 4, 'Transformers & power lines', '🗼'], [15, 4, 'The grid', '🕸️'], [16, 4, 'AI & the new demand', '🤖'],
  [17, 5, 'How power companies work', '🏢'], [18, 5, 'Small power businesses', '🌞'], [19, 5, 'Final challenge: your company', '🏆'],
  ...STAGE6_OUTLINE,
];

const BUILT = [...STAGE1, ...STAGE2, ...STAGE3, ...STAGE4, ...STAGE5, ...STAGE6];
export const LEVELS = OUTLINE.map(([id, stage, title, e]) => BUILT.find(l => l.id === id) || { id, stage, title, e, soon: true });
export const levelById = id => LEVELS.find(l => l.id === +id);
export const stageLevels = n => LEVELS.filter(l => l.stage === n);

export const ZOOMS = [
  { k: 'bulb', e: '💡', n: 'Bulb' }, { k: 'phone', e: '📱', n: 'Phone' }, { k: 'house', e: '🏠', n: 'House' },
  { k: 'plant', e: '🏭', n: 'Plant' }, { k: 'street', e: '🛣️', n: 'Street' }, { k: 'grid', e: '🗺️', n: 'Grid' }, { k: 'business', e: '💼', n: 'Business' },
];
export const ZOOM_OF = { 1: 'bulb', 2: 'bulb', 3: 'phone', 4: 'phone', 5: 'house', 6: 'house', 7: 'house', 8: 'house', 9: 'plant', 10: 'plant', 11: 'plant', 12: 'plant', 13: 'plant', 14: 'street', 15: 'grid', 16: 'grid', 17: 'business', 18: 'business', 19: 'business', 20: 'business', 21: 'business', 22: 'business' };

// Every quiz question gets a stable id like "L3q2"
export const QBANK = {};
for (const l of LEVELS) (l.quiz || []).forEach((q, i) => { QBANK[`L${l.id}q${i + 1}`] = { ...q, id: `L${l.id}q${i + 1}`, level: l.id }; });
