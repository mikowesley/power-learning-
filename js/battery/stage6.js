// Bonus Stage 6: Batteries from first principles (levels 20-22).
// Challenges live in js/battery/games.js. Pictures are added to the shared VISUALS table below.
import { VISUALS } from '../data/visuals.js';

export const STAGE6_INFO = { n: 6, title: 'Batteries from first principles', e: '🔋', color: ['#C9A21F', '#6E5408'], blurb: 'Bonus: inside a cell, chemistries, cost', bonus: true };
export const STAGE6_OUTLINE = [[20, 6, 'Inside a cell', '🔬'], [21, 6, 'Chemistries', '⚗️'], [22, 6, 'What should a battery cost?', '💰']];

const svg = (body, vb = '0 0 320 180') => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const layer = (y, hgt, fill, label, color = '#fff') => `<rect x="70" y="${y}" width="180" height="${hgt}" rx="3" fill="${fill}"/><text x="260" y="${y + hgt / 2 + 4}" fill="${color}" font-size="11" font-weight="800">${label}</text>`;
Object.assign(VISUALS, {
  cellsandwich: svg(`${layer(14, 12, '#C8C8D0', 'aluminum foil')}${layer(28, 34, '#3DA5FF', 'cathode')}${layer(64, 10, '#F2F2F2', 'separator')}${layer(76, 34, '#444A57', 'anode (graphite)')}${layer(112, 12, '#D9823B', 'copper foil')}
    <text x="62" y="49" text-anchor="end" fill="#3DE0FF" font-size="13" font-weight="900">+</text><text x="62" y="122" text-anchor="end" fill="#FF8C42" font-size="13" font-weight="900">−</text>
    <text x="160" y="150" text-anchor="middle" fill="#BDB6EE" font-size="12" font-weight="800">all soaked in electrolyte</text>`),
  ionflow: svg(`<rect x="30" y="40" width="90" height="100" rx="8" fill="#3DA5FF"/><rect x="200" y="40" width="90" height="100" rx="8" fill="#444A57"/><rect x="152" y="30" width="16" height="120" fill="#F2F2F2" opacity=".8"/>
    <text x="75" y="160" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">cathode</text><text x="245" y="160" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">anode</text>
    <circle r="7" fill="#FFD23F"><animate attributeName="cx" values="80;250" dur="2s" repeatCount="indefinite"/><animate attributeName="cy" values="80;95" dur="2s" repeatCount="indefinite"/></circle>
    <circle r="7" fill="#FFD23F"><animate attributeName="cx" values="70;240" dur="2s" begin="1s" repeatCount="indefinite"/><animate attributeName="cy" values="110;70" dur="2s" begin="1s" repeatCount="indefinite"/></circle>
    <text x="160" y="20" text-anchor="middle" fill="#FFD23F" font-size="13" font-weight="900">charging: Li⁺ → anode</text>`),
  chemcompare: `<div class="bigemoji" style="font-size:1.05rem;line-height:1.6;text-align:left;font-weight:800">🪶 <b>NMC</b>: most energy per pound<br>🛡️ <b>LFP</b>: cheaper, safer, long life<br>🧂 <b>Sodium-ion</b>: no lithium, great in the cold</div>`,
  costgap: svg(`<rect x="30" y="120" width="60" height="40" fill="#4BE38A"/><text x="60" y="112" text-anchor="middle" fill="#4BE38A" font-size="12" font-weight="900">metals</text>
    <rect x="130" y="40" width="60" height="120" fill="#FFD23F"/><text x="160" y="32" text-anchor="middle" fill="#FFD23F" font-size="12" font-weight="900">pack price</text>
    <path d="M200 40 V120" stroke="#FF5DA2" stroke-width="3" stroke-dasharray="4 4"/><text x="210" y="84" fill="#FF5DA2" font-size="13" font-weight="900">the gap: where</text><text x="210" y="100" fill="#FF5DA2" font-size="13" font-weight="900">does it go?</text>`),
});

