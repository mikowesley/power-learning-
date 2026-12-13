// Library content: the audiobook listening plan, videos by stage, and the 12-week plan.
// Every item needs: a title, an https:// link and at least one linked level that exists
// (tools/check.mjs checks this). Levels 20-22 are the bonus "Batteries from first principles" stage.

export const PACE = 'About 1 hour a day at 1.25x finishes all 6 books in 12 weeks.';

// "Listening plan": audiobooks, in order. (Ids are new on purpose: old saves keep their old marks, which are simply not shown.)
export const BOOKS = [
  { id: 'p1', n: 1, title: 'Faraday, Maxwell, and the Electromagnetic Field', author: 'Nancy Forbes and Basil Mahon', length: '10 h 15',
    why: 'How electricity and magnetism were really figured out.', levels: [1, 2, 3, 4],
    url: 'https://www.audible.com/pd/Faraday-Maxwell-and-the-Electromagnetic-Field-Audiobook/1705246001' },
  { id: 'p2', n: 2, title: 'Material World', author: 'Ed Conway', length: '15 h 11',
    why: 'Copper, lithium and silicon: where batteries and solar start.', levels: [9, 11, 13, 20, 21],
    url: 'https://www.audible.com/pd/Material-World-Audiobook/B0BXFP3GR3' },
  { id: 'p3', n: 3, title: 'Energy and Civilization', author: 'Vaclav Smil', length: '20 h 09',
    why: 'The deepest history of energy, full of real numbers.', levels: [9, 10, 12, 14],
    url: 'https://www.audible.com/pd/B07CLK27JZ' },
  { id: 'p4', n: 4, title: 'The Quest', author: 'Daniel Yergin', length: '29 h 26',
    why: 'Power plants, grids, renewables and the energy business.', levels: [14, 15, 16, 17],
    url: 'https://www.audible.com/pd/The-Quest-Audiobook/B005LRVLEG' },
  { id: 'p5', n: 5, title: 'How to Avoid a Climate Disaster', author: 'Bill Gates', length: '7 h 11',
    why: 'The cost math behind clean energy.', note: 'Also in French on Audible', levels: [12, 16, 18],
    url: 'https://www.audible.com/pd/How-to-Avoid-a-Climate-Disaster-Audiobook/0593215753' },
  { id: 'p6', n: 6, title: 'Elon Musk', author: 'Walter Isaacson', length: '20 h 39',
    why: 'First-principles thinking, Tesla batteries and factories.', note: 'Also in French on Audible', levels: [17, 18, 19, 22],
    url: 'https://www.audible.com/pd/Elon-Musk-Audiobook/B0BX4SCV1V' },
];
// Read on screen
export const READS = [
  { id: 'r1', title: 'Practical Electronics for Inventors (chapters 1–2)', author: 'Paul Scherz and Simon Monk', why: 'A hands-on textbook with diagrams. Perfect next to the Workshop.', levels: [4],
    url: 'https://openlibrary.org/search?q=Practical+Electronics+for+Inventors' },
  { id: 'r2', title: 'Sustainable Energy - Without the Hot Air', author: 'David MacKay', why: 'Free to read online. Every energy question answered with simple numbers.', levels: [12, 15],
    url: 'https://www.withouthotair.com/' },
  { id: 'r3', title: 'The Art of Electronics', author: 'Paul Horowitz and Winfield Hill', why: 'The electronics bible.', levels: [3, 4],
    url: 'https://openlibrary.org/search?q=The+Art+of+Electronics' },
  { id: 'r4', title: 'The Feynman Lectures on Physics, Vol. II', author: 'Richard Feynman', why: 'Electricity and magnetism explained by Feynman. Free to read online.', levels: [1, 2, 3, 4],
    url: 'https://www.feynmanlectures.caltech.edu/' },
  { id: 'r5', title: 'MIT 10.626 Electrochemical Energy Systems (lecture notes)', author: 'Martin Bazant', why: 'Graduate-level battery physics. Free.', levels: [20, 21, 22],
    url: 'https://ocw.mit.edu/courses/10-626-electrochemical-energy-systems-spring-2014/' },
];

