// Line icons (24×24, drawn with the text color) and the emoji filter.
// The game used emoji as pictures. Now an emoji that stands alone becomes a plain line icon
// (when there is a matching one), and emoji inside text are removed.

const P = {
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
  flame: '<path d="M12 22c4 0 7-2.8 7-6.8 0-3.2-2-5.7-3.6-7.4-.4 1.8-1.4 3-2.6 3.6.2-3.6-1.6-6.6-4-8.4.2 3-1.6 5.2-3 7.1A8 8 0 0 0 5 15.2C5 19.2 8 22 12 22z"/>',
  battery: '<rect x="3" y="7" width="16" height="10" rx="1.5"/><path d="M22 10.5v3M7 10v4M10.5 10v4"/>',
  arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  check: '<path d="M4 12.5 9.5 18 20 6.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
  plug: '<path d="M9 2v5M15 2v5M6 7h12v4a6 6 0 0 1-12 0zM12 17v5"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M14.8 9.2c-.5-.9-1.6-1.4-2.8-1.4-1.6 0-2.8.8-2.8 2s1.2 1.7 2.8 2.1 2.8.9 2.8 2.1-1.2 2.1-2.8 2.1c-1.3 0-2.4-.6-2.9-1.5M12 6.3v1.5M12 16.2v1.5"/>',
  tower: '<path d="M12 2 7 22M12 2l5 20M8.5 15h7M9.5 10h5M5 6h14M7 6l-3 3M17 6l3 3"/>',
  factory: '<path d="M3 21V10l5 3V10l5 3V5h4v16zM3 21h18M17 9h4v12"/><path d="M7 17h2M12 17h2"/>',
  skip: '<path d="M5 5l9 7-9 7zM18 5v14"/>',
  house: '<path d="M3 11 12 3l9 8M5 9.5V21h14V9.5M10 21v-6h4v6"/>',
  water: '<path d="M12 3s-6 7-6 11.5a6 6 0 0 0 12 0C18 10 12 3 12 3z"/>',
  wave: '<path d="M2 9c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/>',
  repeat: '<path d="M17 2l3 3-3 3M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 0 1-4 4H4"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="1.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  unlock: '<rect x="5" y="11" width="14" height="10" rx="1.5"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
  wind: '<path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7"/>',
  turbine: '<circle cx="12" cy="9" r="1.5"/><path d="M12 10.5V22M12 7.5 11 2M13.3 9.8l5 2.6M10.7 9.8l-5 2.6M9 22h6"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18.5h2"/>',
  trophy: '<path d="M8 3h8v6a4 4 0 0 1-8 0zM8 5H4v1a4 4 0 0 0 4 4M16 5h4v1a4 4 0 0 1-4 4M12 13v4M8 21h8M9 17h6v4H9z"/>',
  review: '<path d="M4 4h12a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4z"/><path d="M8 9h8M8 13h6"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  atom: '<circle cx="12" cy="12" r="1.5"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/>',
  puzzle: '<path d="M4 7h4a2 2 0 1 1 4 0h4v4a2 2 0 1 1 0 4v4h-4a2 2 0 1 0-4 0H4v-4a2 2 0 1 0 0-4z"/>',
  flask: '<path d="M9 2h6M10 2v6L4.5 19a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 8V2M7 15h10"/>',
  magnet: '<path d="M5 3v9a7 7 0 0 0 14 0V3h-4v9a3 3 0 0 1-6 0V3zM5 7h4M15 7h4"/>',
  chart: '<path d="M3 3v18h18M7 15l4-5 3 3 6-7"/>',
  chartdown: '<path d="M3 3v18h18M7 7l4 5 3-3 6 7"/>',
  bars: '<path d="M3 21h18M6 21V12M11 21V6M16 21v-7M21 21V9"/>',
  wrench: '<path d="M14.5 6.5a4 4 0 0 0 5 5L21 13l-8 8a2.8 2.8 0 0 1-4-4l8-8zM14.5 6.5 17 4a4 4 0 0 0-5.5 5.5"/>',
  tools: '<path d="M3 21l7-7M14 4a4 4 0 0 1 5.3 5.3L17 7l-2 2 2.3 2.3A4 4 0 0 1 12 6zM12 6l-2 2M6 14l4 4"/><path d="M4 4l4 4M3 7l4-4"/>',
  building: '<path d="M4 21V3h11v18M15 9h5v12M2 21h20M8 7h3M8 11h3M8 15h3"/>',
  city: '<path d="M2 21h20M4 21V9h6v12M10 21V4h7v17M17 21v-9h4v9M6 12h2M6 16h2M13 8h2M13 12h2M13 16h2"/>',
  bank: '<path d="M3 9 12 4l9 5M4 9h16M6 9v9M10 9v9M14 9v9M18 9v9M3 21h18M3 18h18"/>',
  warning: '<path d="M12 3 2 20h20zM12 10v4M12 17v.5"/>',
  book: '<path d="M4 4h6a3 3 0 0 1 2 1 3 3 0 0 1 2-1h6v15h-6a2 2 0 0 0-2 1 2 2 0 0 0-2-1H4zM12 5v15"/>',
  headphones: '<path d="M4 15v-3a8 8 0 0 1 16 0v3M4 15h3v6H5a1 1 0 0 1-1-1zM20 15h-3v6h2a1 1 0 0 0 1-1z"/>',
  video: '<rect x="2" y="5" width="15" height="14" rx="1.5"/><path d="m17 10 5-3v10l-5-3"/>',
  calc: '<rect x="5" y="2" width="14" height="20" rx="1.5"/><path d="M8 6h8M8 11h.5M12 11h.5M16 11h.5M8 15h.5M12 15h.5M16 15v3M8 18.5h.5M12 18.5h.5"/>',
  snow: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 2 3-2M9 20l3-2 3 2"/>',
  receipt: '<path d="M6 2h12v20l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6M9 15h4"/>',
  note: '<path d="M5 3h10l4 4v14H5zM14 3v5h5M8 12h8M8 16h6"/>',
  box: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9"/>',
  computer: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  thermo: '<path d="M10 4a2 2 0 0 1 4 0v10.5a4 4 0 1 1-4 0zM12 9v8"/>',
  map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/>',
  news: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12h7M7 15h4"/>',
  car: '<path d="M5 16H3v-4l2-5h14l2 5v4h-2M5 12h14"/><circle cx="7.5" cy="16.5" r="2"/><circle cx="16.5" cy="16.5" r="2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="1.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  crane: '<path d="M4 21V5h2v16M2 21h8M6 5l14 3M6 5l4 3M20 8v4M18 12h4v3h-4z"/>',
  pin: '<path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  gift: '<rect x="3" y="8" width="18" height="5"/><path d="M5 13v8h14v-8M12 8v13M12 8C9 8 7 4 9.5 3.5S12 8 12 8zM12 8c3 0 5-4 2.5-4.5S12 8 12 8z"/>',
  medal: '<circle cx="12" cy="15" r="6"/><path d="M8.5 10 5 3h5l2 4M15.5 10 19 3h-5l-1.5 3"/>',
  bag: '<path d="M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2"/>',
  oil: '<path d="M6 4h12v16H6zM6 9h12M6 15h12"/>',
  mountain: '<path d="M2 20 9 7l4 7 2-3 7 9z"/>',
  tree: '<path d="M12 22v-6M12 2 6 10h3l-4 6h14l-4-6h3z"/>',
  cloud: '<path d="M7 18a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 8.5 4.8 4.8 0 0 1 17.5 18z"/>',
  storm: '<path d="M7 15a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 5.5 4.8 4.8 0 0 1 17.5 15M12 13l-2 4h4l-2 4"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  flag: '<path d="M5 22V3M5 4h12l-2 4 2 4H5"/>',
  layers: '<path d="M12 3 2 8l10 5 10-5zM2 13l10 5 10-5M2 17.5l10 5 10-5"/>',
  gauge: '<path d="M4 18a9 9 0 1 1 16 0M12 13l4-5"/><circle cx="12" cy="14" r="1.2"/>',
  meter: '<rect x="5" y="2" width="14" height="20" rx="2"/><rect x="8" y="5" width="8" height="4" rx=".5"/><circle cx="12" cy="15" r="3"/><path d="M12 15l1.5-1.5"/>',
  speaker: '<path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2 21c0-4 3-6.5 7-6.5s7 2.5 7 6.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c2.4.7 4 2.8 4 6.2"/>',
  person: '<circle cx="12" cy="7" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
  handshake: '<path d="M2 11l4-4 4 2 3-2 5 1 4 3M6 7l-4 6 6 6 2-1M18 8l4 5-6 6-6-6 3-3"/>',
  heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>',
  fire2: '<path d="M8 21h8M12 3c3 3 5 5.5 5 9a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3 0-5 1-7.5z"/>',
  tv: '<rect x="3" y="5" width="18" height="12" rx="1.5"/><path d="M8 21h8M10 17l-1 4M14 17l1 4"/>',
  fridge: '<rect x="6" y="2" width="12" height="20" rx="1.5"/><path d="M6 10h12M9 5v2M9 13v3"/>',
  washer: '<rect x="4" y="2" width="16" height="20" rx="1.5"/><circle cx="12" cy="13.5" r="4.5"/><path d="M7 5h2"/>',
  pot: '<path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM2 10h20M9 6c0-1 1-1 1-2M14 6c0-1 1-1 1-2"/>',
  dam: '<path d="M3 4v16h18M3 8l5 12M8 4l3 16M13 12h8M15 16h6"/>',
  ac: '<rect x="2" y="5" width="20" height="9" rx="1.5"/><path d="M6 11h12M8 17c0 1-1 1-1 2M12 17c0 1-1 1-1 2M16 17c0 1-1 1-1 2"/>',
  cable: '<path d="M3 21c4 0 4-6 9-6s5 6 9 6M12 15V9M9 3v4h6V3M8 7h8v2H8z"/>',
  pole: '<path d="M12 2v20M5 6h14M7 6l-2 4M17 6l2 4M9 22h6"/>',
  chip: '<rect x="6" y="6" width="12" height="12" rx="1"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  speed: '<path d="M5 5l7 7-7 7M12 5l7 7-7 7"/>',
  solar: '<path d="M4 4h16l-1.5 11h-13zM4.7 9.5h14.6M9.3 4l-.8 11M14.7 4l.8 11M12 15v5M8 20h8"/>',
  fan: '<circle cx="12" cy="12" r="1.6"/><path d="M12 10.4c-1-3.4.2-6.4 2.6-6.4 2 0 2.2 3-1.2 6.9M13.6 12c3.4-1 6.4.2 6.4 2.6 0 2-3 2.2-6.9-1.2M12 13.6c1 3.4-.2 6.4-2.6 6.4-2 0-2.2-3 1.2-6.9M10.4 12c-3.4 1-6.4-.2-6.4-2.6 0-2 3-2.2 6.9 1.2"/>',
  server: '<rect x="4" y="3" width="16" height="5" rx="1"/><rect x="4" y="10" width="16" height="5" rx="1"/><rect x="4" y="17" width="16" height="4" rx="1"/><path d="M7 5.5h.5M7 12.5h.5M10 5.5h7M10 12.5h7"/>',
  fuse: '<rect x="3" y="8" width="18" height="8" rx="1"/><path d="M6 8v8M18 8v8M6 12c2-3 4 3 6 0s4 3 6 0"/>',
  switch: '<circle cx="5" cy="15" r="1.6"/><circle cx="19" cy="15" r="1.6"/><path d="M2 15h1.4M20.6 15H22M6.4 14 17 8"/>',
};
export const ICON_PATHS = P;