export const STAGE6 = [
  {
    id: 20, stage: 6, title: 'Inside a cell', e: '🔬', zoom: 'business',
    intro: 'Bonus stage! 🔋 Let\'s think from [[first principles]]: crack open a battery [[cell]] and ask what it\'s really made of, and why.',
    cards: [
      { title: 'Cells and packs', visual: 'recharge', text: 'A [[battery pack]] in an electric car is hundreds or thousands of small [[cells]] wired together. Each cell is a complete little battery. The pack adds wiring, cooling and a [[BMS]] to watch over them.' },
      { title: 'The sandwich', visual: 'cellsandwich', text: 'Every [[lithium-ion]] cell is a sandwich: an [[anode]] (graphite on thin copper foil), a [[separator]], and a [[cathode]] (a metal oxide on thin aluminum foil), all soaked in [[electrolyte]].' },
      { title: 'Charging and using it', visual: 'ionflow', text: 'Charging pushes [[lithium ions|ion]] out of the cathode, through the electrolyte, into the graphite anode. Electrons take the outside wire. When you use the battery, they flow back and power your device.', compare: 'Like pumping water uphill into a tank (charging), then letting it run back down through a water wheel (using it).' },
      { title: 'Why each layer?', visual: 'cellsandwich', text: 'The separator is a thin plastic film full of tiny holes: ions pass, electrons can\'t. If it fails, anode and cathode touch: an internal [[short circuit]] that can start [[thermal runaway]]. The [[current collectors|current collector]] (the foils) carry electrons to the ends.' },
      { title: 'Volts come from chemistry', visual: 'tanks', text: 'A cell\'s [[voltage]] depends on its chemistry, not its size: about 3.6 to 3.7 V for most lithium-ion cells, about 3.2 V for LFP. Bigger cells hold more energy, not more volts. Car packs stack cells in [[series]] to reach about 400 or 800 V.' },
    ],
    facts: [
      'Lithium is the lightest metal. It\'s so light it floats on water, but it also reacts with water, so it fizzes as it floats.',
      'The 2019 Nobel Prize in Chemistry went to John Goodenough, Stanley Whittingham and Akira Yoshino for inventing the lithium-ion battery.',
      'John Goodenough was 97 when he won his Nobel Prize, making him the oldest Nobel winner ever.',
      'Sony sold the first lithium-ion batteries in 1991. One of the first products to use them was a video camera.',
      'A cell\'s separator is often only 10 to 20 micrometers thick, thinner than a human hair.',
      'The copper foil inside a cell can be under 10 micrometers thick, thinner than the aluminum foil in your kitchen.',
    ],
    takeaway: 'A lithium-ion cell is a sandwich: graphite anode on copper foil, a porous separator, a metal-oxide cathode on aluminum foil, all in electrolyte. Charging pushes lithium ions into the anode. Using the battery lets them flow back.',
    challenge: { type: 'celllayers', title: 'Build a cell', hint: 'Start at the bottom with the copper foil, then the anode. The separator always sits between anode and cathode.' },
    quiz: [
      { q: 'What does the separator in a battery cell do?', o: ['Lets ions through but keeps the anode and cathode from touching', 'Stores most of the energy', 'Carries electrons to the terminals', 'Cools the cell down'], a: 0,
        ex: 'It\'s a thin plastic film with tiny holes. Ions slip through; the two sides never touch.',
        alt: 'Think of a screen door: air (ions) gets through, but the dog (electrons) stays on its side.' },
      { q: 'While you charge a lithium-ion battery, where do the lithium ions go?', o: ['From the cathode into the graphite anode', 'From the anode into the cathode', 'Out of the battery into the charger', 'Into the copper foil'], a: 0,
        ex: 'Charging moves lithium ions into the anode. Using the battery lets them flow back to the cathode.',
        alt: 'Charging = pumping water uphill into the tank (the anode). Using it = letting it run back down.' },
      { q: 'Why does an electric car battery run at hundreds of volts?', o: ['Many cells are stacked in series, and each adds its volts', 'Each cell makes 400 volts', 'Bigger cells make more volts', 'The charger adds the extra volts'], a: 0,
        ex: 'Each cell gives about 3.2 to 3.7 V. About 100 cells in series reach roughly 350 to 400 V.',
        alt: 'Same as stacking AA batteries in a flashlight, just with about a hundred of them.' },
      { q: 'What is the anode in most lithium-ion cells made of?', o: ['Graphite (a form of carbon)', 'Aluminum', 'Cobalt', 'Plastic'], a: 0,
        ex: 'Graphite, the same stuff as pencil "lead," holds lithium ions between its layers.',
        alt: 'Graphite is like a stack of paper sheets. Lithium ions slide in between the sheets.' },
    ],
    mission: { title: 'Read a battery label', text: 'Find a lithium-ion battery label: a power bank, laptop, drill or phone battery. Find its volts (V) and its Wh or mAh. Is the voltage close to 3.7 V, or a multiple of it?', tip: 'Wh = volts × amp-hours. US airlines let you carry power banks up to 100 Wh without asking. That\'s why most stop just under it.' },
  },
  {
    id: 21, stage: 6, title: 'Chemistries', e: '⚗️', zoom: 'business',
    intro: 'Not all lithium-ion batteries are the same. The recipe changes everything: weight, cost, safety and how long it lasts. Let\'s meet the big three. 🧑‍🔬',
    cards: [
      { title: 'Three recipes', visual: 'chemcompare', text: 'A battery\'s personality mostly comes from its [[cathode]] recipe. The three big ones today: [[NMC]] (nickel, manganese, cobalt), [[LFP]] (lithium iron phosphate) and the newcomer, [[sodium-ion]].' },
      { title: 'NMC: the lightweight', visual: 'chemcompare', text: 'NMC packs the most [[energy density]]: roughly 250 Wh or more per kg of cells. Best when weight matters: long-range cars, trucks and drones. But nickel and cobalt are pricey and mined in only a few places.' },
      { title: 'LFP: the workhorse', visual: 'chemcompare', text: 'LFP uses iron and phosphate, which are cheap and common. It\'s much harder to set on fire and lasts thousands of charges (long [[cycle life]]). It\'s heavier for the same energy. Used in home and grid batteries and many standard-range cars.' },
      { title: 'Sodium-ion: the newcomer', visual: 'chemcompare', text: 'Sodium-ion swaps lithium for sodium, which comes from salt. No lithium, cobalt or nickel at all. It keeps working well in deep cold. It holds less energy than LFP so far. The first sodium-ion cars went on sale in China around 2023 to 2024.' },
      { title: 'Pick for the job', visual: 'chemcompare', text: 'There\'s no "best" battery. Ask first-principles questions: Does weight matter? Does cost matter most? How many charges must it last? How cold does it get? Will it sit in someone\'s garage?' },
    ],
    facts: [
      'Iron is the fourth most common element in Earth\'s crust, one reason LFP batteries are cheap to make.',
      'Sodium is about a thousand times more common in Earth\'s crust than lithium.',
      'Tesla switched its standard-range Model 3 to LFP batteries in 2021.',
      'Most cobalt is mined in the Democratic Republic of the Congo, which produces over two-thirds of the world\'s supply.',
      'Home batteries are often LFP because they sit in garages and basements, where safety matters more than weight.',
      'Your phone battery uses another recipe, LCO (lithium cobalt oxide), chosen to pack lots of energy into a tiny space.',
    ],
    takeaway: 'NMC holds the most energy per pound. LFP is cheaper, safer and lasts longer. Sodium-ion needs no lithium and works well in the cold. Pick the chemistry that fits the job.',
    challenge: { type: 'chempick', title: 'Battery matchmaker', hint: 'Weight matters most? NMC. Cheap, safe and many charges? LFP. Freezing cold, or no lithium? Sodium-ion.' },
    quiz: [
      { q: 'Which chemistry packs the most energy per pound?', o: ['NMC', 'LFP', 'Sodium-ion', 'They\'re all the same'], a: 0,
        ex: 'NMC has the highest energy density of the three, which is why long-range cars and drones use it.',
        alt: 'If every pound counts, like in a drone, NMC carries the most energy for its weight.' },
      { q: 'Why is LFP popular for home and grid batteries?', o: ['It\'s cheaper, very safe and lasts thousands of charges', 'It\'s the lightest', 'It needs no lithium at all', 'It makes the highest voltage'], a: 0,
        ex: 'A battery in a garage or a grid container doesn\'t care about weight. It cares about cost, safety and long life.',
        alt: 'A home battery is like a pickup truck: heavy is fine, as long as it\'s cheap, tough and lasts for years.' },
      { q: 'What does a sodium-ion battery avoid using?', o: ['Lithium, cobalt and nickel', 'Electrolyte', 'An anode', 'A separator'], a: 0,
        ex: 'Sodium-ion uses sodium (from salt) instead of lithium, and no cobalt or nickel.',
        alt: 'Same sandwich, different main ingredient: sodium instead of lithium.' },
      { q: 'Which part of the cell mostly decides its chemistry name (NMC, LFP)?', o: ['The cathode', 'The copper foil', 'The separator', 'The outside case'], a: 0,
        ex: 'NMC and LFP are cathode materials. The anode is usually graphite in both.',
        alt: 'Like a pizza named after its main topping: the cathode is the topping.' },
    ],
    mission: { title: 'Spot the chemistry', text: 'Look up the spec sheet of a home battery or an electric car (yours, a friend\'s or one you like). Does it say LFP or NMC? Does that match what it\'s used for?', tip: 'Search the model name plus "battery chemistry." Many home batteries list LFP right on the spec sheet.' },
  },
  {
    id: 22, stage: 6, title: 'What should a battery cost?', e: '💰', zoom: 'business',
    intro: 'Time to think like a [[first principles]] engineer. Forget today\'s price tag. What are batteries made of, and what SHOULD they cost? 🧮',
    cards: [
      { title: 'Start from the materials', visual: 'costgap', text: '[[First principles]] thinking: break a thing into its [[raw materials]], price each one, and add them up. That\'s the floor: no battery can cost less than its stuff. Then ask why the real price is higher.' },
      { title: 'The recipe for one kWh', visual: 'cellsandwich', text: 'A kWh of NMC cells needs roughly 0.7 kg of nickel, about 0.6 kg of lithium (counted as [[lithium carbonate equivalent|lce]]), a little cobalt and manganese, about 0.9 kg of graphite and half a kg of copper. These amounts are rough.' },
      { title: 'Raw versus real', visual: 'costgap', text: 'At typical prices, those raw materials add up to only about $20 to $35 per kWh. But in 2025, the average battery pack sold for about $108 per kWh (BloombergNEF). LFP packs averaged about $81 and NMC about $128.' },
      { title: 'Where the rest goes', visual: 'costgap', text: '[[Refining]] metals into ultra-pure battery chemicals, making cathode powder, running the cell factory (machines, power, workers, scrap), building the pack (case, cooling, [[BMS]], wiring), shipping, and profit.' },
      { title: 'Prices keep falling', visual: 'costgap', text: 'Pack prices fell more than 90% since 2010. Each time the world doubles the number of batteries it has made, prices drop by roughly 18%. Better chemistry, bigger factories ([[gigafactories|gigafactory]]) and less waste all help.' },
    ],
    facts: [
      'In 2010, a lithium-ion battery pack cost over $1,000 per kWh. By 2025 the average was about $108.',
      'Tesla\'s 2020 Battery Day laid out a plan to cut battery cost per kWh roughly in half, starting from the cell design.',
      'Battery-grade lithium has to be more than 99.5% pure. Purifying it costs a lot more than digging it up.',
      'Metal prices swing a lot: lithium carbonate cost several times more in late 2022 than in 2024.',
      'Recycled batteries can supply nickel, cobalt, lithium and copper again, lowering the need for new mining.',
      'In 2025, stationary storage packs averaged about $70 per kWh, the cheapest kind of battery pack.',
    ],
    takeaway: 'First principles: price the raw materials to find the floor. Metals are only a small slice of a pack\'s price. The rest is refining, cell factories, the pack itself and profit, and all of those keep getting cheaper.',
    challenge: { type: 'batterycost', title: 'Price a battery from scratch', hint: 'Multiply each material\'s kg per kWh by its price per kg, then add them up. Use the example prices if you don\'t have today\'s.' },
    quiz: [
      { q: 'What does first-principles cost thinking start with?', o: ['What the thing is made of, and what those materials cost', 'What competitors charge', 'Last year\'s price, minus 10%', 'What customers are willing to pay'], a: 0,
        ex: 'Break it down to raw materials and physics, find the floor, then explain every dollar above it.',
        alt: 'Like pricing a cake from the flour, eggs and sugar, not from the bakery\'s price tag.' },
      { q: 'About how much did an average lithium-ion battery pack cost in 2025?', o: ['About $108 per kWh', 'About $1,000 per kWh', 'About $10 per kWh', 'About $500 per kWh'], a: 0,
        ex: 'BloombergNEF\'s 2025 survey found an average of about $108 per kWh, a record low.',
        alt: 'A 75 kWh car battery at about $108 per kWh is roughly $8,000.' },
      { q: 'Which of these is NOT part of a battery pack\'s cost?', o: ['The electricity you\'ll store in it later', 'Refining metals into battery chemicals', 'The cell factory', 'Cooling and the battery management system'], a: 0,
        ex: 'Refining, factories and pack parts all cost money. The power you store comes later, on your electric bill.',
        alt: 'Buying an empty gas can doesn\'t include the gas.' },
      { q: 'Why are LFP packs cheaper than NMC packs?', o: ['They use iron and phosphate instead of nickel and cobalt', 'They hold more energy per pound', 'They have no anode', 'They don\'t need a factory'], a: 0,
        ex: 'Iron and phosphate are cheap and common. Nickel and cobalt are expensive.',
        alt: 'Same sandwich, cheaper filling.' },
    ],
    mission: { title: 'Check today\'s prices', text: 'Search today\'s price of lithium carbonate and nickel, then replay the cost challenge with them. Did the raw-material cost per kWh go up or down since the example prices?', tip: 'Prices are often quoted per tonne (metric ton). Divide by 1,000 to get the price per kg.' },
    cliff: { final: true, pill: '🔋 Bonus stage complete!', next: 'Keep thinking from first principles', e: '🔋', text: 'You opened a cell, matched chemistries to jobs and priced a battery from raw metals. That\'s exactly how battery engineers and investors think. Next time you see a battery price in the news, you\'ll know what\'s inside it.', unlocks: ['🧮 Math cards for these levels (More → Math cards)', '📚 Book 5 and Tesla Battery Day in the Library', '🔁 Replay the cost challenge whenever metal prices change'] },
  },
];
