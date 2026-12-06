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
  // build 4: circuit board
  v9: { type: 'battery', e: '🔋', n: '9 V battery', short: '9 V', cost: 3, V: 9, r: 1.5, maxI: 1 },
  ledred: { type: 'led', e: '🔴', n: 'Red LED (needs ~2 V, max 30 mA)', short: 'Red LED', cost: 0.2, Vf: 1.9, Ron: 25, maxI: 0.03, Inom: 0.02 },
  r33: { type: 'resistor', e: '🟫', n: '33 Ω resistor', short: '33 Ω', cost: 0.1, R: 33 },
  r330: { type: 'resistor', e: '🟧', n: '330 Ω resistor', short: '330 Ω', cost: 0.1, R: 330 },
  r10k: { type: 'resistor', e: '🟨', n: '10,000 Ω resistor', short: '10 kΩ', cost: 0.1, R: 10000 },
  button: { type: 'button', e: '🔘', n: 'Push button (click on, click off)', short: 'Button', cost: 0.5 },
  // build 5: homemade and coin cells
  lemon: { type: 'battery', e: '🍋', n: 'Lemon cell (zinc + copper, ~0.9 V)', short: 'Lemon 0.9 V', cost: 0.5, V: 0.9, r: 1000, maxI: 0.01, cell: 'lemon' },
  coin: { type: 'battery', e: '🪙', n: 'CR2032 coin cell (3 V, 225 mAh)', short: 'Coin 3 V', cost: 1, V: 3, r: 30, maxI: 0.3, cell: 'coin', mAh: 225 },
  // builds 7-8: electromagnet, motor
  coil: { type: 'coil', e: '🧲', n: 'Iron nail wrapped with 50 turns of wire', short: 'Coil', cost: 1, R: 1.5, turns: 50 },
  motor3: { type: 'motor', e: '🌀', n: 'Small DC motor with a fan (3 V)', short: 'Motor', cost: 2, R: 6 },
  // build 11: solar cells
  solar: { type: 'battery', e: '🟦', n: 'Solar cell (about 0.5 V in full sun)', short: 'Cell 0.5 V', cost: 1.5, V: 0.5, r: 1, maxI: 1, cell: 'solar' },
  // holiday lights (string builder)
  mini: { type: 'bulb', e: '💡', n: 'Mini bulb 1.2 V (classic)', short: '1.2 V classic', cost: 0.2, R: 5.76, ratedP: 0.25 },
  minileds: { type: 'bulb', e: '🔆', n: 'Mini LED 1.2 V', short: '1.2 V LED', cost: 0.3, R: 24, ratedP: 0.06, isLed: true },
  big12: { type: 'bulb', e: '💡', n: 'Bulb 12 V (classic)', short: '12 V classic', cost: 0.3, R: 144, ratedP: 1 },
  led12: { type: 'bulb', e: '🔆', n: 'LED 12 V', short: '12 V LED', cost: 0.5, R: 480, ratedP: 0.3, isLed: true },
};
export const money = v => '$' + (Math.round(v * 100) / 100).toFixed(2).replace(/\.00$/, '');
