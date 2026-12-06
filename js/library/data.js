// Library content: the French audiobook plan, videos by stage, and the 12-week plan.
// Every item needs: a title, an https:// link and at least one linked level that exists
// (tools/check.mjs checks this). Levels 20-22 are the bonus "Batteries from first principles" stage.

export const PACE = 'About 30 minutes a day: roughly 2 weeks per book.';

// "Plan d'écoute": French audiobooks, in order.
export const BOOKS = [
  { id: 'b1', n: 1, title: 'Elon Musk. Tesla, PayPal, SpaceX : l\'entrepreneur qui va changer le monde', author: 'Ashlee Vance', narrator: 'Jérôme Carrette', length: '10 h 52',
    why: 'How Musk taught himself and thinks from first principles. The best-reviewed French narration on the list.', levels: [1, 2, 3, 4],
    url: 'https://www.audible.com/pd/Elon-Musk-Tesla-PayPal-SpaceX-lentrepreneur-qui-va-changer-le-monde-Audiobook/B073W8T1CX' },
  { id: 'b2', n: 2, title: 'L\'univers à portée de main', author: 'Christophe Galfard', narrator: 'Christophe Galfard (the author)', length: '15 h 01',
    why: 'Physics foundations (atoms, electrons, light, energy) with no equations.', levels: [1, 2, 3, 4, 9],
    url: 'https://www.audible.com/pd/Lunivers-a-portee-de-main-Audiobook/B09JWS5XDF' },
  { id: 'b3', n: 3, title: 'Climat : comment éviter un désastre', author: 'Bill Gates', narrator: 'Barthélemy Heran', length: '7 h 36',
    why: 'Big energy numbers, the cost of clean electricity, batteries and the grid, and thinking in orders of magnitude.', levels: [9, 10, 11, 12, 13],
    url: 'https://www.audible.com/pd/Climat-comment-eviter-un-desastre-Audiobook/B0BDGDTWH8' },
  { id: 'b4', n: 4, title: 'Dormez tranquilles jusqu\'en 2100', author: 'Jean-Marc Jancovici', narrator: 'Laurent Jacquet', length: '6 h 45',
    why: 'A French energy engineer on how energy drives the economy: nuclear, oil and renewables.', levels: [12, 13, 14, 15, 16],
    url: 'https://www.audible.com/pd/Dormez-tranquilles-jusquen-2100-Audiobook/B09BW2K8TC' },
  { id: 'b5', n: 5, title: 'La Guerre des métaux rares', author: 'Guillaume Pitron', narrator: 'Jean-Philippe Renaud', length: '6 h 34',
    why: 'The raw materials inside batteries, motors and panels (lithium, cobalt, rare earths) and who controls them.', levels: [2, 13, 20, 21, 22],
    url: 'https://www.audible.com/pd/La-Guerre-des-metaux-rares-Audiobook/2367628939' },
  { id: 'b6', n: 6, title: 'Sans transition : une nouvelle histoire de l\'énergie', author: 'Jean-Baptiste Fressoz', narrator: 'Emmanuel Lemire', length: '7 h 51',
    why: 'The history of energy (2025), and why new sources add to old ones instead of replacing them.', levels: [15, 16, 17, 18, 19],
    url: 'https://www.audible.com/pd/Sans-transition-Audiobook/B0F1DBGJ3Z' },
  { id: 'b7', n: 7, title: 'Elon Musk', author: 'Walter Isaacson (French edition, translated by Johan-Frédérik Hel Guedj and Pierre Reignier)', narrator: 'Thierry Blanc', length: null,
    why: 'The full story of Tesla\'s batteries, factories and costs. The finale for the business stage.', levels: [17, 18, 19],
    url: 'https://www.audible.com/pd/Elon-Musk-Audiobook/B0CFQYQWKR' },
];
export const BONUS_BOOK = { id: 'bx', n: '★', title: 'Une brève histoire du temps', author: 'Stephen Hawking', narrator: 'Franck Dacquin', length: '6 h 52', bonus: true,
  why: 'Optional bonus: space, time and the physics underneath everything.', levels: [9],
  url: 'https://www.audible.com/pd/Une-breve-histoire-du-temps-Audiobook/B086LGJVQR' };
// No French audio for these: read them on a screen.
export const READS = [
  { id: 'r1', title: 'Practical Electronics for Inventors (chapters 1–2)', author: 'Paul Scherz and Simon Monk', why: 'No audiobook exists: it\'s a hands-on textbook with diagrams. Perfect next to the Workshop.', levels: [4],
    url: 'https://openlibrary.org/search?q=Practical+Electronics+for+Inventors' },
  { id: 'r2', title: 'Sustainable Energy - Without the Hot Air', author: 'David MacKay', why: 'Free to read online. No audiobook found. Every energy question answered with simple numbers.', levels: [12, 15],
    url: 'https://www.withouthotair.com/' },
  { id: 'r3', title: 'How the World Really Works', author: 'Vaclav Smil', why: 'Audible only has it in English. Energy, food and materials explained with hard numbers.', levels: [12, 16],
    url: 'https://openlibrary.org/search?q=How+the+World+Really+Works+Smil' },
];