// Videos, grouped by game stage. lang: 'FR' or 'EN' (sub: subtitle/transcript note).
export const PINNED_VIDEO = 'v-firstp';
export const VIDEO_STAGES = [
  { stage: 1, title: 'Stage 1: Electricity basics', items: [
    { id: 'v-cps-elec', title: 'C\'est pas sorcier : Électricité', channel: 'C\'est pas sorcier', lang: 'FR', why: 'The classic French science show: electrons, circuits and current, made fun.', levels: [1, 2, 3, 4], url: 'https://www.youtube.com/watch?v=efQW-ZmpyZs' },
    { id: 'v-mit802', title: 'MIT 8.02 Electricity and Magnetism (36 lectures)', channel: 'MIT (Walter Lewin)', lang: 'EN', why: 'The famous physics course, with big live demos of charge, fields and current.', levels: [1, 2, 3, 4], url: 'https://www.youtube.com/playlist?list=PL0dUsqOaXAwkDMCqevJ0pWN4NcD1HyG5F' },
    { id: 'v-mit6002', title: 'MIT 6.002 Circuits and Electronics (25 lectures)', channel: 'MIT OpenCourseWare (Anant Agarwal)', lang: 'EN', why: 'How real circuits are analyzed: Ohm\'s law, series and parallel, and beyond.', levels: [3, 4], url: 'https://ocw.mit.edu/courses/6-002-circuits-and-electronics-spring-2007/video_galleries/video-lectures/' },
  ] },
  { stage: 2, title: 'Stage 2: Electricity at home', items: [
    { id: 'v-cps-maison', title: 'Comment l\'électricité arrive dans nos maisons ?', channel: 'C\'est pas sorcier', lang: 'FR', why: 'From the power plant to your outlet.', levels: [5, 6, 14], url: 'https://www.youtube.com/watch?v=Mwm606OdViE' },
    { id: 'v-stanford', title: 'Energy Basics', channel: 'Stanford Understand Energy', lang: 'EN', why: 'Power vs. energy, watts vs. kWh, and where our energy comes from.', levels: [5, 6, 7, 8, 14], url: 'https://understand-energy.stanford.edu/introduction-energy/energy-basics' },
  ] },
  { stage: 3, title: 'Stage 3: Making electricity', items: [
    { id: 'v-janco-en', title: 'Jancovici lecture 1, dubbed in English', channel: 'Jean-Marc Jancovici', lang: 'EN', why: 'Why energy runs the whole economy, in one lecture.', levels: [9, 10], url: 'https://www.youtube.com/watch?v=-K31I3fSEGg' },
    { id: 'v-solar-grid', title: 'Connecting Solar to the Grid', channel: 'Practical Engineering', lang: 'EN', why: 'How solar panels hand their power to the grid, and why it\'s harder than it looks.', levels: [11, 15], url: 'https://www.youtube.com/watch?v=7G4ipM2qjfw' },
  ] },
  { stage: 4, title: 'Stage 4: The grid', items: [
    { id: 'v-grid', title: 'How Does the Power Grid Work?', channel: 'YouTube', lang: 'EN', why: 'Generation, transmission and distribution in one clear video.', levels: [15], url: 'https://www.youtube.com/watch?v=v1BMWczn7JM' },
  ] },
  { stage: 5, title: 'Stage 5: The energy business', items: [
    { id: 'v-firstp', title: 'The First Principles Method Explained by Elon Musk', channel: 'YouTube', lang: 'EN', why: 'Break a problem down to physics and raw costs, then build back up. The thinking behind this whole game.', levels: [19, 22], url: 'https://www.youtube.com/watch?v=NV3sBlRgzTI' },
    { id: 'v-janco', title: 'Cours des Mines ParisTech 2019 (8 lectures, start with lecture 1 "L\'énergie")', channel: 'Jean-Marc Jancovici', lang: 'FR', sub: 'English subtitles', why: 'A full university course on energy and climate. Watch lecture 1 first.', levels: [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19], url: 'https://www.youtube.com/playlist?list=PLmH3T-lNp49XPjIbx3jMqHVjxgFZi9bA1' },
  ] },
  { stage: 6, title: '🔋 Battery stage (bonus)', items: [
    { id: 'v-sadoway-ted', title: 'The missing link to renewable energy', channel: 'TED (Donald Sadoway)', lang: 'EN', sub: 'French transcript on TED', why: 'An MIT professor on cheap batteries for the grid.', levels: [13, 20], url: 'https://www.ted.com/talks/donald_sadoway_the_missing_link_to_renewable_energy' },
    { id: 'v-batt-chem', title: 'MIT 3.091 Bonus lecture: The Chemistry of Batteries', channel: 'MIT OpenCourseWare (Donald Sadoway)', lang: 'EN', why: 'What really happens inside a cell, from a battery inventor.', levels: [20], url: 'https://ocw.mit.edu/courses/3-091-introduction-to-solid-state-chemistry-fall-2018/resources/bonus-lecture-2/' },
    { id: 'v-mit3091', title: 'MIT 3.091: Introduction to Solid-State Chemistry', channel: 'MIT OpenCourseWare (Donald Sadoway)', lang: 'EN', why: 'The full chemistry course behind battery materials. For when you want to go deep.', levels: [20, 21], url: 'https://ocw.mit.edu/courses/3-091sc-introduction-to-solid-state-chemistry-fall-2010/' },
    { id: 'v-dahn', title: 'Why do Li-ion batteries die?', channel: 'Jeff Dahn', lang: 'EN', why: 'Tesla\'s battery scientist on what wears a cell out, and how to make it last.', levels: [21], url: 'https://www.youtube.com/watch?v=pxP0Cu00sZs' },
    { id: 'v-battday', title: 'Tesla Battery Day 2020 (full event)', channel: 'Tesla', lang: 'EN', why: 'How Tesla planned to cut battery cost per kWh in half, from the cell up.', levels: [13, 21, 22], url: 'https://www.youtube.com/watch?v=l6T9xIeZTds' },
  ] },
];
export const VIDEOS = VIDEO_STAGES.flatMap(s => s.items.map(v => ({ ...v, stage: s.stage })));

