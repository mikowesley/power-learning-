// "Estimate it" (Fermi) questions for the daily puzzle. a = the real answer, lo/hi = slider range
// as powers of 10, how = the quick way to estimate it. Facts are rounded on purpose.
export const FERMI = [
  { id: 'home-year', e: '🏠', q: 'How many kWh does an average US home use in a year?', a: 10500, u: 'kWh', lo: 1, hi: 8, how: 'About 10,500 kWh (EIA): roughly 875 kWh a month, or 29 kWh a day.' },
  { id: 'aa-ev', e: '🔋', q: 'How many AA batteries hold as much energy as a 75 kWh electric car battery?', a: 20000, u: 'AA batteries', lo: 1, hi: 8, how: 'An AA holds about 3.75 Wh. 75,000 Wh ÷ 3.75 Wh = 20,000 AAs.' },
  { id: 'led-turbine', e: '🌬️', q: 'How many 10 W LED bulbs could one 2 MW wind turbine light at full power?', a: 200000, u: 'bulbs', lo: 1, hi: 9, how: '2,000,000 W ÷ 10 W = 200,000 bulbs.' },
  { id: 'homes-reactor', e: '⚛️', q: 'About how many US homes can one 1,000 MW nuclear reactor power for a year?', a: 770000, u: 'homes', lo: 2, hi: 9, how: '1,000 MW × 8,760 h × 92% ≈ 8 million MWh. ÷ 10.5 MWh per home ≈ 770,000 homes.' },
  { id: 'brain', e: '🧠', q: 'How many watts does your brain use?', a: 20, u: 'W', lo: 0, hi: 6, how: 'About 20 W, like a dim light bulb, even while you sleep.' },
  { id: 'sun-m2', e: '☀️', q: 'How many watts of sunlight hit 1 square meter at noon on a clear day?', a: 1000, u: 'W', lo: 0, hi: 7, how: 'About 1,000 W per square meter. Solar panels turn about 20% of it into electricity.' },
  { id: 'phone-kwh', e: '📱', q: 'How many full phone charges (about 15 Wh each) fit in 1 kWh?', a: 67, u: 'charges', lo: 0, hi: 6, how: '1,000 Wh ÷ 15 Wh ≈ 67 charges (a bit fewer after charger losses).' },
  { id: 'led-hours', e: '💡', q: 'How many hours can a 10 W LED bulb run on 1 kWh?', a: 100, u: 'hours', lo: 0, hi: 6, how: '1,000 Wh ÷ 10 W = 100 hours.' },
  { id: 'gasoline', e: '⛽', q: 'How many kWh of energy are in one gallon of gasoline?', a: 33.7, u: 'kWh', lo: 0, hi: 5, how: 'About 33.7 kWh (the EPA uses this number for EV "MPGe" ratings).' },
  { id: 'electrons', e: '⚡', q: 'How many electrons pass a point every second in a 1 amp current?', a: 6.24e18, u: 'electrons', lo: 6, hi: 21, how: 'About 6.24 billion billion (6.24 × 10¹⁸). One amp is a LOT of electrons.' },
  { id: 'us-year', e: '🇺🇸', q: 'How many kWh does the whole US use in a year?', a: 4e12, u: 'kWh', lo: 6, hi: 15, how: 'About 4 trillion kWh (EIA). That\'s about 12,000 kWh per person.' },
  { id: 'hoover', e: '🌊', q: 'How many megawatts can Hoover Dam make at full power?', a: 2080, u: 'MW', lo: 0, hi: 6, how: 'About 2,080 MW. Over a year, it supplies power for about 1.3 million people in Nevada, Arizona and California.' },
  { id: 'fridge', e: '🧊', q: 'How many kWh does a new refrigerator use in a year?', a: 450, u: 'kWh', lo: 0, hi: 6, how: 'About 400 to 600 kWh a year for a new fridge. Old ones can use double.' },
  { id: 'pack-lbs', e: '🚗', q: 'About how many pounds does a 75 kWh electric car battery pack weigh?', a: 1000, u: 'pounds', lo: 0, hi: 6, how: 'About 1,000 pounds (roughly 450 to 500 kg) for a 75 kWh pack.' },
  { id: 'ev-miles', e: '🛣️', q: 'How many miles can a typical electric car drive on 1 kWh?', a: 3.5, u: 'miles', lo: -1, hi: 4, how: 'About 3 to 4 miles per kWh. A 75 kWh pack ≈ 260 miles.' },
  { id: 'aa-home-day', e: '🔋', q: 'How many AA batteries would it take to run a US home for one day (about 29 kWh)?', a: 7700, u: 'AA batteries', lo: 0, hi: 8, how: '29,000 Wh ÷ 3.75 Wh per AA ≈ 7,700 AAs, every single day.' },
  { id: 'dc-day', e: '🤖', q: 'How many kWh does a 100 MW AI data center use in one day?', a: 2.4e6, u: 'kWh', lo: 2, hi: 10, how: '100,000 kW × 24 h = 2.4 million kWh a day, as much as about 80,000 homes.' },
  { id: 'us-plants', e: '🏭', q: 'About how many utility-scale power plants (1 MW or bigger) are in the US?', a: 12000, u: 'plants', lo: 0, hi: 7, how: 'About 12,000 (EIA), from giant nuclear plants to small solar farms.' },
  { id: 'panels-reactor', e: '🟦', q: 'How many 400 W solar panels make as much energy in a year as one 1,000 MW nuclear reactor?', a: 9.2e6, u: 'panels', lo: 3, hi: 11, how: 'Reactor: about 8 million MWh a year. A 400 W panel: about 0.88 MWh a year. 8 million ÷ 0.88 ≈ 9 million panels.' },
];
// Points for one estimate: 3 = within 1.4×, 2 = within about 3×, 1 = within 10×.
export function fermiPoints(guess, answer) {
  const d = Math.abs(Math.log10(guess / answer));
  return d <= 0.15 ? 3 : d <= 0.5 ? 2 : d <= 1 ? 1 : 0;
}
export function bigNum(x) {
  const a = Math.abs(x);
  const words = [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']];
  for (const [v, w] of words) if (a >= v) { const n = x / v; return `${n >= 100 ? Math.round(n) : Math.round(n * 10) / 10} ${w}`; }
  if (a >= 100) return Math.round(x).toLocaleString('en-US');
  if (a >= 10) return String(Math.round(x * 10) / 10);
  return String(Math.round(x * 100) / 100);
}