// Videos, grouped by game stage. lang: 'FR' or 'EN' (sub: subtitle/transcript note).
export const PINNED_VIDEO = 'v-firstp';
export const VIDEO_STAGES = [
  { stage: 1, title: 'Stage 1: Electricity basics', items: [
    { id: 'v-cps-elec', title: 'C\'est pas sorcier : Électricité', channel: 'C\'est pas sorcier', lang: 'FR', why: 'The classic French science show: electrons, circuits and current, made fun.', levels: [1, 2, 3, 4], url: 'https://www.youtube.com/watch?v=efQW-ZmpyZs' },
    { id: 'v-khan-ohm', title: 'La loi d\'Ohm', channel: 'Khan Academy en français', lang: 'FR', why: 'V = I × R, step by step. Pairs with the Math cards.', levels: [4], url: 'https://fr.khanacademy.org/science/physics/circuits-topic/circuits-resistance/v/circuits-part-1' },
    { id: 'v-teded-batt', title: 'How batteries work', channel: 'TED-Ed (Adam Jacobson)', lang: 'EN', sub: 'French subtitles', why: 'An animated look inside a battery, and why batteries die.', levels: [2], url: 'https://ed.ted.com/lessons/why-batteries-die-adam-jacobson' },
  ] },
  { stage: 2, title: 'Stage 2: Electricity at home', items: [
    { id: 'v-cps-maison', title: 'Comment l\'électricité arrive dans nos maisons ?', channel: 'C\'est pas sorcier', lang: 'FR', why: 'From the power plant to your outlet.', levels: [5, 6, 14], url: 'https://www.youtube.com/watch?v=Mwm606OdViE' },
    { id: 'v-cps-facture', title: 'Pourquoi votre facture d\'électricité coûte si cher ?', channel: 'C\'est pas sorcier', lang: 'FR', why: 'What\'s inside an electric bill. Note: it\'s about France, and US prices differ.', levels: [7], url: 'https://www.youtube.com/watch?v=qii-uU504zQ' },
  ] },
  { stage: 3, title: 'Stage 3: Making electricity', items: [
    { id: 'v-ou-elec', title: 'Où trouve-t-on de l\'électricité ?', channel: 'YouTube', lang: 'FR', why: 'All the ways we make electricity, side by side.', levels: [9, 10, 11, 12], url: 'https://www.youtube.com/watch?v=YpTZoUuLBK8' },
    { id: 'v-pv', title: 'Comment les cellules photovoltaïques fonctionnent-elles ?', channel: 'YouTube', lang: 'FR', why: 'How light knocks electrons loose inside a solar cell.', levels: [11], url: 'https://www.youtube.com/watch?v=7PymxAa9-eU' },
    { id: 'v-ve', title: 'Voitures électriques', channel: 'YouTube', lang: 'FR', why: 'Electric cars and their batteries.', levels: [2, 13], url: 'https://www.youtube.com/watch?v=rPfp0VwDRDg' },
    { id: 'v-sadoway-ted', title: 'The missing link to renewable energy', channel: 'TED (Donald Sadoway)', lang: 'EN', sub: 'French transcript on TED', why: 'An MIT professor on cheap batteries for the grid.', levels: [13, 20], url: 'https://www.ted.com/talks/donald_sadoway_the_missing_link_to_renewable_energy' },
  ] },
  { stage: 4, title: 'Stage 4: The grid', items: [
    { id: 'v-sans-elec', title: 'Peut-on se retrouver sans électricité ?', channel: 'YouTube', lang: 'FR', why: 'What it takes to keep the lights on, and what happens when the grid fails.', levels: [15, 16], url: 'https://www.youtube.com/watch?v=ZvxTVhDuklk' },
    { id: 'v-grid', title: 'How Does the Power Grid Work?', channel: 'YouTube', lang: 'EN', why: 'Generation, transmission and distribution in one clear video.', levels: [15], url: 'https://www.youtube.com/watch?v=v1BMWczn7JM' },
  ] },
  { stage: 5, title: 'Stage 5: The energy business (and batteries)', items: [
    { id: 'v-firstp', title: 'The First Principles Method Explained by Elon Musk', channel: 'YouTube', lang: 'EN', why: 'Break a problem down to physics and raw costs, then build back up. The thinking behind this whole game.', levels: [19, 22], url: 'https://www.youtube.com/watch?v=NV3sBlRgzTI' },
    { id: 'v-janco', title: 'Cours des Mines ParisTech 2019 (8 lectures, start with lecture 1 "L\'énergie")', channel: 'Jean-Marc Jancovici', lang: 'FR', why: 'A full university course on energy and climate, in French. Watch lecture 1 first.', levels: [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19], url: 'https://www.youtube.com/playlist?list=PLmH3T-lNp49XPjIbx3jMqHVjxgFZi9bA1' },
    { id: 'v-battday', title: 'Tesla Battery Day 2020', channel: 'Tesla', lang: 'EN', why: 'How Tesla planned to cut battery cost per kWh in half, from the cell up.', levels: [13, 21, 22], url: 'https://www.youtube.com/watch?v=s6PWsti6MHo' },
    { id: 'v-mit3091', title: 'MIT 3.091: Introduction to Solid-State Chemistry', channel: 'MIT OpenCourseWare (Donald Sadoway)', lang: 'EN', why: 'University-level chemistry from a battery inventor. For when you want to go deep.', levels: [20, 21], url: 'https://ocw.mit.edu/courses/3-091sc-introduction-to-solid-state-chemistry-fall-2010/' },
  ] },
];
export const VIDEOS = VIDEO_STAGES.flatMap(s => s.items.map(v => ({ ...v, stage: s.stage })));

