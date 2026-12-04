// Workshop parts catalog. Costs are play money for the "under budget" star.
// Real-world-ish values: a 3 V flashlight bulb ~0.9 W (10 Ω), an LED flashlight module ~0.3 W.
export const PARTS = {
  aa2: { type: 'battery', e: '🔋', n: '2×AA battery pack', short: '3 V pack', cost: 2, V: 3, r: 0.4, maxI: 2 },
  adapter12: { type: 'battery', e: '🔌', n: '12 V adapter', short: '12 V', cost: 6, V: 12, r: 0.3, maxI: 3, plug: true },
  wire: { type: 'wire', e: '〰️', n: 'Wire', short: 'Wire', cost: 0.25 },
  switch: { type: 'switch', e: '🎚️', n: 'Slide switch', short: 'Switch', cost: 1 },
  bulb3: { type: 'bulb', e: '💡', n: 'Mini bulb (3 V, 0.9 W)', short: 'Bulb 0.9 W', cost: 1, R: 10, ratedP: 0.9 },
  led3: { type: 'bulb', e: '🔆', n: 'LED bulb (3 V, 0.3 W)', short: 'LED 0.3 W', cost: 2, R: 30, ratedP: 0.3, isLed: true },
  bulb12: { type: 'bulb', e: '💡', n: 'Lamp bulb (12 V, 6 W)', short: 'Bulb 12 V', cost: 1, R: 24, ratedP: 6 },
  // holiday lights (string builder)
  mini: { type: 'bulb', e: '💡', n: 'Mini bulb 1.2 V (classic)', short: '1.2 V classic', cost: 0.2, R: 5.76, ratedP: 0.25 },
  minileds: { type: 'bulb', e: '🔆', n: 'Mini LED 1.2 V', short: '1.2 V LED', cost: 0.3, R: 24, ratedP: 0.06, isLed: true },
  big12: { type: 'bulb', e: '💡', n: 'Bulb 12 V (classic)', short: '12 V classic', cost: 0.3, R: 144, ratedP: 1 },
  led12: { type: 'bulb', e: '🔆', n: 'LED 12 V', short: '12 V LED', cost: 0.5, R: 480, ratedP: 0.3, isLed: true },
};
export const money = v => '$' + (Math.round(v * 100) / 100).toFixed(2).replace(/\.00$/, '');
