// Library content: the audiobook listening plan, videos by stage, and the 12-week plan.
// Every item needs: a title, an https:// link and at least one linked level that exists
// (tools/check.mjs checks this). Levels 20-22 are the bonus "Batteries from first principles" stage.

export const PACE = 'About 45-60 min a day finishes the 6 books in 12 weeks. 1.25x helps.';

// "Listening plan": audiobooks, in order. (Ids are new on purpose: old saves keep their old marks, which are simply not shown.)
export const BOOKS = [
  { id: 'n1', n: 1, title: 'Electric Universe', author: 'David Bodanis', length: null,
    why: 'The story of electricity through the people who figured it out, from Faraday to the telegraph to the computer.', levels: [1, 2, 3, 4, 9],
    url: 'https://www.audible.com/pd/B002V0M0NC' },
  { id: 'n2', n: 2, title: 'Elon Musk: Tesla, SpaceX, and the Quest for a Fantastic Future', author: 'Ashlee Vance', length: null,
    why: 'How Musk teaches himself and thinks from first principles.', levels: [1, 2, 3, 4],
    url: 'https://www.audible.com/pd/B00UX8ODPM' },
  { id: 'n3', n: 3, title: 'A Question of Power', author: 'Robert Bryce', narrator: 'Robert Bryce (the author)', length: '8 h 41',
    why: 'Why reliable electricity matters, and how grids and power plants really work.', levels: [5, 6, 7, 8, 14, 15, 16, 17],
    url: 'https://www.audible.com/pd/1549183249' },
  { id: 'n4', n: 4, title: 'How the World Really Works', author: 'Vaclav Smil', length: null,
    why: 'Real energy numbers: what it actually takes to power the world.', levels: [9, 10, 11, 12, 13],
    url: 'https://www.audible.com/pd/0241993075' },
  { id: 'n5', n: 5, title: 'The Powerhouse', author: 'Steve LeVine', length: '10 h 48',
    why: 'The race to build a better, cheaper battery for electric cars.', levels: [13, 20, 21, 22],
    url: 'https://www.audible.com/pd/B00S5JUTHM' },
  { id: 'n6', n: 6, title: 'Elon Musk', author: 'Walter Isaacson', length: '20 h 39',
    why: 'Tesla up close: batteries, factories and costs. The finale for the business stage.', levels: [17, 18, 19],
    url: 'https://www.audible.com/pd/B0BX4SCV1V' },
];
// Read on screen
export const READS = [
  { id: 'r1', title: 'Practical Electronics for Inventors (chapters 1–2)', author: 'Paul Scherz and Simon Monk', why: 'A hands-on textbook with diagrams. Perfect next to the Workshop.', levels: [4],
    url: 'https://openlibrary.org/search?q=Practical+Electronics+for+Inventors' },
  { id: 'r2', title: 'Sustainable Energy - Without the Hot Air', author: 'David MacKay', why: 'Free to read online. Every energy question answered with simple numbers.', levels: [12, 15],
    url: 'https://www.withouthotair.com/' },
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

// "Mon plan": 12 weeks. Each task can point to a level, a book or a video.
export const PLAN = [
  { w: 1, title: 'Stage 1, part 1', tasks: [{ t: 'Play levels 1 and 2', level: 1 }, { t: 'Book 1: Electric Universe (first half)', book: 'n1' }, { t: 'Watch C\'est pas sorcier : Électricité', video: 'v-cps-elec' }, { t: 'Watch TED-Ed: How batteries work', video: 'v-teded-batt' }] },
  { w: 2, title: 'Stage 1, part 2', tasks: [{ t: 'Play levels 3 and 4', level: 3 }, { t: 'Book 1: finish Electric Universe, then start Book 2 (Vance)', book: 'n1' }, { t: 'Watch Khan Academy: La loi d\'Ohm', video: 'v-khan-ohm' }, { t: 'Workshop builds 1-3', workshop: true }] },
  { w: 3, title: 'Stage 2, part 1', tasks: [{ t: 'Play levels 5 and 6', level: 5 }, { t: 'Book 2: Elon Musk (Vance), keep going', book: 'n2' }, { t: 'Workshop builds 4-6', workshop: true }, { t: 'Watch: Comment l\'électricité arrive dans nos maisons ?', video: 'v-cps-maison' }] },
  { w: 4, title: 'Stage 2, part 2', tasks: [{ t: 'Play levels 7 and 8', level: 7 }, { t: 'Book 2: finish Elon Musk (Vance)', book: 'n2' }, { t: 'Watch: Pourquoi votre facture coûte si cher ?', video: 'v-cps-facture' }] },
  { w: 5, title: 'Stage 3, part 1', tasks: [{ t: 'Play levels 9 and 10', level: 9 }, { t: 'Book 3: A Question of Power, start', book: 'n3' }, { t: 'Watch: Où trouve-t-on de l\'électricité ?', video: 'v-ou-elec' }, { t: 'Watch: Comment les cellules photovoltaïques fonctionnent', video: 'v-pv' }] },
  { w: 6, title: 'Stage 3, part 2', tasks: [{ t: 'Play levels 11 to 13', level: 11 }, { t: 'Book 3: finish A Question of Power', book: 'n3' }, { t: 'Watch: Voitures électriques', video: 'v-ve' }, { t: 'Workshop builds 7-13', workshop: true }] },
  { w: 7, title: 'Stage 4, part 1', tasks: [{ t: 'Play levels 14 and 15', level: 14 }, { t: 'Book 4: How the World Really Works, start', book: 'n4' }, { t: 'Jancovici lecture 1: L\'énergie', video: 'v-janco' }, { t: 'Watch: How Does the Power Grid Work?', video: 'v-grid' }] },
  { w: 8, title: 'Stage 4, part 2', tasks: [{ t: 'Play level 16', level: 16 }, { t: 'Book 4: finish How the World Really Works', book: 'n4' }, { t: 'Jancovici lectures 2 and 3', video: 'v-janco' }, { t: 'Watch: Peut-on se retrouver sans électricité ?', video: 'v-sans-elec' }] },
  { w: 9, title: 'Battery stage, part 1', tasks: [{ t: 'Play bonus levels A and B (Inside a cell, Chemistries)', level: 20 }, { t: 'Book 5: The Powerhouse, start', book: 'n5' }, { t: 'Watch Sadoway\'s TED talk', video: 'v-sadoway-ted' }] },
  { w: 10, title: 'Battery stage, part 2', tasks: [{ t: 'Play bonus level C (What should a battery cost?)', level: 22 }, { t: 'Book 5: finish The Powerhouse', book: 'n5' }, { t: 'Watch Tesla Battery Day', video: 'v-battday' }] },
  { w: 11, title: 'Stage 5, part 1', tasks: [{ t: 'Play levels 17 and 18', level: 17 }, { t: 'Book 6: Elon Musk (Isaacson), start', book: 'n6' }, { t: 'Watch: The First Principles Method', video: 'v-firstp' }, { t: 'Redo the "Battery from first principles" cost challenge with today\'s metal prices', level: 22 }] },
  { w: 12, title: 'Stage 5, part 2: the finale', tasks: [{ t: 'Play level 19: your company', level: 19 }, { t: 'Book 6: finish Elon Musk (Isaacson)', book: 'n6' }, { t: 'Build something real: a Snap Circuits project or a small solar panel charging a USB battery', real: true }, { t: 'Workshop builds 14-16', workshop: true }] },
];