export const MAP = {
  '⚡': 'bolt', '💡': 'bulb', '🔦': 'bulb', '🕯️': 'bulb', '🔅': 'bulb', '🔥': 'flame', '🔋': 'battery', '🪫': 'battery', '➡️': 'arrow', '➡': 'arrow', '✅': 'check', '✓': 'check', '✔️': 'check',
  '☀️': 'sun', '🌞': 'sun', '🌅': 'sun', '🔌': 'plug', '🪙': 'coin', '💵': 'coin', '💰': 'coin', '🗼': 'tower', '🏭': 'factory', '⏭️': 'skip',
  '🏠': 'house', '🏡': 'house', '🏘️': 'house', '🌊': 'wave', '💧': 'water', '🚰': 'water', '🔁': 'repeat', '🔄': 'repeat', '♻️': 'repeat', '🔒': 'lock', '🔓': 'unlock',
  '🌬️': 'wind', '💨': 'wind', '🌀': 'turbine', '📱': 'phone', '📲': 'phone', '🏆': 'trophy', '🏅': 'medal', '🥇': 'medal', '🧠': 'review', '⭐': 'star', '🌟': 'star', '✨': 'star',
  '⚛️': 'atom', '🎯': 'target', '🔎': 'search', '🔍': 'search', '🕵️': 'search', '🧩': 'puzzle', '🧪': 'flask', '⚗️': 'flask', '🔬': 'flask', '🧲': 'magnet',
  '📈': 'chart', '📉': 'chartdown', '📊': 'bars', '🛠️': 'tools', '🔧': 'wrench', '🔨': 'wrench', '🧰': 'tools', '🏢': 'building', '🏬': 'building', '🏥': 'building', '🏛️': 'bank', '🏦': 'bank',
  '🏙️': 'city', '🌆': 'city', '⚠️': 'warning', '🚧': 'warning', '📚': 'book', '📖': 'book', '📘': 'book', '🎧': 'headphones', '🎬': 'video', '📺': 'tv', '🧮': 'calc', '🔢': 'calc',
  '❄️': 'snow', '🧊': 'snow', '🥶': 'snow', '🧾': 'receipt', '📋': 'note', '📝': 'note', '📜': 'note', '📦': 'box', '🎁': 'gift', '🖥️': 'computer', '💻': 'computer', '🛡️': 'shield', '⛑️': 'shield', '🦺': 'shield',
  '❌': 'x', '✕': 'x', '✗': 'x', '✖': 'x', '🚫': 'x', '🌡️': 'thermo', '♨️': 'thermo', '🗺️': 'map', '📰': 'news', '🚗': 'car', '🚙': 'car', '🛻': 'car',
  '📅': 'calendar', '🗓️': 'calendar', '⏰': 'clock', '⏱️': 'clock', '⏳': 'clock', '⏲️': 'clock', '🕰️': 'clock', '🏗️': 'crane', '📍': 'pin', '📌': 'pin', '☰': 'menu', '➕': 'plus',
  '🛢️': 'oil', '⛽': 'oil', '🏔️': 'mountain', '⛰️': 'mountain', '🌳': 'tree', '🌿': 'tree', '🌱': 'tree', '☁️': 'cloud', '🌩️': 'storm', '🌧️': 'storm', '🌙': 'moon', '🌑': 'moon',
  '⏸️': 'pause', '🏁': 'flag', '🎚️': 'gauge', '📟': 'meter', '🔊': 'speaker', '🤝': 'handshake', '❤️': 'heart', '🧱': 'layers', '💥': 'warning', '🧯': 'shield',
  '🍳': 'pot', '🥘': 'pot', '🫖': 'pot', '🤖': 'chip', '🎮': 'puzzle', '🕹️': 'puzzle', '🎲': 'puzzle', '👷': 'person', '🧑‍💼': 'person', '🧑‍🔬': 'person', '🧍': 'person', '💼': 'bag', '🛒': 'bag',
  '🪵': 'fire2', '🪨': 'layers', '🛁': 'water', '🚿': 'water', '⚖️': 'gauge', '🌍': 'map', 'ℹ️': 'info', 'ℹ': 'info', '❓': 'info', '💬': 'info', '💭': 'info', '🤔': 'info', '🛣️': 'pole', '🌻': 'sun', '🔆': 'sun', '🪟': 'house', '🚪': 'house', '🛋️': 'house', '🛏️': 'house', '🧺': 'washer', '🌾': 'tree', '🐟': 'water', '🌋': 'mountain', '🏞️': 'mountain', '🏜️': 'sun', '🚚': 'car', '🚜': 'car', '✈️': 'car', '🚀': 'arrow', '📞': 'phone', '📤': 'arrow', '📨': 'note', '📎': 'note', '🔖': 'note', '🏷️': 'note', '✏️': 'note', '📐': 'calc', '📏': 'calc', '🔩': 'wrench', '🎈': 'star', '🍳': 'pot', '📡': 'tower', '🛰️': 'tower', '📶': 'bars', '⏻': 'bolt', '⎓': 'bolt',
};

