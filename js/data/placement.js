// Placement test: 3 questions for each of Stages 1-3. Get all 3 right to skip that stage.
// Stages 4 and 5 can never be skipped. Wrong answers are real misconceptions, not jokes.
export const PLACEMENT_MAX_STAGE = 3;
export const PLACEMENT = [
  { stage: 1, q: 'What is electricity, really?', o: ['Electrons moving along a closed path', 'Energy stored in the wire that gets used up', 'Particles that pour out of the outlet into your device', 'Heat traveling through metal'], a: 0 },
  { stage: 1, q: 'A charger says 9 V and 2 A. How many watts?', o: ['18 W', '11 W', '4.5 W', '7 W'], a: 0 },
  { stage: 1, q: 'Two bulbs are wired in series. One burns out. What happens to the other?', o: ['It goes out too', 'It gets brighter', 'It stays exactly the same', 'It dims a little but stays on'], a: 0 },
  { stage: 2, q: 'About how many volts come out of a standard US wall outlet?', o: ['120 volts', '240 volts', '220 volts', '12 volts'], a: 0 },
  { stage: 2, q: 'Your home electric bill mostly charges you for...', o: ['Kilowatt-hours of energy used', 'The highest wattage you used during the month', 'The number of volts delivered to your house', 'How many amps your breaker box is rated for'], a: 0 },
  { stage: 2, q: 'A 1,500 W heater and a 1,200 W microwave run on one 15-amp, 120-volt circuit. What happens?', o: ['The breaker trips', 'Both run fine, since each one is under 15 amps', 'Each gets half power', 'The heater runs, but the microwave won\'t start'], a: 0 },
  { stage: 3, q: 'How do most power plants (gas, coal, nuclear, hydro, wind) make electricity?', o: ['They spin a generator: magnets moving past coils of wire', 'They burn fuel to charge giant batteries', 'The boiler\'s heat turns directly into electricity', 'Chemicals react to make current, like a huge battery'], a: 0 },
  { stage: 3, q: 'What kind of electricity does a solar panel produce?', o: ['DC', 'AC', 'AC in the morning, DC in the afternoon', 'Neither: it makes heat that becomes steam'], a: 0 },
  { stage: 3, q: 'Why do grid batteries usually charge around midday?', o: ['Solar makes lots of cheap power then', 'Batteries charge faster when it\'s hot out', 'Demand is highest at noon', 'Power lines can carry more at noon'], a: 0 },
];