// "Mon plan": 12 weeks. Each task can point to a level, a book or a video.
export const PLAN = [
  { w: 1, title: 'Stage 1, part 1', tasks: [{ t: 'Play levels 1 and 2', level: 1 }, { t: 'Book 1: Faraday, Maxwell, and the Electromagnetic Field, start', book: 'p1' }, { t: 'Watch C\'est pas sorcier : Électricité', video: 'v-cps-elec' }, { t: 'MIT 8.02: watch lectures 1 and 2', video: 'v-mit802' }] },
  { w: 2, title: 'Stage 1, part 2', tasks: [{ t: 'Play levels 3 and 4', level: 3 }, { t: 'Book 1: finish Faraday and Maxwell', book: 'p1' }, { t: 'MIT 6.002: watch lecture 1', video: 'v-mit6002' }, { t: 'Workshop jobs 1-4', workshop: true }] },
  { w: 3, title: 'Stage 2, part 1', tasks: [{ t: 'Play levels 5 and 6', level: 5 }, { t: 'Book 2: Material World, start', book: 'p2' }, { t: 'Workshop jobs 5-6', workshop: true }, { t: 'Watch: Comment l\'électricité arrive dans nos maisons ?', video: 'v-cps-maison' }] },
  { w: 4, title: 'Stage 2, part 2', tasks: [{ t: 'Play levels 7 and 8', level: 7 }, { t: 'Book 2: finish Material World', book: 'p2' }, { t: 'Stanford: Energy Basics', video: 'v-stanford' }] },
  { w: 5, title: 'Stage 3, part 1', tasks: [{ t: 'Play levels 9 and 10', level: 9 }, { t: 'Book 3: Energy and Civilization, start', book: 'p3' }, { t: 'Jancovici lecture 1 (in English)', video: 'v-janco-en' }] },
  { w: 6, title: 'Stage 3, part 2', tasks: [{ t: 'Play levels 11 to 13', level: 11 }, { t: 'Book 3: finish Energy and Civilization', book: 'p3' }, { t: 'Watch: Connecting Solar to the Grid', video: 'v-solar-grid' }, { t: 'Workshop jobs 7-11', workshop: true }] },
  { w: 7, title: 'Stage 4, part 1', tasks: [{ t: 'Play levels 14 and 15', level: 14 }, { t: 'Book 4: The Quest, start', book: 'p4' }, { t: 'Watch: How Does the Power Grid Work?', video: 'v-grid' }, { t: 'Jancovici lectures 2 and 3 (English subtitles)', video: 'v-janco' }] },
  { w: 8, title: 'Stage 4, part 2', tasks: [{ t: 'Play level 16', level: 16 }, { t: 'Book 4: finish The Quest', book: 'p4' }, { t: 'Jancovici lectures 4 and 5', video: 'v-janco' }] },
  { w: 9, title: 'Battery stage, part 1', tasks: [{ t: 'Play bonus levels A and B (Inside a cell, Chemistries)', level: 20 }, { t: 'Book 5: How to Avoid a Climate Disaster (the whole book)', book: 'p5' }, { t: 'Watch Sadoway\'s TED talk', video: 'v-sadoway-ted' }, { t: 'MIT 3.091 bonus: The Chemistry of Batteries', video: 'v-batt-chem' }] },
  { w: 10, title: 'Battery stage, part 2', tasks: [{ t: 'Play bonus level C (What should a battery cost?)', level: 22 }, { t: 'Book 6: Elon Musk (Isaacson), start', book: 'p6' }, { t: 'Watch Tesla Battery Day', video: 'v-battday' }, { t: 'Jeff Dahn: Why do Li-ion batteries die?', video: 'v-dahn' }] },
  { w: 11, title: 'Stage 5, part 1', tasks: [{ t: 'Play levels 17 and 18', level: 17 }, { t: 'Book 6: Elon Musk (Isaacson), keep going', book: 'p6' }, { t: 'Watch: The First Principles Method', video: 'v-firstp' }, { t: 'Redo the "Battery from first principles" cost challenge with today\'s metal prices', level: 22 }] },
  { w: 12, title: 'Stage 5, part 2: the finale', tasks: [{ t: 'Play level 19: your company', level: 19 }, { t: 'Book 6: finish Elon Musk (Isaacson)', book: 'p6' }, { t: 'Build something real: a Snap Circuits project or a small solar panel charging a USB battery', real: true }, { t: 'Workshop job 12: rooftop solar quote', workshop: true }] },
];