const EMOJI_RE = /(?:[\u{1F1E6}-\u{1F1FF}]{2}|(?:[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2B06}\u{2139}\u{2194}-\u{21AA}\u{231A}-\u{23FF}\u{2934}\u{2935}\u{2B05}\u{2B07}\u{2B1B}\u{2B1C}\u{3030}\u{303D}\u{1F004}](?:\u{FE0F}|[\u{1F3FB}-\u{1F3FF}])?(?:\u{200D}[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}](?:\u{FE0F})?)*))/gu;
const KEEP = new Set(['✓', '⎓', '☰', '✕', '⏻', '⚠', '★', '☆', '↗', '↘', '↔', '→', '←', '↑', '↓', '↩']); // plain symbols that real instruments and labels use

export function icon(name, cls = '') {
  const p = P[name] || P[MAP[name]];
  if (!p) return null;
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor');
  s.setAttribute('stroke-width', '1.8'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
  s.setAttribute('class', 'ic' + (cls ? ' ' + cls : '')); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = p;
  return s;
}
export const iconHTML = (name, cls = '') => { const p = P[name] || P[MAP[name]]; return p ? `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>` : ''; };
export const hasEmoji = s => { EMOJI_RE.lastIndex = 0; return EMOJI_RE.test(s); };
// Remove emoji from text; tidy the spaces they leave behind.
const M = '\u0000';
function strip(s) {
  s = s.replace(EMOJI_RE, m => KEEP.has(m.replace(/\uFE0F/g, '')) ? m : M).replace(/\uFE0F/g, '');
  if (!s.includes(M)) return s;
  return s.replace(/^(?:\u0000[ \t]*)+/, '').replace(/(?:[ \t]*\u0000)+$/, '').replace(/[ \t]*\u0000[ \t]*/g, ' ')
    .replace(/ ([,.!?:;)])/g, '$1').replace(/\( /g, '(').replace(/\(\)/g, '');
}
// Remove emoji from text; tidy only the spaces they leave behind.
export function noEmoji(s) {
  s = String(s);
  return hasEmoji(s) ? strip(s) : s;
}
// A string that is only emoji (an icon): return the matching icon name, or '' to drop it.
export function emojiOnly(s) {
  s = String(s).trim();
  if (!s || !hasEmoji(s)) return null;
  if (s.replace(EMOJI_RE, '').replace(/[\s️]/g, '') !== '') return null;
  const first = s.match(EMOJI_RE)[0], bare = first.replace(/\uFE0F/g, '');
  return MAP[first] || MAP[bare] || MAP[bare + '\uFE0F'] || '';
}
// For HTML strings: emoji-only → icon svg; mixed → emoji removed.
export function cleanHTML(html) {
  const s = String(html);
  if (!hasEmoji(s)) return s;
  const only = emojiOnly(s);
  if (only !== null) return only ? iconHTML(only) : '';
  return strip(s).replace(/(<(?:b|strong|i|em|span|div|p|li|h\d)[^>]*>) +/g, '$1').replace(/^ +/, '');
}
