// Things to buy with coins. Each one teaches a real fact.
export const HOUSE_ITEMS = [
  { id: 'led', e: '💡', n: 'LED bulbs', cost: 40, save: 8, fact: 'Swapping 10 old 60 W bulbs for 9 W LEDs (used 3 hours a day) saves about 550 kWh a year. That\'s around $90 at 17¢ per kWh.' },
  { id: 'garden', e: '🌻', n: 'Solar garden lights', cost: 30, save: 0, fact: 'Each light has a tiny solar panel that charges a small battery by day, then lights an LED at night.' },
  { id: 'strip', e: '🔌', n: 'Smart power strip', cost: 50, save: 4, fact: 'Standby "vampire" power can be 5% to 10% of a home\'s electricity. A smart strip cuts power to devices that are off.' },
  { id: 'fan', e: '🌀', n: 'Ceiling fan', cost: 70, save: 6, fact: 'A ceiling fan lets you set the AC about 4°F warmer and feel just as cool. Fans cool people, not rooms, so turn it off when you leave.' },
  { id: 'thermo', e: '🌡️', n: 'Smart thermostat', cost: 90, save: 10, fact: 'ENERGY STAR certified smart thermostats save about 8% on heating and cooling bills by adjusting when you\'re asleep or away.' },
  { id: 'insul', e: '🧱', n: 'Attic insulation', cost: 120, save: 14, fact: 'Sealing air leaks and adding insulation can cut heating and cooling costs by about 15% on average.' },
  { id: 'heatpump', e: '♨️', n: 'Heat pump', cost: 250, save: 25, fact: 'A heat pump moves heat instead of making it, so it can deliver 2 to 4 times more heat than the electricity it uses. It cools in summer too.' },
  { id: 'solar', e: '☀️', n: 'Rooftop solar', cost: 300, save: 60, fact: 'Typical US home solar quotes in 2026 ran about $2.50 to $3 per watt. A 7 kW system is roughly $18,000 to $21,000. The 30% federal homeowner credit ended after 2025, so many people now lease panels or buy the power instead.' },
  { id: 'batt', e: '🔋', n: 'Home battery', cost: 350, save: 10, fact: 'A home battery stores about 10 to 15 kWh. It can keep the fridge, lights and Wi-Fi running during an outage, and can store solar for the evening.' },
  { id: 'ev', e: '🚙', n: 'EV + Level 2 charger', cost: 200, save: -45, fact: 'A 240-volt Level 2 charger adds roughly 20 to 30 miles of range per hour. Your electric bill goes up, but you stop buying gasoline.' },
];
export const HAT_COSTS = { party: 60, hardhat: 80, cowboy: 100, shades: 120, grad: 150, crown: 400 };

export const PLANT_ITEMS = [
  { id: 'land', e: '🌾', n: 'Lease 40 acres of land', cost: 150, mw: 0, fact: 'A solar farm needs roughly 5 to 7 acres of land for every megawatt. Farmers often lease land to solar projects for steady income.' },
  { id: 'sub', e: '⚡', n: 'Grid hookup & substation', cost: 250, mw: 0, req: 'land', fact: 'Before a power plant can sell anything, it needs an interconnection agreement and equipment to connect to the grid. This step can take years!' },
  { id: 'pv1', e: '☀️', n: 'First solar rows (1 MW)', cost: 200, mw: 1, req: 'sub', fact: '1 MW of solar in a sunny US spot makes about 1,500 to 2,000 MWh a year, enough for roughly 150 to 200 average homes.' },
  { id: 'pv2', e: '🌞', n: 'Solar expansion (+4 MW)', cost: 450, mw: 4, req: 'pv1', fact: 'Bigger is cheaper per watt: utility-scale solar costs roughly $1 to $1.50 per watt to build, far less than rooftop solar.' },
  { id: 'bess', e: '🔋', n: 'Battery container (2 MW / 8 MWh)', cost: 400, mw: 2, req: 'sub', fact: 'Grid batteries soak up cheap midday solar and sell it during the evening peak, when prices are highest. Most US grid batteries hold about 4 hours of power.' },
  { id: 'wind', e: '🌬️', n: 'Wind turbine (3 MW)', cost: 550, mw: 3, req: 'sub', fact: 'A modern land-based turbine is about 3 MW, with blades longer than a football field is wide. Wind often blows hardest at night, when solar sleeps.' },
  { id: 'ctrl', e: '🖥️', n: 'Control room', cost: 250, mw: 0, req: 'pv1', fact: 'Operators watch output, weather and grid prices 24/7, and follow instructions from the grid operator.' },
  { id: 'dc', e: '🤖', n: 'Data center contract', cost: 800, mw: 0, req: 'bess', fact: 'Tech companies sign long power purchase agreements with clean energy projects to power their AI data centers.' },
];