// "Mon plan": 12 weeks, about 30 minutes a day. Each task can point to a level, a book or a video.
export const PLAN = [
  { w: 1, title: 'Stage 1, part 1', tasks: [{ t: 'Play levels 1 and 2', level: 1 }, { t: 'Book 1: start (about the first half)', book: 'b1' }, { t: 'Watch C\'est pas sorcier : Électricité', video: 'v-cps-elec' }, { t: 'Watch TED-Ed: How batteries work', video: 'v-teded-batt' }] },
  { w: 2, title: 'Stage 1, part 2', tasks: [{ t: 'Play levels 3 and 4', level: 3 }, { t: 'Book 1: finish it', book: 'b1' }, { t: 'Watch Khan Academy: La loi d\'Ohm', video: 'v-khan-ohm' }, { t: 'Workshop builds 1-3', workshop: true }] },
  { w: 3, title: 'Stage 2, part 1', tasks: [{ t: 'Play levels 5 and 6', level: 5 }, { t: 'Book 2: start', book: 'b2' }, { t: 'Workshop builds 4-6', workshop: true }, { t: 'Watch: Comment l\'électricité arrive dans nos maisons ?', video: 'v-cps-maison' }] },
  { w: 4, title: 'Stage 2, part 2', tasks: [{ t: 'Play levels 7 and 8', level: 7 }, { t: 'Book 2: keep going', book: 'b2' }, { t: 'Watch: Pourquoi votre facture coûte si cher ?', video: 'v-cps-facture' }] },
  { w: 5, title: 'Stage 3, part 1', tasks: [{ t: 'Play levels 9 and 10', level: 9 }, { t: 'Book 2: finish. Book 3: start', book: 'b3' }, { t: 'Watch: Où trouve-t-on de l\'électricité ?', video: 'v-ou-elec' }, { t: 'Watch: Comment les cellules photovoltaïques fonctionnent', video: 'v-pv' }] },
  { w: 6, title: 'Stage 3, part 2', tasks: [{ t: 'Play levels 11 to 13', level: 11 }, { t: 'Book 3: finish', book: 'b3' }, { t: 'Watch: Voitures électriques', video: 'v-ve' }, { t: 'Workshop builds 7-13', workshop: true }] },
  { w: 7, title: 'Stage 4, part 1', tasks: [{ t: 'Play levels 14 and 15', level: 14 }, { t: 'Book 4: start', book: 'b4' }, { t: 'Jancovici lecture 1: L\'énergie', video: 'v-janco' }, { t: 'Watch: How Does the Power Grid Work?', video: 'v-grid' }] },
  { w: 8, title: 'Stage 4, part 2', tasks: [{ t: 'Play level 16', level: 16 }, { t: 'Book 4: finish', book: 'b4' }, { t: 'Jancovici lectures 2 and 3', video: 'v-janco' }, { t: 'Watch: Peut-on se retrouver sans électricité ?', video: 'v-sans-elec' }] },
  { w: 9, title: 'Battery stage, part 1', tasks: [{ t: 'Play bonus levels A and B (Inside a cell, Chemistries)', level: 20 }, { t: 'Book 5: start', book: 'b5' }, { t: 'Watch Sadoway\'s TED talk', video: 'v-sadoway-ted' }] },
  { w: 10, title: 'Battery stage, part 2', tasks: [{ t: 'Play bonus level C (What should a battery cost?)', level: 22 }, { t: 'Book 5: finish', book: 'b5' }, { t: 'Watch Tesla Battery Day', video: 'v-battday' }] },
  { w: 11, title: 'Stage 5, part 1', tasks: [{ t: 'Play levels 17 and 18', level: 17 }, { t: 'Book 6', book: 'b6' }, { t: 'Watch: The First Principles Method', video: 'v-firstp' }, { t: 'Redo the "Battery from first principles" cost challenge with today\'s metal prices', level: 22 }] },
  { w: 12, title: 'Stage 5, part 2: the finale', tasks: [{ t: 'Play level 19: your company', level: 19 }, { t: 'Book 7', book: 'b7' }, { t: 'Build something real: a Snap Circuits project or a small solar panel charging a USB battery', real: true }, { t: 'Workshop builds 14-16', workshop: true }] },
];
