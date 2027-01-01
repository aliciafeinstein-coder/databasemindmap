const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll ? document.querySelectorAll(sel) : []);


const FONT_CAT_LABELS = {
  all: 'All',
  modern: 'Modern',
  classic: 'Classic',
  elegant: 'Elegant',
  handwritten: 'Handwritten',
  script: 'Script',
  bold: 'Bold',
  playful: 'Playful',
  retro: 'Retro',
  mono: 'Tech & Mono'
};
const _f = (id, label, cat, fallback, opts = {}) => ({
  id,
  label,
  cat,
  cats: opts.cats ? [cat, ...opts.cats] : [cat],
  tags: opts.tags || '',
  stack: opts.stack || `'${label}', ${fallback}`,
  ...(opts.w ? { w: opts.w } : {}),
  ...(opts.wide ? { wide: true } : {}),
  ...(opts.mono ? { mono: true } : {}),
  ...(opts.system ? { system: true } : {})
});
const _SANS = 'sans-serif';
const _SERIF = 'Georgia, serif';
const _CURSIVE = 'cursive';
const _MONO = 'ui-monospace, monospace';

const FONT_CATALOG = [
  // Core studio favorites (preloaded in <head> for instant render)
  _f('serif', 'Fraunces', 'classic', _SERIF, { cats: ['elegant'], tags: 'serif editorial soft warm' }),
  _f('sans', 'Plus Jakarta Sans', 'modern', '-apple-system, BlinkMacSystemFont, sans-serif', { tags: 'sans clean minimal geometric ui' }),
  _f('playfair', 'Playfair Display', 'elegant', _SERIF, { cats: ['classic'], tags: 'serif editorial luxury magazine fashion' }),
  _f('inter', 'Inter', 'modern', '-apple-system, BlinkMacSystemFont, sans-serif', { tags: 'sans minimal clean ui neutral' }),
  _f('cormorant', 'Cormorant Garamond', 'elegant', _SERIF, { cats: ['classic'], tags: 'serif luxury fine fashion editorial' }),
  _f('space-grotesk', 'Space Grotesk', 'modern', _SANS, { cats: ['mono'], tags: 'sans geometric tech quirky modern' }),
  _f('caveat', 'Caveat', 'handwritten', _CURSIVE, { tags: 'handwriting note journal casual brush' }),
  _f('bebas', 'Bebas Neue', 'bold', 'Impact, sans-serif', { tags: 'display poster tall condensed caps headline' }),
  _f('dancing', 'Dancing Script', 'script', _CURSIVE, { cats: ['elegant'], tags: 'cursive calligraphy flowing wedding' }),
  _f('mono', 'IBM Plex Mono', 'mono', _MONO, { tags: 'monospace code technical typewriter', mono: true }),
  _f('book', 'Source Serif 4', 'classic', _SERIF, { tags: 'serif book editorial reading' }),
  _f('dm-sans', 'DM Sans', 'modern', '-apple-system, sans-serif', { tags: 'sans clean geometric minimal' }),
  _f('outfit', 'Outfit', 'modern', _SANS, { tags: 'sans geometric clean contemporary' }),
  _f('syne', 'Syne', 'modern', _SANS, { cats: ['bold'], tags: 'sans wide avant-garde art studio', wide: true }),
  _f('lora', 'Lora', 'classic', _SERIF, { cats: ['elegant'], tags: 'serif book warm literary' }),
  _f('merriweather', 'Merriweather', 'classic', _SERIF, { tags: 'serif book readable sturdy' }),
  _f('eb-garamond', 'EB Garamond', 'classic', _SERIF, { cats: ['elegant'], tags: 'serif timeless literary book' }),
  _f('libre-baskerville', 'Libre Baskerville', 'classic', _SERIF, { tags: 'serif literary book editorial' }),
  _f('instrument-serif', 'Instrument Serif', 'elegant', _SERIF, { cats: ['classic'], tags: 'serif editorial tall refined fashion' }),
  _f('manrope', 'Manrope', 'modern', _SANS, { tags: 'sans clean minimal geometric' }),
  _f('archivo', 'Archivo', 'modern', _SANS, { cats: ['bold'], tags: 'sans grotesque neo-grotesque' }),
  _f('figtree', 'Figtree', 'modern', _SANS, { tags: 'sans friendly clean geometric' }),
  _f('bodoni', 'Bodoni Moda', 'elegant', _SERIF, { tags: 'serif vogue fashion luxury high-contrast' }),
  _f('cinzel', 'Cinzel', 'elegant', _SERIF, { cats: ['bold'], tags: 'serif roman luxury classic engraved', wide: true }),
  _f('abril', 'Abril Fatface', 'bold', _SERIF, { cats: ['retro', 'elegant'], tags: 'serif fat display poster editorial' }),
  _f('unbounded', 'Unbounded', 'bold', _SANS, { cats: ['modern'], tags: 'wide futuristic display headline', wide: true }),
  _f('righteous', 'Righteous', 'retro', _SANS, { cats: ['bold'], tags: 'display deco 70s groovy rounded' }),
  _f('kalam', 'Kalam', 'handwritten', _CURSIVE, { tags: 'handwriting note sketch pen' }),
  _f('patrick', 'Patrick Hand', 'handwritten', _CURSIVE, { tags: 'handwriting neat print notebook' }),
  _f('jetbrains', 'JetBrains Mono', 'mono', _MONO, { tags: 'monospace code developer clean', mono: true }),
  _f('space-mono', 'Space Mono', 'mono', _MONO, { cats: ['retro'], tags: 'monospace retro tech editorial', mono: true }),
  _f('fira-code', 'Fira Code', 'mono', _MONO, { tags: 'monospace code clean', mono: true }),

  // Modern & Minimal Sans (72)
  _f('poppins', 'Poppins', 'modern', _SANS, { w: '400;600;700', tags: 'sans geometric friendly clean' }),
  _f('montserrat', 'Montserrat', 'modern', _SANS, { w: '400;600;700', tags: 'sans geometric urban bold' }),
  _f('raleway', 'Raleway', 'modern', _SANS, { cats: ['elegant'], w: '400;600;700', tags: 'sans thin sleek fashion' }),
  _f('lato', 'Lato', 'modern', _SANS, { w: '400;700', tags: 'sans clean warm corporate' }),
  _f('open-sans', 'Open Sans', 'modern', _SANS, { w: '400;600;700', tags: 'sans clean humanist readable' }),
  _f('roboto', 'Roboto', 'modern', _SANS, { w: '400;500;700', tags: 'sans clean neutral ui' }),
  _f('work-sans', 'Work Sans', 'modern', _SANS, { w: '400;600;700', tags: 'sans clean editorial grotesque' }),
  _f('rubik', 'Rubik', 'modern', _SANS, { cats: ['playful'], w: '400;600;700', tags: 'sans rounded geometric friendly' }),
  _f('mulish', 'Mulish', 'modern', _SANS, { w: '400;600;700', tags: 'sans minimal clean airy' }),
  _f('karla', 'Karla', 'modern', _SANS, { w: '400;600;700', tags: 'sans grotesque clean quirky' }),
  _f('jost', 'Jost', 'modern', _SANS, { cats: ['retro'], w: '400;600;700', tags: 'sans futura geometric bauhaus' }),
  _f('urbanist', 'Urbanist', 'modern', _SANS, { w: '400;600;700', tags: 'sans geometric minimal sleek' }),
  _f('sora', 'Sora', 'modern', _SANS, { cats: ['mono'], w: '400;600;700', tags: 'sans geometric tech startup' }),
  _f('lexend', 'Lexend', 'modern', _SANS, { w: '400;600;700', tags: 'sans readable clean open' }),
  _f('albert-sans', 'Albert Sans', 'modern', _SANS, { w: '400;600;700', tags: 'sans geometric clean minimal' }),
  _f('bricolage', 'Bricolage Grotesque', 'modern', _SANS, { cats: ['playful'], w: '400;600;700', tags: 'sans expressive editorial quirky' }),
  _f('onest', 'Onest', 'modern', _SANS, { w: '400;600;700', tags: 'sans clean modern minimal' }),
  _f('instrument-sans', 'Instrument Sans', 'modern', _SANS, { w: '400;600;700', tags: 'sans sharp editorial minimal' }),
  _f('atkinson', 'Atkinson Hyperlegible', 'modern', _SANS, { w: '400;700', tags: 'sans legible accessible clean' }),
  _f('barlow', 'Barlow', 'modern', _SANS, { w: '400;600;700', tags: 'sans clean slightly condensed' }),
  _f('cabin', 'Cabin', 'modern', _SANS, { w: '400;600;700', tags: 'sans humanist warm clean' }),
  _f('fira-sans', 'Fira Sans', 'modern', _SANS, { w: '400;600;700', tags: 'sans humanist crisp tech' }),
  _f('ibm-plex-sans', 'IBM Plex Sans', 'modern', _SANS, { w: '400;600;700', tags: 'sans corporate crisp swiss' }),
  _f('public-sans', 'Public Sans', 'modern', _SANS, { w: '400;600;700', tags: 'sans neutral clean editorial' }),
  _f('red-hat-display', 'Red Hat Display', 'modern', _SANS, { w: '400;600;700', tags: 'sans geometric clean headline' }),
  _f('red-hat-text', 'Red Hat Text', 'modern', _SANS, { w: '400;600;700', tags: 'sans clean body readable' }),
  _f('josefin-sans', 'Josefin Sans', 'modern', _SANS, { cats: ['elegant', 'retro'], w: '400;600;700', tags: 'sans geometric deco vintage sleek' }),
  _f('exo-2', 'Exo 2', 'modern', _SANS, { cats: ['mono'], w: '400;600;700', tags: 'sans tech futuristic sleek' }),
  _f('titillium', 'Titillium Web', 'modern', _SANS, { w: '400;600;700', tags: 'sans tech sharp contemporary' }),
  _f('barlow-condensed', 'Barlow Condensed', 'modern', _SANS, { cats: ['bold'], w: '400;600;700', tags: 'sans condensed narrow headline' }),
  _f('archivo-narrow', 'Archivo Narrow', 'modern', _SANS, { cats: ['bold'], w: '400;600;700', tags: 'sans condensed narrow editorial' }),
  _f('overpass', 'Overpass', 'modern', _SANS, { w: '400;600;700', tags: 'sans highway signage clean' }),
  _f('chivo', 'Chivo', 'modern', _SANS, { w: '400;600;700', tags: 'sans grotesque strong editorial' }),
  _f('epilogue', 'Epilogue', 'modern', _SANS, { w: '400;600;700', tags: 'sans minimal clean contemporary' }),
  _f('schibsted', 'Schibsted Grotesk', 'modern', _SANS, { w: '400;600;700', tags: 'sans swiss clean editorial' }),
  _f('wix-madefor', 'Wix Madefor Display', 'modern', _SANS, { w: '400;600;700', tags: 'sans crisp geometric brand' }),
  _f('be-vietnam-pro', 'Be Vietnam Pro', 'modern', _SANS, { w: '400;600;700', tags: 'sans neo-grotesque clean' }),
  _f('commissioner', 'Commissioner', 'modern', _SANS, { w: '400;600;700', tags: 'sans humanist sleek clean' }),
  _f('hanken-grotesk', 'Hanken Grotesk', 'modern', _SANS, { w: '400;600;700', tags: 'sans grotesque minimal studio' }),
  _f('kumbh-sans', 'Kumbh Sans', 'modern', _SANS, { w: '400;600;700', tags: 'sans geometric clean minimal' }),
  _f('league-spartan', 'League Spartan', 'modern', _SANS, { cats: ['bold'], w: '400;600;700', tags: 'sans geometric strong bold' }),
  _f('libre-franklin', 'Libre Franklin', 'modern', _SANS, { w: '400;600;700', tags: 'sans gothic news clean' }),
  _f('noto-sans', 'Noto Sans', 'modern', _SANS, { w: '400;600;700', tags: 'sans universal neutral clean' }),
  _f('nunito-sans', 'Nunito Sans', 'modern', _SANS, { w: '400;600;700', tags: 'sans clean friendly balanced' }),
  _f('oxygen', 'Oxygen', 'modern', _SANS, { w: '400;700', tags: 'sans clean minimal tech' }),
  _f('pt-sans', 'PT Sans', 'modern', _SANS, { w: '400;700', tags: 'sans humanist crisp classic' }),
  _f('questrial', 'Questrial', 'modern', _SANS, { tags: 'sans geometric airy minimal' }),
  _f('readex-pro', 'Readex Pro', 'modern', _SANS, { w: '400;600;700', tags: 'sans clean legible geometric' }),
  _f('roboto-condensed', 'Roboto Condensed', 'modern', _SANS, { cats: ['bold'], w: '400;700', tags: 'sans condensed compact' }),
  _f('signika', 'Signika', 'modern', _SANS, { w: '400;600;700', tags: 'sans friendly signage clear' }),
  _f('source-sans-3', 'Source Sans 3', 'modern', _SANS, { w: '400;600;700', tags: 'sans humanist clean adobe' }),
  _f('ubuntu', 'Ubuntu', 'modern', _SANS, { w: '400;500;700', tags: 'sans humanist rounded tech' }),
  _f('asap', 'Asap', 'modern', _SANS, { w: '400;600;700', tags: 'sans clean subtle rounded' }),
  _f('catamaran', 'Catamaran', 'modern', _SANS, { w: '400;600;700', tags: 'sans clean open friendly' }),
  _f('heebo', 'Heebo', 'modern', _SANS, { w: '400;600;700', tags: 'sans clean crisp neutral' }),
  _f('hind', 'Hind', 'modern', _SANS, { w: '400;600;700', tags: 'sans clean readable ui' }),
  _f('kanit', 'Kanit', 'modern', _SANS, { cats: ['bold'], w: '400;600;700', tags: 'sans futuristic bold sporty' }),
  _f('prompt', 'Prompt', 'modern', _SANS, { w: '400;600;700', tags: 'sans geometric wide clean' }),
  _f('sen', 'Sen', 'modern', _SANS, { w: '400;700', tags: 'sans geometric friendly clean' }),
  _f('golos-text', 'Golos Text', 'modern', _SANS, { w: '400;600;700', tags: 'sans crisp ui editorial' }),
  _f('gantari', 'Gantari', 'modern', _SANS, { w: '400;600;700', tags: 'sans geometric clean harmonious' }),
  _f('inclusive-sans', 'Inclusive Sans', 'modern', _SANS, { tags: 'sans accessible clean open' }),
  _f('bai-jamjuree', 'Bai Jamjuree', 'modern', _SANS, { cats: ['mono'], w: '400;600;700', tags: 'sans squared tech clean' }),
  _f('jura', 'Jura', 'modern', _SANS, { cats: ['mono'], w: '400;600;700', tags: 'sans geometric sci-fi sleek' }),
  _f('saira', 'Saira', 'modern', _SANS, { cats: ['bold'], w: '400;600;700', tags: 'sans sporty condensed tech' }),
  _f('encode-sans', 'Encode Sans', 'modern', _SANS, { w: '400;600;700', tags: 'sans crisp geometric neutral' }),
  _f('mukta', 'Mukta', 'modern', _SANS, { w: '400;600;700', tags: 'sans clean humanist' }),
  _f('assistant', 'Assistant', 'modern', _SANS, { w: '400;600;700', tags: 'sans clean minimal light' }),
  _f('didact-gothic', 'Didact Gothic', 'modern', _SANS, { tags: 'sans clean elementary geometric' }),
  _f('maven-pro', 'Maven Pro', 'modern', _SANS, { w: '400;600;700', tags: 'sans modern flowing clean' }),
  _f('abel', 'Abel', 'modern', _SANS, { tags: 'sans narrow tall minimal' }),
  _f('dosis', 'Dosis', 'modern', _SANS, { cats: ['playful'], w: '400;600;700', tags: 'sans rounded tall friendly' }),
  _f('alegreya-sans', 'Alegreya Sans', 'modern', _SANS, { w: '400;700', tags: 'sans humanist literary warm' }),

  // Classic & Book Serif (54)
  _f('newsreader', 'Newsreader', 'classic', _SERIF, { cats: ['elegant'], w: '400;600;700', tags: 'serif newspaper editorial book' }),
  _f('crimson-pro', 'Crimson Pro', 'classic', _SERIF, { cats: ['elegant'], w: '400;600;700', tags: 'serif book literary old-style' }),
  _f('spectral', 'Spectral', 'classic', _SERIF, { cats: ['elegant'], w: '400;600;700', tags: 'serif crisp editorial book' }),
  _f('bitter', 'Bitter', 'classic', _SERIF, { w: '400;600;700', tags: 'serif slab readable screen' }),
  _f('vollkorn', 'Vollkorn', 'classic', _SERIF, { w: '400;600;700', tags: 'serif book warm sturdy' }),
  _f('cardo', 'Cardo', 'classic', _SERIF, { w: '400;700', tags: 'serif scholarly academic book' }),
  _f('alegreya', 'Alegreya', 'classic', _SERIF, { w: '400;600;700', tags: 'serif literary dynamic calligraphic' }),
  _f('pt-serif', 'PT Serif', 'classic', _SERIF, { w: '400;700', tags: 'serif transitional book editorial' }),
  _f('noto-serif', 'Noto Serif', 'classic', _SERIF, { w: '400;600;700', tags: 'serif classic universal clean' }),
  _f('gelasio', 'Gelasio', 'classic', _SERIF, { w: '400;600;700', tags: 'serif georgia editorial book' }),
  _f('domine', 'Domine', 'classic', _SERIF, { w: '400;600;700', tags: 'serif readable magazine body' }),
  _f('arvo', 'Arvo', 'classic', _SERIF, { cats: ['bold'], w: '400;700', tags: 'serif geometric slab clean' }),
  _f('rokkitt', 'Rokkitt', 'classic', _SERIF, { w: '400;600;700', tags: 'serif slab editorial display' }),
  _f('zilla-slab', 'Zilla Slab', 'classic', _SERIF, { cats: ['modern'], w: '400;600;700', tags: 'serif slab modern crisp' }),
  _f('josefin-slab', 'Josefin Slab', 'classic', _SERIF, { cats: ['retro'], w: '400;600;700', tags: 'serif slab typewriter geometric' }),
  _f('biorhyme', 'BioRhyme', 'classic', _SERIF, { cats: ['bold'], w: '400;700', tags: 'serif wide slab expressive' }),
  _f('old-standard', 'Old Standard TT', 'classic', _SERIF, { w: '400;700', tags: 'serif vintage academic textbook' }),
  _f('castoro', 'Castoro', 'classic', _SERIF, { tags: 'serif classic book editorial' }),
  _f('faustina', 'Faustina', 'classic', _SERIF, { w: '400;600;700', tags: 'serif news editorial book' }),
  _f('literata', 'Literata', 'classic', _SERIF, { w: '400;600;700', tags: 'serif ebook reading warm' }),
  _f('brygada', 'Brygada 1918', 'classic', _SERIF, { cats: ['elegant'], w: '400;600;700', tags: 'serif vintage book revival' }),
  _f('piazzolla', 'Piazzolla', 'classic', _SERIF, { w: '400;600;700', tags: 'serif magazine crisp editorial' }),
  _f('young-serif', 'Young Serif', 'classic', _SERIF, { cats: ['retro'], tags: 'serif warm heavy editorial 70s' }),
  _f('lustria', 'Lustria', 'classic', _SERIF, { cats: ['elegant'], tags: 'serif clean classic crisp' }),
  _f('rosarivo', 'Rosarivo', 'classic', _SERIF, { tags: 'serif refined literary book' }),
  _f('frank-ruhl', 'Frank Ruhl Libre', 'classic', _SERIF, { w: '400;700', tags: 'serif classic editorial book' }),
  _f('adamina', 'Adamina', 'classic', _SERIF, { tags: 'serif classic newspaper warm' }),
  _f('aleo', 'Aleo', 'classic', _SERIF, { w: '400;700', tags: 'serif slab friendly sleek' }),
  _f('amiri', 'Amiri', 'classic', _SERIF, { w: '400;700', tags: 'serif classical literary book' }),
  _f('baskervville', 'Baskervville', 'classic', _SERIF, { cats: ['elegant'], tags: 'serif refined book heritage' }),
  _f('besley', 'Besley', 'classic', _SERIF, { cats: ['bold'], w: '400;600;700', tags: 'serif slab clarendon sturdy' }),
  _f('bree-serif', 'Bree Serif', 'classic', _SERIF, { cats: ['playful'], tags: 'serif friendly upright italic' }),
  _f('caladea', 'Caladea', 'classic', _SERIF, { w: '400;700', tags: 'serif cambria classic clean' }),
  _f('caudex', 'Caudex', 'classic', _SERIF, { w: '400;700', tags: 'serif ancient manuscript classic' }),
  _f('coustard', 'Coustard', 'classic', _SERIF, { tags: 'serif slab warm book' }),
  _f('crete-round', 'Crete Round', 'classic', _SERIF, { tags: 'serif slab warm rounded' }),
  _f('crimson-text', 'Crimson Text', 'classic', _SERIF, { w: '400;600;700', tags: 'serif book classic literary' }),
  _f('eczar', 'Eczar', 'classic', _SERIF, { cats: ['bold'], w: '400;600;700', tags: 'serif expressive vibrant editorial' }),
  _f('enriqueta', 'Enriqueta', 'classic', _SERIF, { w: '400;600;700', tags: 'serif slab editorial warm' }),
  _f('gentium-book', 'Gentium Book Plus', 'classic', _SERIF, { w: '400;700', tags: 'serif book smooth literary' }),
  _f('goudy-bookletter', 'Goudy Bookletter 1911', 'classic', _SERIF, { tags: 'serif vintage book print' }),
  _f('hepta-slab', 'Hepta Slab', 'classic', _SERIF, { w: '400;600;700', tags: 'serif slab geometric crisp' }),
  _f('ibm-plex-serif', 'IBM Plex Serif', 'classic', _SERIF, { w: '400;600;700', tags: 'serif modern editorial sharp' }),
  _f('im-fell-english', 'IM Fell English', 'classic', _SERIF, { cats: ['retro'], tags: 'serif antique historic book' }),
  _f('kreon', 'Kreon', 'classic', _SERIF, { w: '400;600;700', tags: 'serif slab magazine headline' }),
  _f('libre-caslon', 'Libre Caslon Text', 'classic', _SERIF, { w: '400;700', tags: 'serif heritage book editorial' }),
  _f('martel', 'Martel', 'classic', _SERIF, { w: '400;700', tags: 'serif sturdy book classic' }),
  _f('neuton', 'Neuton', 'classic', _SERIF, { w: '400;700', tags: 'serif clean compact book' }),
  _f('noticia-text', 'Noticia Text', 'classic', _SERIF, { w: '400;700', tags: 'serif contemporary news readable' }),
  _f('quattrocento', 'Quattrocento', 'classic', _SERIF, { cats: ['elegant'], w: '400;700', tags: 'serif classic roman graceful' }),
  _f('roboto-slab', 'Roboto Slab', 'classic', _SERIF, { cats: ['modern'], w: '400;600;700', tags: 'serif slab geometric modern' }),
  _f('sanchez', 'Sanchez', 'classic', _SERIF, { tags: 'serif slab friendly geometric' }),
  _f('slabo-27px', 'Slabo 27px', 'classic', _SERIF, { tags: 'serif clean editorial headline' }),
  _f('sorts-mill-goudy', 'Sorts Mill Goudy', 'classic', _SERIF, { cats: ['elegant'], tags: 'serif classic literary old-style' }),
  _f('tinos', 'Tinos', 'classic', _SERIF, { w: '400;700', tags: 'serif times classic crisp' }),

  // Elegant, Luxury & Fashion (36)
  _f('rufina', 'Rufina', 'elegant', _SERIF, { cats: ['classic'], w: '400;700', tags: 'serif editorial stencil fashion' }),
  _f('prata', 'Prata', 'elegant', _SERIF, { cats: ['classic'], tags: 'serif luxury didone sharp' }),
  _f('marcellus', 'Marcellus', 'elegant', _SERIF, { cats: ['classic'], tags: 'serif roman refined clean' }),
  _f('forum', 'Forum', 'elegant', _SERIF, { cats: ['classic'], tags: 'serif antique architectural luxury' }),
  _f('poiret-one', 'Poiret One', 'elegant', _SANS, { cats: ['retro'], tags: 'sans art-deco geometric thin luxury' }),
  _f('yeseva-one', 'Yeseva One', 'elegant', _SERIF, { cats: ['retro', 'bold'], tags: 'serif feminine vintage display' }),
  _f('julius-sans', 'Julius Sans One', 'elegant', _SANS, { cats: ['modern'], tags: 'sans thin refined uppercase' }),
  _f('great-vibes', 'Great Vibes', 'elegant', _CURSIVE, { cats: ['script'], tags: 'calligraphy wedding script luxury' }),
  _f('allura', 'Allura', 'elegant', _CURSIVE, { cats: ['script'], tags: 'calligraphy wedding clean script' }),
  _f('alex-brush', 'Alex Brush', 'elegant', _CURSIVE, { cats: ['script'], tags: 'calligraphy brush flowing wedding' }),
  _f('parisienne', 'Parisienne', 'elegant', _CURSIVE, { cats: ['script'], tags: 'cursive french chic romantic' }),
  _f('petit-formal', 'Petit Formal Script', 'elegant', _CURSIVE, { cats: ['script'], tags: 'calligraphy formal invitation' }),
  _f('tangerine', 'Tangerine', 'elegant', _CURSIVE, { cats: ['script'], w: '400;700', tags: 'calligraphy tall italic refined' }),
  _f('pinyon-script', 'Pinyon Script', 'elegant', _CURSIVE, { cats: ['script'], tags: 'calligraphy romantic luxury wedding' }),
  _f('antic-didone', 'Antic Didone', 'elegant', _SERIF, { tags: 'serif didone editorial fashion' }),
  _f('bellefair', 'Bellefair', 'elegant', _SERIF, { cats: ['classic'], tags: 'serif graceful humanist editorial' }),
  _f('belleza', 'Belleza', 'elegant', _SANS, { cats: ['modern'], tags: 'sans fashion beauty high-contrast' }),
  _f('bentham', 'Bentham', 'elegant', _SERIF, { cats: ['classic'], tags: 'serif antique refined editorial' }),
  _f('cantata-one', 'Cantata One', 'elegant', _SERIF, { tags: 'serif editorial high-contrast' }),
  _f('cormorant-sc', 'Cormorant SC', 'elegant', _SERIF, { w: '400;600;700', tags: 'serif small-caps luxury editorial' }),
  _f('dm-serif-display', 'DM Serif Display', 'elegant', _SERIF, { cats: ['bold', 'classic'], tags: 'serif high-contrast editorial magazine' }),
  _f('dm-serif-text', 'DM Serif Text', 'elegant', _SERIF, { cats: ['classic'], tags: 'serif crisp editorial book' }),
  _f('elsie', 'Elsie', 'elegant', _SERIF, { cats: ['playful'], tags: 'serif glamorous playful fashion' }),
  _f('gfs-didot', 'GFS Didot', 'elegant', _SERIF, { tags: 'serif french luxury high-fashion' }),
  _f('italiana', 'Italiana', 'elegant', _SERIF, { tags: 'serif ultra-thin fashion luxury' }),
  _f('italianno', 'Italianno', 'elegant', _CURSIVE, { cats: ['script'], tags: 'calligraphy italic romantic signature' }),
  _f('lavishly-yours', 'Lavishly Yours', 'elegant', _CURSIVE, { cats: ['script'], tags: 'calligraphy luxury flourish wedding' }),
  _f('libre-bodoni', 'Libre Bodoni', 'elegant', _SERIF, { cats: ['classic'], w: '400;600;700', tags: 'serif vogue luxury editorial' }),
  _f('lovers-quarrel', 'Lovers Quarrel', 'elegant', _CURSIVE, { cats: ['script'], tags: 'calligraphy ornate romantic' }),
  _f('monsieur-la-doulaise', 'Monsieur La Doulaise', 'elegant', _CURSIVE, { cats: ['script'], tags: 'calligraphy antique french ornate' }),
  _f('montecarlo', 'MonteCarlo', 'elegant', _CURSIVE, { cats: ['script'], tags: 'calligraphy chic luxury script' }),
  _f('mrs-saint-delafield', 'Mrs Saint Delafield', 'elegant', _CURSIVE, { cats: ['script'], tags: 'calligraphy vintage signature' }),
  _f('oranienbaum', 'Oranienbaum', 'elegant', _SERIF, { cats: ['classic'], tags: 'serif refined high-contrast' }),
  _f('philosopher', 'Philosopher', 'elegant', _SANS, { w: '400;700', tags: 'sans decorative refined editorial' }),
  _f('rouge-script', 'Rouge Script', 'elegant', _CURSIVE, { cats: ['script'], tags: 'calligraphy chic romantic' }),
  _f('rozha-one', 'Rozha One', 'elegant', _SERIF, { cats: ['bold'], tags: 'serif poster high-contrast bold' }),
  _f('tenor-sans', 'Tenor Sans', 'elegant', _SANS, { cats: ['modern'], tags: 'sans editorial refined minimal' }),
  _f('vidaloka', 'Vidaloka', 'elegant', _SERIF, { tags: 'serif curls fashion display' }),
  _f('windsong', 'WindSong', 'elegant', _CURSIVE, { cats: ['script'], tags: 'calligraphy airy signature script' }),

  // Handwritten & Journal (48)
  _f('shadows-into-light', 'Shadows Into Light', 'handwritten', _CURSIVE, { tags: 'handwriting neat print note' }),
  _f('indie-flower', 'Indie Flower', 'handwritten', _CURSIVE, { cats: ['playful'], tags: 'handwriting bubbly friendly journal' }),
  _f('architects-daughter', 'Architects Daughter', 'handwritten', _CURSIVE, { tags: 'handwriting neat blueprint note' }),
  _f('amatic-sc', 'Amatic SC', 'handwritten', _CURSIVE, { cats: ['playful'], w: '400;700', tags: 'handwriting tall skinny poster' }),
  _f('gloria-hallelujah', 'Gloria Hallelujah', 'handwritten', _CURSIVE, { cats: ['playful'], tags: 'handwriting fun comic note' }),
  _f('reenie-beanie', 'Reenie Beanie', 'handwritten', _CURSIVE, { tags: 'handwriting ballpoint pen sketch' }),
  _f('homemade-apple', 'Homemade Apple', 'handwritten', _CURSIVE, { cats: ['script'], tags: 'handwriting cursive personal diary' }),
  _f('covered-by-your-grace', 'Covered By Your Grace', 'handwritten', _CURSIVE, { tags: 'handwriting tall casual note' }),
  _f('nothing-you-could-do', 'Nothing You Could Do', 'handwritten', _CURSIVE, { tags: 'handwriting airy natural pen' }),
  _f('rock-salt', 'Rock Salt', 'handwritten', _CURSIVE, { cats: ['bold'], tags: 'handwriting felt marker rough' }),
  _f('handlee', 'Handlee', 'handwritten', _CURSIVE, { tags: 'handwriting neat casual print' }),
  _f('neucha', 'Neucha', 'handwritten', _CURSIVE, { tags: 'handwriting clean casual print' }),
  _f('coming-soon', 'Coming Soon', 'handwritten', _CURSIVE, { tags: 'handwriting classroom clean note' }),
  _f('gochi-hand', 'Gochi Hand', 'handwritten', _CURSIVE, { cats: ['playful'], tags: 'handwriting cute marker teenager' }),
  _f('bad-script', 'Bad Script', 'handwritten', _CURSIVE, { cats: ['script'], tags: 'handwriting relaxed cursive pen' }),
  _f('la-belle-aurore', 'La Belle Aurore', 'handwritten', _CURSIVE, { cats: ['script'], tags: 'handwriting french pen signature' }),
  _f('permanent-marker', 'Permanent Marker', 'handwritten', _CURSIVE, { cats: ['bold'], tags: 'marker sharpie bold graffiti' }),
  _f('annie-use-your-telescope', 'Annie Use Your Telescope', 'handwritten', _CURSIVE, { tags: 'handwriting tall quirky notebook' }),
  _f('beth-ellen', 'Beth Ellen', 'handwritten', _CURSIVE, { cats: ['script'], tags: 'handwriting poetic personal diary' }),
  _f('caveat-brush', 'Caveat Brush', 'handwritten', _CURSIVE, { cats: ['bold'], tags: 'handwriting thick brush marker' }),
  _f('cedarville-cursive', 'Cedarville Cursive', 'handwritten', _CURSIVE, { cats: ['script'], tags: 'handwriting delicate cursive pen' }),
  _f('chilanka', 'Chilanka', 'handwritten', _CURSIVE, { cats: ['playful'], tags: 'handwriting soft rounded neat' }),
  _f('crafty-girls', 'Crafty Girls', 'handwritten', _CURSIVE, { cats: ['playful'], tags: 'handwriting cute crafty scrapbook' }),
  _f('dawning-of-a-new-day', 'Dawning of a New Day', 'handwritten', _CURSIVE, { cats: ['script'], tags: 'handwriting delicate romantic letter' }),
  _f('dekko', 'Dekko', 'handwritten', _CURSIVE, { tags: 'handwriting neat clean comic' }),
  _f('delicious-handrawn', 'Delicious Handrawn', 'handwritten', _CURSIVE, { tags: 'handwriting marker casual fun' }),
  _f('delius', 'Delius', 'handwritten', _CURSIVE, { tags: 'handwriting clean comic legible' }),
  _f('gaegu', 'Gaegu', 'handwritten', _CURSIVE, { cats: ['playful'], w: '400;700', tags: 'handwriting cute doodle journal' }),
  _f('give-you-glory', 'Give You Glory', 'handwritten', _CURSIVE, { tags: 'handwriting airy thin sketch' }),
  _f('hi-melody', 'Hi Melody', 'handwritten', _CURSIVE, { cats: ['playful'], tags: 'handwriting cute light diary' }),
  _f('just-another-hand', 'Just Another Hand', 'handwritten', _CURSIVE, { tags: 'handwriting tall narrow brush' }),
  _f('just-me-again', 'Just Me Again Down Here', 'handwritten', _CURSIVE, { tags: 'handwriting skinny casual pen' }),
  _f('kristi', 'Kristi', 'handwritten', _CURSIVE, { cats: ['script'], tags: 'handwriting fast brush tall' }),
  _f('loved-by-the-king', 'Loved by the King', 'handwritten', _CURSIVE, { tags: 'handwriting tall thin note' }),
  _f('mansalva', 'Mansalva', 'handwritten', _CURSIVE, { tags: 'handwriting expressive marker sketch' }),
  _f('nanum-brush', 'Nanum Brush Script', 'handwritten', _CURSIVE, { cats: ['script'], tags: 'handwriting ink brush calligraphic' }),
  _f('nanum-pen', 'Nanum Pen Script', 'handwritten', _CURSIVE, { tags: 'handwriting soft felt pen note' }),
  _f('over-the-rainbow', 'Over the Rainbow', 'handwritten', _CURSIVE, { cats: ['script'], tags: 'handwriting personal cursive diary' }),
  _f('pangolin', 'Pangolin', 'handwritten', _CURSIVE, { tags: 'handwriting clean tidy print' }),
  _f('schoolbell', 'Schoolbell', 'handwritten', _CURSIVE, { cats: ['playful'], tags: 'handwriting chalkboard school kid' }),
  _f('sedgwick-ave', 'Sedgwick Ave', 'handwritten', _CURSIVE, { cats: ['bold'], tags: 'handwriting street marker graffiti' }),
  _f('shadows-two', 'Shadows Into Light Two', 'handwritten', _CURSIVE, { tags: 'handwriting neat casual print' }),
  _f('short-stack', 'Short Stack', 'handwritten', _CURSIVE, { cats: ['playful'], tags: 'handwriting bouncy neat comic' }),
  _f('sriracha', 'Sriracha', 'handwritten', _CURSIVE, { cats: ['playful'], tags: 'handwriting playful thick marker' }),
  _f('sue-ellen', 'Sue Ellen Francisco', 'handwritten', _CURSIVE, { tags: 'handwriting tall slender print' }),
  _f('waiting-sunrise', 'Waiting for the Sunrise', 'handwritten', _CURSIVE, { tags: 'handwriting fine ballpoint letter' }),
  _f('walter-turncoat', 'Walter Turncoat', 'handwritten', _CURSIVE, { tags: 'handwriting marker comic caps' }),
  _f('zeyada', 'Zeyada', 'handwritten', _CURSIVE, { cats: ['script'], tags: 'handwriting quick cursive pen' }),

  // Script & Brush Lettering (36)
  _f('pacifico', 'Pacifico', 'script', _CURSIVE, { cats: ['retro', 'playful'], tags: 'brush surf retro cursive logo' }),
  _f('lobster', 'Lobster', 'script', _CURSIVE, { cats: ['retro', 'bold'], tags: 'brush vintage bold cursive' }),
  _f('sacramento', 'Sacramento', 'script', _CURSIVE, { cats: ['elegant'], tags: 'cursive monoline retro chic' }),
  _f('satisfy', 'Satisfy', 'script', _CURSIVE, { tags: 'brush signature timeless cursive' }),
  _f('cookie', 'Cookie', 'script', _CURSIVE, { cats: ['retro'], tags: 'brush 50s pinup sweet cursive' }),
  _f('yellowtail', 'Yellowtail', 'script', _CURSIVE, { cats: ['retro'], tags: 'brush flat vintage sign' }),
  _f('kaushan', 'Kaushan Script', 'script', _CURSIVE, { cats: ['bold'], tags: 'brush energetic dynamic lettering' }),
  _f('courgette', 'Courgette', 'script', _CURSIVE, { tags: 'brush clean friendly italic' }),
  _f('marck-script', 'Marck Script', 'script', _CURSIVE, { cats: ['handwritten'], tags: 'cursive smooth felt pen' }),
  _f('arizonia', 'Arizonia', 'script', _CURSIVE, { cats: ['elegant'], tags: 'brush sign flowing cursive' }),
  _f('berkshire-swash', 'Berkshire Swash', 'script', _CURSIVE, { cats: ['retro'], tags: 'brush decorative fairy vintage' }),
  _f('bilbo-swash', 'Bilbo Swash Caps', 'script', _CURSIVE, { cats: ['elegant'], tags: 'calligraphy fantasy swash' }),
  _f('calligraffitti', 'Calligraffitti', 'script', _CURSIVE, { cats: ['handwritten'], tags: 'calligraphy energetic pen' }),
  _f('charm', 'Charm', 'script', _CURSIVE, { cats: ['elegant'], w: '400;700', tags: 'calligraphy smooth graceful' }),
  _f('clicker-script', 'Clicker Script', 'script', _CURSIVE, { tags: 'cursive bouncy chic signature' }),
  _f('damion', 'Damion', 'script', _CURSIVE, { cats: ['retro'], tags: 'brush bold retro casual' }),
  _f('euphoria-script', 'Euphoria Script', 'script', _CURSIVE, { tags: 'cursive playful clean modern' }),
  _f('engagement', 'Engagement', 'script', _CURSIVE, { cats: ['elegant'], tags: 'brush condensed wedding vintage' }),
  _f('fondamento', 'Fondamento', 'script', _CURSIVE, { cats: ['retro'], tags: 'calligraphy medieval classic' }),
  _f('grand-hotel', 'Grand Hotel', 'script', _CURSIVE, { cats: ['retro'], tags: 'cursive vintage cafe signage' }),
  _f('herr-von-muellerhoff', 'Herr Von Muellerhoff', 'script', _CURSIVE, { cats: ['elegant'], tags: 'calligraphy vintage aristocratic' }),
  _f('leckerli-one', 'Leckerli One', 'script', _CURSIVE, { cats: ['playful'], tags: 'brush chunky friendly sweet' }),
  _f('lobster-two', 'Lobster Two', 'script', _CURSIVE, { cats: ['retro'], w: '400;700', tags: 'brush light vintage cursive' }),
  _f('merienda', 'Merienda', 'script', _CURSIVE, { cats: ['playful'], w: '400;700', tags: 'brush soft readable friendly' }),
  _f('mr-dafoe', 'Mr Dafoe', 'script', _CURSIVE, { cats: ['retro'], tags: 'brush bold 50s retro signature' }),
  _f('niconne', 'Niconne', 'script', _CURSIVE, { tags: 'cursive soft decorative classic' }),
  _f('norican', 'Norican', 'script', _CURSIVE, { cats: ['retro'], tags: 'brush vintage sign lettering' }),
  _f('oleo-script', 'Oleo Script', 'script', _CURSIVE, { cats: ['retro', 'bold'], w: '400;700', tags: 'brush flowy poster signage' }),
  _f('playball', 'Playball', 'script', _CURSIVE, { cats: ['retro'], tags: 'brush baseball vintage sporty' }),
  _f('qwigley', 'Qwigley', 'script', _CURSIVE, { cats: ['elegant'], tags: 'brush airy feminine signature' }),
  _f('rochester', 'Rochester', 'script', _CURSIVE, { cats: ['elegant'], tags: 'calligraphy upright chic vintage' }),
  _f('seaweed-script', 'Seaweed Script', 'script', _CURSIVE, { tags: 'brush edgy narrow display' }),
  _f('sofia', 'Sofia', 'script', _CURSIVE, { cats: ['playful'], tags: 'cursive upright sweet friendly' }),
  _f('stalemate', 'Stalemate', 'script', _CURSIVE, { cats: ['elegant'], tags: 'calligraphy tall dramatic thin' }),
  _f('style-script', 'Style Script', 'script', _CURSIVE, { cats: ['retro'], tags: 'brush clean retro advertising' }),
  _f('vibur', 'Vibur', 'script', _CURSIVE, { cats: ['handwritten'], tags: 'cursive quirky thin modern' }),
  _f('waterfall', 'Waterfall', 'script', _CURSIVE, { cats: ['elegant'], tags: 'calligraphy delicate airy' }),
  _f('yesteryear', 'Yesteryear', 'script', _CURSIVE, { cats: ['retro'], tags: 'brush vintage nostalgic sign' }),

  // Bold, Poster & Statement Display (42)
  _f('oswald', 'Oswald', 'bold', _SANS, { cats: ['modern'], w: '400;600;700', tags: 'sans condensed headline poster' }),
  _f('anton', 'Anton', 'bold', 'Impact, sans-serif', { tags: 'sans ultra-heavy poster impact' }),
  _f('alfa-slab', 'Alfa Slab One', 'bold', _SERIF, { cats: ['retro'], tags: 'slab fat heavy poster headline' }),
  _f('bungee', 'Bungee', 'bold', _SANS, { cats: ['retro'], tags: 'display urban sign heavy', wide: true }),
  _f('russo-one', 'Russo One', 'bold', _SANS, { cats: ['mono'], tags: 'sans sporty heavy block' }),
  _f('staatliches', 'Staatliches', 'bold', _SANS, { cats: ['retro'], tags: 'display bauhaus poster caps' }),
  _f('teko', 'Teko', 'bold', _SANS, { w: '400;600;700', tags: 'sans tall squared poster' }),
  _f('fjalla-one', 'Fjalla One', 'bold', _SANS, { cats: ['modern'], tags: 'sans condensed punchy headline' }),
  _f('titan-one', 'Titan One', 'bold', _SANS, { cats: ['playful'], tags: 'display chunky bubbly poster' }),
  _f('lilita-one', 'Lilita One', 'bold', _SANS, { cats: ['playful'], tags: 'display chunky playful headline' }),
  _f('paytone-one', 'Paytone One', 'bold', _SANS, { cats: ['playful'], tags: 'sans heavy casual headline' }),
  _f('black-ops-one', 'Black Ops One', 'bold', _SANS, { cats: ['mono'], tags: 'stencil military heavy game' }),
  _f('graduate', 'Graduate', 'bold', _SERIF, { cats: ['retro'], tags: 'slab varsity college athletic' }),
  _f('ultra', 'Ultra', 'bold', _SERIF, { cats: ['retro'], tags: 'slab ultra-fat poster' }),
  _f('changa-one', 'Changa One', 'bold', _SANS, { tags: 'display heavy condensed poster' }),
  _f('fugaz-one', 'Fugaz One', 'bold', _SANS, { tags: 'italic fast sporty racing' }),
  _f('racing-sans', 'Racing Sans One', 'bold', _SANS, { tags: 'italic sleek fast automotive' }),
  _f('archivo-black', 'Archivo Black', 'bold', _SANS, { cats: ['modern'], tags: 'sans ultra-bold heavy swiss' }),
  _f('big-shoulders', 'Big Shoulders Display', 'bold', _SANS, { w: '400;600;700', tags: 'sans ultra-condensed tall poster' }),
  _f('bowlby-one-sc', 'Bowlby One SC', 'bold', _SANS, { tags: 'display ultra-heavy caps rough' }),
  _f('bungee-inline', 'Bungee Inline', 'bold', _SANS, { cats: ['retro'], tags: 'display outline retro sign', wide: true }),
  _f('carter-one', 'Carter One', 'bold', _SANS, { cats: ['playful'], tags: 'display heavy friendly poster' }),
  _f('days-one', 'Days One', 'bold', _SANS, { cats: ['modern'], tags: 'sans wide heavy geometric' }),
  _f('dela-gothic-one', 'Dela Gothic One', 'bold', _SANS, { tags: 'display extreme fat brutalist', wide: true }),
  _f('francois-one', 'Francois One', 'bold', _SANS, { cats: ['modern'], tags: 'sans heavy headline clean' }),
  _f('gravitas-one', 'Gravitas One', 'bold', _SERIF, { cats: ['retro'], tags: 'serif ultra-fat didone poster' }),
  _f('hammersmith-one', 'Hammersmith One', 'bold', _SANS, { cats: ['modern'], tags: 'sans bold geometric crisp' }),
  _f('jockey-one', 'Jockey One', 'bold', _SANS, { tags: 'sans narrow poster punchy' }),
  _f('koulen', 'Koulen', 'bold', _SANS, { tags: 'display tall condensed poster' }),
  _f('lalezar', 'Lalezar', 'bold', _SANS, { tags: 'display bold playful poster' }),
  _f('league-gothic', 'League Gothic', 'bold', _SANS, { cats: ['retro'], tags: 'sans tall narrow classic poster' }),
  _f('passion-one', 'Passion One', 'bold', _SANS, { w: '400;700', tags: 'display chunky bold headline' }),
  _f('patua-one', 'Patua One', 'bold', _SERIF, { cats: ['classic'], tags: 'slab thick warm headline' }),
  _f('prosto-one', 'Prosto One', 'bold', _SANS, { cats: ['modern'], tags: 'sans wide geometric modern' }),
  _f('rammetto-one', 'Rammetto One', 'bold', _SANS, { cats: ['playful'], tags: 'display super-fat bubbly', wide: true }),
  _f('rowdies', 'Rowdies', 'bold', _SANS, { cats: ['playful'], w: '400;700', tags: 'display chunky friendly bold' }),
  _f('rubik-mono-one', 'Rubik Mono One', 'bold', _SANS, { cats: ['mono'], tags: 'display block fat caps', wide: true }),
  _f('secular-one', 'Secular One', 'bold', _SANS, { cats: ['modern'], tags: 'sans heavy crisp geometric' }),
  _f('seymour-one', 'Seymour One', 'bold', _SANS, { tags: 'display wide ultra-heavy', wide: true }),
  _f('sigmar-one', 'Sigmar One', 'bold', _SANS, { cats: ['playful'], tags: 'display thick comic poster' }),
  _f('six-caps', 'Six Caps', 'bold', _SANS, { tags: 'sans ultra-tall narrow poster' }),
  _f('squada-one', 'Squada One', 'bold', _SANS, { tags: 'display squared sporty condensed' }),
  _f('yanone-kaffeesatz', 'Yanone Kaffeesatz', 'bold', _SANS, { cats: ['modern'], w: '400;600;700', tags: 'sans tall cafe condensed' }),

  // Playful, Cute & Rounded (42)
  _f('nunito', 'Nunito', 'playful', _SANS, { cats: ['modern'], w: '400;600;700', tags: 'sans rounded soft friendly' }),
  _f('quicksand', 'Quicksand', 'playful', _SANS, { cats: ['modern'], w: '400;600;700', tags: 'sans rounded geometric airy cute' }),
  _f('comfortaa', 'Comfortaa', 'playful', _SANS, { cats: ['modern'], w: '400;600;700', tags: 'sans rounded cute bubbly geometric' }),
  _f('fredoka', 'Fredoka', 'playful', _SANS, { w: '400;600;700', tags: 'rounded friendly bubbly cute soft' }),
  _f('baloo-2', 'Baloo 2', 'playful', _SANS, { w: '400;600;700', tags: 'rounded playful chunky friendly' }),
  _f('concert-one', 'Concert One', 'playful', _SANS, { cats: ['bold'], tags: 'rounded quirky poster fun' }),
  _f('shrikhand', 'Shrikhand', 'playful', _SERIF, { cats: ['retro', 'bold'], tags: 'groovy 70s italic expressive' }),
  _f('bangers', 'Bangers', 'playful', _CURSIVE, { cats: ['bold'], tags: 'comic superhero action loud' }),
  _f('acme', 'Acme', 'playful', _SANS, { tags: 'condensed quirky cartoon fun' }),
  _f('bagel-fat-one', 'Bagel Fat One', 'playful', _SANS, { cats: ['bold'], tags: 'chubby cute bubbly squishy' }),
  _f('barrio', 'Barrio', 'playful', _SANS, { tags: 'cutout collage playful handmade' }),
  _f('boogaloo', 'Boogaloo', 'playful', _SANS, { cats: ['retro'], tags: 'fun upbeat friendly comic' }),
  _f('bubblegum-sans', 'Bubblegum Sans', 'playful', _SANS, { tags: 'cute bouncy sweet candy' }),
  _f('cherry-bomb-one', 'Cherry Bomb One', 'playful', _SANS, { cats: ['bold'], tags: 'kawaii cute bubbly chubby' }),
  _f('cherry-cream-soda', 'Cherry Cream Soda', 'playful', _SANS, { cats: ['retro'], tags: '50s diner fun bubbly' }),
  _f('chewy', 'Chewy', 'playful', _CURSIVE, { tags: 'cute bouncy cartoon cheerful' }),
  _f('coiny', 'Coiny', 'playful', _SANS, { cats: ['bold'], tags: 'chunky rounded cute playful' }),
  _f('comic-neue', 'Comic Neue', 'playful', _CURSIVE, { w: '400;700', tags: 'comic casual friendly neat' }),
  _f('dynapuff', 'DynaPuff', 'playful', _SANS, { w: '400;600;700', tags: 'puffy bubbly squishy cute' }),
  _f('emilys-candy', 'Emilys Candy', 'playful', _SERIF, { tags: 'whimsical decorative cute fairy' }),
  _f('finger-paint', 'Finger Paint', 'playful', _SANS, { cats: ['handwritten'], tags: 'paint brush messy fun art' }),
  _f('freckle-face', 'Freckle Face', 'playful', _SANS, { tags: 'quirky cartoon fun friendly' }),
  _f('galindo', 'Galindo', 'playful', _SANS, { tags: 'bouncy cute playful decorative' }),
  _f('gorditas', 'Gorditas', 'playful', _SANS, { w: '400;700', tags: 'chubby cheerful comic round' }),
  _f('grandstander', 'Grandstander', 'playful', _SANS, { w: '400;600;700', tags: 'bouncy hand-drawn comic display' }),
  _f('irish-grover', 'Irish Grover', 'playful', _CURSIVE, { tags: 'whimsical quirky fairy fun' }),
  _f('jua', 'Jua', 'playful', _SANS, { tags: 'rounded cute soft brush' }),
  _f('knewave', 'Knewave', 'playful', _CURSIVE, { cats: ['bold'], tags: 'brush wavy loud comic' }),
  _f('lemon', 'Lemon', 'playful', _SERIF, { cats: ['retro'], tags: 'groovy bouncy cheerful vintage' }),
  _f('life-savers', 'Life Savers', 'playful', _SERIF, { w: '400;700', tags: 'whimsical airy fairy cute' }),
  _f('londrina-solid', 'Londrina Solid', 'playful', _SANS, { cats: ['bold'], tags: 'street hand-painted bold fun' }),
  _f('luckiest-guy', 'Luckiest Guy', 'playful', _SANS, { cats: ['bold'], tags: 'heavy 50s comic fun loud' }),
  _f('mali', 'Mali', 'playful', _SANS, { cats: ['handwritten'], w: '400;600;700', tags: 'cute neat childlike friendly' }),
  _f('modak', 'Modak', 'playful', _SANS, { cats: ['bold'], tags: 'ultra-blobby chubby bubble' }),
  _f('mochiy-pop-one', 'Mochiy Pop One', 'playful', _SANS, { tags: 'kawaii pop cute rounded' }),
  _f('nerko-one', 'Nerko One', 'playful', _CURSIVE, { cats: ['handwritten'], tags: 'marker cute chunky friendly' }),
  _f('potta-one', 'Potta One', 'playful', _SANS, { tags: 'brush cute chunky comic' }),
  _f('ribeye', 'Ribeye', 'playful', _SERIF, { cats: ['retro'], tags: 'quirky circus decorative fun' }),
  _f('slackey', 'Slackey', 'playful', _SANS, { tags: 'groovy chunky comic fun' }),
  _f('sniglet', 'Sniglet', 'playful', _SANS, { tags: 'rounded cute soft friendly' }),
  _f('spicy-rice', 'Spicy Rice', 'playful', _SANS, { cats: ['retro'], tags: 'groovy exotic chunky fun' }),
  _f('varela-round', 'Varela Round', 'playful', _SANS, { cats: ['modern'], tags: 'sans rounded clean soft' }),
  _f('wendy-one', 'Wendy One', 'playful', _SANS, { tags: 'bouncy cute playful headline' }),

  // Retro, Vintage & Gothic (34)
  _f('limelight', 'Limelight', 'retro', _SANS, { cats: ['elegant'], tags: 'art-deco broadway 1920s gatsby' }),
  _f('monoton', 'Monoton', 'retro', _SANS, { tags: '80s neon disco stripes deco', wide: true }),
  _f('rye', 'Rye', 'retro', _SERIF, { tags: 'western woodcut saloon vintage' }),
  _f('cinzel-decorative', 'Cinzel Decorative', 'retro', _SERIF, { cats: ['elegant'], tags: 'ornate roman fantasy luxury', wide: true }),
  _f('unifraktur', 'UnifrakturMaguntia', 'retro', _SERIF, { tags: 'gothic blackletter medieval newspaper' }),
  _f('pirata-one', 'Pirata One', 'retro', _SERIF, { cats: ['bold'], tags: 'gothic blackletter pirate tattoo' }),
  _f('special-elite', 'Special Elite', 'retro', _MONO, { cats: ['mono'], tags: 'typewriter grunge vintage detective' }),
  _f('almendra', 'Almendra', 'retro', _SERIF, { w: '400;700', tags: 'medieval fantasy calligraphic' }),
  _f('almendra-display', 'Almendra Display', 'retro', _SERIF, { tags: 'fantasy gothic ornate medieval' }),
  _f('bungee-shade', 'Bungee Shade', 'retro', _SANS, { cats: ['bold'], tags: '3d shadow sign retro poster', wide: true }),
  _f('chicle', 'Chicle', 'retro', _CURSIVE, { cats: ['playful'], tags: '70s groovy psychedelic bold' }),
  _f('corben', 'Corben', 'retro', _SERIF, { w: '400;700', tags: '70s cooper-black curvy vintage' }),
  _f('creepster', 'Creepster', 'retro', _CURSIVE, { cats: ['playful'], tags: 'horror halloween spooky movie' }),
  _f('ewert', 'Ewert', 'retro', _SERIF, { tags: 'western decorative woodblock circus' }),
  _f('fascinate', 'Fascinate', 'retro', _SANS, { cats: ['elegant'], tags: 'art-deco 1920s jazz glamorous' }),
  _f('fascinate-inline', 'Fascinate Inline', 'retro', _SANS, { tags: 'art-deco inline vintage jazz' }),
  _f('faster-one', 'Faster One', 'retro', _SANS, { tags: 'speed lines racing 80s retro' }),
  _f('federant', 'Federant', 'retro', _SERIF, { tags: 'vintage decorative serif poster' }),
  _f('fontdiner-swanky', 'Fontdiner Swanky', 'retro', _CURSIVE, { cats: ['playful'], tags: '50s diner atomic retro midcentury' }),
  _f('germania-one', 'Germania One', 'retro', _SANS, { cats: ['bold'], tags: 'gothic geometric poster vintage' }),
  _f('grenze-gotisch', 'Grenze Gotisch', 'retro', _SERIF, { w: '400;600;700', tags: 'gothic dark fantasy modern-blackletter' }),
  _f('kelly-slab', 'Kelly Slab', 'retro', _SERIF, { tags: 'slab geometric vintage industrial' }),
  _f('macondo', 'Macondo', 'retro', _CURSIVE, { tags: 'fantasy storybook calligraphic' }),
  _f('medievalsharp', 'MedievalSharp', 'retro', _CURSIVE, { tags: 'medieval gothic fantasy rpg' }),
  _f('megrim', 'Megrim', 'retro', _SANS, { cats: ['modern'], tags: 'geometric thin experimental deco' }),
  _f('metal-mania', 'Metal Mania', 'retro', _SANS, { tags: 'heavy-metal rock sharp gothic' }),
  _f('metamorphous', 'Metamorphous', 'retro', _SERIF, { tags: 'fantasy medieval decorative' }),
  _f('milonga', 'Milonga', 'retro', _SERIF, { cats: ['elegant'], tags: 'tango decorative vintage curls' }),
  _f('mystery-quest', 'Mystery Quest', 'retro', _CURSIVE, { cats: ['playful'], tags: 'storybook fantasy whimsical' }),
  _f('new-rocker', 'New Rocker', 'retro', _SANS, { tags: 'rock metal gothic bold' }),
  _f('ranchers', 'Ranchers', 'retro', _SANS, { cats: ['playful'], tags: '50s western fun retro' }),
  _f('sancreek', 'Sancreek', 'retro', _SERIF, { tags: 'western saloon poster vintage' }),
  _f('smokum', 'Smokum', 'retro', _SERIF, { tags: 'western tall cowboy vintage' }),
  _f('uncial-antiqua', 'Uncial Antiqua', 'retro', _SERIF, { tags: 'celtic medieval fantasy antique' }),
  _f('vast-shadow', 'Vast Shadow', 'retro', _SERIF, { tags: 'victorian 3d shadow slab poster' }),

  // Tech, Futuristic & Monospace (40)
  _f('source-code-pro', 'Source Code Pro', 'mono', _MONO, { w: '400;600;700', tags: 'monospace code clean', mono: true }),
  _f('roboto-mono', 'Roboto Mono', 'mono', _MONO, { w: '400;600;700', tags: 'monospace code clean neutral', mono: true }),
  _f('inconsolata', 'Inconsolata', 'mono', _MONO, { w: '400;600;700', tags: 'monospace code humanist', mono: true }),
  _f('courier-prime', 'Courier Prime', 'mono', _MONO, { cats: ['retro'], w: '400;700', tags: 'monospace screenplay typewriter', mono: true }),
  _f('anonymous-pro', 'Anonymous Pro', 'mono', _MONO, { w: '400;700', tags: 'monospace code crisp', mono: true }),
  _f('share-tech-mono', 'Share Tech Mono', 'mono', _MONO, { tags: 'monospace sci-fi terminal hud', mono: true }),
  _f('overpass-mono', 'Overpass Mono', 'mono', _MONO, { w: '400;600;700', tags: 'monospace clean technical', mono: true }),
  _f('ubuntu-mono', 'Ubuntu Mono', 'mono', _MONO, { w: '400;700', tags: 'monospace friendly code', mono: true }),
  _f('pt-mono', 'PT Mono', 'mono', _MONO, { tags: 'monospace typewriter clean', mono: true }),
  _f('azeret-mono', 'Azeret Mono', 'mono', _MONO, { w: '400;600;700', tags: 'monospace geometric modern tech', mono: true }),
  _f('martian-mono', 'Martian Mono', 'mono', _MONO, { w: '400;600;700', tags: 'monospace bold brutalist tech', mono: true }),
  _f('red-hat-mono', 'Red Hat Mono', 'mono', _MONO, { w: '400;600;700', tags: 'monospace crisp modern code', mono: true }),
  _f('victor-mono', 'Victor Mono', 'mono', _MONO, { w: '400;600;700', tags: 'monospace sleek code cursive-italic', mono: true }),
  _f('cutive-mono', 'Cutive Mono', 'mono', _MONO, { cats: ['retro'], tags: 'monospace classic typewriter', mono: true }),
  _f('vt323', 'VT323', 'mono', _MONO, { cats: ['retro'], tags: 'pixel terminal crt arcade 8bit', mono: true }),
  _f('syne-mono', 'Syne Mono', 'mono', _MONO, { tags: 'monospace avant-garde quirky art', mono: true }),
  _f('press-start', 'Press Start 2P', 'mono', _MONO, { cats: ['retro', 'playful'], tags: 'pixel 8bit arcade video-game', wide: true }),
  _f('silkscreen', 'Silkscreen', 'mono', _MONO, { cats: ['retro'], tags: 'pixel 8bit crisp game ui', wide: true }),
  _f('orbitron', 'Orbitron', 'mono', _SANS, { cats: ['bold'], tags: 'sci-fi futuristic space cyberpunk', wide: true }),
  _f('audiowide', 'Audiowide', 'mono', _SANS, { cats: ['bold'], tags: 'sci-fi futuristic techno wide', wide: true }),
  _f('michroma', 'Michroma', 'mono', _SANS, { tags: 'sci-fi futuristic sleek wide', wide: true }),
  _f('syncopate', 'Syncopate', 'mono', _SANS, { cats: ['modern'], tags: 'futuristic wide minimal sci-fi', wide: true }),
  _f('gruppo', 'Gruppo', 'mono', _SANS, { cats: ['modern'], tags: 'futuristic thin geometric space' }),
  _f('aldrich', 'Aldrich', 'mono', _SANS, { tags: 'sci-fi squared tech hud' }),
  _f('chakra-petch', 'Chakra Petch', 'mono', _SANS, { cats: ['modern'], w: '400;600;700', tags: 'cyberpunk sci-fi squared tech' }),
  _f('dotgothic16', 'DotGothic16', 'mono', _MONO, { cats: ['retro'], tags: 'pixel dot-matrix led retro', mono: true }),
  _f('electrolize', 'Electrolize', 'mono', _SANS, { tags: 'tech squared digital sci-fi' }),
  _f('geo', 'Geo', 'mono', _SANS, { tags: 'tech geometric futuristic' }),
  _f('goldman', 'Goldman', 'mono', _SANS, { cats: ['bold'], w: '400;700', tags: 'bold futuristic industrial tech' }),
  _f('iceland', 'Iceland', 'mono', _SANS, { tags: 'sci-fi squared sleek angular' }),
  _f('kode-mono', 'Kode Mono', 'mono', _MONO, { w: '400;600;700', tags: 'monospace futuristic code', mono: true }),
  _f('major-mono-display', 'Major Mono Display', 'mono', _MONO, { tags: 'geometric experimental sci-fi', mono: true }),
  _f('nova-mono', 'Nova Mono', 'mono', _MONO, { tags: 'monospace sci-fi crisp', mono: true }),
  _f('nova-square', 'Nova Square', 'mono', _SANS, { tags: 'squared tech futuristic' }),
  _f('oxanium', 'Oxanium', 'mono', _SANS, { w: '400;600;700', tags: 'gaming esports sci-fi squared' }),
  _f('pixelify-sans', 'Pixelify Sans', 'mono', _SANS, { cats: ['playful', 'retro'], w: '400;600;700', tags: 'pixel 8bit game retro' }),
  _f('quantico', 'Quantico', 'mono', _SANS, { w: '400;700', tags: 'military hud squared sci-fi' }),
  _f('rajdhani', 'Rajdhani', 'mono', _SANS, { cats: ['modern'], w: '400;600;700', tags: 'tech squared sleek modern' }),
  _f('saira-stencil-one', 'Saira Stencil One', 'mono', _SANS, { cats: ['bold'], tags: 'stencil industrial futuristic' }),
  _f('share-tech', 'Share Tech', 'mono', _SANS, { tags: 'tech industrial crisp digital' }),
  _f('sono', 'Sono', 'mono', _MONO, { cats: ['playful'], w: '400;600;700', tags: 'monospace soft rounded friendly', mono: true }),
  _f('spline-sans-mono', 'Spline Sans Mono', 'mono', _MONO, { w: '400;600;700', tags: 'monospace sleek studio modern', mono: true }),
  _f('tektur', 'Tektur', 'mono', _SANS, { cats: ['bold'], w: '400;600;700', tags: 'cyberpunk esports geometric tech' }),
  _f('tourney', 'Tourney', 'mono', _SANS, { cats: ['bold'], w: '400;600;700', tags: 'sporty tech futuristic outline' }),
  _f('xanh-mono', 'Xanh Mono', 'mono', _MONO, { cats: ['elegant'], tags: 'monospace editorial serif-mono', mono: true }),
  _f('zen-dots', 'Zen Dots', 'mono', _SANS, { tags: 'wide futuristic space sci-fi', wide: true }),
  // Standard Classic & System Typefaces (instant render, no external request needed)
  _f('arial', 'Arial', 'modern', 'Helvetica, sans-serif', { system: true, stack: "Arial, 'Helvetica Neue', Helvetica, sans-serif", tags: 'sans clean system classic standard' }),
  _f('baskerville', 'Baskerville', 'classic', _SERIF, { cats: ['elegant'], system: true, stack: "Baskerville, 'Libre Baskerville', Georgia, serif", tags: 'serif transitional editorial book classic' }),
  _f('georgia', 'Georgia', 'classic', 'serif', { system: true, stack: "Georgia, 'Times New Roman', serif", tags: 'serif classic editorial reading system' }),
  _f('helvetica', 'Helvetica', 'modern', 'Arial, sans-serif', { system: true, stack: "'Helvetica Neue', Helvetica, Arial, sans-serif", tags: 'sans swiss minimal neo-grotesk system' }),
  _f('times-new-roman', 'Times New Roman', 'classic', 'Times, serif', { system: true, stack: "'Times New Roman', Times, serif", tags: 'serif newspaper classic formal system' }),
  _f('palatino', 'Palatino', 'elegant', 'Georgia, serif', { cats: ['classic'], system: true, stack: "Palatino, 'Palatino Linotype', 'Book Antiqua', Georgia, serif", tags: 'serif book calligraphic classic system' }),
  _f('garamond', 'Garamond', 'elegant', 'Georgia, serif', { cats: ['classic'], system: true, stack: "Garamond, 'EB Garamond', Georgia, serif", tags: 'serif book literary old-style classic' }),
  _f('verdana', 'Verdana', 'modern', 'sans-serif', { system: true, stack: 'Verdana, Geneva, sans-serif', tags: 'sans screen readable wide system' }),
  _f('trebuchet-ms', 'Trebuchet MS', 'modern', 'sans-serif', { system: true, stack: "'Trebuchet MS', Helvetica, sans-serif", tags: 'sans humanist friendly system' }),
  _f('courier-new', 'Courier New', 'mono', 'monospace', { system: true, stack: "'Courier New', Courier, monospace", tags: 'monospace typewriter code system', mono: true })
];
const FONT_CATALOG_ALPHA = [...FONT_CATALOG].sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: 'base' }));
const FONT_MAP = Object.fromEntries(FONT_CATALOG.map(f => [f.id, f]));
const FONT_BY_FAMILY = new Map(FONT_CATALOG.map(f => [f.label.toLowerCase(), f]));
const VALID_FONTS = FONT_CATALOG.map(f => f.id);
const PRELOADED_FONT_IDS = new Set([
  'serif', 'book', 'playfair', 'cormorant', 'lora', 'merriweather', 'eb-garamond', 'libre-baskerville', 'instrument-serif',
  'sans', 'inter', 'dm-sans', 'space-grotesk', 'outfit', 'syne', 'manrope', 'archivo', 'figtree',
  'bodoni', 'cinzel', 'abril', 'unbounded', 'bebas', 'righteous',
  'caveat', 'kalam', 'patrick', 'dancing',
  'mono', 'jetbrains', 'space-mono', 'fira-code',
  ...FONT_CATALOG.filter(f => f.system).map(f => f.id)
]);
const loadedGoogleFontIds = new Set(PRELOADED_FONT_IDS);
let pendingFontLoadQueue = [];
let pendingFontLoadTimer = null;

function buildGoogleFontParam(entry) {
  const name = encodeURIComponent(entry.label).replace(/%20/g, '+');
  return entry.w ? `family=${name}:wght@${entry.w}` : `family=${name}`;
}

function injectFontStylesheet(entries, onLoaded = null) {
  if (typeof document === 'undefined' || !document.head || !entries.length) return;
  const qs = entries.map(buildGoogleFontParam).join('&');
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?${qs}&display=swap`;
  if (typeof onLoaded === 'function') {
    link.onload = () => {
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => onLoaded()).catch(() => {});
      } else {
        setTimeout(onLoaded, 60);
      }
    };
  }
  link.onerror = () => {
    if (entries.length > 1) {
      entries.forEach(single => {
        const fb = document.createElement('link');
        fb.rel = 'stylesheet';
        fb.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(single.label).replace(/%20/g, '+')}&display=swap`;
        document.head.appendChild(fb);
      });
    }
  };
  document.head.appendChild(link);
}

function ensureGoogleFontsLoaded(entriesOrIds, immediate = false, onLoaded = null) {
  if (typeof document === 'undefined' || !document.head) return;
  const list = Array.isArray(entriesOrIds) ? entriesOrIds : [entriesOrIds];
  const fresh = [];
  for (const item of list) {
    const entry = typeof item === 'string' ? FONT_MAP[item] : item;
    if (!entry || entry.system || loadedGoogleFontIds.has(entry.id)) continue;
    loadedGoogleFontIds.add(entry.id);
    fresh.push(entry);
  }
  if (immediate) {
    const queued = pendingFontLoadQueue.length
      ? pendingFontLoadQueue.splice(0, pendingFontLoadQueue.length)
      : [];
    if (pendingFontLoadTimer) {
      clearTimeout(pendingFontLoadTimer);
      pendingFontLoadTimer = null;
    }
    const urgent = [...fresh, ...queued];
    if (!urgent.length) {
      if (typeof onLoaded === 'function') {
        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.then(() => onLoaded()).catch(() => {});
        } else {
          setTimeout(onLoaded, 30);
        }
      }
      return;
    }
    for (let i = 0; i < urgent.length; i += 14) {
      injectFontStylesheet(urgent.slice(i, i + 14), i === 0 ? onLoaded : null);
    }
    return;
  }
  if (!fresh.length) return;
  pendingFontLoadQueue.push(...fresh);
  if (pendingFontLoadTimer) return;
  pendingFontLoadTimer = setTimeout(() => {
    const batch = pendingFontLoadQueue.splice(0, pendingFontLoadQueue.length);
    pendingFontLoadTimer = null;
    for (let i = 0; i < batch.length; i += 14) {
      injectFontStylesheet(batch.slice(i, i + 14));
    }
  }, 45);
}

function matchFontEntryFromStack(stackStr) {
  if (!stackStr) return null;
  const parts = String(stackStr).split(',');
  for (const raw of parts) {
    const clean = raw.trim().replace(/^["']|["']$/g, '').toLowerCase();
    if (!clean) continue;
    const hit = FONT_BY_FAMILY.get(clean);
    if (hit) return hit;
  }
  return null;
}

function collectFontsFromHTML(html, out) {
  if (!html || typeof html !== 'string' || !html.includes('font-family')) return;
  const re = /font-family\s*:\s*([^;"'}]+)/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const entry = matchFontEntryFromStack(m[1]);
    if (entry) out.push(entry);
  }
}

function ensureMapFontsLoaded() {
  if (typeof document === 'undefined' || !document.head) return;
  const needed = [];
  if (settings && settings.font) needed.push(settings.font);
  for (const n of nodes) {
    if (n.style && n.style.font) needed.push(n.style.font);
    if (n.titleHtml) collectFontsFromHTML(n.titleHtml, needed);
    if (n.subtitleHtml) collectFontsFromHTML(n.subtitleHtml, needed);
    if (n.content && Array.isArray(n.content.items)) {
      n.content.items.forEach(it => { if (it && it.html) collectFontsFromHTML(it.html, needed); });
    }
    if (Array.isArray(n.blocks)) {
      n.blocks.forEach(b => { if (b && b.html) collectFontsFromHTML(b.html, needed); });
    }
  }
  if (needed.length) {
    ensureGoogleFontsLoaded(needed, true, () => {
      if (typeof syncMeasuredDOMLayout === 'function') syncMeasuredDOMLayout();
    });
  }
}

const BRANCH_COLORS = ['#141414', '#333333', '#525252', '#262626'];

const VALID_SHAPES = [
  'rounded', 'sharp', 'pill', 'oval', 'notched', 'hexagon', 'parallelogram', 'leaf',
  'banner', 'ribbon', 'folder', 'tab-top', 'notebook', 'torn', 'bracket', 'chevron-bracket', 'speech',
  'blob', 'brush', 'wiggle', 'burst', 'cloud', 'cloud-flat', 'cloud-fluffy', 'thought',
  'offset-line', 'quote', 'quote-double', 'cloud-stitch', 'wavy',
  'ticket', 'folder-clip', 'speech-pop', 'taped-note', 'browser-window', 'stamp', 'offset-blush',
  'washi-box', 'sparkle-cloud', 'scallop-box', 'double-frame', 'pin-banner', 'corner-bracket',
  'pastel-ribbon', 'bow-cloud', 'torn-clip', 'washi-curl', 'flower-stitch', 'wave-hearts', 'filmstrip', 'pastel-ticket',
  'doodle-offset', 'idea-bulb', 'dotted-pill', 'arc-info', 'organic-blob', 'scoop-card', 'orbit-circle',
  'geo-hex', 'geo-tri', 'geo-rect', 'geo-diamond-back', 'geo-speech', 'geo-diamond',
  'memo-dotgrid', 'memo-graph', 'clock-card', 'story-note', 'series-spread',
  // New pure silhouette shape IDs (non-colliding with legacy art-directed shapes)
  'circle', 'triangle', 'diamond', 'heart', 'scoop', 'half-round', 'chevron',
  'speech-sharp', 'ribbon-folded', 'wave-banner', 'zigzag-banner', 'ticket-clean', 'folded-note'
];
const SVG_SHAPES = new Set([
  'oval', 'notched', 'hexagon', 'parallelogram', 'leaf',
  'banner', 'ribbon', 'folder', 'tab-top', 'notebook', 'torn', 'bracket', 'chevron-bracket', 'speech',
  'blob', 'brush', 'wiggle', 'burst', 'cloud', 'cloud-flat', 'cloud-fluffy', 'thought',
  'offset-line', 'quote', 'quote-double', 'cloud-stitch', 'wavy',
  'ticket', 'folder-clip', 'speech-pop', 'taped-note', 'browser-window', 'stamp', 'offset-blush',
  'washi-box', 'sparkle-cloud', 'scallop-box', 'double-frame', 'pin-banner', 'corner-bracket',
  'pastel-ribbon', 'bow-cloud', 'torn-clip', 'washi-curl', 'flower-stitch', 'wave-hearts', 'filmstrip', 'pastel-ticket',
  'doodle-offset', 'idea-bulb', 'dotted-pill', 'arc-info', 'organic-blob', 'scoop-card', 'orbit-circle',
  'geo-hex', 'geo-tri', 'geo-rect', 'geo-diamond-back', 'geo-speech', 'geo-diamond',
  'memo-dotgrid', 'memo-graph', 'clock-card', 'story-note', 'series-spread',
  'circle', 'triangle', 'diamond', 'heart', 'scoop', 'half-round', 'chevron',
  'speech-sharp', 'ribbon-folded', 'wave-banner', 'zigzag-banner', 'ticket-clean', 'folded-note'
]);
const VALID_SHADOWS = [
  'none', 'soft', 'offset', 'layered', 'hatch', 'extrude', 'shift', 'quote',
  'dual', 'stitch', 'tape', 'sparkle', 'dotted-halo', 'hud', 'blob-back', 'tilt',
  // New modular effect IDs
  'dotted-offset', 'loose-contour', 'circuit-trace', 'backing-plate', 'orbit-rings'
];
const SVG_EFFECTS = new Set([
  'hatch', 'extrude', 'shift', 'quote', 'dual', 'stitch',
  'tape', 'sparkle', 'dotted-halo', 'hud', 'blob-back', 'tilt',
  'dotted-offset', 'loose-contour', 'circuit-trace', 'backing-plate', 'orbit-rings'
]);
const VALID_PAPERS = ['none', 'dotgrid', 'graph', 'ruled', 'margin-ruled', 'halftone', 'split-spread'];
const VALID_BORDER_STYLES = ['solid', 'dashed', 'dotted', 'inner-border', 'stitched', 'brackets', 'none'];
const SVG_BORDER_STYLES = new Set(['inner-border', 'stitched', 'brackets']);
const VALID_EDGE_CUTS = ['smooth', 'hand-drawn', 'wavy', 'scalloped', 'stamp', 'torn'];
const VALID_TITLE_HIGHLIGHTS = ['none', 'marker', 'sparkle-pill', 'quote-inline', 'quote-corners', 'flanking-lines'];
const VALID_DIVIDERS = ['solid', 'dashed', 'double-pill', 'wavy', 'three-dots', 'pin-ends', 'diamond'];
const VALID_HEADER_BANDS = ['none', 'edge-bar', 'color-banner', 'tinted-header', 'bordered-band', 'memo-strip'];
const VALID_LIST_ROW_STYLES = ['plain', 'lined', 'dotted', 'dashed', 'color-bars'];
const VALID_ALIGNS = ['left', 'center', 'right'];
const VALID_CHECK_STYLES = ['square', 'circle', 'sharp', 'squircle', 'square-open', 'circle-open', 'brush', 'diamond', 'outline-check', 'circle-outline', 'square-x', 'circle-x', 'dotted-check', 'pastel-ruled'];
const VALID_CHECK_EFFECTS = ['none', 'offset', 'soft', 'double', 'dashed'];
const VALID_CHECK_ANIMS = ['none', 'cb-sparkle', 'pop', 'draw', 'ripple', 'flip'];
const NOUGAT_CHECKBOX_ASSET_PATH = '/assets/aistudio/Nougat_7f49b148.json';
const CHECK_ANIM_PRESETS = {
  'cb-sparkle': {
    id: 'cb-sparkle',
    label: 'Sparkle',
    title: 'Sparkle burst + spring (Nougat)',
    sourceAsset: NOUGAT_CHECKBOX_ASSET_PATH,
    motionTheme: 'paper',
    accentColor: '#FF5A36',
    stiffness: 320,
    damping: 26,
    stiffnessMin: 20,
    stiffnessMax: 1200,
    stiffnessStep: 10,
    dampingMin: 2,
    dampingMax: 90,
    dampingStep: 1,
    hoverLift: true
  },
  pop: {
    id: 'pop',
    label: 'Pop',
    title: 'Snappy spring pop',
    accentColor: '',
    stiffness: 460,
    damping: 20,
    hoverLift: true
  },
  draw: {
    id: 'draw',
    label: 'Draw',
    title: 'Ink stroke draw',
    accentColor: '',
    stiffness: 280,
    damping: 28,
    hoverLift: true
  },
  ripple: {
    id: 'ripple',
    label: 'Ripple',
    title: 'Pulse wave ripple',
    accentColor: '',
    stiffness: 340,
    damping: 24,
    hoverLift: true
  },
  flip: {
    id: 'flip',
    label: 'Flip',
    title: 'Crisp card flip',
    accentColor: '',
    stiffness: 360,
    damping: 22,
    hoverLift: true
  },
  none: {
    id: 'none',
    label: 'None',
    title: 'Instant toggle (no animation)',
    accentColor: '',
    stiffness: 320,
    damping: 26,
    hoverLift: false
  }
};

function clampCheckStiffness(val, fallback = 320) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(1200, Math.max(20, Math.round(n / 10) * 10));
}

function clampCheckDamping(val, fallback = 26) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(90, Math.max(2, Math.round(n)));
}

function resolveCheckAnimPreset(anim, stiffness, damping) {
  const id = VALID_CHECK_ANIMS.includes(anim) ? anim : 'none';
  const preset = CHECK_ANIM_PRESETS[id] || CHECK_ANIM_PRESETS.none;
  return {
    ...preset,
    id,
    stiffness: clampCheckStiffness(stiffness, preset.stiffness || 320),
    damping: clampCheckDamping(damping, preset.damping || 26)
  };
}

let nougatAssetHydrationPromise = null;
async function hydrateNougatCheckboxAsset() {
  if (typeof fetch !== 'function' || typeof DecompressionStream !== 'function') return CHECK_ANIM_PRESETS['cb-sparkle'];
  if (nougatAssetHydrationPromise) return nougatAssetHydrationPromise;
  nougatAssetHydrationPromise = (async () => {
    try {
      const res = await fetch(NOUGAT_CHECKBOX_ASSET_PATH);
      if (!res.ok) return CHECK_ANIM_PRESETS['cb-sparkle'];
      const buf = await res.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let docText = '';
      // Direct JSON or ZIP archive wrapping document.json
      if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
        const view = new DataView(buf);
        const method = view.getUint16(8, true);
        const compSize = view.getUint32(18, true);
        const nameLen = view.getUint16(26, true);
        const extraLen = view.getUint16(28, true);
        const dataOffset = 30 + nameLen + extraLen;
        const compressed = bytes.subarray(dataOffset, dataOffset + compSize);
        if (method === 0) {
          docText = new TextDecoder().decode(compressed);
        } else if (method === 8) {
          const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
          docText = await new Response(stream).text();
        }
      } else {
        docText = new TextDecoder().decode(bytes);
      }
      if (!docText) return CHECK_ANIM_PRESETS['cb-sparkle'];
      const parsed = JSON.parse(docText);
      const artboard = Array.isArray(parsed?.artboards) ? parsed.artboards[0] : parsed;
      const widget = (artboard?.objects || []).find(o => o?.type === 'Widget' && o?.variant === 'checkbox');
      const inputs = Array.isArray(artboard?.stateMachine?.inputs) ? artboard.stateMachine.inputs : [];
      const stiffInput = inputs.find(inp => inp?.id === widget?.options?.motionInputs?.stiffness || /stiffness/i.test(inp?.name || ''));
      const dampInput = inputs.find(inp => inp?.id === widget?.options?.motionInputs?.damping || /damping/i.test(inp?.name || ''));
      const sp = CHECK_ANIM_PRESETS['cb-sparkle'];
      if (widget?.name) sp.label = String(widget.name);
      if (widget?.options?.motionTheme) sp.motionTheme = String(widget.options.motionTheme);
      if (widget?.options?.accentColor) sp.accentColor = String(widget.options.accentColor);
      if (stiffInput?.value) {
        sp.stiffness = clampCheckStiffness(stiffInput.value.defaultValue ?? stiffInput.value.value, sp.stiffness);
        if (Number.isFinite(Number(stiffInput.value.min))) sp.stiffnessMin = Number(stiffInput.value.min);
        if (Number.isFinite(Number(stiffInput.value.max))) sp.stiffnessMax = Number(stiffInput.value.max);
        if (Number.isFinite(Number(stiffInput.value.step))) sp.stiffnessStep = Number(stiffInput.value.step);
      }
      if (dampInput?.value) {
        sp.damping = clampCheckDamping(dampInput.value.defaultValue ?? dampInput.value.value, sp.damping);
        if (Number.isFinite(Number(dampInput.value.min))) sp.dampingMin = Number(dampInput.value.min);
        if (Number.isFinite(Number(dampInput.value.max))) sp.dampingMax = Number(dampInput.value.max);
        if (Number.isFinite(Number(dampInput.value.step))) sp.dampingStep = Number(dampInput.value.step);
      }
      sp.hydratedFromAsset = true;
      return sp;
    } catch {
      return CHECK_ANIM_PRESETS['cb-sparkle'];
    }
  })();
  return nougatAssetHydrationPromise;
}
const VALID_BULLET_STYLES = ['disc', 'circle', 'square', 'dash', 'diamond', 'arrow', 'star', 'plus'];
const VALID_NUMBER_STYLES = ['decimal', 'plain', 'circle', 'sparkle', 'leading-zero', 'paren', 'lower-alpha', 'upper-alpha', 'lower-roman', 'pastel-slots', 'blush-dotted', 'sparkle-dashed'];
const VALID_FONT_WEIGHTS = [400, 500, 600, 700];
const VALID_LETTER_SPACINGS = ['tight', 'normal', 'wide'];
const VALID_LINE_HEIGHTS = ['compact', 'normal', 'relaxed'];
const VALID_TEXT_TRANSFORMS = ['none', 'uppercase', 'capitalize'];
const VALID_CARD_PADDINGS = ['compact', 'normal', 'airy'];
const VALID_BADGE_MODES = ['none', 'plain', 'num', 'alpha', 'step'];
const VALID_BADGE_STYLES = ['corner', 'circle', 'corner-circle', 'pill', 'strip', 'overhang', 'duotone', 'pill-cap', 'arc-medal', 'cutout-num', 'inline'];
const VALID_BADGE_POS = ['auto', 'top-left', 'top-center', 'top-right', 'left-spine', 'right-spine', 'bottom-right', 'bottom-center', 'bottom-left', 'inline'];
const VALID_ICON_POS = ['inline', 'right', 'left', 'top-right', 'left-medallion'];
const VALID_ICON_STYLES = ['line', 'solid', 'medallion'];
const VALID_TEXT_TINTS = ['auto', 'title-accent', 'accent'];
const VALID_HEADER_STYLES = ['none', 'bar', 'banner', 'pill-cap', 'underline', 'highlight', 'pill-rule', 'wave-rule', 'dot-rule', 'barbell-rule', 'diamond-rule', 'split-rule', 'notch-pill', 'band-tint', 'ink-tag', 'doodle-tab', 'quote-marks', 'retro-band', 'brush-spark', 'memo-strip', 'dashed-center'];
const VALID_HEADER_POS = ['auto', 'top', 'bottom', 'left', 'right', 'top-accent', 'top-left', 'top-center', 'top-right'];
const VALID_PROGRESS_MODES = ['none', 'bar', 'ring', 'dots'];
const DEFAULT_BLOCK_ORDER = ['head', 'subtitle', 'note', 'widget', 'table'];
const VALID_CUSTOM_BLOCK_KINDS = ['image', 'video', 'audio', 'textbox', 'heading', 'container', 'table', 'widget', 'divider', 'attachment', 'numlist'];
const VALID_ATTACHMENT_CATEGORIES = ['badge', 'mount', 'sticker', 'icon'];
const VALID_ATTACHMENT_ANCHORS = ['top-left', 'top-center', 'top-right', 'left', 'right', 'bottom-left', 'bottom-center', 'bottom-right', 'inline', 'frame'];
const FRAME_MOUNT_TYPES = new Set(['spiral-binding', 'filmstrip-frame', 'browser-frame']);
const SCULPTED_EDGE_CUTS = new Set(['wavy', 'scalloped', 'stamp']);
const FRAME_COMPATIBLE_SHAPES = new Set(['rounded', 'sharp', 'notched', 'scoop', 'folded-note', 'tab-top', 'folder']);

// Shared Picker Catalogs for Toolbar & 4-Tab Drawer
const PICKER_SHAPES = [
  // Basic (8)
  { id: 'rounded', label: 'Rounded', group: 'Basic' },
  { id: 'sharp', label: 'Rectangle', group: 'Basic' },
  { id: 'pill', label: 'Pill', group: 'Basic' },
  { id: 'circle', label: 'Circle', group: 'Basic' },
  { id: 'oval', label: 'Oval', group: 'Basic' },
  { id: 'triangle', label: 'Triangle', group: 'Basic' },
  { id: 'diamond', label: 'Diamond', group: 'Basic' },
  { id: 'hexagon', label: 'Hexagon', group: 'Basic' },
  // Cut & Angled (7)
  { id: 'notched', label: 'Cut Corners', group: 'Cut & Angled' },
  { id: 'scoop', label: 'Scooped Corner', group: 'Cut & Angled' },
  { id: 'leaf', label: 'Leaf', group: 'Cut & Angled' },
  { id: 'parallelogram', label: 'Slanted', group: 'Cut & Angled' },
  { id: 'half-round', label: 'Half-Round', group: 'Cut & Angled' },
  { id: 'banner', label: 'Tag', group: 'Cut & Angled' },
  { id: 'chevron', label: 'Chevron', group: 'Cut & Angled' },
  // Clouds, Bubbles & Fun (9)
  { id: 'cloud', label: 'Fluffy Cloud', group: 'Clouds, Bubbles & Fun' },
  { id: 'cloud-flat', label: 'Classic Cloud', group: 'Clouds, Bubbles & Fun' },
  { id: 'speech', label: 'Speech Bubble', group: 'Clouds, Bubbles & Fun' },
  { id: 'speech-sharp', label: 'Sharp Bubble', group: 'Clouds, Bubbles & Fun' },
  { id: 'thought', label: 'Thought Bubble', group: 'Clouds, Bubbles & Fun' },
  { id: 'blob', label: 'Organic Blob', group: 'Clouds, Bubbles & Fun' },
  { id: 'burst', label: 'Starburst', group: 'Clouds, Bubbles & Fun' },
  { id: 'heart', label: 'Heart', group: 'Clouds, Bubbles & Fun' },
  { id: 'brush', label: 'Brush Stroke', group: 'Clouds, Bubbles & Fun' },
  // Banners & Notes (7)
  { id: 'ribbon', label: 'Flat Ribbon', group: 'Banners & Notes' },
  { id: 'ribbon-folded', label: 'Folded Ribbon', group: 'Banners & Notes' },
  { id: 'wave-banner', label: 'Wave Banner', group: 'Banners & Notes' },
  { id: 'zigzag-banner', label: 'Zigzag Banner', group: 'Banners & Notes' },
  { id: 'ticket-clean', label: 'Ticket', group: 'Banners & Notes' },
  { id: 'folder', label: 'Folder', group: 'Banners & Notes' },
  { id: 'folded-note', label: 'Folded Note', group: 'Banners & Notes' }
];

const PICKER_EFFECTS = [
  // Shadows (6)
  { id: 'none', label: 'None', group: 'Shadows' },
  { id: 'soft', label: 'Soft Shadow', group: 'Shadows' },
  { id: 'offset', label: 'Hard Shadow', group: 'Shadows' },
  { id: 'dotted-offset', label: 'Dotted Shadow', group: 'Shadows' },
  { id: 'hatch', label: 'Striped Shadow', group: 'Shadows' },
  { id: 'extrude', label: '3D Block', group: 'Shadows' },
  // Layered & Offset (7)
  { id: 'layered', label: 'Stacked Sheets', group: 'Layered & Offset' },
  { id: 'tilt', label: 'Tilted Sheet', group: 'Layered & Offset' },
  { id: 'shift', label: 'Shifted Fill', group: 'Layered & Offset' },
  { id: 'dual', label: 'Offset Outline', group: 'Layered & Offset' },
  { id: 'loose-contour', label: 'Loose Contour', group: 'Layered & Offset' },
  { id: 'circuit-trace', label: 'Circuit Trace', group: 'Layered & Offset' },
  { id: 'backing-plate', label: 'Backing Square', group: 'Layered & Offset' },
  // Glows & Rings (3)
  { id: 'blob-back', label: 'Color Aura', group: 'Glows & Rings' },
  { id: 'dotted-halo', label: 'Dotted Halo', group: 'Glows & Rings' },
  { id: 'orbit-rings', label: 'Orbit Rings', group: 'Glows & Rings' }
];

const PICKER_PAPERS = [
  { id: 'none', label: 'Plain' },
  { id: 'dotgrid', label: 'Dot Grid' },
  { id: 'graph', label: 'Graph Paper' },
  { id: 'ruled', label: 'Lined Paper' },
  { id: 'margin-ruled', label: 'Notebook Margin' },
  { id: 'halftone', label: 'Comic Dots' },
  { id: 'split-spread', label: 'Split Two-Tone' }
];

const PICKER_BORDERS = [
  { id: 'solid', label: 'Solid' },
  { id: 'dashed', label: 'Dashed' },
  { id: 'dotted', label: 'Dotted' },
  { id: 'inner-border', label: 'Inner Border' },
  { id: 'stitched', label: 'Stitched' },
  { id: 'brackets', label: 'Side Brackets [ ]' },
  { id: 'none', label: 'No Border' }
];

const PICKER_EDGE_CUTS = [
  { id: 'smooth', label: 'Smooth' },
  { id: 'hand-drawn', label: 'Hand-Drawn' },
  { id: 'wavy', label: 'Wavy' },
  { id: 'scalloped', label: 'Scalloped' },
  { id: 'stamp', label: 'Postage Stamp' },
  { id: 'torn', label: 'Torn Edge' }
];

const PICKER_TITLE_HIGHLIGHTS = [
  { id: 'none', label: 'None' },
  { id: 'marker', label: 'Marker Highlight' },
  { id: 'sparkle-pill', label: 'Sparkle Highlight' },
  { id: 'quote-inline', label: 'Quote Marks — Inline' },
  { id: 'quote-corners', label: 'Quote Marks — Card Corners' },
  { id: 'flanking-lines', label: 'Centered Flanking Lines' }
];

const PICKER_DIVIDERS = [
  { id: 'solid', label: 'Solid Line' },
  { id: 'dashed', label: 'Dashed Line' },
  { id: 'double-pill', label: 'Double Pill Line' },
  { id: 'wavy', label: 'Wavy Line' },
  { id: 'three-dots', label: 'Three Dots' },
  { id: 'pin-ends', label: 'Pin Ends' },
  { id: 'diamond', label: 'Center Diamond' }
];

const PICKER_HEADER_BANDS = [
  { id: 'none', label: 'None' },
  { id: 'edge-bar', label: 'Edge Bar' },
  { id: 'color-banner', label: 'Color Banner' },
  { id: 'tinted-header', label: 'Tinted Header' },
  { id: 'bordered-band', label: 'Bordered Band' },
  { id: 'memo-strip', label: 'Tear-Off Memo Strip' }
];

const PICKER_LIST_ROW_STYLES = [
  { id: 'plain', label: 'Plain' },
  { id: 'lined', label: 'Lined' },
  { id: 'dotted', label: 'Dotted' },
  { id: 'dashed', label: 'Dashed' },
  { id: 'color-bars', label: 'Color Bars' }
];

const PICKER_BADGES = [
  { id: 'simple-tag', label: 'Simple Tag', category: 'badge', defaultAnchor: 'top-left' },
  { id: 'pill', label: 'Pill', category: 'badge', defaultAnchor: 'top-left' },
  { id: 'soft-tab', label: 'Soft Tab', category: 'badge', defaultAnchor: 'top-center' },
  { id: 'bold-tab', label: 'Bold Tab', category: 'badge', defaultAnchor: 'top-center' },
  { id: 'dark-stamp', label: 'Dark Stamp', category: 'badge', defaultAnchor: 'top-left' },
  { id: 'circle', label: 'Circle', category: 'badge', defaultAnchor: 'top-left' },
  { id: 'side-block', label: 'Side Block', category: 'badge', defaultAnchor: 'left' },
  { id: 'edge-strip', label: 'Edge Strip', category: 'badge', defaultAnchor: 'left' },
  { id: 'overhang', label: 'Overhang Block', category: 'badge', defaultAnchor: 'left' },
  { id: 'big-outlined', label: 'Big Outlined #', category: 'badge', defaultAnchor: 'left' },
  { id: 'big-cutout', label: 'Big Cutout #', category: 'badge', defaultAnchor: 'left' }
];

const PICKER_MOUNTS = [
  { id: 'top-tape', label: 'Top Tape', category: 'mount', defaultAnchor: 'top-center' },
  { id: 'corner-tape', label: 'Corner Tape', category: 'mount', defaultAnchor: 'top-left' },
  { id: 'washi-diagonal', label: 'Spotted Washi Tape', category: 'mount', defaultAnchor: 'top-left' },
  { id: 'paperclip', label: 'Paperclip', category: 'mount', defaultAnchor: 'top-right' },
  { id: 'pushpin', label: 'Pushpin', category: 'mount', defaultAnchor: 'top-center' },
  { id: 'photo-corners', label: 'Photo Corners', category: 'mount', defaultAnchor: 'top-left' },
  { id: 'tech-corners', label: 'Tech Corners', category: 'mount', defaultAnchor: 'top-left' },
  { id: 'spiral-binding', label: 'Spiral Binding', category: 'mount', defaultAnchor: 'frame', isFrame: true },
  { id: 'filmstrip-frame', label: 'Filmstrip Frame', category: 'mount', defaultAnchor: 'frame', isFrame: true },
  { id: 'browser-frame', label: 'Browser Frame', category: 'mount', defaultAnchor: 'frame', isFrame: true }
];

const PICKER_STICKERS = [
  { id: 'sparkles', label: 'Sparkles', category: 'sticker', defaultAnchor: 'top-right' },
  { id: 'ribbon-bow', label: 'Ribbon Bow', category: 'sticker', defaultAnchor: 'top-right' },
  { id: 'flower-blossom', label: 'Flower Blossom', category: 'sticker', defaultAnchor: 'right' },
  { id: 'twin-hearts', label: 'Twin Hearts', category: 'sticker', defaultAnchor: 'top-left' },
  { id: 'triple-alert', label: 'Exclamation !!!', category: 'sticker', defaultAnchor: 'top-right' },
  { id: 'check-seal', label: 'Check Seal', category: 'sticker', defaultAnchor: 'bottom-right' },
  { id: 'star-seal', label: 'Star Seal', category: 'sticker', defaultAnchor: 'bottom-right' },
  { id: 'postmark', label: 'Postmark', category: 'sticker', defaultAnchor: 'top-right' },
  { id: 'lightbulb-crest', label: 'Lightbulb Crest', category: 'sticker', defaultAnchor: 'top-right' },
  { id: 'rim-arc', label: 'Gold Rim Arc', category: 'sticker', defaultAnchor: 'right' }
];

const TEMPLATE_CATEGORIES = [
  { id: 'planners', label: 'Planners & Habits' },
  { id: 'lists', label: 'Lists & Goals' },
  { id: 'steps', label: 'Numbered Steps' },
  { id: 'notes', label: 'Notes, Media & Reviews' },
  { id: 'quotes', label: 'Quotes & Fun' }
];

const CARD_EFFECTS_CATALOG = [
  { id: 'none', label: 'None', demo: '<span class="shadow-demo"></span>' },
  { id: 'soft', label: 'Soft', demo: '<span class="shadow-demo demo-soft"></span>' },
  { id: 'offset', label: 'Offset', demo: '<span class="shadow-demo demo-offset"></span>' },
  { id: 'layered', label: 'Stack', demo: '<span class="shadow-demo demo-layered"></span>' },
  { id: 'hatch', label: 'Hatch', demo: '<span class="shadow-demo demo-hatch"></span>' },
  { id: 'extrude', label: '3D', demo: '<span class="shadow-demo demo-extrude"></span>' },
  { id: 'shift', label: 'Shift', demo: '<svg class="effect-ico" viewBox="0 0 28 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><rect x="2.5" y="4.5" width="19.5" height="11.5" rx="3" fill="currentColor" fill-opacity="0.18" stroke="none"/><path d="M7.5 2.5h10M20.5 2.5h1.5A2.5 2.5 0 0 1 24.5 5v6.5a2.5 2.5 0 0 1-2.5 2.5h-3M15.5 14h-8A2.5 2.5 0 0 1 5 11.5V5a2.5 2.5 0 0 1 2.5-2.5"/></svg>' },
  { id: 'quote', label: 'Quote', demo: '<svg class="effect-ico" viewBox="0 0 28 18" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"><path d="M10.5 2.8h11A2.5 2.5 0 0 1 24 5.3v6M17.5 15.2h-11A2.5 2.5 0 0 1 4 12.7v-5.5"/></svg>' },
  { id: 'dual', label: 'Dual', demo: '<svg class="effect-ico" viewBox="0 0 28 18" fill="none" stroke="currentColor" stroke-width="1.35"><rect x="6.5" y="4.8" width="18" height="11" rx="2.6" opacity="0.45"/><rect x="3.5" y="2" width="18" height="11" rx="2.6"/></svg>' },
  { id: 'stitch', label: 'Stitch', demo: '<svg class="effect-ico" viewBox="0 0 28 18" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="3" y="2.2" width="22" height="13.6" rx="3.5"/><rect x="6" y="4.8" width="16" height="8.4" rx="2" stroke-width="1.1" stroke-dasharray="2.4 2"/></svg>' },
  { id: 'tape', label: 'Tape', demo: '<svg class="effect-ico" viewBox="0 0 28 18" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="4" y="4.5" width="20" height="11.5" rx="2"/><rect x="9.5" y="1.4" width="9" height="4.4" rx="0.8" transform="rotate(-4 14 3.6)" fill="currentColor" fill-opacity="0.28"/></svg>' },
  { id: 'sparkle', label: 'Sparkle', demo: '<svg class="effect-ico" viewBox="0 0 28 18" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="4" y="3.5" width="19" height="11" rx="3"/><path d="M5 1.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z" fill="currentColor" stroke="none"/></svg>' },
  { id: 'dotted-halo', label: 'Halo', demo: '<svg class="effect-ico" viewBox="0 0 28 18" fill="none" stroke="currentColor" stroke-width="1.35"><rect x="2" y="1.5" width="24" height="15" rx="4.2" stroke-dasharray="1.8 2.4" opacity="0.72"/><rect x="5" y="4" width="18" height="10" rx="2.5"/></svg>' },
  { id: 'hud', label: 'HUD', demo: '<svg class="effect-ico" viewBox="0 0 28 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><rect x="4.5" y="3.5" width="19" height="11" rx="1.8"/><path d="M2 5.5V2h3.5M26 5.5V2h-3.5M2 12.5V16h3.5M26 12.5V16h-3.5"/></svg>' },
  { id: 'blob-back', label: 'Aura', demo: '<svg class="effect-ico" viewBox="0 0 28 18" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M5 3.5c4-2.5 15-2 19 1.5 3 2.5 2 9-2.5 11-5 2-15 1.5-18-2C1.2 11 1.5 5.6 5 3.5Z" fill="currentColor" fill-opacity="0.2" stroke="none"/><rect x="5" y="3.5" width="18" height="11" rx="2.8" fill="#ffffff"/></svg>' },
  { id: 'tilt', label: 'Tilt', demo: '<svg class="effect-ico" viewBox="0 0 28 18" fill="none" stroke="currentColor" stroke-width="1.35"><rect x="5" y="3.5" width="18" height="11" rx="2.4" transform="rotate(-4.5 14 9)" fill="currentColor" fill-opacity="0.16"/><rect x="5" y="3.5" width="18" height="11" rx="2.4" fill="#ffffff"/></svg>' }
];

const CARD_ICONS = [
  { id: 'none', label: 'None', path: '<circle cx="10" cy="10" r="6.2"/><path d="M5.6 14.4 14.4 5.6"/>' },
  {
    id: 'person', label: 'Profile', group: 'People & Comms',
    path: '<circle cx="10" cy="6.6" r="3.1"/><path d="M4.2 16.5c.6-3 2.7-4.7 5.8-4.7s5.2 1.7 5.8 4.7"/>',
    solidPath: '<path d="M10 2.7a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2Zm0 8.5c3.5 0 6.2 2.1 6.7 5.4.1.6-.3 1.1-.9 1.1H4.2c-.6 0-1-.5-.9-1.1.5-3.3 3.2-5.4 6.7-5.4Z"/>'
  },
  {
    id: 'chat-dots', label: 'Speech', group: 'People & Comms',
    path: '<path d="M10 3.6c4.2 0 7.4 2.5 7.4 5.8 0 3.2-3.2 5.8-7.4 5.8-.9 0-1.8-.1-2.6-.4L3.8 16.4l1.1-2.8C3.5 12.6 2.6 11.1 2.6 9.4c0-3.3 3.2-5.8 7.4-5.8Z"/><circle cx="7" cy="9.4" r=".7" fill="currentColor" stroke="none"/><circle cx="10" cy="9.4" r=".7" fill="currentColor" stroke="none"/><circle cx="13" cy="9.4" r=".7" fill="currentColor" stroke="none"/>',
    solidPath: '<path fill-rule="evenodd" clip-rule="evenodd" d="M10 3.2c4.4 0 7.8 2.6 7.8 6s-3.4 6-7.8 6c-1 0-2-.2-2.9-.5L3.3 16.6l1.3-3.1C3.1 12.4 2.2 10.9 2.2 9.2c0-3.4 3.4-6 7.8-6Zm-3.1 6a1.05 1.05 0 1 0 0 .01V9.2Zm3.1 0a1.05 1.05 0 1 0 0 .01V9.2Zm3.1 0a1.05 1.05 0 1 0 0 .01V9.2Z"/>'
  },
  {
    id: 'handshake', label: 'Partner', group: 'People & Comms',
    path: '<path d="M2.5 10.2 5.6 7h3l2.2 1.6 2.8-1.5 3.9 3.1-2.2 2.4-2.1 2.1a1.4 1.4 0 0 1-2 0l-1-1-1 1a1.4 1.4 0 0 1-2 0L2.5 10.2Z"/>',
    solidPath: '<path d="M1.4 9.7 4.7 6.3a1.3 1.3 0 0 1 1.1-.4h2.5l1.6 1.1c.6.4.4 1.3-.3 1.5l-1.5.4a.8.8 0 0 0-.3 1.4l.4.4a1.1 1.1 0 0 0 1.4.1l1.9-1.3 2.5 2.4c.5.5.5 1.3 0 1.8-.4.4-1.1.4-1.6.1l-.4-.3.2.2c.4.5.4 1.2 0 1.6-.4.4-1.1.5-1.6.1l-.5-.4c.3.4.2 1-.2 1.4-.4.4-1.1.4-1.5 0l-.5-.5c.2.4.1.9-.3 1.2-.4.3-1 .3-1.4-.1L1.4 11.4a1.2 1.2 0 0 1 0-1.7Zm17.2 0-3.3-3.4a1.3 1.3 0 0 0-1.2-.4l-3.6.7c-.7.1-1.3.6-1.5 1.3l-.1.3 1.8-.5a1.5 1.5 0 0 1 1.4.4l3.3 3.2c.5.5.8 1.2.8 1.9l2.4-1.8a1.2 1.2 0 0 0 0-1.7Z"/>'
  },
  {
    id: 'megaphone', label: 'Broadcast', group: 'People & Comms',
    path: '<path d="M3.5 9.2v2.4a1.4 1.4 0 0 0 1.4 1.4H6l1.3 3.4h1.9L8.2 13l7.3 2.2V4.8L6 8H4.9a1.4 1.4 0 0 0-1.4 1.2Z"/>',
    solidPath: '<path d="M16.2 3.4c.5-.2 1 .2 1 .8v10.2c0 .6-.5 1-1 .8L7 12.3v-6l9.2-2.9ZM5.7 6.5v5.6H4.1a1.5 1.5 0 0 1-1.5-1.5V8a1.5 1.5 0 0 1 1.5-1.5h1.6Zm.5 6.8 2.4.7 1 3a.9.9 0 0 1-.8 1.2H7.4a.9.9 0 0 1-.8-.6l-1.3-3.6c.2-.4.5-.7.9-.7Z"/>'
  },
  {
    id: 'cash', label: 'Finance', group: 'Work, Time & Money',
    path: '<rect x="3.5" y="7" width="13.5" height="8.5" rx="1.4"/><path d="M4.5 7 14 4.2l.9 2.8"/><circle cx="10.2" cy="11.2" r="1.8"/>',
    solidPath: '<path d="M4.8 6.4 14.3 3.5c.5-.1 1 .1 1.1.6l.7 2.3H4.8Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M3.4 7.6h13.2c.7 0 1.2.5 1.2 1.2v6.6c0 .7-.5 1.2-1.2 1.2H3.4c-.7 0-1.2-.5-1.2-1.2V8.8c0-.7.5-1.2 1.2-1.2Zm6.6 1.5c-.4 0-.7.3-.7.7v.3c-.7.1-1.2.6-1.2 1.3 0 .8.5 1.2 1.5 1.4.6.1.8.3.8.6s-.3.5-.8.5c-.5 0-.8-.2-1-.4-.3-.2-.7-.2-.9.1-.2.3-.2.7.1.9.4.3.9.5 1.5.5v.3c0 .4.3.7.7.7s.7-.3.7-.7v-.3c.8-.1 1.3-.7 1.3-1.4 0-.8-.5-1.3-1.6-1.5-.6-.1-.8-.3-.8-.5s.3-.4.7-.4c.4 0 .7.1.9.3.3.2.7.2.9-.1.2-.3.2-.7-.1-.9-.3-.2-.7-.4-1.1-.4v-.3c0-.4-.3-.7-.7-.7Z"/>'
  },
  {
    id: 'bank', label: 'Institution', group: 'Work, Time & Money',
    path: '<path d="M3 8h14L10 3.4 3 8ZM4.8 8v6.2M8.2 8v6.2M11.8 8v6.2M15.2 8v6.2M3 14.4h14M2.2 16.6h15.6"/>',
    solidPath: '<path d="M10 2.6 2.4 7.1c-.5.3-.3 1.1.3 1.1h14.6c.6 0 .8-.8.3-1.1L10 2.6ZM4.3 9.3h2.1v4.8H4.3V9.3Zm3.4 0h1.9v4.8H7.7V9.3Zm3.1 0h1.9v4.8h-1.9V9.3Zm3.1 0H16v4.8h-2.1V9.3ZM3 15.1h14c.4 0 .7.3.7.7v.3H2.3v-.3c0-.4.3-.7.7-.7Zm-.9 1.6h15.8c.4 0 .7.3.7.7v.3H1.4v-.3c0-.4.3-.7.7-.7Z"/>'
  },
  {
    id: 'bulb', label: 'Idea', group: 'Ideas, Tech & Symbols',
    path: '<path d="M10 3a4.6 4.6 0 0 0-2.6 8.4c.5.4.8 1 .8 1.6v.5h3.6V13c0-.6.3-1.2.8-1.6A4.6 4.6 0 0 0 10 3Z"/><path d="M8.3 15.8h3.4M8.9 17.5h2.2"/>',
    solidPath: '<path fill-rule="evenodd" clip-rule="evenodd" d="M10 2.4a5.4 5.4 0 0 0-3.1 9.8c.6.4.9 1 .9 1.7v.4h4.4v-.4c0-.7.3-1.3.9-1.7A5.4 5.4 0 0 0 10 2.4Zm-1.4 5.2a.6.6 0 0 1 .6-.6h1.6a.6.6 0 0 1 .6.6c0 .9-.5 1.5-1 1.9v2.3h-.8V9.5c-.5-.4-1-1-1-1.9Z"/><path d="M7.9 15.1h4.2a.7.7 0 0 1 0 1.4H7.9a.7.7 0 0 1 0-1.4Zm.8 2h2.6a.6.6 0 0 1 0 1.2H8.7a.6.6 0 0 1 0-1.2Z"/>'
  },
  {
    id: 'target', label: 'Goal', group: 'Work, Time & Money',
    path: '<circle cx="10" cy="10" r="6.8"/><circle cx="10" cy="10" r="3.6"/><circle cx="10" cy="10" r="1.1" fill="currentColor" stroke="none"/>',
    solidPath: '<path fill-rule="evenodd" clip-rule="evenodd" d="M10 2.4a7.6 7.6 0 1 0 0 15.2 7.6 7.6 0 0 0 0-15.2Zm0 2.4a5.2 5.2 0 1 1 0 10.4 5.2 5.2 0 0 1 0-10.4Zm0 2a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Zm0 1.7a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Z"/>'
  },
  {
    id: 'rocket', label: 'Launch', group: 'Ideas, Tech & Symbols',
    path: '<path d="M12.8 7.2 7.2 12.8M15.6 4.4c-3.2 0-6.2 1.4-8.2 3.8L4.5 9l2.4 2.4L9 13.5l.8-2.9c2.4-2 3.8-5 3.8-8.2Z"/><path d="M5.2 14.8c-1.2.4-1.8 1-2 2 1-.2 1.6-.8 2-2Z"/>',
    solidPath: '<path fill-rule="evenodd" clip-rule="evenodd" d="M16.9 3.1c-3.6-.1-6.9 1.3-9.3 3.7L5.1 7l-1.9 2.2 2.7 1.1 2.8 2.8 1.1 2.7L12 13.9l.2-2.5c2.4-2.4 3.8-5.7 3.7-9.3Zm-4.1 4.1a1.5 1.5 0 1 1-2.1 2.1 1.5 1.5 0 0 1 2.1-2.1Z"/><path d="M5.7 13.5c-1.5.5-2.5 1.7-2.8 3.6 1.9-.3 3.1-1.3 3.6-2.8l-.8-.8Z"/>'
  },
  { id: 'search', label: 'Research', group: 'Ideas, Tech & Symbols', path: '<circle cx="9.2" cy="9.2" r="5.2"/><path d="m13.2 13.2 3.4 3.4"/>' },
  {
    id: 'chart', label: 'Metrics', group: 'Work, Time & Money',
    path: '<path d="M3.5 16.5h13M5.8 14v-3.5M10 14V6.2M14.2 14V9"/>',
    solidPath: '<path d="M2.6 3.6h1.3v11.6h13.5v1.3H2.6V3.6Zm2.7 5.8h2.2v4.9H5.3V9.4Zm3.2-2h2.2v6.9H8.5V7.4Zm3.2 1.5h2.2v5.4h-2.2V8.9Zm3.2-3.5h2.2v8.9h-2.2V5.4Z"/>'
  },
  {
    id: 'check', label: 'Verify', group: 'Work, Time & Money',
    path: '<circle cx="10" cy="10" r="6.8"/><path d="m7 10.2 2 2 4-4.2"/>',
    solidPath: '<path fill-rule="evenodd" clip-rule="evenodd" d="M10 2.6a7.4 7.4 0 1 0 0 14.8 7.4 7.4 0 0 0 0-14.8Zm3.6 5.9-4.2 4.3a.8.8 0 0 1-1.1 0L6.4 11a.8.8 0 1 1 1.1-1.1l1.3 1.3 3.7-3.8a.8.8 0 0 1 1.1 1.1Z"/>'
  },
  { id: 'calendar', label: 'Schedule', group: 'Work, Time & Money', path: '<rect x="3.5" y="4.8" width="13" height="11.7" rx="2"/><path d="M3.5 8.6h13M7 3v3M13 3v3"/>' },
  {
    id: 'star', label: 'Highlight', group: 'Ideas, Tech & Symbols',
    path: '<path d="m10 3 2.1 4.3 4.7.7-3.4 3.3.8 4.7L10 13.8 5.8 16l.8-4.7L3.2 8l4.7-.7L10 3Z"/>',
    solidPath: '<path d="m10 2.5 2.3 4.6 5.1.8-3.7 3.6.9 5.1L10 14.2 5.4 16.6l.9-5.1L2.6 7.9l5.1-.8L10 2.5Z"/>'
  },
  {
    id: 'flag', label: 'Milestone', group: 'Work, Time & Money',
    path: '<path d="M5 16.8V3.8h9.8l-2 3.4 2 3.4H5"/>',
    solidPath: '<path d="M4.6 3.2h10.8l-2.3 3.9 2.3 3.9H6.2v6H4.6V3.2Z"/>'
  },
  { id: 'brain', label: 'Thinking', group: 'Ideas, Tech & Symbols', path: '<path d="M10 4.2a2.6 2.6 0 0 0-4.7 1.3 2.6 2.6 0 0 0-1.1 4.6 2.6 2.6 0 0 0 2 4.4A2.5 2.5 0 0 0 10 15.8m0-11.6a2.6 2.6 0 0 1 4.7 1.3 2.6 2.6 0 0 1 1.1 4.6 2.6 2.6 0 0 1-2 4.4A2.5 2.5 0 0 1 10 15.8m0-11.6v11.6"/>' },
  {
    id: 'chat', label: 'Discuss', group: 'People & Comms',
    path: '<path d="M4 5.5A2 2 0 0 1 6 3.5h8a2 2 0 0 1 2 2v6.2a2 2 0 0 1-2 2H8.5L5 16.5v-2.8H6a2 2 0 0 1-2-2V5.5Z"/>',
    solidPath: '<path d="M3.4 5.5A2.2 2.2 0 0 1 5.6 3.3h8.8a2.2 2.2 0 0 1 2.2 2.2v6.3a2.2 2.2 0 0 1-2.2 2.2H8.7l-4 3v-3a2.2 2.2 0 0 1-1.3-2V5.5Z"/>'
  },
  {
    id: 'bookmark', label: 'Reference', group: 'Work, Time & Money',
    path: '<path d="M5.5 3.5h9v13.2L10 13.5l-4.5 3.2V3.5Z"/>',
    solidPath: '<path d="M5.2 3.2h9.6c.4 0 .7.3.7.7v13.3l-5.5-3.6-5.5 3.6V3.9c0-.4.3-.7.7-.7Z"/>'
  },
  {
    id: 'clock', label: 'Timeline', group: 'Work, Time & Money',
    path: '<circle cx="10" cy="10" r="6.8"/><path d="M10 6.4V10l2.6 1.8"/>',
    solidPath: '<path fill-rule="evenodd" clip-rule="evenodd" d="M10 2.6a7.4 7.4 0 1 0 0 14.8 7.4 7.4 0 0 0 0-14.8Zm.8 3.6v3.5l2.5 1.7a.8.8 0 1 1-.9 1.3l-2.9-2a.8.8 0 0 1-.3-.6V6.2a.8.8 0 0 1 1.6 0Z"/>'
  },
  {
    id: 'users', label: 'Team', group: 'People & Comms',
    path: '<circle cx="7.8" cy="7.5" r="2.4"/><path d="M3.5 15.5c.5-2.3 2.2-3.5 4.3-3.5s3.8 1.2 4.3 3.5"/><circle cx="13.5" cy="8.2" r="1.9"/><path d="M13.5 12.2c1.5.2 2.6 1.2 3 3"/>',
    solidPath: '<circle cx="7.6" cy="7.1" r="2.8"/><path d="M2.6 15.9c.5-2.7 2.4-4.2 5-4.2s4.5 1.5 5 4.2H2.6Z"/><circle cx="13.8" cy="7.9" r="2.1"/><path d="M13.4 11.4c2.1.2 3.5 1.5 4 4.5h-3.6c-.1-1.7-.7-3.2-1.8-4.2.4-.2.9-.3 1.4-.3Z"/>'
  },
  { id: 'layers', label: 'System', group: 'Ideas, Tech & Symbols', path: '<path d="M10 3.5 3.5 7 10 10.5 16.5 7 10 3.5ZM3.5 10.3 10 13.8l6.5-3.5M3.5 13.5 10 17l6.5-3.5"/>' },
  {
    id: 'shield', label: 'Guardrail', group: 'Ideas, Tech & Symbols',
    path: '<path d="M10 3.2 4.2 5.6v4.6c0 3.4 2.5 5.6 5.8 6.8 3.3-1.2 5.8-3.4 5.8-6.8V5.6L10 3.2Z"/>',
    solidPath: '<path d="M10 2.6 3.7 5.2v5c0 3.8 2.7 6.1 6.3 7.4 3.6-1.3 6.3-3.6 6.3-7.4v-5L10 2.6Z"/>'
  },
  {
    id: 'heart', label: 'Core value', group: 'People & Comms',
    path: '<path d="M10 16.2s-6.2-3.9-6.2-8A3.5 3.5 0 0 1 10 5.9a3.5 3.5 0 0 1 6.2 2.3c0 4.1-6.2 8-6.2 8Z"/>',
    solidPath: '<path d="M10 16.8s-6.7-4.2-6.7-8.6A3.8 3.8 0 0 1 10 5.6a3.8 3.8 0 0 1 6.7 2.6c0 4.4-6.7 8.6-6.7 8.6Z"/>'
  },
  { id: 'pencil', label: 'Draft', group: 'Work, Time & Money', path: '<path d="M12.8 4.2 15.8 7.2 7.4 15.6l-3.6.8.8-3.6 8.2-8.6Z"/>' },
  { id: 'palette', label: 'Design', group: 'Ideas, Tech & Symbols', path: '<path d="M10 3.2a6.8 6.8 0 1 0 0 13.6h1.2a1.8 1.8 0 0 0 1.4-3 1.8 1.8 0 0 1 1.4-2.8h.8a2 2 0 0 0 2-2A6.8 6.8 0 0 0 10 3.2Z"/><circle cx="7.2" cy="8.2" r=".9" fill="currentColor" stroke="none"/><circle cx="10.2" cy="6.6" r=".9" fill="currentColor" stroke="none"/><circle cx="13" cy="8.2" r=".9" fill="currentColor" stroke="none"/>' },
  { id: 'globe', label: 'Market', group: 'Ideas, Tech & Symbols', path: '<circle cx="10" cy="10" r="6.8"/><ellipse cx="10" cy="10" rx="3.2" ry="6.8"/><path d="M3.4 10h13.2"/>' },
  { id: 'code', label: 'Build', group: 'Ideas, Tech & Symbols', path: '<path d="M7.2 6.5 3.6 10l3.6 3.5M12.8 6.5 16.4 10l-3.6 3.5M11 4.5 9 15.5"/>' },
  {
    id: 'bolt', label: 'Action', group: 'Ideas, Tech & Symbols',
    path: '<path d="M11 2.8 4.8 11h4.8l-.6 6.2L15.2 9h-4.8l.6-6.2Z"/>',
    solidPath: '<path d="M11.4 2.2 4.3 11.2h5l-.8 6.6 7.2-9h-5l.7-6.6Z"/>'
  },
  {
    id: 'crown', label: 'Priority', group: 'Ideas, Tech & Symbols',
    path: '<path d="M3.5 14.5 4.8 6.5 8 9.8 10 5.2l2 4.6 3.2-3.3 1.3 8H3.5Z"/>',
    solidPath: '<path d="M3 15.2 4.4 6l3.5 3.5L10 4.6l2.1 4.9L15.6 6 17 15.2H3Z"/>'
  },
  {
    id: 'ribbon-bow', label: 'Ribbon Bow', legacyStickerOnly: true,
    path: '<path d="M10 9.6c-2-2.6-5.3-3.9-6.2-2.2-.9 1.6 1.5 3.6 6.2 2.2Zm0 0c2-2.6 5.3-3.9 6.2-2.2.9 1.6-1.5 3.6-6.2 2.2Z"/><path d="M10 10.2c-1.8 2.2-3.6 3.9-5.5 4.8M10 10.2c1.2 2.4 2.2 4.1 3.3 5.5"/>'
  },
  {
    id: 'triple-alert', label: 'Triple Alert !!!', legacyStickerOnly: true,
    path: '<path d="M4.2 6.8 5.8 13M10 3.6v8.2M15.8 6.8 14.2 13"/><circle cx="6.2" cy="15.8" r="1.1"/><circle cx="10" cy="14.9" r="1.1"/><circle cx="13.8" cy="15.8" r="1.1"/>',
    rawSvg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><g transform="translate(0.9,0.9)"><path d="M3.5 7.4c1.2-.8 2.9-.9 3.9-.3l.5 7.2c-.6.4-1.2.4-1.7.1L3.5 7.4Z" fill="#ff9eb5"/><circle cx="7.4" cy="17.8" r="1.6" fill="#ff9eb5"/><path d="M9.6 3.4c1.5-.6 3.4-.6 4.7 0l-1.1 9.5c-.6.3-1.4.3-2 0L9.6 3.4Z" fill="#ff9eb5"/><circle cx="12.2" cy="16.4" r="1.75" fill="#ff9eb5"/><path d="M16.2 7.2c1.1-.6 2.8-.4 3.9.4l-2.6 7c-.5.3-1.1.3-1.7-.1l.4-7.3Z" fill="#ff9eb5"/><circle cx="16.4" cy="17.8" r="1.6" fill="#ff9eb5"/></g><path d="M3.5 7.4c1.2-.8 2.9-.9 3.9-.3l.5 7.2c-.6.4-1.2.4-1.7.1L3.5 7.4Z" stroke="#441620" stroke-width="1.15" stroke-linejoin="round"/><circle cx="7.4" cy="17.8" r="1.6" stroke="#441620" stroke-width="1.15"/><path d="M9.6 3.4c1.5-.6 3.4-.6 4.7 0l-1.1 9.5c-.6.3-1.4.3-2 0L9.6 3.4Z" stroke="#441620" stroke-width="1.15" stroke-linejoin="round"/><circle cx="12.2" cy="16.4" r="1.75" stroke="#441620" stroke-width="1.15"/><path d="M16.2 7.2c1.1-.6 2.8-.4 3.9.4l-2.6 7c-.5.3-1.1.3-1.7-.1l.4-7.3Z" stroke="#441620" stroke-width="1.15" stroke-linejoin="round"/><circle cx="16.4" cy="17.8" r="1.6" stroke="#441620" stroke-width="1.15"/></svg>'
  },
  {
    id: 'idea-bulb', label: 'Sunburst Bulb', group: 'Ideas, Tech & Symbols',
    path: '<path d="M10 5.4a3.6 3.6 0 0 0-2.1 6.5c.4.3.6.8.6 1.3h3c0-.5.2-1 .6-1.3A3.6 3.6 0 0 0 10 5.4Z"/><path d="M8.5 14.9h3M9 16.6h2M10 2.2v1.3M4.8 4.4l1 1M15.2 4.4l-1 1M2.7 9.2h1.4M15.9 9.2h1.4M4.8 13.8l1-1M15.2 13.8l-1-1"/>'
  },
  {
    id: 'team-chat', label: 'Team Chat', group: 'People & Comms',
    path: '<circle cx="10" cy="6.2" r="2.6"/><path d="M4.6 8.3a1.9 1.9 0 1 0 0-3.8 1.9 1.9 0 0 0 0 3.8Zm10.8 0a1.9 1.9 0 1 0 0-3.8 1.9 1.9 0 0 0 0 3.8Z"/><circle cx="10" cy="12.6" r="1.4"/><path d="M7.5 17c.3-1.5 1.2-2.2 2.5-2.2s2.2.7 2.5 2.2"/><circle cx="5.2" cy="13.2" r="1.1"/><path d="M3.2 17c.2-1.2 1-1.8 2-1.8"/><circle cx="14.8" cy="13.2" r="1.1"/><path d="M16.8 17c-.2-1.2-1-1.8-2-1.8"/>'
  },
  {
    id: 'gears-search', label: 'Gears Search', group: 'Ideas, Tech & Symbols',
    path: '<circle cx="12.2" cy="8.2" r="3.2"/><path d="m14.6 10.6 2.8 2.8"/><circle cx="6.2" cy="7.2" r="1.7"/><path d="M6.2 4.4v.9M6.2 9.1v.9M3.4 7.2h.9M8.1 7.2h.9"/><circle cx="6.8" cy="13.8" r="2"/><path d="M6.8 10.6v1M6.8 16v1M3.6 13.8h1M9 13.8h1"/>'
  },
  {
    id: 'bar-growth', label: 'Growth Chart', group: 'Work, Time & Money',
    path: '<path d="M3 16.5h14M5 14v-3.5M8.3 14V9.2M11.7 14V7.8M15 14V6.2"/><path d="M4.5 9.2 8.2 6.8 11.7 7.6 15.4 4.2"/><circle cx="15.4" cy="4.2" r="1" fill="currentColor" stroke="none"/>'
  },
  {
    id: 'globe-grid', label: 'Wireframe Globe', group: 'Ideas, Tech & Symbols',
    path: '<circle cx="10" cy="10" r="6.8"/><ellipse cx="10" cy="10" rx="3.4" ry="6.8"/><path d="M3.4 10h13.2M4.3 6.6h11.4M4.3 13.4h11.4M10 3.2v13.6"/>'
  },
  {
    id: 'calendar-check', label: 'Calendar Check', group: 'Work, Time & Money',
    path: '<rect x="3.2" y="4.8" width="11.2" height="10.8" rx="1.6"/><path d="M3.2 8.2h11.2M6.2 3.2v2.4M11.4 3.2v2.4M6 11h1.2M9.5 11h1.2M6 13.4h1.2"/><circle cx="14.6" cy="14.4" r="3" fill="var(--widget-color, currentColor)" fill-opacity="0.25" stroke="currentColor"/><path d="m13.3 14.4.9.9 1.8-1.9"/>'
  },
  {
    id: 'coin-stacks', label: 'Coin Stacks', group: 'Work, Time & Money',
    path: '<ellipse cx="7.4" cy="6.6" rx="3.6" ry="1.5"/><path d="M3.8 6.6v7.6c0 .8 1.6 1.5 3.6 1.5s3.6-.7 3.6-1.5V6.6"/><path d="M3.8 9.2c0 .8 1.6 1.5 3.6 1.5s3.6-.7 3.6-1.5M3.8 11.8c0 .8 1.6 1.5 3.6 1.5s3.6-.7 3.6-1.5"/><ellipse cx="13.8" cy="10.2" rx="3" ry="1.3"/><path d="M10.8 10.2v4.4c0 .7 1.3 1.3 3 1.3s3-.6 3-1.3v-4.4M10.8 12.4c0 .7 1.3 1.3 3 1.3s3-.6 3-1.3"/>'
  },
  {
    id: 'team-group', label: 'Team Pyramid', group: 'People & Comms',
    path: '<circle cx="7.2" cy="6.4" r="1.6"/><path d="M4.8 10.4c.3-1.4 1.2-2.1 2.4-2.1s2.1.7 2.4 2.1"/><circle cx="12.8" cy="6.4" r="1.6"/><path d="M10.4 10.4c.3-1.4 1.2-2.1 2.4-2.1s2.1.7 2.4 2.1"/><circle cx="4.8" cy="12.6" r="1.4"/><path d="M2.6 16.4c.3-1.3 1-1.9 2.2-1.9s1.9.6 2.2 1.9"/><circle cx="10" cy="12.6" r="1.4"/><path d="M7.8 16.4c.3-1.3 1-1.9 2.2-1.9s1.9.6 2.2 1.9"/><circle cx="15.2" cy="12.6" r="1.4"/><path d="M13 16.4c.3-1.3 1-1.9 2.2-1.9s1.9.6 2.2 1.9"/>'
  },
  {
    id: 'flower-blossom', label: 'Pastel Blossom', legacyStickerOnly: true,
    path: '<circle cx="10" cy="10" r="2.1"/><circle cx="10" cy="5.6" r="2.2"/><circle cx="14.2" cy="8.6" r="2.2"/><circle cx="12.6" cy="13.6" r="2.2"/><circle cx="7.4" cy="13.6" r="2.2"/><circle cx="5.8" cy="8.6" r="2.2"/>',
    rawSvg: '<svg viewBox="0 0 22 22" fill="none" aria-hidden="true"><path d="M6.4 6.2C4.2 3.8 2.6 3.5 3.3 6.2c.5 1.8 2.2 2.4 3.5 2.1Z" fill="#a7d7a9" stroke="#2f2d2a" stroke-width="1.05"/><g fill="#fbcfe0" stroke="#2f2d2a" stroke-width="1.05"><circle cx="11" cy="6.2" r="2.7"/><circle cx="15.6" cy="9.5" r="2.7"/><circle cx="13.8" cy="14.9" r="2.7"/><circle cx="8.2" cy="14.9" r="2.7"/><circle cx="6.4" cy="9.5" r="2.7"/></g><circle cx="11" cy="11" r="2.4" fill="#ffe169" stroke="#2f2d2a" stroke-width="1.05"/></svg>'
  }
];
const CARD_ICON_MAP = Object.fromEntries(CARD_ICONS.map(ic => [ic.id, ic]));
const VALID_ICONS = CARD_ICONS.map(ic => ic.id);
const PICKER_ICONS = CARD_ICONS
  .filter(ic => !ic.legacyStickerOnly)
  .map(ic => ({ id: ic.id, label: ic.label, category: 'icon', group: ic.group || '', defaultAnchor: 'inline' }));
const ATTACHMENT_CATALOGS = {
  badge: PICKER_BADGES,
  mount: PICKER_MOUNTS,
  sticker: PICKER_STICKERS,
  icon: PICKER_ICONS
};
const VALID_ATTACHMENT_TYPES = {
  badge: PICKER_BADGES.map(x => x.id),
  mount: PICKER_MOUNTS.map(x => x.id),
  sticker: PICKER_STICKERS.map(x => x.id),
  icon: PICKER_ICONS.map(x => x.id).filter(id => id !== 'none')
};
let svgPatternSeq = 0;

function usesSvgCard(st, n = null) {
  if (!st) return false;
  if (SVG_SHAPES.has(st.shape) || SVG_EFFECTS.has(st.shadow)) return true;
  if (st.paper && st.paper !== 'none') return true;
  if (st.edgeCut && st.edgeCut !== 'smooth') return true;
  if (SVG_BORDER_STYLES.has(st.borderStyle)) return true;
  if (st.titleHighlight === 'quote-corners') return true;
  const atts = (n && Array.isArray(n.attachments)) ? n.attachments : (Array.isArray(st.attachments) ? st.attachments : null);
  if (atts && atts.some(a => a && a.category === 'mount' && FRAME_MOUNT_TYPES.has(a.type))) return true;
  return false;
}


// Exact outer intersection point between two clockwise-adjacent overlapping circles (screen coords: y down)
function circleOuterIntersection(c1, c2) {
  const dx = c2.x - c1.x;
  const dy = c2.y - c1.y;
  const d = Math.hypot(dx, dy);
  if (d < 1e-4) return { x: c1.x, y: c1.y - c1.r };
  let r1 = c1.r;
  let r2 = c2.r;
  if (d >= r1 + r2 - 0.6) {
    const scale = (d + 1.8) / (r1 + r2);
    r1 *= scale;
    r2 *= scale;
  } else if (d <= Math.abs(r1 - r2) + 0.6) {
    const nx = dy / d;
    const ny = -dx / d;
    const mr = Math.min(r1, r2);
    return { x: (c1.x + c2.x) / 2 + nx * mr, y: (c1.y + c2.y) / 2 + ny * mr };
  }
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
  const mx = c1.x + (a * dx) / d;
  const my = c1.y + (a * dy) / d;
  return {
    x: mx + (h * dy) / d,
    y: my - (h * dx) / d
  };
}

// Ensure every adjacent circle pair overlaps cleanly before tracing circular arcs
function ensureCircleOverlap(circles, closed = true) {
  const n = circles.length;
  const count = closed ? n : n - 1;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < count; i++) {
      const a = circles[i];
      const b = circles[(i + 1) % n];
      const d = Math.hypot(b.x - a.x, b.y - a.y);
      const minSum = d * 1.18;
      if (a.r + b.r < minSum) {
        const boost = (minSum - (a.r + b.r)) * 0.52;
        a.r += boost;
        b.r += boost;
      }
      if (Math.abs(a.r - b.r) > d * 0.78) {
        if (a.r > b.r) b.r = Math.max(b.r, a.r - d * 0.72);
        else a.r = Math.max(a.r, b.r - d * 0.72);
      }
    }
  }
  return circles;
}

function circlesToClosedCloudPath(rawCircles) {
  if (!rawCircles || rawCircles.length < 3) return '';
  const circles = ensureCircleOverlap(rawCircles.map(c => ({ x: c.x, y: c.y, r: c.r })), true);
  const n = circles.length;
  const cusps = new Array(n);
  for (let i = 0; i < n; i++) {
    cusps[i] = circleOuterIntersection(circles[i], circles[(i + 1) % n]);
  }
  const start = cusps[n - 1];
  let d = `M ${start.x.toFixed(1)} ${start.y.toFixed(1)}`;
  const TAU = Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const c = circles[i];
    const p1 = cusps[(i - 1 + n) % n];
    const p2 = cusps[i];
    const a1 = Math.atan2(p1.y - c.y, p1.x - c.x);
    const a2 = Math.atan2(p2.y - c.y, p2.x - c.x);
    const sweep = (((a2 - a1) % TAU) + TAU) % TAU;
    const largeArc = sweep > Math.PI ? 1 : 0;
    const r = Math.max(c.r, Math.hypot(p2.x - p1.x, p2.y - p1.y) * 0.505);
    d += ` A ${r.toFixed(1)} ${r.toFixed(1)} 0 ${largeArc} 1 ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d + ' Z';
}

// Arc-length uniform sampler along a closed polyline so puffs stay circular and evenly spaced at any aspect ratio
function sampleClosedPolyline(pts, count) {
  const cum = [0];
  let total = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    total += Math.hypot(b.x - a.x, b.y - a.y);
    cum.push(total);
  }
  const out = [];
  if (total < 1e-4) return out;
  for (let k = 0; k < count; k++) {
    const target = (k / count) * total;
    let lo = 0;
    let hi = pts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid + 1] < target) lo = mid + 1;
      else hi = mid;
    }
    const segLen = Math.max(1e-4, cum[lo + 1] - cum[lo]);
    const t = (target - cum[lo]) / segLen;
    const a = pts[lo];
    const b = pts[(lo + 1) % pts.length];
    out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  }
  return out;
}

function buildFluffyCloudCircles(x0, y0, x1, y1) {
  const w = Math.max(60, x1 - x0);
  const h = Math.max(40, y1 - y0);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const baseR = Math.max(12, Math.min(24, Math.min(w, h) * 0.22));
  const rx = Math.max(12, w / 2 - baseR * 1.05);
  const ry = Math.max(7, h / 2 - baseR * 1.05);
  // Dense clockwise plump superellipse polyline starting at left (-PI) for generous corner room
  const dense = [];
  const steps = 180;
  for (let i = 0; i < steps; i++) {
    const th = -Math.PI + (i / steps) * Math.PI * 2;
    const ct = Math.cos(th);
    const st = Math.sin(th);
    const sx = Math.sign(ct) * Math.pow(Math.abs(ct), 0.78);
    const sy = Math.sign(st) * Math.pow(Math.abs(st), 0.84);
    dense.push({ x: cx + sx * rx, y: cy + sy * ry });
  }
  const perim = Math.PI * (3 * (rx + ry) - Math.sqrt(Math.max(0, (3 * rx + ry) * (rx + 3 * ry))));
  const count = Math.max(8, Math.min(20, Math.round(perim / (baseR * 1.32))));
  const centers = sampleClosedPolyline(dense, count);
  return centers.map((pt, i) => {
    const normY = (pt.y - cy) / Math.max(1, ry);
    const crownBoost = normY < 0 ? 1 + 0.14 * (-normY) : 1 - 0.04 * normY;
    const rhythm = 1 + 0.06 * Math.sin(i * 2.1 + 0.5);
    const r = baseR * crownBoost * rhythm;
    // Keep puff cleanly within card bounds
    const px = Math.min(x1 - r, Math.max(x0 + r, pt.x));
    const py = Math.min(y1 - r, Math.max(y0 + r, pt.y));
    return { x: px, y: py, r };
  });
}

function buildClassicFlatCloudPath(x0, y0, x1, y1) {
  // Iconic crisp flat-bottom vector cloud with circular endcaps & graduated top domes
  const w = Math.max(70, x1 - x0);
  const h = Math.max(44, y1 - y0);
  const yBase = y1;
  const rEnd = Math.max(12, Math.min(22, h * 0.29, w * 0.17));
  const leftCap = { x: x0 + rEnd, y: yBase - rEnd, r: rEnd };
  const rightCap = { x: x1 - rEnd, y: yBase - rEnd, r: rEnd };
  const span = Math.max(20, rightCap.x - leftCap.x);
  const domeCount = Math.max(3, Math.min(7, Math.round(span / (rEnd * 1.48)) + 1));
  const rMax = Math.max(rEnd * 1.12, Math.min(h * 0.44, (span / domeCount) * 0.96, 36));
  const domes = [];
  for (let i = 0; i < domeCount; i++) {
    const t = (i + 0.5) / domeCount;
    const arch = Math.sin(Math.PI * t);
    const asym = 1 + 0.05 * Math.sin(t * Math.PI * 2);
    const r = (rEnd * 0.88 + (rMax - rEnd * 0.88) * Math.pow(arch, 0.72)) * asym;
    const x = leftCap.x + span * t;
    const topTarget = y0 + r + (1 - arch) * Math.max(4, (yBase - rEnd - y0 - r) * 0.58);
    const y = Math.min(yBase - r - 2, Math.max(y0 + r, topTarget));
    domes.push({ x, y, r });
  }
  const chain = ensureCircleOverlap([leftCap, ...domes, rightCap], false);
  // Keep endcaps strictly tangent to flat baseline
  chain[0].y = yBase - chain[0].r;
  chain[chain.length - 1].y = yBase - chain[chain.length - 1].r;
  const cusps = [];
  for (let i = 0; i < chain.length - 1; i++) {
    cusps.push(circleOuterIntersection(chain[i], chain[i + 1]));
  }
  const TAU = Math.PI * 2;
  const startPt = { x: chain[0].x, y: yBase };
  const endPt = { x: chain[chain.length - 1].x, y: yBase };
  let d = `M ${startPt.x.toFixed(1)} ${startPt.y.toFixed(1)}`;
  for (let i = 0; i < chain.length; i++) {
    const c = chain[i];
    const p1 = i === 0 ? startPt : cusps[i - 1];
    const p2 = i === chain.length - 1 ? endPt : cusps[i];
    const a1 = Math.atan2(p1.y - c.y, p1.x - c.x);
    const a2 = Math.atan2(p2.y - c.y, p2.x - c.x);
    const sweep = (((a2 - a1) % TAU) + TAU) % TAU;
    const largeArc = sweep > Math.PI ? 1 : 0;
    const r = Math.max(c.r, Math.hypot(p2.x - p1.x, p2.y - p1.y) * 0.505);
    d += ` A ${r.toFixed(1)} ${r.toFixed(1)} 0 ${largeArc} 1 ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d + ` L ${startPt.x.toFixed(1)} ${startPt.y.toFixed(1)} Z`;
}

function buildScallopFramePath(x0, y0, x1, y1) {
  // Plump hand-drawn scalloped rectangular pillow frame with circular puffs on all 4 sides
  const w = Math.max(60, x1 - x0);
  const h = Math.max(40, y1 - y0);
  const baseR = Math.max(9.5, Math.min(15.5, Math.min(w, h) * 0.165));
  const lx = x0 + baseR * 1.04;
  const rx = x1 - baseR * 1.04;
  const ty = y0 + baseR * 1.04;
  const by = y1 - baseR * 1.04;
  const cr = Math.min(14, Math.max(4, (rx - lx) * 0.16, (by - ty) * 0.2));
  // Build dense clockwise rounded-rect polyline
  const dense = [];
  function addArc(ax, ay, rad, aStart, aEnd, segs) {
    for (let i = 0; i <= segs; i++) {
      const a = aStart + (aEnd - aStart) * (i / segs);
      dense.push({ x: ax + Math.cos(a) * rad, y: ay + Math.sin(a) * rad });
    }
  }
  addArc(lx + cr, ty + cr, cr, Math.PI, Math.PI * 1.5, 8);
  addArc(rx - cr, ty + cr, cr, Math.PI * 1.5, Math.PI * 2, 8);
  addArc(rx - cr, by - cr, cr, 0, Math.PI * 0.5, 8);
  addArc(lx + cr, by - cr, cr, Math.PI * 0.5, Math.PI, 8);

  const perim = 2 * ((rx - lx) + (by - ty));
  const count = Math.max(10, Math.min(28, Math.round(perim / (baseR * 1.38))));
  const centers = sampleClosedPolyline(dense, count);
  const circles = centers.map((pt, i) => {
    const r = baseR * (1 + 0.055 * Math.sin(i * 2.7 + 0.8));
    return { x: pt.x, y: pt.y, r };
  });
  return circlesToClosedCloudPath(circles);
}

function buildCloudPath(x0, y0, x1, y1) {
  return circlesToClosedCloudPath(buildFluffyCloudCircles(x0, y0, x1, y1));
}

function buildWavyPath(x0, y0, x1, y1) {
  return buildScallopFramePath(x0, y0, x1, y1);
}

function buildRoundedRectPath(x, y, w, h, r) {
  const cw = Math.max(4, w);
  const ch = Math.max(4, h);
  const rad = Math.max(0, Math.min(r, cw / 2, ch / 2));
  if (rad <= 0.1) {
    return `M ${x.toFixed(1)} ${y.toFixed(1)} L ${(x + cw).toFixed(1)} ${y.toFixed(1)} L ${(x + cw).toFixed(1)} ${(y + ch).toFixed(1)} L ${x.toFixed(1)} ${(y + ch).toFixed(1)} Z`;
  }
  const x2 = x + cw;
  const y2 = y + ch;
  return `M ${(x + rad).toFixed(1)} ${y.toFixed(1)} L ${(x2 - rad).toFixed(1)} ${y.toFixed(1)} A ${rad.toFixed(1)} ${rad.toFixed(1)} 0 0 1 ${x2.toFixed(1)} ${(y + rad).toFixed(1)} L ${x2.toFixed(1)} ${(y2 - rad).toFixed(1)} A ${rad.toFixed(1)} ${rad.toFixed(1)} 0 0 1 ${(x2 - rad).toFixed(1)} ${y2.toFixed(1)} L ${(x + rad).toFixed(1)} ${y2.toFixed(1)} A ${rad.toFixed(1)} ${rad.toFixed(1)} 0 0 1 ${x.toFixed(1)} ${(y2 - rad).toFixed(1)} L ${x.toFixed(1)} ${(y + rad).toFixed(1)} A ${rad.toFixed(1)} ${rad.toFixed(1)} 0 0 1 ${(x + rad).toFixed(1)} ${y.toFixed(1)} Z`;
}

function buildOvalPath(x0, y0, x1, y1) {
  const rx = Math.max(8, (x1 - x0) / 2);
  const ry = Math.max(8, (y1 - y0) / 2);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  return `M ${(cx - rx).toFixed(1)} ${cy.toFixed(1)} A ${rx.toFixed(1)} ${ry.toFixed(1)} 0 1 0 ${(cx + rx).toFixed(1)} ${cy.toFixed(1)} A ${rx.toFixed(1)} ${ry.toFixed(1)} 0 1 0 ${(cx - rx).toFixed(1)} ${cy.toFixed(1)} Z`;
}

function buildBannerPath(w, h) {
  const p = 1.5;
  const tip = Math.min(24, Math.max(13, Math.round(h * 0.36)));
  const rightEdge = Math.max(p + 20, w - p - tip);
  return `M ${p} ${p} L ${rightEdge.toFixed(1)} ${p} L ${(w - p).toFixed(1)} ${(h / 2).toFixed(1)} L ${rightEdge.toFixed(1)} ${(h - p).toFixed(1)} L ${p} ${(h - p).toFixed(1)} Z`;
}

function buildBurstPath(x0, y0, x1, y1) {
  // Concave-arc comic starburst with arc-length uniform spikes so it stays crisp at any aspect ratio
  const w = Math.max(64, x1 - x0);
  const h = Math.max(44, y1 - y0);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const rx = Math.max(24, w / 2 - 2);
  const ry = Math.max(18, h / 2 - 2);
  const depth = Math.max(7.5, Math.min(15, Math.min(w, h) * 0.165));
  const irx = Math.max(14, rx - depth);
  const iry = Math.max(10, ry - depth * 0.92);

  const dense = [];
  const steps = 180;
  for (let i = 0; i < steps; i++) {
    const a = -Math.PI + (i / steps) * Math.PI * 2;
    dense.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
  }
  const perim = Math.PI * (3 * (rx + ry) - Math.sqrt(Math.max(0, (3 * rx + ry) * (rx + 3 * ry))));
  const count = Math.max(10, Math.min(18, Math.round(perim / 44)));
  const sampled = sampleClosedPolyline(dense, count);
  const tips = sampled.map((pt, i) => {
    const boost = 1 + 0.045 * Math.sin(i * 2.5 + 0.6);
    const tx = cx + (pt.x - cx) * boost;
    const ty = cy + (pt.y - cy) * boost;
    return {
      x: Math.min(x1, Math.max(x0, tx)),
      y: Math.min(y1, Math.max(y0, ty))
    };
  });

  let d = `M ${tips[0].x.toFixed(1)} ${tips[0].y.toFixed(1)}`;
  for (let i = 0; i < tips.length; i++) {
    const a = tips[i];
    const b = tips[(i + 1) % tips.length];
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const ang = Math.atan2((my - cy) / Math.max(1, ry), (mx - cx) / Math.max(1, rx));
    const vJitter = 1 - 0.04 * Math.cos(i * 1.9);
    const vx = cx + Math.cos(ang) * irx * vJitter;
    const vy = cy + Math.sin(ang) * iry * vJitter;
    d += ` Q ${vx.toFixed(1)} ${vy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  }
  return d + ' Z';
}

function buildOffsetBrokenOutlinePath(x, y, w, h, r) {
  const cw = Math.max(24, w);
  const ch = Math.max(20, h);
  const rad = Math.max(0, Math.min(r, cw / 3, ch / 2));
  const x2 = x + cw;
  const y2 = y + ch;
  const gap = Math.min(10, Math.max(5, (cw - 2 * rad) * 0.14));
  const topBreak = x + rad + Math.min(28, Math.max(6, (cw - 2 * rad - gap) * 0.22));
  const botBreak = x2 - rad - Math.min(28, Math.max(6, (cw - 2 * rad - gap) * 0.22));

  const p1 = rad > 0.1
    ? `M ${(topBreak + gap).toFixed(1)} ${y.toFixed(1)} L ${(x2 - rad).toFixed(1)} ${y.toFixed(1)} A ${rad.toFixed(1)} ${rad.toFixed(1)} 0 0 1 ${x2.toFixed(1)} ${(y + rad).toFixed(1)} L ${x2.toFixed(1)} ${(y2 - rad).toFixed(1)} A ${rad.toFixed(1)} ${rad.toFixed(1)} 0 0 1 ${(x2 - rad).toFixed(1)} ${y2.toFixed(1)} L ${botBreak.toFixed(1)} ${y2.toFixed(1)}`
    : `M ${(topBreak + gap).toFixed(1)} ${y.toFixed(1)} L ${x2.toFixed(1)} ${y.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)} L ${botBreak.toFixed(1)} ${y2.toFixed(1)}`;

  const p2 = rad > 0.1
    ? `M ${(botBreak - gap).toFixed(1)} ${y2.toFixed(1)} L ${(x + rad).toFixed(1)} ${y2.toFixed(1)} A ${rad.toFixed(1)} ${rad.toFixed(1)} 0 0 1 ${x.toFixed(1)} ${(y2 - rad).toFixed(1)} L ${x.toFixed(1)} ${(y + rad).toFixed(1)} A ${rad.toFixed(1)} ${rad.toFixed(1)} 0 0 1 ${(x + rad).toFixed(1)} ${y.toFixed(1)} L ${topBreak.toFixed(1)} ${y.toFixed(1)}`
    : `M ${(botBreak - gap).toFixed(1)} ${y2.toFixed(1)} L ${x.toFixed(1)} ${y2.toFixed(1)} L ${x.toFixed(1)} ${y.toFixed(1)} L ${topBreak.toFixed(1)} ${y.toFixed(1)}`;

  return `${p1} ${p2}`;
}

function buildQuoteOutlinePath(x, y, w, h, r) {
  const cw = Math.max(40, w);
  const ch = Math.max(28, h);
  const rad = Math.max(4, Math.min(r, cw / 4, ch / 2.6));
  const x2 = x + cw;
  const y2 = y + ch;
  const cutX = Math.min(25, Math.max(18, cw * 0.15));
  const cutY = Math.min(18, Math.max(rad + 3, ch * 0.34));

  const upperRight = `M ${(x + cutX).toFixed(1)} ${y.toFixed(1)} L ${(x2 - rad).toFixed(1)} ${y.toFixed(1)} A ${rad.toFixed(1)} ${rad.toFixed(1)} 0 0 1 ${x2.toFixed(1)} ${(y + rad).toFixed(1)} L ${x2.toFixed(1)} ${(y2 - cutY).toFixed(1)}`;
  const lowerLeft = `M ${(x2 - cutX).toFixed(1)} ${y2.toFixed(1)} L ${(x + rad).toFixed(1)} ${y2.toFixed(1)} A ${rad.toFixed(1)} ${rad.toFixed(1)} 0 0 1 ${x.toFixed(1)} ${(y2 - rad).toFixed(1)} L ${x.toFixed(1)} ${(y + cutY).toFixed(1)}`;
  return `${upperRight} ${lowerLeft}`;
}

function quoteMarksMarkup(x, y, w, h, color) {
  // Crisp geometric editorial opening/closing double quotes aligned with buildQuoteOutlinePath cutouts
  const openX = x + 1.5;
  const openY = y - 1.5;
  const closeX = x + w - 16.5;
  const closeY = y + h - 8.5;
  const openGlyph = `<g transform="translate(${openX.toFixed(1)}, ${openY.toFixed(1)})" fill="${color}"><path d="M0 4.6C0 2 1.7.4 4.4 0l.7 1.5C3.5 2 2.9 2.9 2.9 4h1.9v4.5H0V4.6Zm7.2 0C7.2 2 8.9.4 11.6 0l.7 1.5c-1.6.5-2.2 1.4-2.2 2.5H12v4.5H7.2V4.6Z"/></g>`;
  const closeGlyph = `<g transform="translate(${closeX.toFixed(1)}, ${closeY.toFixed(1)})" fill="${color}"><path d="M0 0h4.8v3.9c0 2.6-1.7 4.2-4.4 4.6l-.7-1.5c1.6-.5 2.2-1.4 2.2-2.5H0V0Zm7.2 0H12v3.9c0 2.6-1.7 4.2-4.4 4.6l-.7-1.5c1.6-.5 2.2-1.4 2.2-2.5H7.2V0Z"/></g>`;
  return openGlyph + closeGlyph;
}

function buildParallelogramPath(w, h) {
  const p = 1.5;
  const skew = Math.min(20, Math.max(11, Math.round(h * 0.25)));
  return `M ${(p + skew).toFixed(1)} ${p} L ${(w - p).toFixed(1)} ${p} L ${(w - p - skew).toFixed(1)} ${(h - p).toFixed(1)} L ${p} ${(h - p).toFixed(1)} Z`;
}

function buildHexagonPath(w, h) {
  const p = 1.5;
  const tip = Math.min(22, Math.max(12, Math.round(Math.min(w * 0.14, h * 0.42))));
  const midY = h / 2;
  return `M ${(p + tip).toFixed(1)} ${p} L ${(w - p - tip).toFixed(1)} ${p} L ${(w - p).toFixed(1)} ${midY.toFixed(1)} L ${(w - p - tip).toFixed(1)} ${(h - p).toFixed(1)} L ${(p + tip).toFixed(1)} ${(h - p).toFixed(1)} L ${p} ${midY.toFixed(1)} Z`;
}

function buildRibbonPath(w, h) {
  const p = 1.5;
  const notch = Math.min(18, Math.max(11, Math.round(h * 0.26)));
  const midY = h / 2;
  return `M ${p} ${p} L ${(w - p).toFixed(1)} ${p} L ${(w - p - notch).toFixed(1)} ${midY.toFixed(1)} L ${(w - p).toFixed(1)} ${(h - p).toFixed(1)} L ${p} ${(h - p).toFixed(1)} L ${(p + notch).toFixed(1)} ${midY.toFixed(1)} Z`;
}

function buildLeafPath(w, h) {
  const p = 1.5;
  const bigR = Math.min(28, Math.max(14, Math.round(Math.min(w, h) * 0.42)));
  const smR = 4;
  const x1 = p, y1 = p, x2 = w - p, y2 = h - p;
  return `M ${(x1 + bigR).toFixed(1)} ${y1} L ${(x2 - smR).toFixed(1)} ${y1} A ${smR} ${smR} 0 0 1 ${x2.toFixed(1)} ${(y1 + smR).toFixed(1)} L ${x2.toFixed(1)} ${(y2 - bigR).toFixed(1)} A ${bigR} ${bigR} 0 0 1 ${(x2 - bigR).toFixed(1)} ${y2.toFixed(1)} L ${(x1 + smR).toFixed(1)} ${y2.toFixed(1)} A ${smR} ${smR} 0 0 1 ${x1} ${(y2 - smR).toFixed(1)} L ${x1} ${(y1 + bigR).toFixed(1)} A ${bigR} ${bigR} 0 0 1 ${(x1 + bigR).toFixed(1)} ${y1} Z`;
}

function buildFolderPath(w, h) {
  const p = 1.5;
  const tabH = 12;
  const tabW = Math.min(Math.max(54, w * 0.36), Math.max(58, w - 34));
  const r = 9;
  const tr = 6;
  const x2 = w - p;
  const y2 = h - p;
  const bodyTop = p + tabH;
  return `M ${(p + tr).toFixed(1)} ${p} L ${(p + tabW - tr).toFixed(1)} ${p} Q ${(p + tabW).toFixed(1)} ${p} ${(p + tabW + 4).toFixed(1)} ${(p + 4).toFixed(1)} L ${(p + tabW + 10).toFixed(1)} ${bodyTop.toFixed(1)} L ${(x2 - r).toFixed(1)} ${bodyTop.toFixed(1)} Q ${x2.toFixed(1)} ${bodyTop.toFixed(1)} ${x2.toFixed(1)} ${(bodyTop + r).toFixed(1)} L ${x2.toFixed(1)} ${(y2 - r).toFixed(1)} Q ${x2.toFixed(1)} ${y2.toFixed(1)} ${(x2 - r).toFixed(1)} ${y2.toFixed(1)} L ${(p + r).toFixed(1)} ${y2.toFixed(1)} Q ${p} ${y2.toFixed(1)} ${p} ${(y2 - r).toFixed(1)} L ${p} ${(p + tr).toFixed(1)} Q ${p} ${p} ${(p + tr).toFixed(1)} ${p} Z`;
}

function buildTornPaperPath(w, h) {
  const p = 1.5;
  const x2 = w - p;
  const baseY = h - 7.5;
  const teeth = Math.max(7, Math.min(20, Math.round((w - 10) / 13)));
  let d = `M ${p} ${p} L ${x2.toFixed(1)} ${p} L ${x2.toFixed(1)} ${baseY.toFixed(1)}`;
  const span = x2 - p;
  for (let i = teeth - 1; i >= 0; i--) {
    const midX = p + ((i + 0.5) / teeth) * span;
    const endX = p + (i / teeth) * span;
    const dip = (i % 2 === 0 ? 5.6 : 4.2);
    const rise = (i % 3 === 0 ? 1.4 : 0.3);
    d += ` L ${midX.toFixed(1)} ${(baseY + dip).toFixed(1)} L ${endX.toFixed(1)} ${(baseY + rise).toFixed(1)}`;
  }
  return d + ' Z';
}

function buildBlobPath(w, h) {
  // Smooth organic pebble / hand-drawn blob hugging the card cleanly with gentle asymmetry
  const cx = w / 2;
  const cy = h / 2;
  const rx = Math.max(24, w / 2 - 4);
  const ry = Math.max(18, h / 2 - 4);
  const count = 12;
  const pts = [];
  for (let i = 0; i < count; i++) {
    const a = -Math.PI + (i / count) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const sx = Math.sign(ca) * Math.pow(Math.abs(ca), 0.78);
    const sy = Math.sign(sa) * Math.pow(Math.abs(sa), 0.84);
    const wobble = 1 + 0.048 * Math.sin(i * 2.1 + 0.4) + 0.025 * Math.cos(i * 3.3);
    pts.push({
      x: Math.min(w - 2.5, Math.max(2.5, cx + sx * rx * wobble)),
      y: Math.min(h - 2.5, Math.max(2.5, cy + sy * ry * wobble))
    });
  }
  const n = pts.length;
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const firstMid = mid(pts[n - 1], pts[0]);
  let d = `M ${firstMid.x.toFixed(1)} ${firstMid.y.toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const m = mid(curr, next);
    d += ` Q ${curr.x.toFixed(1)} ${curr.y.toFixed(1)} ${m.x.toFixed(1)} ${m.y.toFixed(1)}`;
  }
  return d + ' Z';
}

function buildWigglePath(w, h) {
  // Playful hand-drawn wavy comic card outline with rhythmic crests on all 4 sides
  const pad = 4.5;
  const lx = pad, rx = w - pad, ty = pad, by = h - pad;
  const amp = Math.min(4.2, Math.max(2.4, Math.min(w, h) * 0.048));
  const segX = Math.max(4, Math.min(12, Math.round((rx - lx) / 26)));
  const segY = Math.max(2, Math.min(8, Math.round((by - ty) / 24)));
  let d = `M ${lx.toFixed(1)} ${ty.toFixed(1)}`;
  for (let i = 0; i < segX; i++) {
    const x1 = lx + ((i + 0.5) / segX) * (rx - lx);
    const x2 = lx + ((i + 1) / segX) * (rx - lx);
    const cy = ty + (i % 2 === 0 ? -amp : amp);
    d += ` Q ${x1.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${ty.toFixed(1)}`;
  }
  for (let i = 0; i < segY; i++) {
    const y1 = ty + ((i + 0.5) / segY) * (by - ty);
    const y2 = ty + ((i + 1) / segY) * (by - ty);
    const cx = rx + (i % 2 === 0 ? amp : -amp);
    d += ` Q ${cx.toFixed(1)} ${y1.toFixed(1)} ${rx.toFixed(1)} ${y2.toFixed(1)}`;
  }
  for (let i = 0; i < segX; i++) {
    const x1 = rx - ((i + 0.5) / segX) * (rx - lx);
    const x2 = rx - ((i + 1) / segX) * (rx - lx);
    const cy = by + (i % 2 === 0 ? amp : -amp);
    d += ` Q ${x1.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${by.toFixed(1)}`;
  }
  for (let i = 0; i < segY; i++) {
    const y1 = by - ((i + 0.5) / segY) * (by - ty);
    const y2 = by - ((i + 1) / segY) * (by - ty);
    const cx = lx + (i % 2 === 0 ? -amp : amp);
    d += ` Q ${cx.toFixed(1)} ${y1.toFixed(1)} ${lx.toFixed(1)} ${y2.toFixed(1)}`;
  }
  return d + ' Z';
}

function buildBrushPath(w, h) {
  // Organic tapered highlighter / watercolor paint sweep path
  const p = 3;
  const x1 = p, x2 = w - p, y1 = p + 3, y2 = h - p - 3;
  const midX = w / 2;
  return `M ${(x1 + 8).toFixed(1)} ${(y1 + 2).toFixed(1)} C ${(w * 0.32).toFixed(1)} ${(y1 - 4).toFixed(1)}, ${(w * 0.72).toFixed(1)} ${(y1 + 3).toFixed(1)}, ${(x2 - 4).toFixed(1)} ${(y1 + 1).toFixed(1)} C ${(x2 + 2).toFixed(1)} ${(h * 0.36).toFixed(1)}, ${(x2 - 3).toFixed(1)} ${(h * 0.68).toFixed(1)}, ${(x2 - 9).toFixed(1)} ${(y2 - 1).toFixed(1)} C ${(w * 0.68).toFixed(1)} ${(y2 + 4).toFixed(1)}, ${(w * 0.3).toFixed(1)} ${(y2 - 3).toFixed(1)}, ${(x1 + 3).toFixed(1)} ${(y2 - 1).toFixed(1)} C ${(x1 - 2).toFixed(1)} ${(h * 0.64).toFixed(1)}, ${(x1 + 3).toFixed(1)} ${(h * 0.32).toFixed(1)}, ${(x1 + 8).toFixed(1)} ${(y1 + 2).toFixed(1)} Z`;
}

function buildHandDrawnRectPath(x, y, w, h, r) {
  const rx = Math.min(r, w / 2, h / 2);
  const x2 = x + w, y2 = y + h, mx = x + w * 0.5, my = y + h * 0.5;
  return (
    `M ${(x + rx).toFixed(1)} ${(y + 0.5).toFixed(1)} ` +
    `Q ${mx.toFixed(1)} ${(y - 1.4).toFixed(1)} ${(x2 - rx).toFixed(1)} ${(y + 0.4).toFixed(1)} ` +
    `Q ${(x2 + 0.8).toFixed(1)} ${(y + 0.2).toFixed(1)} ${(x2 - 0.3).toFixed(1)} ${(y + rx).toFixed(1)} ` +
    `Q ${(x2 + 1.3).toFixed(1)} ${my.toFixed(1)} ${(x2 - 0.5).toFixed(1)} ${(y2 - rx).toFixed(1)} ` +
    `Q ${(x2 + 0.4).toFixed(1)} ${(y2 + 0.8).toFixed(1)} ${(x2 - rx).toFixed(1)} ${(y2 - 0.4).toFixed(1)} ` +
    `Q ${mx.toFixed(1)} ${(y2 + 1.5).toFixed(1)} ${(x + rx).toFixed(1)} ${(y2 - 0.3).toFixed(1)} ` +
    `Q ${(x - 0.8).toFixed(1)} ${(y2 + 0.4).toFixed(1)} ${(x + 0.4).toFixed(1)} ${(y2 - rx).toFixed(1)} ` +
    `Q ${(x - 1.3).toFixed(1)} ${my.toFixed(1)} ${(x + 0.5).toFixed(1)} ${(y + rx).toFixed(1)} ` +
    `Q ${(x - 0.4).toFixed(1)} ${(y - 0.6).toFixed(1)} ${(x + rx).toFixed(1)} ${(y + 0.5).toFixed(1)} Z`
  );
}

function buildEdgeCutRectPath(edgeCut, x0, y0, w, h, straightLeft) {
  const x1 = x0 + w, y1 = y0 + h;
  if (edgeCut === 'hand-drawn') return buildHandDrawnRectPath(x0, y0, w, h, 10);
  if (edgeCut === 'torn') {
    const segX = Math.max(8, Math.round(w / 18));
    const segY = Math.max(4, Math.round(h / 20));
    let d = `M ${x0.toFixed(1)} ${y0.toFixed(1)} `;
    for (let i = 1; i <= segX; i++) d += `L ${(x0 + w * (i / segX)).toFixed(1)} ${(y0 + (i % 2 ? 1.8 : -1.4)).toFixed(1)} `;
    for (let i = 1; i <= segY; i++) d += `L ${(x1 + (i % 2 ? -1.4 : 1.8)).toFixed(1)} ${(y0 + h * (i / segY)).toFixed(1)} `;
    for (let i = segX - 1; i >= 0; i--) d += `L ${(x0 + w * (i / segX)).toFixed(1)} ${(y1 + (i % 2 ? -1.5 : 1.7)).toFixed(1)} `;
    if (straightLeft) d += `L ${x0.toFixed(1)} ${y0.toFixed(1)} `;
    else for (let i = segY - 1; i >= 0; i--) d += `L ${(x0 + (i % 2 ? 1.6 : -1.4)).toFixed(1)} ${(y0 + h * (i / segY)).toFixed(1)} `;
    return d + 'Z';
  }
  if (edgeCut === 'stamp') {
    const pitch = 13, nr = 3.2;
    const nx = Math.max(5, Math.round((w - 10) / pitch));
    const ny = Math.max(3, Math.round((h - 10) / pitch));
    const sx = (w - 8) / nx, sy = (h - 8) / ny;
    let d = `M ${x0.toFixed(1)} ${y0.toFixed(1)} L ${(x0 + 4).toFixed(1)} ${y0.toFixed(1)} `;
    for (let i = 0; i < nx; i++) { const cx = x0 + 4 + (i + 0.5) * sx; d += `L ${(cx - nr).toFixed(1)} ${y0.toFixed(1)} A ${nr} ${nr} 0 0 0 ${(cx + nr).toFixed(1)} ${y0.toFixed(1)} `; }
    d += `L ${x1.toFixed(1)} ${y0.toFixed(1)} L ${x1.toFixed(1)} ${(y0 + 4).toFixed(1)} `;
    for (let i = 0; i < ny; i++) { const cy = y0 + 4 + (i + 0.5) * sy; d += `L ${x1.toFixed(1)} ${(cy - nr).toFixed(1)} A ${nr} ${nr} 0 0 0 ${x1.toFixed(1)} ${(cy + nr).toFixed(1)} `; }
    d += `L ${x1.toFixed(1)} ${y1.toFixed(1)} L ${(x1 - 4).toFixed(1)} ${y1.toFixed(1)} `;
    for (let i = nx - 1; i >= 0; i--) { const cx = x0 + 4 + (i + 0.5) * sx; d += `L ${(cx + nr).toFixed(1)} ${y1.toFixed(1)} A ${nr} ${nr} 0 0 0 ${(cx - nr).toFixed(1)} ${y1.toFixed(1)} `; }
    d += `L ${x0.toFixed(1)} ${y1.toFixed(1)} `;
    if (!straightLeft) {
      d += `L ${x0.toFixed(1)} ${(y1 - 4).toFixed(1)} `;
      for (let i = ny - 1; i >= 0; i--) { const cy = y0 + 4 + (i + 0.5) * sy; d += `L ${x0.toFixed(1)} ${(cy + nr).toFixed(1)} A ${nr} ${nr} 0 0 0 ${x0.toFixed(1)} ${(cy - nr).toFixed(1)} `; }
    }
    return d + 'Z';
  }
  const amp = edgeCut === 'scalloped' ? 4.8 : 3.2;
  const nx = Math.max(5, Math.round(w / (edgeCut === 'scalloped' ? 20 : 24)));
  const ny = Math.max(3, Math.round(h / (edgeCut === 'scalloped' ? 20 : 24)));
  const sx = w / nx, sy = h / ny;
  let d = `M ${x0.toFixed(1)} ${y0.toFixed(1)} `;
  for (let i = 0; i < nx; i++) {
    const dir = edgeCut === 'scalloped' ? -amp : (i % 2 === 0 ? -amp : amp);
    d += `Q ${(x0 + (i + 0.5) * sx).toFixed(1)} ${(y0 + dir).toFixed(1)} ${(x0 + (i + 1) * sx).toFixed(1)} ${y0.toFixed(1)} `;
  }
  for (let i = 0; i < ny; i++) {
    const dir = edgeCut === 'scalloped' ? amp : (i % 2 === 0 ? amp : -amp);
    d += `Q ${(x1 + dir).toFixed(1)} ${(y0 + (i + 0.5) * sy).toFixed(1)} ${x1.toFixed(1)} ${(y0 + (i + 1) * sy).toFixed(1)} `;
  }
  for (let i = nx - 1; i >= 0; i--) {
    const dir = edgeCut === 'scalloped' ? amp : (i % 2 === 0 ? amp : -amp);
    d += `Q ${(x0 + (i + 0.5) * sx).toFixed(1)} ${(y1 + dir).toFixed(1)} ${(x0 + i * sx).toFixed(1)} ${y1.toFixed(1)} `;
  }
  if (!straightLeft) {
    for (let i = ny - 1; i >= 0; i--) {
      const dir = edgeCut === 'scalloped' ? -amp : (i % 2 === 0 ? -amp : amp);
      d += `Q ${(x0 + dir).toFixed(1)} ${(y0 + (i + 0.5) * sy).toFixed(1)} ${x0.toFixed(1)} ${(y0 + i * sy).toFixed(1)} `;
    }
  }
  return d + 'Z';
}

function cardShapeSVG(shape, w, h, st, isRoot, attachments = null) {
  const attList = Array.isArray(attachments) ? attachments : (Array.isArray(st?.attachments) ? st.attachments : []);
  if (!usesSvgCard({ ...st, shape }, attList.length ? { attachments: attList } : null)) return '';
  // Normalize legacy frame-as-shape values cleanly into base shape + orthogonal effect
  let baseShape = shape;
  let effect = st.shadow || 'none';
  if (shape === 'offset-line') { baseShape = 'rounded'; if (effect === 'none') effect = 'shift'; }
  else if (shape === 'quote') { baseShape = 'rounded'; if (effect === 'none') effect = 'quote'; }
  else if (shape === 'quote-double') { baseShape = 'rounded'; if (effect === 'none') effect = 'dual'; }
  else if (shape === 'cloud-stitch') { baseShape = 'cloud'; if (effect === 'none') effect = 'stitch'; }

  const hasMount = (t) => attList.some(a => a && a.category === 'mount' && a.type === t);
  const hasSticker = (t) => attList.some(a => a && a.category === 'sticker' && a.type === t);
  const hasSpiralMount = hasMount('spiral-binding');
  const hasFilmstripMount = hasMount('filmstrip-frame');
  const hasBrowserMount = hasMount('browser-frame');
  const hasBulbCrest = attList.some(a => a && a.category === 'sticker' && a.type === 'lightbulb-crest' && (!a.anchor || a.anchor.startsWith('top')));

  // Zero double-rendering: suppress legacy effects when equivalent modular attachment/style is active
  if (effect === 'tape' && (hasMount('top-tape') || hasMount('corner-tape') || hasMount('washi-diagonal'))) effect = 'none';
  if (effect === 'hud' && (hasMount('tech-corners') || hasMount('photo-corners'))) effect = 'none';
  if (effect === 'sparkle' && hasSticker('sparkles')) effect = 'none';
  if (effect === 'stitch' && st.borderStyle === 'stitched') effect = 'none';
  if (effect === 'quote' && st.titleHighlight === 'quote-corners') effect = 'none';

  const fill = st.fill === 'transparent' ? 'none' : (st.fill === 'glass' ? 'rgba(255,255,255,0.72)' : (st.fill || '#ffffff'));
  const strokeColor = st.borderStyle === 'none'
    ? 'none'
    : (st.borderColor || (isRoot ? '#0f1115' : '#cfd4dc'));
  const effectiveInk = strokeColor === 'none' ? '#0f1115' : strokeColor;
  const sw = st.borderStyle === 'none' ? 0 : st.borderWidth;
  const dash = st.borderStyle === 'dashed'
    ? 'stroke-dasharray="6 4"'
    : (st.borderStyle === 'dotted' ? 'stroke-dasharray="2 3.5"' : '');
  const shadowCol = st.shadowColor || '#0f1115';
  const accentCol = st.widgetColor || (shadowCol.toLowerCase() !== '#0f1115' ? shadowCol : effectiveInk);
  const edgeCut = VALID_EDGE_CUTS.includes(st.edgeCut) ? st.edgeCut : 'smooth';
  const paper = VALID_PAPERS.includes(st.paper) ? st.paper : 'none';
  const paperCol = st.paperColor || accentCol;
  const xStart = hasSpiralMount ? 10 : 1.5;
  const bodyW = Math.max(30, w - xStart - 1.5);

  // Compensate offset effect travel for card outline width so thick borders never swallow the effect band
  const offShift = +(5.5 + sw * 0.9).toFixed(1);
  const shadowSw = +(Math.min(2, Math.max(1.25, sw > 0 ? sw * 0.72 : 1.4))).toFixed(2);

  let mainPath = '';
  let cloudCircles = null;
  let shapeExtras = '';
  let shadowExtras = '';
  let rectRad = null;
  let customFrontBody = null;
  let defsMarkup = '';
  let underMarkup = '';

  const isStdRectShape = baseShape === 'rounded' || baseShape === 'sharp' || baseShape === 'pill' || baseShape === 'notched' || baseShape === 'scoop' || baseShape === 'folded-note';

  if (edgeCut !== 'smooth' && isStdRectShape) {
    const padE = edgeCut === 'wavy' || edgeCut === 'scalloped' ? 5.5 : 2.5;
    const ex0 = hasSpiralMount ? 10 : padE;
    const ew = Math.max(30, w - ex0 - padE);
    const eh = Math.max(24, h - padE * 2);
    mainPath = buildEdgeCutRectPath(edgeCut, ex0, padE, ew, eh, hasSpiralMount);
  } else if (baseShape === 'rounded') {
    rectRad = 13;
    mainPath = buildRoundedRectPath(xStart, 1.5, bodyW, h - 3, rectRad);
  } else if (baseShape === 'sharp') {
    rectRad = 0;
    mainPath = buildRoundedRectPath(xStart, 1.5, bodyW, h - 3, 0);
  } else if (baseShape === 'pill') {
    rectRad = Math.min(34, Math.min(bodyW, h) / 2);
    mainPath = buildRoundedRectPath(xStart, 1.5, bodyW, h - 3, rectRad);
  } else if (baseShape === 'circle') {
    const r = Math.max(16, Math.min(w, h) / 2 - 2);
    const cx = w / 2, cy = h / 2;
    mainPath = `M ${(cx - r).toFixed(1)} ${cy.toFixed(1)} A ${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(cx + r).toFixed(1)} ${cy.toFixed(1)} A ${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(cx - r).toFixed(1)} ${cy.toFixed(1)} Z`;
  } else if (baseShape === 'oval') {
    mainPath = buildOvalPath(2, 2, w - 2, h - 2);
  } else if (baseShape === 'triangle') {
    mainPath = `M ${(w / 2).toFixed(1)} 2.5 L ${(w - 2.5).toFixed(1)} ${(h - 2.5).toFixed(1)} L 2.5 ${(h - 2.5).toFixed(1)} Z`;
  } else if (baseShape === 'diamond') {
    mainPath = `M ${(w / 2).toFixed(1)} 2 L ${(w - 2).toFixed(1)} ${(h / 2).toFixed(1)} L ${(w / 2).toFixed(1)} ${(h - 2).toFixed(1)} L 2 ${(h / 2).toFixed(1)} Z`;
  } else if (baseShape === 'heart') {
    const cx = w / 2;
    mainPath = `M ${cx.toFixed(1)} ${(h - 4).toFixed(1)} C ${(w * 0.12).toFixed(1)} ${(h * 0.72).toFixed(1)}, 2 ${(h * 0.42).toFixed(1)}, ${(w * 0.14).toFixed(1)} ${(h * 0.18).toFixed(1)} C ${(w * 0.25).toFixed(1)} 2, ${(w * 0.46).toFixed(1)} ${(h * 0.06).toFixed(1)}, ${cx.toFixed(1)} ${(h * 0.22).toFixed(1)} C ${(w * 0.54).toFixed(1)} ${(h * 0.06).toFixed(1)}, ${(w * 0.75).toFixed(1)} 2, ${(w * 0.86).toFixed(1)} ${(h * 0.18).toFixed(1)} C ${(w - 2).toFixed(1)} ${(h * 0.42).toFixed(1)}, ${(w * 0.88).toFixed(1)} ${(h * 0.72).toFixed(1)}, ${cx.toFixed(1)} ${(h - 4).toFixed(1)} Z`;
  } else if (baseShape === 'notched') {
    const c = Math.min(13, Math.max(7, Math.round(Math.min(w, h) * 0.22)));
    const p = 1.5;
    mainPath = `M ${(xStart + c).toFixed(1)} ${p} L ${(w - p - c).toFixed(1)} ${p} L ${(w - p).toFixed(1)} ${(p + c).toFixed(1)} L ${(w - p).toFixed(1)} ${(h - p - c).toFixed(1)} L ${(w - p - c).toFixed(1)} ${(h - p).toFixed(1)} L ${(xStart + c).toFixed(1)} ${(h - p).toFixed(1)} L ${xStart.toFixed(1)} ${(h - p - c).toFixed(1)} L ${xStart.toFixed(1)} ${(p + c).toFixed(1)} Z`;
  } else if (baseShape === 'scoop') {
    const p = 1.5, sc = Math.min(38, Math.min(w, h) * 0.3);
    mainPath = `M ${xStart.toFixed(1)} ${p} H ${(w - p).toFixed(1)} V ${(h - p - sc).toFixed(1)} Q ${(w - p).toFixed(1)} ${(h - p).toFixed(1)} ${(w - p - sc).toFixed(1)} ${(h - p).toFixed(1)} H ${xStart.toFixed(1)} Z`;
  } else if (baseShape === 'half-round') {
    const p = 1.5, r = Math.max(14, (h - p * 2) / 2);
    const xArc = Math.max(xStart + 20, w - p - r);
    mainPath = `M ${xStart.toFixed(1)} ${p} H ${xArc.toFixed(1)} A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${xArc.toFixed(1)} ${(h - p).toFixed(1)} H ${xStart.toFixed(1)} Z`;
  } else if (baseShape === 'chevron') {
    const p = 1.5, notch = Math.min(18, Math.max(10, Math.round(w * 0.1)));
    mainPath = `M ${p} ${p} L ${(w - p - notch).toFixed(1)} ${p} L ${(w - p).toFixed(1)} ${(h / 2).toFixed(1)} L ${(w - p - notch).toFixed(1)} ${(h - p).toFixed(1)} L ${p} ${(h - p).toFixed(1)} L ${(p + notch).toFixed(1)} ${(h / 2).toFixed(1)} Z`;
  } else if (baseShape === 'speech-sharp') {
    const p = 1.5, bodyB = Math.max(24, h - 13);
    const tailX = Math.max(p + 34, w - p - 26);
    mainPath = `M ${p} ${p} H ${(w - p).toFixed(1)} V ${(h - p).toFixed(1)} L ${tailX.toFixed(1)} ${bodyB.toFixed(1)} H ${p} Z`;
  } else if (baseShape === 'ribbon-folded') {
    const bx = 22, bw = Math.max(36, w - 44), topY = 4, botY = h - 10;
    mainPath = `M ${bx} ${(topY + 3).toFixed(1)} Q ${(w / 2).toFixed(1)} ${(topY - 3).toFixed(1)} ${(bx + bw).toFixed(1)} ${(topY + 3).toFixed(1)} L ${(bx + bw - 2).toFixed(1)} ${botY} Q ${(w / 2).toFixed(1)} ${(botY - 5).toFixed(1)} ${(bx + 2).toFixed(1)} ${botY} Z`;
    const tailStroke = strokeColor === 'none' ? 'none' : strokeColor;
    shapeExtras =
      `<path d="M ${bx + 4} ${topY + 8} L 4 ${topY + 10} L 12 ${((topY + botY) / 2 + 2).toFixed(1)} L 4 ${botY + 5} L ${bx + 7} ${botY + 3} Z" fill="${fill}" stroke="${tailStroke}" stroke-width="${Math.max(1, sw * 0.85).toFixed(2)}" stroke-linejoin="round" opacity="0.88" />` +
      `<path d="M ${(bx + bw - 4).toFixed(1)} ${topY + 8} L ${(w - 4).toFixed(1)} ${topY + 10} L ${(w - 12).toFixed(1)} ${((topY + botY) / 2 + 2).toFixed(1)} L ${(w - 4).toFixed(1)} ${botY + 5} L ${(bx + bw - 7).toFixed(1)} ${botY + 3} Z" fill="${fill}" stroke="${tailStroke}" stroke-width="${Math.max(1, sw * 0.85).toFixed(2)}" stroke-linejoin="round" opacity="0.88" />`;
  } else if (baseShape === 'wave-banner') {
    const x1 = 4, x2 = w - 4, y1 = 8, y2 = h - 8;
    mainPath = `M ${x1} ${y1} Q ${(w * 0.28).toFixed(1)} ${(y1 - 8).toFixed(1)} ${(w * 0.5).toFixed(1)} ${y1} T ${x2} ${y1} L ${(x2 - 9).toFixed(1)} ${((y1 + y2) / 2).toFixed(1)} L ${x2} ${y2} Q ${(w * 0.72).toFixed(1)} ${(y2 + 8).toFixed(1)} ${(w * 0.5).toFixed(1)} ${y2} T ${x1} ${y2} L ${(x1 + 7).toFixed(1)} ${((y1 + y2) / 2).toFixed(1)} Z`;
  } else if (baseShape === 'zigzag-banner') {
    const x1 = 4, x2 = w - 4, y1 = 4, y2 = h - 4, midY = (y1 + y2) / 2;
    mainPath = `M ${x1} ${y1} H ${x2} L ${(x2 - 9).toFixed(1)} ${(y1 + (y2 - y1) * 0.25).toFixed(1)} L ${x2} ${midY.toFixed(1)} L ${(x2 - 9).toFixed(1)} ${(y1 + (y2 - y1) * 0.75).toFixed(1)} L ${x2} ${y2} H ${x1} L ${(x1 + 9).toFixed(1)} ${(y1 + (y2 - y1) * 0.75).toFixed(1)} L ${x1} ${midY.toFixed(1)} L ${(x1 + 9).toFixed(1)} ${(y1 + (y2 - y1) * 0.25).toFixed(1)} Z`;
  } else if (baseShape === 'ticket-clean') {
    const p = 1.5, r = 6, nr = Math.min(8, Math.max(5.5, h * 0.12)), midY = h / 2;
    mainPath = `M ${(p + r).toFixed(1)} ${p} L ${(w - p - r).toFixed(1)} ${p} Q ${(w - p).toFixed(1)} ${p} ${(w - p).toFixed(1)} ${(p + r).toFixed(1)} L ${(w - p).toFixed(1)} ${(midY - nr).toFixed(1)} A ${nr.toFixed(1)} ${nr.toFixed(1)} 0 0 0 ${(w - p).toFixed(1)} ${(midY + nr).toFixed(1)} L ${(w - p).toFixed(1)} ${(h - p - r).toFixed(1)} Q ${(w - p).toFixed(1)} ${(h - p).toFixed(1)} ${(w - p - r).toFixed(1)} ${(h - p).toFixed(1)} L ${(p + r).toFixed(1)} ${(h - p).toFixed(1)} Q ${p} ${(h - p).toFixed(1)} ${p} ${(h - p - r).toFixed(1)} L ${p} ${(midY + nr).toFixed(1)} A ${nr.toFixed(1)} ${nr.toFixed(1)} 0 0 0 ${p} ${(midY - nr).toFixed(1)} L ${p} ${(p + r).toFixed(1)} Q ${p} ${p} ${(p + r).toFixed(1)} ${p} Z`;
  } else if (baseShape === 'folded-note') {
    const p = 1.5, fold = Math.min(18, Math.max(11, Math.min(w, h) * 0.22));
    mainPath = `M ${xStart.toFixed(1)} ${p} H ${(w - p).toFixed(1)} V ${(h - p - fold).toFixed(1)} L ${(w - p - fold).toFixed(1)} ${(h - p).toFixed(1)} H ${xStart.toFixed(1)} Z`;
    shapeExtras = `<path d="M ${(w - p - fold).toFixed(1)} ${(h - p).toFixed(1)} V ${(h - p - fold).toFixed(1)} H ${(w - p).toFixed(1)} Z" fill="${effectiveInk}" fill-opacity="0.08" stroke="${strokeColor}" stroke-width="${Math.max(1, sw * 0.9).toFixed(2)}" stroke-linejoin="round" />`;
  } else if (baseShape === 'hexagon') {
    mainPath = buildHexagonPath(w, h);
  } else if (baseShape === 'parallelogram') {
    mainPath = buildParallelogramPath(w, h);
  } else if (baseShape === 'leaf') {
    mainPath = buildLeafPath(w, h);
  } else if (baseShape === 'banner') {
    mainPath = buildBannerPath(w, h);
  } else if (baseShape === 'ribbon') {
    mainPath = buildRibbonPath(w, h);
  } else if (baseShape === 'folder') {
    mainPath = buildFolderPath(w, h);
    const tabW = Math.min(Math.max(54, w * 0.36), Math.max(58, w - 34));
    shapeExtras = `<line x1="2" y1="13.5" x2="${(tabW + 10).toFixed(1)}" y2="13.5" stroke="${accentCol}" stroke-width="2" stroke-linecap="round" opacity="0.5" />`;
  } else if (baseShape === 'tab-top') {
    rectRad = 11;
    mainPath = buildRoundedRectPath(1.5, 11.5, w - 3, Math.max(24, h - 13), rectRad);
    const capW = Math.min(84, Math.max(46, Math.round(w * 0.38)));
    const capX = (w - capW) / 2;
    shapeExtras = `<rect x="${capX.toFixed(1)}" y="1.5" width="${capW.toFixed(1)}" height="14" rx="7" fill="${accentCol}" stroke="${strokeColor === 'none' ? accentCol : strokeColor}" stroke-width="${Math.max(1.2, sw * 0.85).toFixed(2)}" />`;
    shadowExtras = `<rect x="${capX.toFixed(1)}" y="1.5" width="${capW.toFixed(1)}" height="14" rx="7" />`;
  } else if (baseShape === 'notebook') {
    rectRad = 8;
    mainPath = buildRoundedRectPath(9, 1.5, Math.max(40, w - 10.5), h - 3, rectRad);
    const holes = Math.max(3, Math.min(9, Math.floor((h - 14) / 14)));
    let spiral = `<line x1="25" y1="3" x2="25" y2="${(h - 3).toFixed(1)}" stroke="${accentCol}" stroke-width="1" opacity="0.28" />`;
    for (let y = 22; y < h - 8; y += 16) {
      spiral += `<line x1="28" y1="${y}" x2="${(w - 8).toFixed(1)}" y2="${y}" stroke="${effectiveInk}" stroke-width="0.75" opacity="0.11" />`;
    }
    for (let i = 0; i < holes; i++) {
      const hy = 11 + ((h - 22) * (holes === 1 ? 0.5 : i / (holes - 1)));
      spiral += `<circle cx="16.5" cy="${hy.toFixed(1)}" r="2.7" fill="var(--canvas-bg, #f7f8fa)" stroke="${effectiveInk}" stroke-width="1.2" opacity="0.82" />`;
      spiral += `<path d="M 3.5 ${(hy - 1.2).toFixed(1)} C 6.5 ${(hy - 3.6).toFixed(1)}, 12.2 ${(hy - 3.4).toFixed(1)}, 15.2 ${(hy - 0.8).toFixed(1)}" fill="none" stroke="${effectiveInk}" stroke-width="1.65" stroke-linecap="round" />`;
    }
    shapeExtras = spiral;
  } else if (baseShape === 'torn') {
    mainPath = buildTornPaperPath(w, h);
  } else if (baseShape === 'bracket') {
    mainPath = buildRoundedRectPath(4, 2, w - 8, h - 4, 6);
    const arm = Math.min(18, Math.max(10, Math.round(w * 0.08)));
    const bInk = strokeColor === 'none' ? accentCol : (strokeColor === '#cfd4dc' ? '#0f1115' : strokeColor);
    const bSw = Math.max(2.2, sw + 0.8);
    customFrontBody =
      `<path d="${mainPath}" fill="${fill}" fill-opacity="${fill.toLowerCase() === '#ffffff' ? '0.78' : '0.95'}" stroke="none" />` +
      `<path class="node-shape-main" d="M ${(3 + arm).toFixed(1)} 2.5 H 3 V ${(h - 2.5).toFixed(1)} H ${(3 + arm).toFixed(1)} M ${(w - 3 - arm).toFixed(1)} 2.5 H ${(w - 3).toFixed(1)} V ${(h - 2.5).toFixed(1)} H ${(w - 3 - arm).toFixed(1)}" fill="none" stroke="${bInk}" stroke-width="${bSw.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" ${dash} />`;
  } else if (baseShape === 'chevron-bracket') {
    const p = 1.5;
    const notch = Math.min(13, Math.max(9, Math.round(h * 0.115)));
    const midY = h / 2;
    const hasDuotone = st.badgeMode && st.badgeMode !== 'none' && st.badgeStyle === 'duotone';
    const duoPos = hasDuotone ? (st.badgePos && st.badgePos !== 'auto' ? st.badgePos : 'left-spine') : '';
    const isRightDuo = duoPos === 'right-spine';
    const rightEdgeX = isRightDuo ? Math.max(80, w - 90 - notch) : (w - notch - p);
    const tipX = isRightDuo ? Math.max(80 + notch, w - 90) : (w - p);
    const topStartX = duoPos === 'left-spine' ? 92 : 16;
    const botStartX = duoPos === 'left-spine' ? 36 : 2;
    const fillLeftX = duoPos === 'left-spine' ? 82 : 2;
    const bInk = strokeColor === 'none' ? '#2b2f36' : (strokeColor === '#cfd4dc' ? '#2b2f36' : strokeColor);
    const bSw = Math.max(1.4, sw || 1.5);
    mainPath = `M ${fillLeftX.toFixed(1)} ${p} L ${rightEdgeX.toFixed(1)} ${p} L ${rightEdgeX.toFixed(1)} ${(midY - notch).toFixed(1)} L ${tipX.toFixed(1)} ${midY.toFixed(1)} L ${rightEdgeX.toFixed(1)} ${(midY + notch).toFixed(1)} L ${rightEdgeX.toFixed(1)} ${(h - p).toFixed(1)} L ${fillLeftX.toFixed(1)} ${(h - p).toFixed(1)} Z`;
    const openBracketPath = `M ${topStartX.toFixed(1)} ${p} L ${rightEdgeX.toFixed(1)} ${p} L ${rightEdgeX.toFixed(1)} ${(midY - notch).toFixed(1)} L ${tipX.toFixed(1)} ${midY.toFixed(1)} L ${rightEdgeX.toFixed(1)} ${(midY + notch).toFixed(1)} L ${rightEdgeX.toFixed(1)} ${(h - p).toFixed(1)} L ${botStartX.toFixed(1)} ${(h - p).toFixed(1)}`;
    customFrontBody =
      `<path d="${mainPath}" fill="${fill}" fill-opacity="${fill.toLowerCase() === '#ffffff' ? '0.96' : '1'}" stroke="none" />` +
      `<path class="node-shape-main" d="${openBracketPath}" fill="none" stroke="${bInk}" stroke-width="${bSw.toFixed(2)}" stroke-linecap="square" stroke-linejoin="miter" ${dash} />`;
  } else if (baseShape === 'speech') {
    const p = 1.5;
    const r = 11;
    const bodyB = Math.max(24, h - 11);
    const tailL = Math.min(28, Math.max(16, w * 0.16));
    const tailTipX = Math.max(10, tailL - 8);
    const tailR = Math.min(w - r - 6, tailL + 15);
    mainPath = `M ${(p + r).toFixed(1)} ${p} L ${(w - p - r).toFixed(1)} ${p} Q ${(w - p).toFixed(1)} ${p} ${(w - p).toFixed(1)} ${(p + r).toFixed(1)} L ${(w - p).toFixed(1)} ${(bodyB - r).toFixed(1)} Q ${(w - p).toFixed(1)} ${bodyB} ${(w - p - r).toFixed(1)} ${bodyB} L ${tailR.toFixed(1)} ${bodyB} L ${tailTipX.toFixed(1)} ${(h - 1.5).toFixed(1)} L ${tailL.toFixed(1)} ${bodyB} L ${(p + r).toFixed(1)} ${bodyB} Q ${p} ${bodyB} ${p} ${(bodyB - r).toFixed(1)} L ${p} ${(p + r).toFixed(1)} Q ${p} ${p} ${(p + r).toFixed(1)} ${p} Z`;
  } else if (baseShape === 'blob') {
    mainPath = buildBlobPath(w, h);
  } else if (baseShape === 'brush') {
    mainPath = buildBrushPath(w, h);
    const paintFill = fill.toLowerCase() === '#ffffff' ? '#fef08a' : fill;
    customFrontBody =
      `<path d="${mainPath}" transform="translate(-2.5, 2) scale(1.01, 0.96)" fill="${paintFill}" fill-opacity="0.42" stroke="none" />` +
      `<path class="node-shape-main" d="${mainPath}" fill="${paintFill}" fill-opacity="0.88" stroke="${st.borderColor ? strokeColor : 'none'}" stroke-width="${st.borderColor ? sw : 0}" stroke-linejoin="round" ${dash} />`;
  } else if (baseShape === 'wiggle') {
    mainPath = buildWigglePath(w, h);
  } else if (baseShape === 'burst') {
    mainPath = buildBurstPath(2, 2, w - 2, h - 2);
  } else if (baseShape === 'cloud') {
    cloudCircles = buildFluffyCloudCircles(3, 3, w - 3, h - 3);
    mainPath = circlesToClosedCloudPath(cloudCircles);
  } else if (baseShape === 'cloud-flat') {
    mainPath = buildClassicFlatCloudPath(3, 3, w - 3, h - 3);
  } else if (baseShape === 'cloud-fluffy' || baseShape === 'wavy') {
    mainPath = buildScallopFramePath(3, 3, w - 3, h - 3);
  } else if (baseShape === 'thought') {
    cloudCircles = buildFluffyCloudCircles(3, 3, w - 3, Math.max(40, h - 13));
    mainPath = circlesToClosedCloudPath(cloudCircles);
    const cx1 = Math.min(44, Math.max(24, w * 0.20));
    const cy1 = h - 4;
    const cx2 = Math.max(11, cx1 - 11);
    const cy2 = h + 3;
    shapeExtras = `<circle class="node-shape-main" cx="${cx1.toFixed(1)}" cy="${cy1.toFixed(1)}" r="4.6" fill="${fill}" stroke="${strokeColor}" stroke-width="${sw}" ${dash} /><circle class="node-shape-main" cx="${cx2.toFixed(1)}" cy="${cy2.toFixed(1)}" r="2.6" fill="${fill}" stroke="${strokeColor}" stroke-width="${sw}" ${dash} />`;
    shadowExtras = `<circle cx="${cx1.toFixed(1)}" cy="${cy1.toFixed(1)}" r="4.6" /><circle cx="${cx2.toFixed(1)}" cy="${cy2.toFixed(1)}" r="2.6" />`;
  } else if (baseShape === 'ticket' || baseShape === 'folder-clip' || baseShape === 'speech-pop' || baseShape === 'taped-note' || baseShape === 'browser-window' || baseShape === 'stamp') {
    const popAccent = st.widgetColor || (shadowCol.toLowerCase() !== '#0f1115' ? shadowCol : '#ffe033');
    const popInk = strokeColor === 'none' ? '#111111' : (strokeColor === '#cfd4dc' ? '#111111' : strokeColor);
    const popSw = Math.max(1.85, sw || 2);
    const popSparkle = (cx, cy, r, fillC, strokeC = popInk, swS = 1.35) =>
      `<path d="M ${cx.toFixed(1)} ${(cy - r).toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${(cx + r * 0.86).toFixed(1)} ${cy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${cx.toFixed(1)} ${(cy + r).toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${(cx - r * 0.86).toFixed(1)} ${cy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${cx.toFixed(1)} ${(cy - r).toFixed(1)} Z" fill="${fillC}" stroke="${strokeC}" stroke-width="${swS}" stroke-linejoin="round" />`;
    const popStar5 = (cx, cy, ro, ri, fillC, strokeC = 'none', swS = 0) => {
      let d = '';
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rad = i % 2 === 0 ? ro : ri;
        d += `${i === 0 ? 'M' : 'L'} ${(cx + Math.cos(a) * rad).toFixed(1)} ${(cy + Math.sin(a) * rad).toFixed(1)} `;
      }
      return `<path d="${d}Z" fill="${fillC}" stroke="${strokeC}" stroke-width="${swS}" stroke-linejoin="round" />`;
    };
    const clipId = `popclip_${++svgPatternSeq}`;
    if (baseShape === 'ticket') {
      const p = 1.5;
      const r = 7;
      const nr = Math.min(8, Math.max(5.5, h * 0.055));
      const tr = 4.2;
      const perfX = Math.round(Math.min(76, Math.max(58, w * 0.235)));
      const midY = h / 2;
      mainPath =
        `M ${(p + r).toFixed(1)} ${p} ` +
        `L ${(perfX - tr).toFixed(1)} ${p} A ${tr} ${tr} 0 0 0 ${(perfX + tr).toFixed(1)} ${p} ` +
        `L ${(w - p - r).toFixed(1)} ${p} Q ${(w - p).toFixed(1)} ${p} ${(w - p).toFixed(1)} ${(p + r).toFixed(1)} ` +
        `L ${(w - p).toFixed(1)} ${(midY - nr).toFixed(1)} A ${nr.toFixed(1)} ${nr.toFixed(1)} 0 0 0 ${(w - p).toFixed(1)} ${(midY + nr).toFixed(1)} ` +
        `L ${(w - p).toFixed(1)} ${(h - p - r).toFixed(1)} Q ${(w - p).toFixed(1)} ${(h - p).toFixed(1)} ${(w - p - r).toFixed(1)} ${(h - p).toFixed(1)} ` +
        `L ${(perfX + tr).toFixed(1)} ${(h - p).toFixed(1)} A ${tr} ${tr} 0 0 0 ${(perfX - tr).toFixed(1)} ${(h - p).toFixed(1)} ` +
        `L ${(p + r).toFixed(1)} ${(h - p).toFixed(1)} Q ${p} ${(h - p).toFixed(1)} ${p} ${(h - p - r).toFixed(1)} ` +
        `L ${p} ${(midY + nr).toFixed(1)} A ${nr.toFixed(1)} ${nr.toFixed(1)} 0 0 0 ${p} ${(midY - nr).toFixed(1)} ` +
        `L ${p} ${(p + r).toFixed(1)} Q ${p} ${p} ${(p + r).toFixed(1)} ${p} Z`;
      defsMarkup = `<defs><clipPath id="${clipId}"><path d="${mainPath}" /></clipPath></defs>`;
      customFrontBody =
        `<path d="${mainPath}" fill="${fill}" stroke="none" />` +
        `<rect x="0" y="0" width="${perfX}" height="${h}" fill="${popAccent}" clip-path="url(#${clipId})" />` +
        `<path class="node-shape-main" d="${mainPath}" fill="none" stroke="${popInk}" stroke-width="${popSw.toFixed(2)}" stroke-linejoin="round" ${dash} />`;
      const stubCx = perfX * 0.5;
      const medR = Math.min(18.5, Math.max(13, perfX * 0.285));
      const barY = Math.min(h - 24, Math.max(midY + medR + 9, h * 0.72));
      const barH = Math.max(12, Math.min(20, h - barY - 10));
      const barSpecs = [[0, 2.2], [4, 1.3], [7, 2.6], [11.2, 1.2], [14, 1.8], [17.5, 2.5], [21.5, 1.2], [24.2, 2.2], [28, 1.3], [31, 2.1]];
      const barX0 = stubCx - 16.5;
      const barcode = barSpecs.map(([dx, bw]) => `<rect x="${(barX0 + dx).toFixed(1)}" y="${barY.toFixed(1)}" width="${bw}" height="${barH.toFixed(1)}" fill="${popInk}" />`).join('');
      const dotRow = [0, 1, 2, 3, 4].map(i => `<circle cx="${(perfX + 18 + i * 9).toFixed(1)}" cy="${(h - 14.5).toFixed(1)}" r="2.1" fill="${popAccent}" />`).join('');
      const slashX = w - 38;
      const slashY = h - 11;
      const slashes = [0, 9.5, 19].map(dx => `<line x1="${(slashX + dx).toFixed(1)}" y1="${slashY.toFixed(1)}" x2="${(slashX + dx + 9.5).toFixed(1)}" y2="${(slashY - 12.5).toFixed(1)}" stroke="${popAccent}" stroke-width="3.2" stroke-linecap="round" />`).join('');
      shapeExtras =
        `<line x1="${perfX}" y1="${(p + tr + 4).toFixed(1)}" x2="${perfX}" y2="${(h - p - tr - 4).toFixed(1)}" stroke="${popInk}" stroke-width="1.5" stroke-dasharray="1.8 4.2" stroke-linecap="round" />` +
        `<circle cx="${stubCx.toFixed(1)}" cy="${midY.toFixed(1)}" r="${medR.toFixed(1)}" fill="#ffffff" stroke="${popInk}" stroke-width="${popSw.toFixed(2)}" />` +
        popStar5(stubCx, midY + 0.5, medR * 0.58, medR * 0.26, popInk) +
        popSparkle(stubCx, Math.max(18, midY - medR - 14), 6.5, '#ffffff', popInk, 1.35) +
        barcode +
        popSparkle(w - 22, 20, 7.2, '#ffffff', popInk, 1.35) +
        popSparkle(w - 48, 18, 3.3, popInk, 'none', 0) +
        popSparkle(w - 13, 33, 3.6, popInk, 'none', 0) +
        dotRow + slashes;
    } else if (baseShape === 'folder-clip') {
      const p = 1.5;
      const r = 6.5;
      const tabH = 16;
      const tabW = Math.round(Math.min(114, Math.max(76, w * 0.34)));
      const slope = 11;
      mainPath =
        `M ${(p + r).toFixed(1)} ${p} ` +
        `L ${(tabW - 3).toFixed(1)} ${p} Q ${(tabW + 1).toFixed(1)} ${p} ${(tabW + 3).toFixed(1)} ${(p + 3).toFixed(1)} ` +
        `L ${(tabW + slope).toFixed(1)} ${(p + tabH).toFixed(1)} ` +
        `L ${(w - p - r).toFixed(1)} ${(p + tabH).toFixed(1)} Q ${(w - p).toFixed(1)} ${(p + tabH).toFixed(1)} ${(w - p).toFixed(1)} ${(p + tabH + r).toFixed(1)} ` +
        `L ${(w - p).toFixed(1)} ${(h - p - r).toFixed(1)} Q ${(w - p).toFixed(1)} ${(h - p).toFixed(1)} ${(w - p - r).toFixed(1)} ${(h - p).toFixed(1)} ` +
        `L ${(p + r).toFixed(1)} ${(h - p).toFixed(1)} Q ${p} ${(h - p).toFixed(1)} ${p} ${(h - p - r).toFixed(1)} ` +
        `L ${p} ${(p + r).toFixed(1)} Q ${p} ${p} ${(p + r).toFixed(1)} ${p} Z`;
      defsMarkup = `<defs><clipPath id="${clipId}"><path d="${mainPath}" /></clipPath></defs>`;
      const arcs =
        `<g clip-path="url(#${clipId})" fill="none" stroke="${popAccent}" stroke-width="2.4">` +
        `<circle cx="${p}" cy="${(p + tabH + 2).toFixed(1)}" r="11" />` +
        `<circle cx="${p}" cy="${(p + tabH + 2).toFixed(1)}" r="18" />` +
        `<circle cx="${(w - p).toFixed(1)}" cy="${(h - p).toFixed(1)}" r="14" />` +
        `<circle cx="${(w - p).toFixed(1)}" cy="${(h - p).toFixed(1)}" r="23" />` +
        `<circle cx="${(w - p).toFixed(1)}" cy="${(h - p).toFixed(1)}" r="32" />` +
        `</g>`;
      customFrontBody =
        `<path d="${mainPath}" fill="${fill}" stroke="none" />` +
        `<rect x="0" y="0" width="${(tabW + slope + 2).toFixed(1)}" height="${(p + tabH).toFixed(1)}" fill="${popAccent}" clip-path="url(#${clipId})" />` +
        arcs +
        `<path class="node-shape-main" d="${mainPath}" fill="none" stroke="${popInk}" stroke-width="${popSw.toFixed(2)}" stroke-linejoin="round" ${dash} />`;
      const cx = w - 34;
      const clipTop = 2;
      const paperclip =
        `<path d="M ${(cx - 10).toFixed(1)} ${(p + tabH - 1).toFixed(1)} V ${(clipTop + 31).toFixed(1)} A 10 10 0 0 0 ${(cx + 10).toFixed(1)} ${(clipTop + 31).toFixed(1)} V ${(clipTop + 6).toFixed(1)} A 5.5 5.5 0 0 0 ${(cx - 1).toFixed(1)} ${(clipTop + 6).toFixed(1)} V ${(clipTop + 26).toFixed(1)}" fill="none" stroke="#ffffff" stroke-width="4.4" stroke-linecap="round" />` +
        `<path d="M ${(cx - 10).toFixed(1)} ${(p + tabH + 2).toFixed(1)} V ${(clipTop + 31).toFixed(1)} A 10 10 0 0 0 ${(cx + 10).toFixed(1)} ${(clipTop + 31).toFixed(1)} V ${(clipTop + 6).toFixed(1)} A 5.5 5.5 0 0 0 ${(cx - 1).toFixed(1)} ${(clipTop + 6).toFixed(1)} V ${(clipTop + 26).toFixed(1)}" fill="none" stroke="${popInk}" stroke-width="2.1" stroke-linecap="round" />`;
      const tabDots = [13, 22.5, 32].map(dx => `<circle cx="${dx}" cy="${(p + tabH * 0.52).toFixed(1)}" r="2.4" fill="${popAccent}" stroke="${popInk}" stroke-width="1.35" />`).join('');
      shapeExtras =
        tabDots + paperclip +
        popStar5(w - 17, h * 0.50, 6.4, 2.9, popAccent, popInk, 1.35) +
        popSparkle(w - 12, h * 0.62, 3.6, popInk, 'none', 0);
    } else if (baseShape === 'speech-pop') {
      const p = 1.5;
      const r = 17;
      const bodyB = Math.max(40, h - 18);
      const tailL = Math.round(Math.min(54, Math.max(30, w * 0.185)));
      const tailTipX = Math.max(16, tailL - 10);
      const tailR = Math.min(w - r - 12, tailL + 24);
      mainPath =
        `M ${(p + r).toFixed(1)} ${p} L ${(w - p - r).toFixed(1)} ${p} Q ${(w - p).toFixed(1)} ${p} ${(w - p).toFixed(1)} ${(p + r).toFixed(1)} ` +
        `L ${(w - p).toFixed(1)} ${(bodyB - r).toFixed(1)} Q ${(w - p).toFixed(1)} ${bodyB} ${(w - p - r).toFixed(1)} ${bodyB} ` +
        `L ${tailR.toFixed(1)} ${bodyB} L ${tailTipX.toFixed(1)} ${(h - 1.5).toFixed(1)} L ${tailL.toFixed(1)} ${bodyB} ` +
        `L ${(p + r).toFixed(1)} ${bodyB} Q ${p} ${bodyB} ${p} ${(bodyB - r).toFixed(1)} L ${p} ${(p + r).toFixed(1)} Q ${p} ${p} ${(p + r).toFixed(1)} ${p} Z`;
      defsMarkup = `<defs><clipPath id="${clipId}"><path d="${mainPath}" /></clipPath></defs>`;
      let dots = '';
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 5 - row; col++) {
          const rad = Math.max(1.1, 2.75 - (row + col) * 0.36);
          dots += `<circle cx="${(w - 14 - col * 8.5).toFixed(1)}" cy="${(11 + row * 8.2).toFixed(1)}" r="${rad.toFixed(2)}" fill="${popAccent}" />`;
        }
      }
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4 - row; col++) {
          const rad = Math.max(1.0, 2.4 - (row + col) * 0.36);
          dots += `<circle cx="${(13 + col * 7.6).toFixed(1)}" cy="${(bodyB - 10 - row * 7.6).toFixed(1)}" r="${rad.toFixed(2)}" fill="${popAccent}" />`;
        }
      }
      customFrontBody =
        `<path d="${mainPath}" fill="${fill}" stroke="none" />` +
        `<g clip-path="url(#${clipId})">${dots}</g>` +
        `<path class="node-shape-main" d="${mainPath}" fill="none" stroke="${popInk}" stroke-width="${popSw.toFixed(2)}" stroke-linejoin="round" ${dash} />`;
      shapeExtras =
        popSparkle(w - 28, bodyB + 11.5, 8.2, popAccent, popInk, 1.35) +
        popSparkle(w - 46, bodyB + 12.5, 3.6, popInk, 'none', 0) +
        popSparkle(w - 13, bodyB + 7.5, 3.6, popInk, 'none', 0);
    } else if (baseShape === 'taped-note') {
      const px = 6;
      const py = 7;
      const nw = Math.max(40, w - 12);
      const nh = Math.max(40, h - 14);
      mainPath = buildRoundedRectPath(px, py, nw, nh, 2.5);
      defsMarkup = `<defs><clipPath id="${clipId}"><path d="${mainPath}" /></clipPath></defs>`;
      let rules = `<line x1="${(px + 20).toFixed(1)}" y1="${py}" x2="${(px + 20).toFixed(1)}" y2="${(py + nh).toFixed(1)}" stroke="${popAccent}" stroke-width="1.65" />`;
      for (let ry = py + 58; ry < py + nh - 20; ry += 17.5) {
        rules += `<line x1="${(px + 28).toFixed(1)}" y1="${ry.toFixed(1)}" x2="${(px + nw - 26).toFixed(1)}" y2="${ry.toFixed(1)}" stroke="${popAccent}" stroke-width="1.05" opacity="0.72" />`;
      }
      const cxM = (w / 2).toFixed(1);
      const cyM = (h / 2).toFixed(1);
      customFrontBody =
        `<rect x="${px}" y="${py}" width="${nw}" height="${nh}" rx="2.5" transform="rotate(2.3 ${cxM} ${cyM})" fill="${popAccent}" stroke="${popInk}" stroke-width="${popSw.toFixed(2)}" stroke-linejoin="round" />` +
        `<path d="${mainPath}" fill="${fill}" stroke="none" />` +
        `<g clip-path="url(#${clipId})">${rules}</g>` +
        `<path class="node-shape-main" d="${mainPath}" fill="none" stroke="${popInk}" stroke-width="${popSw.toFixed(2)}" stroke-linejoin="round" ${dash} />`;
      const tapeStrip = (tx, ty, ang) =>
        `<g transform="translate(${tx.toFixed(1)}, ${ty.toFixed(1)}) rotate(${ang})">` +
        `<rect x="-22" y="-6.2" width="44" height="12.4" rx="1.2" fill="${popAccent}" stroke="${popInk}" stroke-width="1.55" stroke-linejoin="round" />` +
        `<line x1="-15" y1="0" x2="15" y2="0" stroke="${popInk}" stroke-width="1.8" stroke-dasharray="0.1 5" stroke-linecap="round" />` +
        `</g>`;
      const miniDots = [0, 1, 2, 3].map(i => `<circle cx="${(px + 28 + i * 7.8).toFixed(1)}" cy="${(py + nh - 10.5).toFixed(1)}" r="2.1" fill="${i < 3 ? popAccent : '#ffffff'}" stroke="${popInk}" stroke-width="1.1" />`).join('');
      const sealX = px + nw - 20;
      const sealY = py + nh - 19;
      shapeExtras =
        tapeStrip(px + 8, py + 4, -36) +
        tapeStrip(px + nw - 8, py + 4, 36) +
        miniDots +
        `<circle cx="${sealX.toFixed(1)}" cy="${sealY.toFixed(1)}" r="10.5" fill="${popAccent}" stroke="${popInk}" stroke-width="1.75" />` +
        `<path d="M ${(sealX - 4.4).toFixed(1)} ${(sealY + 0.4).toFixed(1)} L ${(sealX - 1.1).toFixed(1)} ${(sealY + 3.8).toFixed(1)} L ${(sealX + 4.8).toFixed(1)} ${(sealY - 3.6).toFixed(1)}" fill="none" stroke="${popInk}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" />`;
    } else if (baseShape === 'browser-window') {
      const p = 1.5;
      const r = 9;
      const barH = 26;
      mainPath = buildRoundedRectPath(p, p, w - 3, h - 3, r);
      defsMarkup = `<defs><clipPath id="${clipId}"><path d="${mainPath}" /></clipPath></defs>`;
      customFrontBody =
        `<path d="${mainPath}" fill="${fill}" stroke="none" />` +
        `<g clip-path="url(#${clipId})">` +
        `<rect x="0" y="0" width="${w}" height="${barH}" fill="${popAccent}" />` +
        `<line x1="0" y1="${barH}" x2="${w}" y2="${barH}" stroke="${popInk}" stroke-width="${popSw.toFixed(2)}" />` +
        `</g>` +
        `<path class="node-shape-main" d="${mainPath}" fill="none" stroke="${popInk}" stroke-width="${popSw.toFixed(2)}" stroke-linejoin="round" ${dash} />`;
      const winDots = [13, 22, 31].map(dx => `<circle cx="${dx}" cy="${(barH * 0.52).toFixed(1)}" r="2.8" fill="${popAccent}" stroke="${popInk}" stroke-width="1.45" />`).join('');
      const urlX = 43;
      const urlW = Math.max(44, w - 78);
      const urlY = 6.5;
      const urlBar =
        `<rect x="${urlX}" y="${urlY}" width="${urlW.toFixed(1)}" height="13.5" rx="6.75" fill="#ffffff" stroke="${popInk}" stroke-width="1.35" />` +
        `<circle cx="${(urlX + 8.5).toFixed(1)}" cy="${(urlY + 6.3).toFixed(1)}" r="2.4" fill="none" stroke="${popInk}" stroke-width="1.25" />` +
        `<line x1="${(urlX + 10.3).toFixed(1)}" y1="${(urlY + 8.1).toFixed(1)}" x2="${(urlX + 12.2).toFixed(1)}" y2="${(urlY + 10.0).toFixed(1)}" stroke="${popInk}" stroke-width="1.25" stroke-linecap="round" />` +
        `<line x1="${(urlX + 17).toFixed(1)}" y1="${(urlY + 6.8).toFixed(1)}" x2="${(urlX + Math.min(urlW - 10, 62)).toFixed(1)}" y2="${(urlY + 6.8).toFixed(1)}" stroke="${popAccent}" stroke-width="2.4" stroke-linecap="round" opacity="0.72" />`;
      const hamX = w - 23;
      const hamburger = [9.5, 13.3, 17.1].map(hy => `<line x1="${hamX.toFixed(1)}" y1="${hy}" x2="${(hamX + 11).toFixed(1)}" y2="${hy}" stroke="${popInk}" stroke-width="1.5" stroke-linecap="round" />`).join('');
      const sbX = w - 13.5;
      const sbY = barH + 10;
      const sbH = Math.max(28, h - barH - 22);
      const thumbH = Math.max(16, Math.min(36, sbH * 0.36));
      const scrollbar =
        `<rect x="${sbX.toFixed(1)}" y="${sbY}" width="5.5" height="${sbH.toFixed(1)}" rx="2.75" fill="#ffffff" stroke="${popInk}" stroke-width="1.25" />` +
        `<rect x="${sbX.toFixed(1)}" y="${(sbY + 6).toFixed(1)}" width="5.5" height="${thumbH.toFixed(1)}" rx="2.75" fill="${popAccent}" stroke="${popInk}" stroke-width="1.25" />`;
      const miniBars =
        `<line x1="20" y1="${barH + 10}" x2="34" y2="${barH + 10}" stroke="${popAccent}" stroke-width="2.6" stroke-linecap="round" />` +
        `<line x1="20" y1="${barH + 16}" x2="27" y2="${barH + 16}" stroke="${popInk}" stroke-width="2.2" stroke-linecap="round" />` +
        `<line x1="${(w - 58).toFixed(1)}" y1="${barH + 10}" x2="${(w - 38).toFixed(1)}" y2="${barH + 10}" stroke="${popAccent}" stroke-width="2.6" stroke-linecap="round" />` +
        `<line x1="${(w - 58).toFixed(1)}" y1="${barH + 16}" x2="${(w - 46).toFixed(1)}" y2="${barH + 16}" stroke="${popInk}" stroke-width="2.2" stroke-linecap="round" />`;
      const curX = w - 34;
      const curY = h - 31;
      const cursorSvg = `<path d="M ${curX.toFixed(1)} ${curY.toFixed(1)} L ${(curX + 16).toFixed(1)} ${(curY + 11).toFixed(1)} L ${(curX + 9.8).toFixed(1)} ${(curY + 12.2).toFixed(1)} L ${(curX + 12.8).toFixed(1)} ${(curY + 18.8).toFixed(1)} L ${(curX + 9.2).toFixed(1)} ${(curY + 20.5).toFixed(1)} L ${(curX + 6.2).toFixed(1)} ${(curY + 13.8).toFixed(1)} L ${(curX + 1.8).toFixed(1)} ${(curY + 17.2).toFixed(1)} Z" fill="${popAccent}" stroke="${popInk}" stroke-width="1.65" stroke-linejoin="round" />`;
      shapeExtras =
        winDots + urlBar + hamburger + scrollbar + miniBars +
        popSparkle(19, h - 24, 6.8, '#ffffff', popInk, 1.35) +
        popSparkle(24, h - 12, 3.2, popInk, 'none', 0) +
        cursorSvg;
    } else if (baseShape === 'stamp') {
      const p = 2;
      const pitch = 13;
      const nr = 3.5;
      const nx = Math.max(8, Math.round((w - p * 2 - 12) / pitch));
      const ny = Math.max(5, Math.round((h - p * 2 - 12) / pitch));
      const stepX = (w - p * 2 - 10) / nx;
      const stepY = (h - p * 2 - 10) / ny;
      let d = `M ${p} ${p} L ${(p + 5).toFixed(1)} ${p} `;
      for (let i = 0; i < nx; i++) {
        const cx = p + 5 + (i + 0.5) * stepX;
        d += `L ${(cx - nr).toFixed(1)} ${p} A ${nr} ${nr} 0 0 0 ${(cx + nr).toFixed(1)} ${p} `;
      }
      d += `L ${(w - p).toFixed(1)} ${p} L ${(w - p).toFixed(1)} ${(p + 5).toFixed(1)} `;
      for (let i = 0; i < ny; i++) {
        const cy = p + 5 + (i + 0.5) * stepY;
        d += `L ${(w - p).toFixed(1)} ${(cy - nr).toFixed(1)} A ${nr} ${nr} 0 0 0 ${(w - p).toFixed(1)} ${(cy + nr).toFixed(1)} `;
      }
      d += `L ${(w - p).toFixed(1)} ${(h - p).toFixed(1)} L ${(w - p - 5).toFixed(1)} ${(h - p).toFixed(1)} `;
      for (let i = nx - 1; i >= 0; i--) {
        const cx = p + 5 + (i + 0.5) * stepX;
        d += `L ${(cx + nr).toFixed(1)} ${(h - p).toFixed(1)} A ${nr} ${nr} 0 0 0 ${(cx - nr).toFixed(1)} ${(h - p).toFixed(1)} `;
      }
      d += `L ${p} ${(h - p).toFixed(1)} L ${p} ${(h - p - 5).toFixed(1)} `;
      for (let i = ny - 1; i >= 0; i--) {
        const cy = p + 5 + (i + 0.5) * stepY;
        d += `L ${p} ${(cy + nr).toFixed(1)} A ${nr} ${nr} 0 0 0 ${p} ${(cy - nr).toFixed(1)} `;
      }
      mainPath = `${d}Z`;
      customFrontBody =
        `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="${popInk}" stroke-width="${popSw.toFixed(2)}" stroke-linejoin="round" ${dash} />` +
        `<rect x="12" y="12" width="${(w - 24).toFixed(1)}" height="${(h - 24).toFixed(1)}" rx="2" fill="none" stroke="${popAccent}" stroke-width="4.2" />` +
        `<rect x="16.5" y="16.5" width="${(w - 33).toFixed(1)}" height="${(h - 33).toFixed(1)}" rx="1" fill="none" stroke="${popInk}" stroke-width="1.25" />`;
      const pmCx = w - 31;
      const pmCy = 31;
      const waveY = [24.5, 31, 37.5];
      const waveStart = pmCx - 45;
      const waves = waveY.map(wy =>
        `<path d="M ${waveStart.toFixed(1)} ${wy} q 4 -3.2 8 0 t 8 0 t 8 0 t 8 0" fill="none" stroke="${popInk}" stroke-width="1.2" stroke-linecap="round" />`
      ).join('');
      const postmark =
        waves +
        `<circle cx="${pmCx.toFixed(1)}" cy="${pmCy}" r="10.2" fill="#ffffff" stroke="${popInk}" stroke-width="1.35" />` +
        `<circle cx="${pmCx.toFixed(1)}" cy="${pmCy}" r="7.4" fill="none" stroke="${popInk}" stroke-width="1.05" />`;
      const sealX = w - 28;
      const sealY = h - 27;
      shapeExtras =
        postmark +
        popSparkle(27, 29, 6.2, popAccent, popInk, 1.3) +
        popSparkle(27, h - 25, 5.4, '#ffffff', popInk, 1.25) +
        popSparkle(36, h - 19, 2.8, popInk, 'none', 0) +
        `<circle cx="${sealX.toFixed(1)}" cy="${sealY.toFixed(1)}" r="9.5" fill="${popAccent}" stroke="${popInk}" stroke-width="1.5" />` +
        popStar5(sealX, sealY + 0.3, 5.2, 2.3, popInk);
    }
  } else if (baseShape === 'offset-blush') {
    const offX = 8;
    const offY = 8;
    const fw = Math.max(24, w - offX - 2);
    const fh = Math.max(24, h - offY - 2);
    const r = Math.min(11, fh * 0.22);
    const frameInk = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#574c48';
    const frameSw = Math.max(1.1, Math.min(2.2, Number(st.borderWidth) || 1.25));
    const fillHex = fill && fill !== 'none' ? fill : '#f2d9d0';
    mainPath = `M ${(1.5 + r).toFixed(1)} 1.5 H ${(1.5 + fw - r).toFixed(1)} Q ${(1.5 + fw).toFixed(1)} 1.5 ${(1.5 + fw).toFixed(1)} ${(1.5 + r).toFixed(1)} V ${(1.5 + fh - r).toFixed(1)} Q ${(1.5 + fw).toFixed(1)} ${(1.5 + fh).toFixed(1)} ${(1.5 + fw - r).toFixed(1)} ${(1.5 + fh).toFixed(1)} H ${(1.5 + r).toFixed(1)} Q 1.5 ${(1.5 + fh).toFixed(1)} 1.5 ${(1.5 + fh - r).toFixed(1)} V ${(1.5 + r).toFixed(1)} Q 1.5 1.5 ${(1.5 + r).toFixed(1)} 1.5 Z`;
    customFrontBody =
      `<rect x="${(1.5 + offX).toFixed(1)}" y="${(1.5 + offY).toFixed(1)}" width="${fw.toFixed(1)}" height="${fh.toFixed(1)}" rx="${r.toFixed(1)}" fill="${fillHex}" />` +
      `<path class="node-shape-main" d="${mainPath}" fill="none" stroke="${frameInk}" stroke-width="${frameSw.toFixed(2)}" ${dash} />`;
  } else if (baseShape === 'washi-box') {
    const ink = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#222429';
    const tape = st.widgetColor || '#f9c2cc';
    const boxX = 12, boxY = 12, bw = Math.max(24, w - 24), bh = Math.max(24, h - 24);
    mainPath = `M ${boxX + 4} ${boxY} Q ${(boxX + bw * 0.5).toFixed(1)} ${(boxY - 1.2).toFixed(1)} ${(boxX + bw - 4).toFixed(1)} ${boxY} Q ${(boxX + bw).toFixed(1)} ${boxY} ${(boxX + bw).toFixed(1)} ${boxY + 4} Q ${(boxX + bw + 1.1).toFixed(1)} ${(boxY + bh * 0.5).toFixed(1)} ${(boxX + bw).toFixed(1)} ${(boxY + bh - 4).toFixed(1)} Q ${(boxX + bw).toFixed(1)} ${(boxY + bh).toFixed(1)} ${(boxX + bw - 4).toFixed(1)} ${(boxY + bh).toFixed(1)} Q ${(boxX + bw * 0.5).toFixed(1)} ${(boxY + bh + 1.1).toFixed(1)} ${boxX + 4} ${(boxY + bh).toFixed(1)} Q ${boxX} ${(boxY + bh).toFixed(1)} ${boxX} ${(boxY + bh - 4).toFixed(1)} Q ${(boxX - 1).toFixed(1)} ${(boxY + bh * 0.5).toFixed(1)} ${boxX} ${boxY + 4} Q ${boxX} ${boxY} ${boxX + 4} ${boxY} Z`;
    const tapeStrip = (cx, cy, ang) =>
      `<g transform="translate(${cx.toFixed(1)},${cy.toFixed(1)}) rotate(${ang})">` +
      `<path d="M -26 -8 L 26 -8 L 24 -4 L 27 0 L 24 4 L 26 8 L -26 8 L -24 4 L -27 0 L -24 -4 Z" fill="${tape}" stroke="${ink}" stroke-width="1.65" stroke-linejoin="round" />` +
      `<circle cx="-15" cy="-2" r="1.5" fill="#ffffff" /><circle cx="-5" cy="2" r="1.5" fill="#ffffff" /><circle cx="6" cy="-2" r="1.5" fill="#ffffff" /><circle cx="16" cy="2" r="1.5" fill="#ffffff" />` +
      `</g>`;
    customFrontBody =
      `<path d="${mainPath}" fill="#d6d8df" opacity="0.58" transform="translate(5,5)" />` +
      `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="${ink}" stroke-width="1.85" stroke-linejoin="round" ${dash} />`;
    shapeExtras =
      tapeStrip(boxX + 10, boxY + 6, -38) +
      tapeStrip(boxX + bw - 10, boxY + bh - 6, -38) +
      `<path d="M 3 16 L 8 19 M 6 9 L 10 13" stroke="${ink}" stroke-width="1.4" stroke-linecap="round" />` +
      `<path d="M ${(w - 8).toFixed(1)} ${(h - 14).toFixed(1)} L ${(w - 3).toFixed(1)} ${(h - 11).toFixed(1)} M ${(w - 13).toFixed(1)} ${(h - 5).toFixed(1)} L ${(w - 10).toFixed(1)} ${(h - 1).toFixed(1)}" stroke="${ink}" stroke-width="1.4" stroke-linecap="round" />`;
  } else if (baseShape === 'sparkle-cloud') {
    const ink = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#222429';
    const blush = st.widgetColor || '#f9d5dc';
    const padX = 16, padY = 14, cw = Math.max(40, w - padX * 2), ch = Math.max(32, h - padY * 2);
    const pts = [
      [padX + cw * 0.14, padY + ch * 0.14], [padX + cw * 0.34, padY + ch * 0.03], [padX + cw * 0.56, padY + ch * 0.04],
      [padX + cw * 0.78, padY + ch * 0.1], [padX + cw * 0.94, padY + ch * 0.28], [padX + cw * 0.98, padY + ch * 0.54],
      [padX + cw * 0.9, padY + ch * 0.82], [padX + cw * 0.7, padY + ch * 0.95], [padX + cw * 0.46, padY + ch * 0.97],
      [padX + cw * 0.22, padY + ch * 0.92], [padX + cw * 0.06, padY + ch * 0.74], [padX + cw * 0.02, padY + ch * 0.44]
    ];
    let cd = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)} `;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const len = Math.hypot(dx, dy) || 1;
      const bulge = Math.min(18, len * 0.28);
      const qx = mx + (dy / len) * bulge, qy = my - (dx / len) * bulge;
      cd += `Q ${qx.toFixed(1)} ${qy.toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)} `;
    }
    mainPath = cd + 'Z';
    const sx = w - 22, sy = 20;
    customFrontBody =
      `<path d="${mainPath}" fill="${blush}" opacity="0.72" transform="translate(5,5)" />` +
      `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="${ink}" stroke-width="1.85" stroke-linejoin="round" ${dash} />`;
    shapeExtras =
      `<path d="M ${sx} ${(sy - 13).toFixed(1)} Q ${(sx + 1.5).toFixed(1)} ${(sy - 1.5).toFixed(1)} ${(sx + 12).toFixed(1)} ${sy} Q ${(sx + 1.5).toFixed(1)} ${(sy + 1.5).toFixed(1)} ${sx} ${(sy + 13).toFixed(1)} Q ${(sx - 1.5).toFixed(1)} ${(sy + 1.5).toFixed(1)} ${(sx - 12).toFixed(1)} ${sy} Q ${(sx - 1.5).toFixed(1)} ${(sy - 1.5).toFixed(1)} ${sx} ${(sy - 13).toFixed(1)} Z" fill="#ffe082" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round" />` +
      `<path d="M ${(sx + 13).toFixed(1)} ${(sy - 10).toFixed(1)} L ${(sx + 17).toFixed(1)} ${(sy - 13).toFixed(1)} M ${(sx + 14).toFixed(1)} ${(sy + 8).toFixed(1)} L ${(sx + 18).toFixed(1)} ${(sy + 10).toFixed(1)}" stroke="${ink}" stroke-width="1.35" stroke-linecap="round" />`;
  } else if (baseShape === 'scallop-box') {
    const ink = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#222429';
    const blush = st.widgetColor || '#f9c7d1';
    const pad = 10, bw = Math.max(30, w - pad * 2), bh = Math.max(30, h - pad * 2);
    const nx = Math.max(6, Math.round(bw / 22)), ny = Math.max(4, Math.round(bh / 22));
    const sx = bw / nx, sy = bh / ny;
    let sd = `M ${pad} ${pad} `;
    for (let i = 0; i < nx; i++) sd += `Q ${(pad + (i + 0.5) * sx).toFixed(1)} ${(pad - 5.2).toFixed(1)} ${(pad + (i + 1) * sx).toFixed(1)} ${pad} `;
    for (let i = 0; i < ny; i++) sd += `Q ${(pad + bw + 5.2).toFixed(1)} ${(pad + (i + 0.5) * sy).toFixed(1)} ${(pad + bw).toFixed(1)} ${(pad + (i + 1) * sy).toFixed(1)} `;
    for (let i = nx - 1; i >= 0; i--) sd += `Q ${(pad + (i + 0.5) * sx).toFixed(1)} ${(pad + bh + 5.2).toFixed(1)} ${(pad + i * sx).toFixed(1)} ${(pad + bh).toFixed(1)} `;
    for (let i = ny - 1; i >= 0; i--) sd += `Q ${(pad - 5.2).toFixed(1)} ${(pad + (i + 0.5) * sy).toFixed(1)} ${pad} ${(pad + i * sy).toFixed(1)} `;
    mainPath = sd + 'Z';
    customFrontBody =
      `<path d="${mainPath}" fill="none" stroke="${blush}" stroke-width="5.2" stroke-linejoin="round" transform="translate(2,2.5)" opacity="0.88" />` +
      `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="${ink}" stroke-width="1.75" stroke-linejoin="round" ${dash} />`;
  } else if (baseShape === 'double-frame') {
    const ink = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#222429';
    const shCol = st.widgetColor && st.widgetColor !== '#0f1115' ? st.widgetColor : '#cfd4dc';
    const ox = 4, oy = 4, bw = Math.max(24, w - 13), bh = Math.max(24, h - 13);
    mainPath = `M ${ox} ${oy} H ${(ox + bw).toFixed(1)} V ${(oy + bh).toFixed(1)} H ${ox} Z`;
    customFrontBody =
      `<rect x="${(ox + 6).toFixed(1)}" y="${(oy + 6).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="2" fill="${shCol}" opacity="0.72" />` +
      `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="${ink}" stroke-width="1.75" stroke-linejoin="round" ${dash} />` +
      `<rect x="${(ox + 5).toFixed(1)}" y="${(oy + 5).toFixed(1)}" width="${Math.max(12, bw - 10).toFixed(1)}" height="${Math.max(12, bh - 10).toFixed(1)}" rx="1" fill="none" stroke="${ink}" stroke-width="1.35" />`;
  } else if (baseShape === 'pin-banner') {
    const ink = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#222429';
    const blush = st.widgetColor || '#f9c2cc';
    const topY = 22, botY = h - 8, midY = (topY + botY) / 2;
    const xl = 14, xr = w - 14;
    mainPath = `M ${xl} ${topY} L ${xr} ${topY} L ${(xr - 10).toFixed(1)} ${(topY + (botY - topY) * 0.28).toFixed(1)} L ${xr} ${midY.toFixed(1)} L ${(xr - 10).toFixed(1)} ${(topY + (botY - topY) * 0.72).toFixed(1)} L ${xr} ${botY} L ${xl} ${botY} L ${(xl + 10).toFixed(1)} ${(topY + (botY - topY) * 0.72).toFixed(1)} L ${xl} ${midY.toFixed(1)} L ${(xl + 10).toFixed(1)} ${(topY + (botY - topY) * 0.28).toFixed(1)} Z`;
    const px = w / 2;
    customFrontBody =
      `<path d="${mainPath}" fill="${blush}" opacity="0.72" transform="translate(4,4)" />` +
      `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round" ${dash} />`;
    shapeExtras =
      `<g transform="translate(${px.toFixed(1)},${topY - 2})">` +
      `<line x1="0" y1="0" x2="-1" y2="8" stroke="${ink}" stroke-width="1.8" stroke-linecap="round" />` +
      `<path d="M -7 -1 L 7 -1 L 4 -10 L 7 -14 C 7 -16 -7 -16 -7 -14 L -4 -10 Z" fill="${blush}" stroke="${ink}" stroke-width="1.65" stroke-linejoin="round" />` +
      `<path d="M -14 -7 L -18 -9 M -13 -1 L -18 -1 M 14 -7 L 18 -9 M 13 -1 L 18 -1" stroke="${ink}" stroke-width="1.3" stroke-linecap="round" />` +
      `</g>`;
  } else if (baseShape === 'corner-bracket') {
    const ink = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#222429';
    const pink = st.widgetColor || '#f9c2cc';
    const p = 10, bw = Math.max(24, w - p * 2), bh = Math.max(24, h - p * 2);
    mainPath = `M ${p} ${p} H ${(p + bw).toFixed(1)} V ${(p + bh).toFixed(1)} H ${p} Z`;
    const L = (x, y, sx, sy) =>
      `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${sx},${sy})">` +
      `<path d="M -3 -3 H 20 V 3 H 3 V 20 H -3 Z" fill="${pink}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round" />` +
      `</g>`;
    customFrontBody =
      `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="${ink}" stroke-width="1.65" stroke-dasharray="5 5" />`;
    shapeExtras = L(p, p, 1, 1) + L(p + bw, p, -1, 1) + L(p, p + bh, 1, -1) + L(p + bw, p + bh, -1, -1);
  } else if (baseShape === 'pastel-ribbon') {
    const ink = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#2b2827';
    const pink = st.widgetColor || '#f9d2dc';
    const bx = 30, bw = Math.max(40, w - 60), topY = 8, botY = h - 14;
    mainPath = `M ${bx} ${topY + 4} Q ${(w / 2).toFixed(1)} ${(topY - 4).toFixed(1)} ${(bx + bw).toFixed(1)} ${topY + 4} L ${(bx + bw - 3).toFixed(1)} ${botY} Q ${(w / 2).toFixed(1)} ${(botY - 6).toFixed(1)} ${bx + 3} ${botY} Z`;
    customFrontBody =
      `<path d="M ${bx + 8} ${topY + 12} L 8 ${topY + 14} L 18 ${(topY + botY) / 2 + 4} L 8 ${botY + 8} L ${bx + 12} ${botY + 6} Z" fill="${pink}" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round" />` +
      `<path d="M ${(bx + bw - 8).toFixed(1)} ${topY + 12} L ${(w - 8).toFixed(1)} ${topY + 14} L ${(w - 18).toFixed(1)} ${(topY + botY) / 2 + 4} L ${(w - 8).toFixed(1)} ${botY + 8} L ${(bx + bw - 12).toFixed(1)} ${botY + 6} Z" fill="${pink}" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round" />` +
      `<path class="node-shape-main" d="${mainPath}" fill="${fill && fill !== '#ffffff' ? fill : '#fce4ea'}" stroke="${ink}" stroke-width="1.65" stroke-linejoin="round" ${dash} />`;
  } else if (baseShape === 'bow-cloud') {
    const ink = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#2b2827';
    const pink = st.widgetColor || '#f9c7d6';
    const px = 14, py = 12, cw = Math.max(40, w - px * 2), ch = Math.max(24, h - py * 2);
    const nTop = Math.max(5, Math.round(cw / 26));
    const step = cw / nTop;
    let bd = `M ${px} ${(py + ch * 0.5).toFixed(1)} Q ${(px - 9).toFixed(1)} ${(py + ch * 0.1).toFixed(1)} ${px + 6} ${py} `;
    for (let i = 0; i < nTop; i++) bd += `Q ${(px + 6 + (i + 0.5) * (cw - 12) / nTop).toFixed(1)} ${(py - 7).toFixed(1)} ${(px + 6 + (i + 1) * (cw - 12) / nTop).toFixed(1)} ${py} `;
    bd += `Q ${(px + cw + 9).toFixed(1)} ${(py + ch * 0.5).toFixed(1)} ${(px + cw - 6).toFixed(1)} ${(py + ch).toFixed(1)} `;
    for (let i = nTop - 1; i >= 0; i--) bd += `Q ${(px + 6 + (i + 0.5) * (cw - 12) / nTop).toFixed(1)} ${(py + ch + 7).toFixed(1)} ${(px + 6 + i * (cw - 12) / nTop).toFixed(1)} ${(py + ch).toFixed(1)} `;
    bd += `Q ${(px - 9).toFixed(1)} ${(py + ch * 0.9).toFixed(1)} ${px} ${(py + ch * 0.5).toFixed(1)} Z`;
    mainPath = bd;
    const bx = w - 24, by = 16;
    customFrontBody =
      `<path d="${mainPath}" fill="${pink}" opacity="0.72" transform="translate(0,4)" />` +
      `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="${ink}" stroke-width="1.65" stroke-linejoin="round" ${dash} />`;
    shapeExtras =
      `<g transform="translate(${bx.toFixed(1)},${by}) rotate(18)">` +
      `<path d="M 0 0 C -5 -9 -14 -7 -13 0 C -14 7 -5 9 0 0 Z" fill="${pink}" stroke="${ink}" stroke-width="1.45" />` +
      `<path d="M 0 0 C 5 -9 14 -7 13 0 C 14 7 5 9 0 0 Z" fill="${pink}" stroke="${ink}" stroke-width="1.45" />` +
      `<path d="M -2 2 L -6 14 L -1 11 Z M 2 2 L 6 14 L 1 11 Z" fill="${pink}" stroke="${ink}" stroke-width="1.3" stroke-linejoin="round" />` +
      `<circle cx="0" cy="0" r="2.7" fill="${pink}" stroke="${ink}" stroke-width="1.4" />` +
      `</g>`;
  } else if (baseShape === 'torn-clip') {
    const ink = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#2b2827';
    const clipCol = st.widgetColor || '#d65a8a';
    const x1 = 10, x2 = w - 8, y1 = 12, y2 = h - 8;
    const segs = Math.max(8, Math.round((x2 - x1) / 18));
    let td = `M ${x1} ${y1} `;
    for (let i = 1; i <= segs; i++) td += `L ${(x1 + (x2 - x1) * (i / segs)).toFixed(1)} ${(y1 + (i % 2 === 0 ? -1.4 : 1.5)).toFixed(1)} `;
    td += `L ${(x2 + 1.2).toFixed(1)} ${(y1 + (y2 - y1) * 0.5).toFixed(1)} L ${x2} ${y2} `;
    for (let i = segs - 1; i >= 0; i--) td += `L ${(x1 + (x2 - x1) * (i / segs)).toFixed(1)} ${(y2 + (i % 2 === 0 ? 1.5 : -1.4)).toFixed(1)} `;
    td += `L ${(x1 - 1.2).toFixed(1)} ${(y1 + (y2 - y1) * 0.5).toFixed(1)} Z`;
    mainPath = td;
    customFrontBody =
      `<path d="${mainPath}" fill="#d8d4ce" opacity="0.65" transform="translate(3,3.5)" />` +
      `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round" ${dash} />`;
    shapeExtras =
      `<g transform="translate(22, 14) rotate(-14)">` +
      `<path d="M -3 -11 V 9 A 5 5 0 0 0 7 9 V -8 A 3.2 3.2 0 0 0 0.6 -8 V 7" fill="none" stroke="${clipCol}" stroke-width="2.1" stroke-linecap="round" />` +
      `</g>`;
  } else if (baseShape === 'washi-curl') {
    const ink = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#2b2827';
    const tape = st.widgetColor || '#d7c4f3';
    const x1 = 12, y1 = 10, x2 = w - 12, y2 = h - 8, fold = 15;
    mainPath = `M ${x1} ${y1} H ${x2} V ${(y2 - fold).toFixed(1)} L ${(x2 - fold).toFixed(1)} ${y2} H ${x1} Z`;
    customFrontBody =
      `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round" ${dash} />` +
      `<path d="M ${(x2 - fold).toFixed(1)} ${y2} V ${(y2 - fold).toFixed(1)} H ${x2} Z" fill="#efeef2" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round" />`;
    shapeExtras =
      `<rect x="-15" y="-5" width="30" height="10" fill="${tape}" stroke="${ink}" stroke-width="1.25" transform="translate(${x1 + 4},${y1 + 2}) rotate(-42)" />` +
      `<rect x="-15" y="-5" width="30" height="10" fill="${tape}" stroke="${ink}" stroke-width="1.25" transform="translate(${x2 - 4},${y1 + 2}) rotate(42)" />`;
  } else if (baseShape === 'flower-stitch') {
    const ink = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#2b2827';
    const petal = st.widgetColor || '#fbcfe0';
    const x1 = 6, y1 = 6, bw = Math.max(24, w - 18), bh = Math.max(24, h - 12);
    mainPath = `M ${x1} ${y1} H ${(x1 + bw).toFixed(1)} V ${(y1 + bh).toFixed(1)} H ${x1} Z`;
    const fx = x1 + bw - 2, fy = y1 + bh * 0.56;
    customFrontBody =
      `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="${ink}" stroke-width="1.5" ${dash} />` +
      `<rect x="${x1 + 4.5}" y="${y1 + 4.5}" width="${Math.max(12, bw - 9).toFixed(1)}" height="${Math.max(12, bh - 9).toFixed(1)}" fill="none" stroke="${ink}" stroke-width="1.05" stroke-dasharray="5 3.5" opacity="0.72" />`;
    shapeExtras =
      `<g transform="translate(${fx.toFixed(1)},${fy.toFixed(1)})">` +
      `<path d="M -6 -6 C -11 -13 -14 -12 -11 -5 C -9 -2 -6 -2 -4 -4 Z" fill="#a7d7a9" stroke="${ink}" stroke-width="1.2" />` +
      `<circle cx="0" cy="-7" r="4.6" fill="${petal}" stroke="${ink}" stroke-width="1.3" />` +
      `<circle cx="6.7" cy="-2.2" r="4.6" fill="${petal}" stroke="${ink}" stroke-width="1.3" />` +
      `<circle cx="4.1" cy="5.7" r="4.6" fill="${petal}" stroke="${ink}" stroke-width="1.3" />` +
      `<circle cx="-4.1" cy="5.7" r="4.6" fill="${petal}" stroke="${ink}" stroke-width="1.3" />` +
      `<circle cx="-6.7" cy="-2.2" r="4.6" fill="${petal}" stroke="${ink}" stroke-width="1.3" />` +
      `<circle cx="0" cy="0" r="3.4" fill="#ffe169" stroke="${ink}" stroke-width="1.25" />` +
      `</g>`;
  } else if (baseShape === 'wave-hearts') {
    const ink = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#2b2827';
    const heart = st.widgetColor || '#f7a8c4';
    const x1 = 10, x2 = w - 10, y1 = 12, y2 = h - 12;
    mainPath = `M ${x1} ${y1} Q ${(w * 0.28).toFixed(1)} ${(y1 - 9).toFixed(1)} ${(w * 0.5).toFixed(1)} ${y1} T ${x2} ${y1} L ${(x2 - 11).toFixed(1)} ${((y1 + y2) / 2).toFixed(1)} L ${x2} ${y2} Q ${(w * 0.72).toFixed(1)} ${(y2 + 9).toFixed(1)} ${(w * 0.5).toFixed(1)} ${y2} T ${x1} ${y2} L ${(x1 + 6).toFixed(1)} ${((y1 + y2) / 2).toFixed(1)} Z`;
    const miniHeart = (hx, hy, sc) =>
      `<path d="M 0 3.2 C -4.6 0 -5.6 -4.2 -2.6 -5.2 C -1 -5.7 0 -4.2 0 -3.2 C 0 -4.2 1 -5.7 2.6 -5.2 C 5.6 -4.2 4.6 0 0 3.2 Z" fill="${heart}" stroke="${ink}" stroke-width="1.2" transform="translate(${hx.toFixed(1)},${hy.toFixed(1)}) scale(${sc})" />`;
    customFrontBody =
      `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round" ${dash} />`;
    shapeExtras = miniHeart(x1 + 3, y1 + 11, 1.15) + miniHeart(x1 + 12, y1 + 26, 0.92);
  } else if (baseShape === 'filmstrip') {
    const ink = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#2b2827';
    const x1 = 4, y1 = 4, bw = Math.max(40, w - 8), bh = Math.max(28, h - 8);
    const stripW = 20;
    mainPath = `M ${x1} ${y1} H ${(x1 + bw).toFixed(1)} V ${(y1 + bh).toFixed(1)} H ${x1} Z`;
    const holes = Math.max(3, Math.floor((bh - 10) / 15));
    const step = (bh - 12) / holes;
    let sprockets = '';
    for (let i = 0; i < holes; i++) {
      const hy = y1 + 6 + i * step + (step - 8) / 2;
      sprockets += `<rect x="${x1 + 5}" y="${hy.toFixed(1)}" width="10" height="7.5" rx="1.2" fill="#ffffff" stroke="${ink}" stroke-width="1.25" />`;
      sprockets += `<rect x="${(x1 + bw - 15).toFixed(1)}" y="${hy.toFixed(1)}" width="10" height="7.5" rx="1.2" fill="#ffffff" stroke="${ink}" stroke-width="1.25" />`;
    }
    customFrontBody =
      `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round" ${dash} />` +
      `<line x1="${x1 + stripW}" y1="${y1}" x2="${x1 + stripW}" y2="${(y1 + bh).toFixed(1)}" stroke="${ink}" stroke-width="1.4" />` +
      `<line x1="${(x1 + bw - stripW).toFixed(1)}" y1="${y1}" x2="${(x1 + bw - stripW).toFixed(1)}" y2="${(y1 + bh).toFixed(1)}" stroke="${ink}" stroke-width="1.4" />` +
      sprockets;
  } else if (baseShape === 'pastel-ticket') {
    const ink = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#2b2827';
    const stub = st.widgetColor || '#fbd4df';
    const x1 = 6, y1 = 6, x2 = w - 6, y2 = h - 6, midY = (y1 + y2) / 2, nr = 8, perfX = Math.max(x1 + 48, x2 - 42);
    mainPath = `M ${x1} ${y1} H ${x2} V ${(midY - nr).toFixed(1)} A ${nr} ${nr} 0 0 0 ${x2} ${(midY + nr).toFixed(1)} V ${y2} H ${x1} V ${(midY + nr).toFixed(1)} A ${nr} ${nr} 0 0 0 ${x1} ${(midY - nr).toFixed(1)} Z`;
    const stubPath = `M ${perfX.toFixed(1)} ${y1} H ${x2} V ${(midY - nr).toFixed(1)} A ${nr} ${nr} 0 0 0 ${x2} ${(midY + nr).toFixed(1)} V ${y2} H ${perfX.toFixed(1)} Z`;
    customFrontBody =
      `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="none" />` +
      `<path d="${stubPath}" fill="${stub}" />` +
      `<path d="${mainPath}" fill="none" stroke="${ink}" stroke-width="1.55" stroke-linejoin="round" ${dash} />` +
      `<line x1="${perfX.toFixed(1)}" y1="${y1 + 2}" x2="${perfX.toFixed(1)}" y2="${y2 - 2}" stroke="${ink}" stroke-width="1.25" stroke-dasharray="4 3.5" />` +
      `<line x1="${(perfX - 6).toFixed(1)}" y1="${y1 + 2}" x2="${(perfX - 6).toFixed(1)}" y2="${y2 - 2}" stroke="${ink}" stroke-width="1" stroke-dasharray="4 3.5" opacity="0.5" />`;
  } else if (baseShape === 'doodle-offset') {
    const ink = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#111111';
    const beige = st.widgetColor || '#e6d7c8';
    const bw = Math.max(24, w - 12), bh = Math.max(24, h - 12);
    mainPath = `M 3 3 L ${(3 + bw).toFixed(1)} 3.6 L ${(2.4 + bw).toFixed(1)} ${(3 + bh).toFixed(1)} L 2.5 ${(2.5 + bh).toFixed(1)} Z`;
    underMarkup = `<path d="${mainPath}" fill="${beige}" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round" transform="translate(6.5,6.5)" />`;
    customFrontBody = `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round" ${dash} />`;
  } else if (baseShape === 'idea-bulb') {
    const ink = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#111111';
    const gold = st.widgetColor || '#ffd633';
    const topY = 38, botY = h - 7, x1 = 5, x2 = w - 8, r = 12;
    const bx = Math.min(x2 - 42, Math.max(x1 + 60, w - 58));
    mainPath = `M ${(bx - 16).toFixed(1)} ${topY} H ${(x1 + r).toFixed(1)} Q ${x1} ${topY} ${x1} ${(topY + r).toFixed(1)} V ${(botY - r).toFixed(1)} Q ${x1} ${botY} ${(x1 + r).toFixed(1)} ${botY} H ${(x2 - r).toFixed(1)} Q ${x2} ${botY} ${x2} ${(botY - r).toFixed(1)} V ${(topY + r).toFixed(1)} Q ${x2} ${topY} ${(x2 - r).toFixed(1)} ${topY} H ${(bx + 3).toFixed(1)}`;
    const fillRect = `M ${(x1 + r).toFixed(1)} ${topY} H ${(x2 - r).toFixed(1)} Q ${x2} ${topY} ${x2} ${(topY + r).toFixed(1)} V ${(botY - r).toFixed(1)} Q ${x2} ${botY} ${(x2 - r).toFixed(1)} ${botY} H ${(x1 + r).toFixed(1)} Q ${x1} ${botY} ${x1} ${(botY - r).toFixed(1)} V ${(topY + r).toFixed(1)} Q ${x1} ${topY} ${(x1 + r).toFixed(1)} ${topY} Z`;
    const bulbSvg =
      `<g transform="translate(${bx.toFixed(1)},${topY})">` +
      `<path d="M 3 0 V -5 M -5 -6 H 6 M -6 -9 H 7 M -5 -12 H 6" stroke="${ink}" stroke-width="2" stroke-linecap="round" />` +
      `<path d="M -5 -12 C -5 -16 -11 -20 -11 -27 A 11.5 11.5 0 1 1 12 -27 C 12 -20 6 -16 6 -12 Z" fill="#ffffff" stroke="${ink}" stroke-width="2.1" stroke-linejoin="round" />` +
      `<path d="M -2.5 -12 L -3.5 -22 L 0.5 -20 L 4.5 -22 L 3.5 -12" fill="none" stroke="${ink}" stroke-width="1.45" stroke-linejoin="round" />` +
      `<g stroke="${ink}" stroke-width="1.8" stroke-linecap="round"><line x1="0.5" y1="-42" x2="0.5" y2="-48"/><line x1="-11" y1="-39" x2="-15" y2="-44"/><line x1="12" y1="-39" x2="16" y2="-44"/><line x1="-17" y1="-28" x2="-23" y2="-28"/><line x1="18" y1="-28" x2="24" y2="-28"/><line x1="-14" y1="-18" x2="-19" y2="-15"/><line x1="15" y1="-18" x2="20" y2="-15"/></g>` +
      `</g>`;
    customFrontBody =
      `<path d="${fillRect}" fill="${fill}" />` +
      `<path d="${mainPath}" fill="none" stroke="${gold}" stroke-width="2.6" stroke-linecap="round" transform="translate(3.2,3.5)" />` +
      `<path class="node-shape-main" d="${mainPath}" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round" ${dash} />`;
    shapeExtras = bulbSvg;
  } else if (baseShape === 'dotted-pill') {
    const ink = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#111111';
    const accent = st.widgetColor || '#ffc36e';
    const topY = 11, botY = h - 8, x1 = 2, x2 = w - 6, r = Math.min(18, (botY - topY) * 0.42);
    mainPath = `M ${(x1 + r).toFixed(1)} ${topY} H ${(x2 - r).toFixed(1)} Q ${x2} ${topY} ${x2} ${(topY + r).toFixed(1)} V ${(botY - r).toFixed(1)} Q ${x2} ${botY} ${(x2 - r).toFixed(1)} ${botY} H ${(x1 + r).toFixed(1)} Q ${x1} ${botY} ${x1} ${(botY - r).toFixed(1)} V ${(topY + r).toFixed(1)} Q ${x1} ${topY} ${(x1 + r).toFixed(1)} ${topY} Z`;
    let dots = '';
    for (let dx = 72; dx < x2 - 8; dx += 13) {
      dots += `<circle cx="${dx}" cy="4.2" r="2.2" fill="${accent}" />`;
    }
    customFrontBody =
      `<path d="${mainPath}" fill="${accent}" stroke="${ink}" stroke-width="1.65" stroke-dasharray="1.8 3" stroke-linecap="round" transform="translate(4,4.5)" />` +
      `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="${ink}" stroke-width="2.3" stroke-linejoin="round" ${dash} />` +
      dots;
  } else if (baseShape === 'arc-info') {
    const ink = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#161616';
    const gold = st.widgetColor || '#ffd000';
    const topY = 8, botY = h - 8, r = Math.max(24, (botY - topY) / 2);
    const xL = 36, xArc = Math.max(xL + 40, w - r - 8);
    mainPath = `M ${xL} ${topY} H ${xArc.toFixed(1)} A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${xArc.toFixed(1)} ${botY} H ${xL}`;
    const goldArc = `M ${(xArc - 10).toFixed(1)} ${topY} H ${xArc.toFixed(1)} A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${xArc.toFixed(1)} ${botY} H ${(xArc - 10).toFixed(1)}`;
    const bgFill = `M ${xL} ${topY} H ${xArc.toFixed(1)} A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${xArc.toFixed(1)} ${botY} H ${xL} Z`;
    customFrontBody =
      `<path d="${bgFill}" fill="${fill}" />` +
      `<path d="${goldArc}" fill="none" stroke="${gold}" stroke-width="6.5" stroke-linecap="round" />` +
      `<path class="node-shape-main" d="${mainPath}" fill="none" stroke="${ink}" stroke-width="1.65" stroke-linecap="round" ${dash} />` +
      `<circle cx="${xL}" cy="${topY}" r="2.8" fill="${ink}" />` +
      `<circle cx="${xL}" cy="${botY}" r="2.8" fill="${ink}" />`;
  } else if (baseShape === 'organic-blob') {
    const gold = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#c9a96e';
    const bx = w, by = h;
    mainPath = `M ${(bx * 0.16).toFixed(1)} ${(by * 0.2).toFixed(1)} C ${(bx * 0.34).toFixed(1)} ${(by * 0.02).toFixed(1)} ${(bx * 0.78).toFixed(1)} ${(by * 0.03).toFixed(1)} ${(bx * 0.92).toFixed(1)} ${(by * 0.24).toFixed(1)} C ${(bx * 1.03).toFixed(1)} ${(by * 0.44).toFixed(1)} ${(bx * 0.94).toFixed(1)} ${(by * 0.82).toFixed(1)} ${(bx * 0.72).toFixed(1)} ${(by * 0.94).toFixed(1)} C ${(bx * 0.46).toFixed(1)} ${(by * 1.04).toFixed(1)} ${(bx * 0.14).toFixed(1)} ${(by * 0.92).toFixed(1)} ${(bx * 0.06).toFixed(1)} ${(by * 0.68).toFixed(1)} C ${(-bx * 0.02).toFixed(1)} ${(by * 0.46).toFixed(1)} ${(bx * 0.02).toFixed(1)} ${(by * 0.32).toFixed(1)} ${(bx * 0.16).toFixed(1)} ${(by * 0.2).toFixed(1)} Z`;
    const outlinePath = `M ${(bx * 0.19).toFixed(1)} ${(by * 0.15).toFixed(1)} C ${(bx * 0.4).toFixed(1)} ${(by * 0.01).toFixed(1)} ${(bx * 0.82).toFixed(1)} ${(by * 0.06).toFixed(1)} ${(bx * 0.94).toFixed(1)} ${(by * 0.3).toFixed(1)} C ${(bx * 1.02).toFixed(1)} ${(by * 0.54).toFixed(1)} ${(bx * 0.88).toFixed(1)} ${(by * 0.88).toFixed(1)} ${(bx * 0.64).toFixed(1)} ${(by * 0.96).toFixed(1)} C ${(bx * 0.38).toFixed(1)} ${(by * 1.02).toFixed(1)} ${(bx * 0.1).toFixed(1)} ${(by * 0.86).toFixed(1)} ${(bx * 0.05).toFixed(1)} ${(by * 0.6).toFixed(1)} C ${(bx * 0.01).toFixed(1)} ${(by * 0.38).toFixed(1)} ${(bx * 0.05).toFixed(1)} ${(by * 0.25).toFixed(1)} ${(bx * 0.19).toFixed(1)} ${(by * 0.15).toFixed(1)} Z`;
    customFrontBody =
      `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="none" />` +
      `<path d="${outlinePath}" fill="none" stroke="${gold}" stroke-width="1.5" />`;
  } else if (baseShape === 'scoop-card') {
    const ink = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#122245';
    const x1 = 10, y1 = 8, x2 = w - 8, y2 = h - 8, scoop = Math.min(44, Math.min(w, h) * 0.32);
    mainPath = `M ${x1} ${y1} H ${x2} V ${(y2 - scoop).toFixed(1)} Q ${x2} ${y2} ${(x2 - scoop).toFixed(1)} ${y2} H ${x1} Z`;
    const framePath = `M ${x1 - 5} ${y1 - 3} H ${(x2 - 3).toFixed(1)} V ${(y2 - scoop - 2).toFixed(1)} Q ${(x2 - 3).toFixed(1)} ${(y2 - 2).toFixed(1)} ${(x2 - scoop - 3).toFixed(1)} ${(y2 - 2).toFixed(1)} H ${x1 - 5} Z`;
    customFrontBody =
      `<path d="${mainPath}" fill="#0c1c3e" opacity="0.24" transform="translate(5,5)" />` +
      `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="none" />` +
      `<path d="${framePath}" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round" ${dash} />` +
      `<line x1="${x1 - 5}" y1="${y1 - 8}" x2="${(x1 + 36).toFixed(1)}" y2="${y1 - 8}" stroke="${ink}" stroke-width="1.6" stroke-linecap="round" />`;
  } else if (baseShape === 'orbit-circle') {
    const ink = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#122245';
    const gold = st.widgetColor || '#ffd600';
    const cx = w / 2, cy = h / 2, rx = Math.max(40, w / 2 - 10), ry = Math.max(40, h / 2 - 10);
    mainPath = `M ${(cx - rx).toFixed(1)} ${cy.toFixed(1)} A ${rx.toFixed(1)} ${ry.toFixed(1)} 0 1 0 ${(cx + rx).toFixed(1)} ${cy.toFixed(1)} A ${rx.toFixed(1)} ${ry.toFixed(1)} 0 1 0 ${(cx - rx).toFixed(1)} ${cy.toFixed(1)} Z`;
    const crescent = `M ${(cx + rx * 0.56).toFixed(1)} ${(cy - ry * 0.78).toFixed(1)} A ${(rx + 4).toFixed(1)} ${(ry + 4).toFixed(1)} 0 0 1 ${(cx - rx * 0.1).toFixed(1)} ${(cy + ry + 3).toFixed(1)}`;
    customFrontBody =
      `<path d="${crescent}" fill="none" stroke="${gold}" stroke-width="8" stroke-linecap="round" />` +
      `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="${ink}" stroke-width="1.6" ${dash} />` +
      `<ellipse cx="${(cx - 4).toFixed(1)}" cy="${(cy - 3).toFixed(1)}" rx="${(rx + 2).toFixed(1)}" ry="${(ry + 2).toFixed(1)}" fill="none" stroke="${ink}" stroke-width="1.6" />` +
      `<circle cx="${(cx + rx * 0.88).toFixed(1)}" cy="${(cy - ry * 0.72).toFixed(1)}" r="4.5" fill="none" stroke="${ink}" stroke-width="1.6" />` +
      `<circle cx="${(cx - rx * 0.78).toFixed(1)}" cy="${(cy + ry * 0.72).toFixed(1)}" r="3.2" fill="none" stroke="${ink}" stroke-width="1.4" />` +
      `<circle cx="${(cx - rx * 0.68).toFixed(1)}" cy="${(cy + ry * 0.84).toFixed(1)}" r="2" fill="none" stroke="${ink}" stroke-width="1.3" />`;
  } else if (baseShape === 'geo-hex') {
    const trace = st.widgetColor || (isDarkHex(fill) ? '#f59e0b' : '#251842');
    const padR = 14, padB = 12, xL = 6, xR = w - padR, yT = 4, yB = h - padB;
    const indent = Math.min(48, (xR - xL) * 0.24);
    const ym = (yT + yB) / 2;
    const pts = `${(xL + indent).toFixed(1)},${yT} ${(xR - indent).toFixed(1)},${yT} ${xR.toFixed(1)},${ym.toFixed(1)} ${(xR - indent).toFixed(1)},${yB} ${(xL + indent).toFixed(1)},${yB} ${xL},${ym.toFixed(1)}`;
    mainPath = `M ${(xL + indent).toFixed(1)} ${yT} L ${(xR - indent).toFixed(1)} ${yT} L ${xR.toFixed(1)} ${ym.toFixed(1)} L ${(xR - indent).toFixed(1)} ${yB} L ${(xL + indent).toFixed(1)} ${yB} L ${xL} ${ym.toFixed(1)} Z`;
    const clipId = `ghex_${++svgPatternSeq}`;
    defsMarkup += `<defs><clipPath id="${clipId}"><polygon points="${pts}" /></clipPath></defs>`;
    const sheen = `<ellipse cx="${(xL + (xR - xL) * 0.28).toFixed(1)}" cy="${(yT + (yB - yT) * 0.44).toFixed(1)}" rx="${((xR - xL) * 0.44).toFixed(1)}" ry="${((yB - yT) * 0.62).toFixed(1)}" fill="#ffffff" fill-opacity="0.09" clip-path="url(#${clipId})" />`;
    const ox = 9, oy = 5;
    const traceMarkup =
      `<path d="M ${(xR - indent + ox - 8).toFixed(1)} ${(yT + oy).toFixed(1)} L ${(xR - indent + ox).toFixed(1)} ${(yT + oy).toFixed(1)} L ${(xR - indent * 0.56 + ox).toFixed(1)} ${(yT + (ym - yT) * 0.44 + oy).toFixed(1)}" fill="none" stroke="${trace}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />` +
      `<circle cx="${(xR - indent * 0.36 + ox).toFixed(1)}" cy="${(yT + (ym - yT) * 0.64 + oy).toFixed(1)}" r="2.3" fill="${trace}" />` +
      `<path d="M ${(xR - indent * 0.22 + ox).toFixed(1)} ${(yT + (ym - yT) * 0.78 + oy).toFixed(1)} L ${(xR + ox).toFixed(1)} ${(ym + oy).toFixed(1)} L ${(xR - indent * 0.24 + ox).toFixed(1)} ${(ym + (yB - ym) * 0.24 + oy).toFixed(1)}" fill="none" stroke="${trace}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />` +
      `<circle cx="${(xR - indent * 0.42 + ox).toFixed(1)}" cy="${(ym + (yB - ym) * 0.42 + oy).toFixed(1)}" r="2.3" fill="${trace}" />` +
      `<path d="M ${(xR - indent * 0.58 + ox).toFixed(1)} ${(ym + (yB - ym) * 0.58 + oy).toFixed(1)} L ${(xR - indent + ox).toFixed(1)} ${(yB + oy + 2).toFixed(1)} L ${(xL + indent + (xR - xL - indent * 2) * 0.42).toFixed(1)} ${(yB + oy + 2).toFixed(1)}" fill="none" stroke="${trace}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />` +
      `<circle cx="${(xL + indent + (xR - xL - indent * 2) * 0.26).toFixed(1)}" cy="${(yB + oy + 2).toFixed(1)}" r="2.3" fill="${trace}" />` +
      `<path d="M ${(xL + indent + (xR - xL - indent * 2) * 0.12).toFixed(1)} ${(yB + oy + 2).toFixed(1)} L ${(xL + indent + 4).toFixed(1)} ${(yB + oy + 2).toFixed(1)}" fill="none" stroke="${trace}" stroke-width="3.2" stroke-linecap="round" />`;
    customFrontBody = `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="none" />${sheen}${traceMarkup}`;
  } else if (baseShape === 'geo-tri') {
    const trace = st.widgetColor || (isDarkHex(fill) ? '#f59e0b' : '#251842');
    const xL = 8, xR = w - 16, yT = 8, yB = h - 14, xm = (xL + xR) / 2;
    const pts = `${xm.toFixed(1)},${yT} ${xR.toFixed(1)},${yB} ${xL},${yB}`;
    mainPath = `M ${xm.toFixed(1)} ${yT} L ${xR.toFixed(1)} ${yB} L ${xL} ${yB} Z`;
    const clipId = `gtri_${++svgPatternSeq}`;
    defsMarkup += `<defs><clipPath id="${clipId}"><polygon points="${pts}" /></clipPath></defs>`;
    const sheen = `<ellipse cx="${(xL + (xR - xL) * 0.22).toFixed(1)}" cy="${(yT + (yB - yT) * 0.45).toFixed(1)}" rx="${((xR - xL) * 0.46).toFixed(1)}" ry="${((yB - yT) * 0.52).toFixed(1)}" fill="#ffffff" fill-opacity="0.22" clip-path="url(#${clipId})" />`;
    const ox = 10, oy = 6;
    const traceMarkup =
      `<path d="M ${(xm + 4).toFixed(1)} ${(yT + 4).toFixed(1)} L ${(xm + ox).toFixed(1)} ${(yT + oy).toFixed(1)} L ${(xm + (xR - xm) * 0.48 + ox).toFixed(1)} ${(yT + (yB - yT) * 0.48 + oy).toFixed(1)}" fill="none" stroke="${trace}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />` +
      `<circle cx="${(xm + (xR - xm) * 0.62 + ox).toFixed(1)}" cy="${(yT + (yB - yT) * 0.62 + oy).toFixed(1)}" r="2.3" fill="${trace}" />` +
      `<path d="M ${(xm + (xR - xm) * 0.76 + ox).toFixed(1)} ${(yT + (yB - yT) * 0.76 + oy).toFixed(1)} L ${(xR + ox).toFixed(1)} ${(yB + oy).toFixed(1)} L ${(xR - 18).toFixed(1)} ${(yB + oy).toFixed(1)}" fill="none" stroke="${trace}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />` +
      `<circle cx="${(xR - 32).toFixed(1)}" cy="${(yB + oy).toFixed(1)}" r="2.3" fill="${trace}" />` +
      `<path d="M ${(xR - 46).toFixed(1)} ${(yB + oy).toFixed(1)} H ${(xL + (xR - xL) * 0.46).toFixed(1)}" fill="none" stroke="${trace}" stroke-width="3.2" stroke-linecap="round" />` +
      `<circle cx="${(xL + (xR - xL) * 0.34).toFixed(1)}" cy="${(yB + oy).toFixed(1)}" r="2.3" fill="${trace}" />` +
      `<path d="M ${(xL + (xR - xL) * 0.22).toFixed(1)} ${(yB + oy).toFixed(1)} H ${(xL + 12).toFixed(1)}" fill="none" stroke="${trace}" stroke-width="3.2" stroke-linecap="round" />`;
    customFrontBody = `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="none" />${sheen}${traceMarkup}`;
  } else if (baseShape === 'geo-rect') {
    const trace = st.widgetColor || (isDarkHex(fill) ? '#f59e0b' : '#251842');
    const xL = 4, yT = 4, xR = w - 14, yB = h - 14;
    mainPath = `M ${xL} ${yT} H ${xR} V ${yB} H ${xL} Z`;
    const clipId = `grect_${++svgPatternSeq}`;
    defsMarkup += `<defs><clipPath id="${clipId}"><rect x="${xL}" y="${yT}" width="${xR - xL}" height="${yB - yT}" /></clipPath></defs>`;
    const sheen = `<ellipse cx="${(xL + (xR - xL) * 0.26).toFixed(1)}" cy="${(yT + (yB - yT) * 0.46).toFixed(1)}" rx="${((xR - xL) * 0.56).toFixed(1)}" ry="${((yB - yT) * 0.72).toFixed(1)}" fill="#ffffff" fill-opacity="0.08" clip-path="url(#${clipId})" />`;
    const tx = xR + 9, ty = yB + 9;
    const traceMarkup =
      `<path d="M ${(xR + 2).toFixed(1)} ${(yT + 4).toFixed(1)} H ${tx.toFixed(1)} V ${(yT + (yB - yT) * 0.4).toFixed(1)}" fill="none" stroke="${trace}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />` +
      `<circle cx="${tx.toFixed(1)}" cy="${(yT + (yB - yT) * 0.58).toFixed(1)}" r="2.3" fill="${trace}" />` +
      `<path d="M ${tx.toFixed(1)} ${(yT + (yB - yT) * 0.76).toFixed(1)} V ${ty.toFixed(1)} H ${(xR - 24).toFixed(1)}" fill="none" stroke="${trace}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />` +
      `<circle cx="${(xR - 38).toFixed(1)}" cy="${ty.toFixed(1)}" r="2.3" fill="${trace}" />` +
      `<path d="M ${(xR - 52).toFixed(1)} ${ty.toFixed(1)} H ${(xL + (xR - xL) * 0.42).toFixed(1)}" fill="none" stroke="${trace}" stroke-width="3.2" stroke-linecap="round" />` +
      `<circle cx="${(xL + (xR - xL) * 0.28).toFixed(1)}" cy="${ty.toFixed(1)}" r="2.3" fill="${trace}" />` +
      `<path d="M ${(xL + (xR - xL) * 0.16).toFixed(1)} ${ty.toFixed(1)} H ${(xL + 8).toFixed(1)} V ${(yB + 2).toFixed(1)}" fill="none" stroke="${trace}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />`;
    customFrontBody = `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="none" />${sheen}${traceMarkup}`;
  } else if (baseShape === 'geo-diamond-back') {
    const trace = st.widgetColor || '#251842';
    const backFill = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#251842';
    const cx = w / 2 - 4, cy = h / 2 - 2;
    const rx = Math.max(54, w / 2 - 14), ry = Math.max(54, h / 2 - 12);
    const bx1 = cx - rx * 0.7, by1 = cy - ry * 0.7, bw = rx * 1.4, bh = ry * 1.4;
    const pts = `${cx.toFixed(1)},${(cy - ry).toFixed(1)} ${(cx + rx).toFixed(1)},${cy.toFixed(1)} ${cx.toFixed(1)},${(cy + ry).toFixed(1)} ${(cx - rx).toFixed(1)},${cy.toFixed(1)}`;
    mainPath = `M ${cx.toFixed(1)} ${(cy - ry).toFixed(1)} L ${(cx + rx).toFixed(1)} ${cy.toFixed(1)} L ${cx.toFixed(1)} ${(cy + ry).toFixed(1)} L ${(cx - rx).toFixed(1)} ${cy.toFixed(1)} Z`;
    const clipId = `gdb_${++svgPatternSeq}`;
    defsMarkup += `<defs><clipPath id="${clipId}"><polygon points="${pts}" /></clipPath></defs>`;
    const sheen = `<ellipse cx="${(cx - rx * 0.34).toFixed(1)}" cy="${(cy - ry * 0.12).toFixed(1)}" rx="${(rx * 0.62).toFixed(1)}" ry="${(ry * 0.72).toFixed(1)}" fill="#ffffff" fill-opacity="0.22" clip-path="url(#${clipId})" />`;
    const tx = bx1 + bw + 9, ty = by1 + bh + 9;
    const traceMarkup =
      `<path d="M ${(bx1 + bw + 2).toFixed(1)} ${(by1 + 4).toFixed(1)} H ${tx.toFixed(1)} V ${(by1 + bh * 0.32).toFixed(1)}" fill="none" stroke="${trace}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />` +
      `<circle cx="${tx.toFixed(1)}" cy="${(by1 + bh * 0.45).toFixed(1)}" r="2.2" fill="${trace}" />` +
      `<path d="M ${tx.toFixed(1)} ${(by1 + bh * 0.72).toFixed(1)} V ${ty.toFixed(1)} H ${(bx1 + bw - 20).toFixed(1)}" fill="none" stroke="${trace}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />` +
      `<circle cx="${(bx1 + bw - 34).toFixed(1)}" cy="${ty.toFixed(1)}" r="2.2" fill="${trace}" />` +
      `<path d="M ${(bx1 + 26).toFixed(1)} ${ty.toFixed(1)} H ${(bx1 + 8).toFixed(1)} V ${(by1 + bh + 2).toFixed(1)}" fill="none" stroke="${trace}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />`;
    customFrontBody =
      traceMarkup +
      `<rect x="${bx1.toFixed(1)}" y="${by1.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="${backFill}" />` +
      `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="none" />` +
      sheen;
  } else if (baseShape === 'geo-speech') {
    const trace = st.widgetColor || (isDarkHex(fill) ? '#f59e0b' : '#251842');
    const xL = 4, yT = 4, xR = w - 16, yBody = h - 30, yTip = h - 8;
    const tailX = Math.max(xL + 60, xR - 42);
    mainPath = `M ${xL} ${yT} H ${xR} V ${yTip} L ${tailX.toFixed(1)} ${yBody} H ${xL} Z`;
    const clipId = `gsp_${++svgPatternSeq}`;
    defsMarkup += `<defs><clipPath id="${clipId}"><path d="${mainPath}" /></clipPath></defs>`;
    const sheen = `<ellipse cx="${(xL + (xR - xL) * 0.25).toFixed(1)}" cy="${(yT + (yBody - yT) * 0.48).toFixed(1)}" rx="${((xR - xL) * 0.56).toFixed(1)}" ry="${((yBody - yT) * 0.74).toFixed(1)}" fill="#ffffff" fill-opacity="0.08" clip-path="url(#${clipId})" />`;
    const tx = xR + 9, tyB = yBody + 8, tyTip = yTip + 6;
    const traceMarkup =
      `<path d="M ${(xR + 2).toFixed(1)} ${(yT + 4).toFixed(1)} H ${tx.toFixed(1)} V ${(yT + 22).toFixed(1)}" fill="none" stroke="${trace}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />` +
      `<circle cx="${tx.toFixed(1)}" cy="${(yT + 38).toFixed(1)}" r="2.3" fill="${trace}" />` +
      `<path d="M ${tx.toFixed(1)} ${(yT + 54).toFixed(1)} V ${(yBody - 10).toFixed(1)}" fill="none" stroke="${trace}" stroke-width="3.2" stroke-linecap="round" />` +
      `<circle cx="${tx.toFixed(1)}" cy="${(yBody + 6).toFixed(1)}" r="2.3" fill="${trace}" />` +
      `<path d="M ${tx.toFixed(1)} ${(yBody + 20).toFixed(1)} V ${tyTip.toFixed(1)} L ${(xR - 6).toFixed(1)} ${(yTip + 2).toFixed(1)}" fill="none" stroke="${trace}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />` +
      `<path d="M ${(tailX - 10).toFixed(1)} ${tyB.toFixed(1)} H ${(xL + (xR - xL) * 0.46).toFixed(1)}" fill="none" stroke="${trace}" stroke-width="3.2" stroke-linecap="round" />` +
      `<circle cx="${(xL + (xR - xL) * 0.31).toFixed(1)}" cy="${tyB.toFixed(1)}" r="2.3" fill="${trace}" />` +
      `<path d="M ${(xL + (xR - xL) * 0.16).toFixed(1)} ${tyB.toFixed(1)} H ${(xL + 8).toFixed(1)} V ${(yBody + 2).toFixed(1)}" fill="none" stroke="${trace}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />`;
    customFrontBody = `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="none" />${sheen}${traceMarkup}`;
  } else if (baseShape === 'geo-diamond') {
    const trace = st.widgetColor || (isDarkHex(fill) ? '#f59e0b' : '#251842');
    const cx = w / 2 - 6, cy = h / 2 - 4;
    const rx = Math.max(54, w / 2 - 16), ry = Math.max(54, h / 2 - 14);
    const pts = `${cx.toFixed(1)},${(cy - ry).toFixed(1)} ${(cx + rx).toFixed(1)},${cy.toFixed(1)} ${cx.toFixed(1)},${(cy + ry).toFixed(1)} ${(cx - rx).toFixed(1)},${cy.toFixed(1)}`;
    mainPath = `M ${cx.toFixed(1)} ${(cy - ry).toFixed(1)} L ${(cx + rx).toFixed(1)} ${cy.toFixed(1)} L ${cx.toFixed(1)} ${(cy + ry).toFixed(1)} L ${(cx - rx).toFixed(1)} ${cy.toFixed(1)} Z`;
    const clipId = `gdia_${++svgPatternSeq}`;
    defsMarkup += `<defs><clipPath id="${clipId}"><polygon points="${pts}" /></clipPath></defs>`;
    const sheen = `<ellipse cx="${(cx - rx * 0.34).toFixed(1)}" cy="${(cy - ry * 0.12).toFixed(1)}" rx="${(rx * 0.62).toFixed(1)}" ry="${(ry * 0.72).toFixed(1)}" fill="#ffffff" fill-opacity="0.22" clip-path="url(#${clipId})" />`;
    const ox = 10, oy = 4;
    const traceMarkup =
      `<path d="M ${(cx + 5).toFixed(1)} ${(cy - ry + 5).toFixed(1)} L ${(cx + ox).toFixed(1)} ${(cy - ry + oy).toFixed(1)} L ${(cx + rx * 0.52 + ox).toFixed(1)} ${(cy - ry * 0.48 + oy).toFixed(1)}" fill="none" stroke="${trace}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />` +
      `<circle cx="${(cx + rx * 0.66 + ox).toFixed(1)}" cy="${(cy - ry * 0.34 + oy).toFixed(1)}" r="2.3" fill="${trace}" />` +
      `<path d="M ${(cx + rx * 0.8 + ox).toFixed(1)} ${(cy - ry * 0.2 + oy).toFixed(1)} L ${(cx + rx + ox).toFixed(1)} ${(cy + oy).toFixed(1)} L ${(cx + rx * 0.42 + ox).toFixed(1)} ${(cy + ry * 0.58 + oy).toFixed(1)}" fill="none" stroke="${trace}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />` +
      `<circle cx="${(cx + rx * 0.28 + ox).toFixed(1)}" cy="${(cy + ry * 0.72 + oy).toFixed(1)}" r="2.3" fill="${trace}" />` +
      `<path d="M ${(cx + rx * 0.14 + ox).toFixed(1)} ${(cy + ry * 0.86 + oy).toFixed(1)} L ${(cx + ox).toFixed(1)} ${(cy + ry + oy + 2).toFixed(1)} L ${(cx - 6).toFixed(1)} ${(cy + ry - 4).toFixed(1)}" fill="none" stroke="${trace}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />`;
    customFrontBody = `<path class="node-shape-main" d="${mainPath}" fill="${fill}" stroke="none" />${sheen}${traceMarkup}`;
  } else if (baseShape === 'memo-dotgrid') {
    const patId = `mdot_${++svgPatternSeq}`;
    defsMarkup += `<defs><pattern id="${patId}" width="11" height="11" patternUnits="userSpaceOnUse"><circle cx="5.5" cy="5.5" r="0.9" fill="#9ca3af" opacity="0.58" /></pattern></defs>`;
    mainPath = `M 1 1 H ${w - 1} V ${h - 1} H 1 Z`;
    customFrontBody =
      `<rect class="node-shape-main" x="1" y="1" width="${w - 2}" height="${h - 2}" rx="2" fill="${fill}" stroke="${strokeColor}" stroke-width="${sw}" />` +
      `<rect x="6" y="34" width="${Math.max(10, w - 12)}" height="${Math.max(10, h - 40)}" fill="url(#${patId})" />`;
  } else if (baseShape === 'memo-graph') {
    const patId = `mgrp_${++svgPatternSeq}`;
    defsMarkup += `<defs><pattern id="${patId}" width="13" height="13" patternUnits="userSpaceOnUse"><path d="M 13 0 L 0 0 0 13" fill="none" stroke="#9ca3af" stroke-width="0.6" opacity="0.45" /></pattern></defs>`;
    mainPath = `M 1 1 H ${w - 1} V ${h - 1} H 1 Z`;
    customFrontBody =
      `<rect class="node-shape-main" x="1" y="1" width="${w - 2}" height="${h - 2}" rx="2" fill="${fill}" stroke="${strokeColor}" stroke-width="${sw}" />` +
      `<rect x="1.5" y="32" width="${Math.max(10, w - 3)}" height="${Math.max(10, h - 33.5)}" fill="url(#${patId})" />`;
  } else if (baseShape === 'clock-card') {
    const ink = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#2c2b29';
    const cx = w / 2, cy = h / 2, r = Math.max(46, Math.min(w, h) / 2 - 14);
    mainPath = `M 1 1 H ${w - 1} V ${h - 1} H 1 Z`;
    let ticks = '';
    for (let hr = 1; hr <= 12; hr++) {
      const ang = (hr * 30 - 90) * Math.PI / 180;
      const x1 = cx + Math.cos(ang) * (r - 5);
      const y1 = cy + Math.sin(ang) * (r - 5);
      const x2 = cx + Math.cos(ang) * r;
      const y2 = cy + Math.sin(ang) * r;
      const tx = cx + Math.cos(ang) * (r - 13.5);
      const ty = cy + Math.sin(ang) * (r - 13.5) + 3;
      ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${ink}" stroke-width="1.2" />`;
      ticks += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" font-size="8.5" font-weight="600" fill="${ink}" font-family="Inter,sans-serif">${hr}</text>`;
    }
    customFrontBody =
      `<rect class="node-shape-main" x="1" y="1" width="${w - 2}" height="${h - 2}" rx="2" fill="${fill}" stroke="none" />` +
      `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="#ffffff" stroke="${ink}" stroke-width="1.25" />` +
      ticks +
      `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="2.8" fill="${ink}" />`;
  } else if (baseShape === 'story-note') {
    const ink = (st.borderColor && st.borderColor !== '#d4d8e0' && st.borderColor !== '#cfd4dc') ? st.borderColor : '#2c2b29';
    mainPath = `M 1 1 H ${w - 1} V ${h - 1} H 1 Z`;
    const boxY = 14, boxH = 54, lineStart = boxY + boxH + 34;
    let rules = '';
    for (let y = lineStart; y <= h - 14; y += 24) {
      rules += `<line x1="16" y1="${y}" x2="${w - 16}" y2="${y}" stroke="${ink}" stroke-width="0.95" opacity="0.68" />`;
    }
    customFrontBody =
      `<rect class="node-shape-main" x="1" y="1" width="${w - 2}" height="${h - 2}" rx="2" fill="${fill}" stroke="none" />` +
      `<rect x="16" y="${boxY}" width="${Math.max(40, w - 32)}" height="${boxH}" rx="8" fill="#fbfaf5" stroke="${ink}" stroke-width="1.15" />` +
      rules;
  } else if (baseShape === 'series-spread') {
    const patId = `sgrp_${++svgPatternSeq}`;
    const midX = +(w * 0.48).toFixed(1);
    defsMarkup += `<defs><pattern id="${patId}" width="11" height="11" patternUnits="userSpaceOnUse"><path d="M 11 0 L 0 0 0 11" fill="none" stroke="#e4b7bb" stroke-width="0.65" opacity="0.65" /></pattern></defs>`;
    mainPath = `M 1 1 H ${w - 1} V ${h - 1} H 1 Z`;
    customFrontBody =
      `<rect class="node-shape-main" x="1" y="1" width="${midX - 1}" height="${h - 2}" fill="#fceee9" stroke="none" />` +
      `<rect x="12" y="${Math.min(h - 30, 96)}" width="${Math.max(20, midX - 22)}" height="${Math.max(20, h - 112)}" fill="url(#${patId})" />` +
      `<rect x="${midX}" y="1" width="${Math.max(10, w - midX - 1)}" height="${h - 2}" fill="#f7ced2" stroke="none" />` +
      `<line x1="${midX}" y1="2" x2="${midX}" y2="${h - 2}" stroke="#b8989d" stroke-width="1.2" stroke-dasharray="3 3" />`;
  }

  let overMarkup = '';
  let paperMarkup = '';
  let borderExtraMarkup = '';
  let frameMountMarkup = '';
  let strokeMaskAttr = '';

  // Paper pattern clipped inside card silhouette
  if (paper !== 'none' && mainPath) {
    const pClip = `pclip_${++svgPatternSeq}`;
    const pId = `ppat_${++svgPatternSeq}`;
    defsMarkup += `<defs><clipPath id="${pClip}"><path d="${mainPath}" /></clipPath></defs>`;
    if (paper === 'dotgrid') {
      defsMarkup += `<defs><pattern id="${pId}" width="11" height="11" patternUnits="userSpaceOnUse"><circle cx="5.5" cy="5.5" r="1" fill="${paperCol}" opacity="0.34" /></pattern></defs>`;
      paperMarkup = `<rect x="0" y="0" width="${w}" height="${h}" fill="url(#${pId})" clip-path="url(#${pClip})" />`;
    } else if (paper === 'graph') {
      defsMarkup += `<defs><pattern id="${pId}" width="13" height="13" patternUnits="userSpaceOnUse"><path d="M 13 0 L 0 0 0 13" fill="none" stroke="${paperCol}" stroke-width="0.65" opacity="0.28" /></pattern></defs>`;
      paperMarkup = `<rect x="0" y="0" width="${w}" height="${h}" fill="url(#${pId})" clip-path="url(#${pClip})" />`;
    } else if (paper === 'ruled' || paper === 'margin-ruled') {
      defsMarkup += `<defs><pattern id="${pId}" width="20" height="18" patternUnits="userSpaceOnUse"><line x1="0" y1="17.5" x2="20" y2="17.5" stroke="${paperCol}" stroke-width="0.85" opacity="0.26" /></pattern></defs>`;
      const marginLine = paper === 'margin-ruled'
        ? `<line x1="${(xStart + 20).toFixed(1)}" y1="0" x2="${(xStart + 20).toFixed(1)}" y2="${h}" stroke="${paperCol}" stroke-width="1.35" opacity="0.52" />`
        : '';
      paperMarkup = `<g clip-path="url(#${pClip})"><rect x="0" y="0" width="${w}" height="${h}" fill="url(#${pId})" />${marginLine}</g>`;
    } else if (paper === 'halftone') {
      let dots = '';
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 5 - row; col++) {
          const rad = Math.max(0.9, 2.5 - (row + col) * 0.34);
          dots += `<circle cx="${(w - 11 - col * 8).toFixed(1)}" cy="${(10 + row * 7.8).toFixed(1)}" r="${rad.toFixed(2)}" fill="${paperCol}" opacity="0.5" />`;
        }
      }
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4 - row; col++) {
          const rad = Math.max(0.8, 2.1 - (row + col) * 0.32);
          dots += `<circle cx="${(xStart + 10 + col * 7.2).toFixed(1)}" cy="${(h - 10 - row * 7.2).toFixed(1)}" r="${rad.toFixed(2)}" fill="${paperCol}" opacity="0.45" />`;
        }
      }
      paperMarkup = `<g clip-path="url(#${pClip})">${dots}</g>`;
    } else if (paper === 'split-spread') {
      const midX = +(w * 0.48).toFixed(1);
      paperMarkup = `<g clip-path="url(#${pClip})"><rect x="${midX}" y="0" width="${(w - midX).toFixed(1)}" height="${h}" fill="${paperCol}" opacity="0.16" /><line x1="${midX}" y1="0" x2="${midX}" y2="${h}" stroke="${paperCol}" stroke-width="1.2" stroke-dasharray="3 3" opacity="0.55" /></g>`;
    }
  }

  // Optional stroke mask for quote-corners or top-edge lightbulb-crest
  const useQuoteCorners = st.titleHighlight === 'quote-corners';
  if (useQuoteCorners || hasBulbCrest) {
    const smId = `smask_${++svgPatternSeq}`;
    let cutouts = '';
    if (useQuoteCorners) {
      cutouts += `<rect x="-2" y="-4" width="22" height="16" rx="4" fill="#000000" /><rect x="${(w - 20).toFixed(1)}" y="${(h - 12).toFixed(1)}" width="22" height="16" rx="4" fill="#000000" />`;
    }
    if (hasBulbCrest) {
      const bulbAtt = attList.find(a => a && a.category === 'sticker' && a.type === 'lightbulb-crest' && (!a.anchor || a.anchor.startsWith('top')));
      const bCx = bulbAtt?.anchor === 'top-left' ? 30 : (bulbAtt?.anchor === 'top-right' ? Math.max(30, w - 30) : w / 2);
      cutouts += `<rect x="${(bCx - 12).toFixed(1)}" y="-6" width="24" height="14" rx="3" fill="#000000" />`;
    }
    defsMarkup += `<defs><mask id="${smId}" maskUnits="userSpaceOnUse" x="-16" y="-16" width="${w + 32}" height="${h + 32}"><rect x="-16" y="-16" width="${w + 32}" height="${h + 32}" fill="#ffffff" />${cutouts}</mask></defs>`;
    strokeMaskAttr = ` mask="url(#${smId})"`;
  }

  let frontBody;
  if (customFrontBody) {
    frontBody = customFrontBody + paperMarkup;
  } else if (st.borderStyle === 'brackets') {
    const arm = Math.min(18, Math.max(10, Math.round(w * 0.08)));
    const bInk = strokeColor === 'none' ? accentCol : (strokeColor === '#cfd4dc' ? '#0f1115' : strokeColor);
    const bSw = Math.max(2, sw + 0.6);
    frontBody =
      `<path d="${mainPath}" fill="${fill}" stroke="none" />${paperMarkup}` +
      `<path class="node-shape-main" d="M ${(xStart + 2 + arm).toFixed(1)} 2.5 H ${(xStart + 2).toFixed(1)} V ${(h - 2.5).toFixed(1)} H ${(xStart + 2 + arm).toFixed(1)} M ${(w - 3 - arm).toFixed(1)} 2.5 H ${(w - 3).toFixed(1)} V ${(h - 2.5).toFixed(1)} H ${(w - 3 - arm).toFixed(1)}" fill="none" stroke="${bInk}" stroke-width="${bSw.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" />`;
  } else {
    frontBody =
      `<path d="${mainPath}" fill="${fill}" stroke="none" />${paperMarkup}` +
      `<path class="node-shape-main" d="${mainPath}" fill="none" stroke="${strokeColor}" stroke-width="${sw}" stroke-linejoin="round" ${dash}${strokeMaskAttr} />`;
  }

  // Border line extras: inner-border & stitched
  if (st.borderStyle === 'inner-border' || st.borderStyle === 'stitched') {
    const inset = 5 + sw * 0.4;
    const sx = Math.max(0.76, (w - inset * 2) / Math.max(1, w));
    const sy = Math.max(0.68, (h - inset * 2) / Math.max(1, h));
    const cx = (w / 2).toFixed(1), cy = (h / 2).toFixed(1);
    const bDash = st.borderStyle === 'stitched' ? ' stroke-dasharray="5 3.5" stroke-linecap="round"' : '';
    borderExtraMarkup = `<path d="${mainPath}" transform="translate(${cx}, ${cy}) scale(${sx.toFixed(4)}, ${sy.toFixed(4)}) translate(-${cx}, -${cy})" vector-effect="non-scaling-stroke" fill="none" stroke="${effectiveInk}" stroke-width="${Math.max(1.05, sw * 0.72).toFixed(2)}" opacity="0.72"${bDash} />`;
  }

  if (useQuoteCorners) {
    const qInk = strokeColor === 'none' ? accentCol : (strokeColor === '#cfd4dc' ? '#0f1115' : strokeColor);
    const qx1 = 2.5, qy1 = 0, qx2 = Math.max(24, w - 16.5), qy2 = Math.max(16, h - 9.5);
    overMarkup +=
      `<g transform="translate(${qx1.toFixed(1)}, ${qy1.toFixed(1)})" fill="${qInk}"><path d="M0 4.6C0 2 1.7.4 4.4 0l.7 1.5C3.5 2 2.9 2.9 2.9 4h1.9v4.5H0V4.6Zm7.2 0C7.2 2 8.9.4 11.6 0l.7 1.5c-1.6.5-2.2 1.4-2.2 2.5H12v4.5H7.2V4.6Z"/></g>` +
      `<g transform="translate(${qx2.toFixed(1)}, ${qy2.toFixed(1)})" fill="${qInk}"><path d="M0 0h4.8v3.9c0 2.6-1.7 4.2-4.4 4.6l-.7-1.5c1.6-.5 2.2-1.4 2.2-2.5H0V0Zm7.2 0H12v3.9c0 2.6-1.7 4.2-4.4 4.6l-.7-1.5c1.6-.5 2.2-1.4 2.2-2.5H7.2V0Z"/></g>`;
  }

  // SVG frame mounts from node.attachments[]
  if (hasSpiralMount) {
    const spAtt = attList.find(a => a && a.category === 'mount' && a.type === 'spiral-binding');
    const spCol = spAtt?.color || effectiveInk;
    const holes = Math.max(3, Math.min(10, Math.floor((h - 14) / 15)));
    let sp = '';
    for (let i = 0; i < holes; i++) {
      const hy = 12 + ((h - 24) * (holes === 1 ? 0.5 : i / (holes - 1)));
      sp += `<circle cx="17.5" cy="${hy.toFixed(1)}" r="2.6" fill="var(--canvas-bg, #f7f8fa)" stroke="${spCol}" stroke-width="1.2" opacity="0.86" />`;
      sp += `<path d="M 3 ${(hy - 1.2).toFixed(1)} C 6.5 ${(hy - 3.8).toFixed(1)}, 12.8 ${(hy - 3.5).toFixed(1)}, 16 ${(hy - 0.8).toFixed(1)}" fill="none" stroke="${spCol}" stroke-width="1.7" stroke-linecap="round" />`;
    }
    frameMountMarkup += sp;
  }
  if (hasFilmstripMount) {
    const flAtt = attList.find(a => a && a.category === 'mount' && a.type === 'filmstrip-frame');
    const flCol = flAtt?.color || effectiveInk;
    const stripW = 18;
    const holes = Math.max(3, Math.floor((h - 14) / 16));
    const step = (h - 16) / holes;
    let sprockets = `<line x1="${(xStart + stripW).toFixed(1)}" y1="2" x2="${(xStart + stripW).toFixed(1)}" y2="${(h - 2).toFixed(1)}" stroke="${flCol}" stroke-width="1.25" opacity="0.72" />` +
      `<line x1="${(w - 2 - stripW).toFixed(1)}" y1="2" x2="${(w - 2 - stripW).toFixed(1)}" y2="${(h - 2).toFixed(1)}" stroke="${flCol}" stroke-width="1.25" opacity="0.72" />`;
    for (let i = 0; i < holes; i++) {
      const hy = 8 + i * step + (step - 7.5) / 2;
      sprockets += `<rect x="${(xStart + 4).toFixed(1)}" y="${hy.toFixed(1)}" width="9.5" height="7" rx="1.2" fill="var(--canvas-bg, #ffffff)" stroke="${flCol}" stroke-width="1.15" />`;
      sprockets += `<rect x="${(w - 15.5).toFixed(1)}" y="${hy.toFixed(1)}" width="9.5" height="7" rx="1.2" fill="var(--canvas-bg, #ffffff)" stroke="${flCol}" stroke-width="1.15" />`;
    }
    frameMountMarkup += sprockets;
  }
  if (hasBrowserMount) {
    const brAtt = attList.find(a => a && a.category === 'mount' && a.type === 'browser-frame');
    const brCol = brAtt?.color || accentCol;
    const brClip = `brclip_${++svgPatternSeq}`;
    const barH = 24;
    defsMarkup += `<defs><clipPath id="${brClip}"><path d="${mainPath}" /></clipPath></defs>`;
    const urlW = Math.max(36, w - xStart - 72);
    frameMountMarkup +=
      `<g clip-path="url(#${brClip})">` +
      `<rect x="0" y="0" width="${w}" height="${barH}" fill="${brCol}" fill-opacity="0.22" />` +
      `<line x1="0" y1="${barH}" x2="${w}" y2="${barH}" stroke="${effectiveInk}" stroke-width="1.3" />` +
      `<circle cx="${(xStart + 11).toFixed(1)}" cy="12" r="2.6" fill="${brCol}" stroke="${effectiveInk}" stroke-width="1.15" />` +
      `<circle cx="${(xStart + 20).toFixed(1)}" cy="12" r="2.6" fill="${brCol}" stroke="${effectiveInk}" stroke-width="1.15" />` +
      `<circle cx="${(xStart + 29).toFixed(1)}" cy="12" r="2.6" fill="${brCol}" stroke="${effectiveInk}" stroke-width="1.15" />` +
      `<rect x="${(xStart + 40).toFixed(1)}" y="6" width="${urlW.toFixed(1)}" height="12" rx="6" fill="#ffffff" stroke="${effectiveInk}" stroke-width="1.1" />` +
      `</g>`;
  }

  if (effect === 'offset') {
    underMarkup = `<g transform="translate(${offShift}, ${offShift})" fill="${shadowCol}" stroke="${shadowCol}" stroke-width="${shadowSw}" stroke-linejoin="round"><path d="${mainPath}" />${shadowExtras}</g>`;
  } else if (effect === 'dotted-offset') {
    underMarkup = `<g transform="translate(${offShift}, ${offShift})" fill="${shadowCol}" fill-opacity="0.28" stroke="${effectiveInk}" stroke-width="${Math.max(1.4, shadowSw)}" stroke-dasharray="2 3.5" stroke-linecap="round" stroke-linejoin="round"><path d="${mainPath}" />${shadowExtras}</g>`;
  } else if (effect === 'layered') {
    const midOff = +(offShift * 0.54).toFixed(1);
    const backOff = +(offShift * 1.08).toFixed(1);
    underMarkup =
      `<g transform="translate(${backOff}, ${backOff})" fill="${shadowCol}" stroke="${shadowCol}" stroke-width="${shadowSw}" stroke-linejoin="round"><path d="${mainPath}" />${shadowExtras}</g>` +
      `<g transform="translate(${midOff}, ${midOff})" fill="#ffffff" stroke="${shadowCol}" stroke-width="${Math.max(1.2, shadowSw)}" stroke-linejoin="round"><path d="${mainPath}" /></g>`;
  } else if (effect === 'hatch') {
    const patId = `hatch_${++svgPatternSeq}`;
    defsMarkup += `<defs><pattern id="${patId}" width="5.6" height="5.6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="5.6" height="5.6" fill="#ffffff" /><rect width="5.6" height="5.6" fill="${shadowCol}" fill-opacity="0.24" /><line x1="0" y1="0" x2="0" y2="5.6" stroke="${shadowCol}" stroke-width="1.55" /></pattern></defs>`;
    underMarkup = `<g transform="translate(${offShift}, ${offShift})" fill="url(#${patId})" stroke="${shadowCol}" stroke-width="${shadowSw}" stroke-linejoin="round"><path d="${mainPath}" />${shadowExtras}</g>`;
  } else if (effect === 'extrude') {
    const rimCol = shadowCol.toLowerCase() !== '#0f1115' ? shadowCol : effectiveInk;
    const rimW = +(Math.min(2.2, Math.max(1.4, sw > 0 ? sw * 0.75 : 1.5)) * 2).toFixed(2);
    const steps = [offShift, +(offShift * 0.72).toFixed(1), +(offShift * 0.46).toFixed(1), +(offShift * 0.22).toFixed(1)];
    const stackPaths = steps.map(d => `<g transform="translate(${d}, ${d})"><path d="${mainPath}" />${shadowExtras}</g>`).join('');
    underMarkup =
      `<g fill="#ffffff" stroke="${rimCol}" stroke-width="${rimW}" stroke-linejoin="round">${stackPaths}</g>` +
      `<g fill="#ffffff" stroke="none">${stackPaths}</g>` +
      `<g fill="${shadowCol}" opacity="0.22" stroke="none">${stackPaths}</g>`;
  } else if (effect === 'shift') {
    const shiftFill = fill.toLowerCase() === '#ffffff' ? '#f1f4f8' : fill;
    const shiftStroke = strokeColor === 'none' ? 'none' : (strokeColor === '#cfd4dc' ? '#0f1115' : strokeColor);
    const shiftSw = Math.max(1.35, sw);
    const dx = +(2.2 + sw * 0.28).toFixed(1);
    const dy = +(2.6 + sw * 0.28).toFixed(1);
    const outlineEl = shiftStroke === 'none'
      ? ''
      : (rectRad !== null
        ? `<path class="node-shape-main" d="${buildOffsetBrokenOutlinePath(xStart, 1.5, bodyW, h - 3, rectRad)}" transform="translate(${dx}, ${(-dy * 0.85).toFixed(1)})" fill="none" stroke="${shiftStroke}" stroke-width="${shiftSw}" stroke-linecap="round" stroke-linejoin="round" ${dash} />`
        : `<path class="node-shape-main" d="${mainPath}" transform="translate(${dx}, ${(-dy * 0.85).toFixed(1)})" pathLength="100" fill="none" stroke="${shiftStroke}" stroke-width="${shiftSw}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${st.borderStyle === 'dashed' ? '6 4' : (st.borderStyle === 'dotted' ? '2 3.5' : '34 3.8 58.4 3.8')}" />`);
    frontBody =
      `<path d="${mainPath}" transform="translate(${(-dx).toFixed(1)}, ${dy})" fill="${shiftFill}" stroke="none" />${paperMarkup}` +
      outlineEl;
  } else if (effect === 'quote') {
    const maskId = `qmask_${++svgPatternSeq}`;
    const isCurvedRim = baseShape === 'oval' || baseShape === 'circle' || baseShape === 'burst' || baseShape === 'blob' || baseShape === 'cloud' || baseShape === 'cloud-flat' || baseShape === 'cloud-fluffy' || baseShape === 'thought' || baseShape === 'wavy';
    const qx1 = isCurvedRim ? Math.round(w * 0.11) : 2.5;
    const qy1 = isCurvedRim ? Math.round(h * 0.10) : 0;
    const qx2 = isCurvedRim ? Math.round(w * 0.89 - 14) : Math.max(24, w - 16.5);
    const qy2 = isCurvedRim ? Math.round(h * 0.90 - 9) : Math.max(16, h - 9.5);
    const quoteInk = strokeColor === 'none' ? (shadowCol !== '#0f1115' ? shadowCol : '#0f1115') : (strokeColor === '#cfd4dc' ? '#0f1115' : strokeColor);
    const isTinted = fill.toLowerCase() !== '#ffffff';
    const fillShift = isTinted ? ` transform="translate(${(2.8 + sw * 0.35).toFixed(1)}, ${(2.8 + sw * 0.35).toFixed(1)})"` : '';
    defsMarkup += `<defs><mask id="${maskId}" maskUnits="userSpaceOnUse" x="-16" y="-16" width="${w + 32}" height="${h + 32}"><rect x="-16" y="-16" width="${w + 32}" height="${h + 32}" fill="#ffffff" /><rect x="${(qx1 - 4).toFixed(1)}" y="${(qy1 - 4).toFixed(1)}" width="21" height="16" rx="4" fill="#000000" /><rect x="${(qx2 - 4).toFixed(1)}" y="${(qy2 - 4).toFixed(1)}" width="21" height="16" rx="4" fill="#000000" /></mask></defs>`;
    const outlineEl = strokeColor === 'none'
      ? ''
      : `<path class="node-shape-main" d="${mainPath}" fill="none" stroke="${quoteInk}" stroke-width="${Math.max(1.5, sw)}" stroke-linecap="round" stroke-linejoin="round" mask="url(#${maskId})" ${dash} />`;
    frontBody = `<path d="${mainPath}"${fillShift} fill="${fill}" stroke="none" />${paperMarkup}${outlineEl}`;
    const openGlyph = `<g transform="translate(${qx1.toFixed(1)}, ${qy1.toFixed(1)})" fill="${quoteInk}"><path d="M0 4.6C0 2 1.7.4 4.4 0l.7 1.5C3.5 2 2.9 2.9 2.9 4h1.9v4.5H0V4.6Zm7.2 0C7.2 2 8.9.4 11.6 0l.7 1.5c-1.6.5-2.2 1.4-2.2 2.5H12v4.5H7.2V4.6Z"/></g>`;
    const closeGlyph = `<g transform="translate(${qx2.toFixed(1)}, ${qy2.toFixed(1)})" fill="${quoteInk}"><path d="M0 0h4.8v3.9c0 2.6-1.7 4.2-4.4 4.6l-.7-1.5c1.6-.5 2.2-1.4 2.2-2.5H0V0Zm7.2 0H12v3.9c0 2.6-1.7 4.2-4.4 4.6l-.7-1.5c1.6-.5 2.2-1.4 2.2-2.5H7.2V0Z"/></g>`;
    overMarkup += openGlyph + closeGlyph;
  } else if (effect === 'dual') {
    const backAccent = shadowCol.toLowerCase() !== '#0f1115'
      ? shadowCol
      : (isDarkHex(fill) ? '#a1a1aa' : '#94a3b8');
    underMarkup = `<g transform="translate(${offShift}, ${offShift})" fill="none" stroke="${backAccent}" stroke-width="${Math.max(1.4, shadowSw)}" stroke-linejoin="round" ${dash}><path d="${mainPath}" />${shadowExtras}</g>`;
  } else if (effect === 'loose-contour') {
    const contourCol = shadowCol.toLowerCase() !== '#0f1115' ? shadowCol : effectiveInk;
    overMarkup += `<path d="${mainPath}" transform="translate(-3, -2.5) rotate(-1.2 ${(w / 2).toFixed(1)} ${(h / 2).toFixed(1)})" fill="none" stroke="${contourCol}" stroke-width="${Math.max(1.3, shadowSw)}" stroke-linejoin="round" opacity="0.82" />`;
  } else if (effect === 'circuit-trace') {
    const trCol = shadowCol.toLowerCase() !== '#0f1115' ? shadowCol : accentCol;
    const tx = w + 6, ty = h + 6;
    underMarkup =
      `<path d="M ${(w - 2).toFixed(1)} 10 H ${tx.toFixed(1)} V ${(h * 0.44).toFixed(1)}" fill="none" stroke="${trCol}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />` +
      `<circle cx="${tx.toFixed(1)}" cy="${(h * 0.58).toFixed(1)}" r="2.2" fill="${trCol}" />` +
      `<path d="M ${tx.toFixed(1)} ${(h * 0.72).toFixed(1)} V ${ty.toFixed(1)} H ${(w * 0.56).toFixed(1)}" fill="none" stroke="${trCol}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />` +
      `<circle cx="${(w * 0.42).toFixed(1)}" cy="${ty.toFixed(1)}" r="2.2" fill="${trCol}" />` +
      `<path d="M ${(w * 0.28).toFixed(1)} ${ty.toFixed(1)} H 14 V ${(h - 1).toFixed(1)}" fill="none" stroke="${trCol}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />`;
  } else if (effect === 'backing-plate') {
    const plateCol = shadowCol.toLowerCase() !== '#0f1115' ? shadowCol : effectiveInk;
    const padX = Math.round(w * 0.14), padY = Math.round(h * 0.14);
    underMarkup = `<rect x="${padX}" y="${padY}" width="${Math.max(24, w - padX * 2)}" height="${Math.max(24, h - padY * 2)}" rx="4" fill="${plateCol}" opacity="0.88" />`;
  } else if (effect === 'orbit-rings') {
    const ringCol = shadowCol.toLowerCase() !== '#0f1115' ? shadowCol : effectiveInk;
    const cx = w / 2, cy = h / 2, rx = w / 2 + 5, ry = h / 2 + 5;
    underMarkup = `<ellipse cx="${(cx - 2).toFixed(1)}" cy="${(cy - 2).toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="none" stroke="${ringCol}" stroke-width="1.45" opacity="0.72" />`;
    overMarkup +=
      `<circle cx="${(w + 2).toFixed(1)}" cy="10" r="3.6" fill="none" stroke="${ringCol}" stroke-width="1.4" />` +
      `<circle cx="4" cy="${(h - 8).toFixed(1)}" r="2.4" fill="${accentCol}" />`;
  } else if (effect === 'stitch') {
    const stitchCol = shadowCol.toLowerCase() !== '#0f1115' ? shadowCol : effectiveInk;
    if (cloudCircles) {
      const cx = w / 2;
      const cy = h / 2;
      const innerCircles = cloudCircles.map(c => {
        const vx = cx - c.x;
        const vy = cy - c.y;
        const vl = Math.max(1, Math.hypot(vx, vy));
        return { x: c.x + (vx / vl) * 1.4, y: c.y + (vy / vl) * 1.4, r: Math.max(7, c.r - 4.6) };
      });
      overMarkup += `<path d="${circlesToClosedCloudPath(innerCircles)}" fill="none" stroke="${stitchCol}" stroke-width="${Math.max(1.1, sw * 0.75).toFixed(2)}" stroke-dasharray="5 3.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.72" />`;
    } else {
      const inset = 5.5 + sw * 0.45;
      const sx = Math.max(0.74, (w - inset * 2) / Math.max(1, w));
      const sy = Math.max(0.66, (h - inset * 2) / Math.max(1, h));
      const cx = (w / 2).toFixed(1);
      const cy = (h / 2).toFixed(1);
      overMarkup += `<path d="${mainPath}" transform="translate(${cx}, ${cy}) scale(${sx.toFixed(4)}, ${sy.toFixed(4)}) translate(-${cx}, -${cy})" vector-effect="non-scaling-stroke" fill="none" stroke="${stitchCol}" stroke-width="${Math.max(1.1, sw * 0.72).toFixed(2)}" stroke-dasharray="5 3.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.72" />`;
    }
  } else if (effect === 'tape') {
    const tapeW = Math.min(72, Math.max(42, Math.round(w * 0.34)));
    const tx = (w - tapeW) / 2;
    const tapeCol = shadowCol.toLowerCase() !== '#0f1115' ? shadowCol : '#facc15';
    underMarkup = `<g transform="translate(0, 3)" fill="#0f1115" opacity="0.08"><path d="${mainPath}" /></g>`;
    overMarkup += `<g transform="rotate(-3.2 ${(w / 2).toFixed(1)} 2)"><rect x="${tx.toFixed(1)}" y="-7" width="${tapeW.toFixed(1)}" height="16" rx="1.5" fill="${tapeCol}" fill-opacity="0.62" stroke="${tapeCol}" stroke-opacity="0.35" stroke-width="0.9" /><line x1="${(tx + 4).toFixed(1)}" y1="-1" x2="${(tx + tapeW - 4).toFixed(1)}" y2="-1" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1" /></g>`;
  } else if (effect === 'sparkle') {
    const starCol = shadowCol.toLowerCase() !== '#0f1115' ? shadowCol : '#facc15';
    const starStroke = effectiveInk;
    underMarkup = `<g transform="translate(${(offShift * 0.78).toFixed(1)}, ${(offShift * 0.78).toFixed(1)})" fill="${shadowCol}" stroke="${shadowCol}" stroke-width="${shadowSw}" stroke-linejoin="round"><path d="${mainPath}" />${shadowExtras}</g>`;
    const s1x = Math.max(6, Math.round(w * 0.08));
    const s1y = 3;
    const s2x = Math.min(w - 6, Math.round(w * 0.92));
    const s2y = Math.max(14, h - 4);
    const starPath = (cx, cy, r) => `M ${cx} ${(cy - r).toFixed(1)} Q ${cx} ${cy} ${(cx + r * 0.78).toFixed(1)} ${cy} Q ${cx} ${cy} ${cx} ${(cy + r).toFixed(1)} Q ${cx} ${cy} ${(cx - r * 0.78).toFixed(1)} ${cy} Q ${cx} ${cy} ${cx} ${(cy - r).toFixed(1)} Z`;
    overMarkup += `<path d="${starPath(s1x, s1y, 9)}" fill="${starCol}" stroke="${starStroke}" stroke-width="1.2" stroke-linejoin="round" /><path d="${starPath(s2x, s2y, 7.8)}" fill="${starCol}" stroke="${starStroke}" stroke-width="1.2" stroke-linejoin="round" />`;
  } else if (effect === 'dotted-halo') {
    const haloCol = shadowCol.toLowerCase() !== '#0f1115' ? shadowCol : effectiveInk;
    const pad = 6;
    const sx = ((w + pad * 2) / Math.max(1, w)).toFixed(4);
    const sy = ((h + pad * 2) / Math.max(1, h)).toFixed(4);
    const cx = (w / 2).toFixed(1);
    const cy = (h / 2).toFixed(1);
    underMarkup = `<path d="${mainPath}" transform="translate(${cx}, ${cy}) scale(${sx}, ${sy}) translate(-${cx}, -${cy})" vector-effect="non-scaling-stroke" fill="none" stroke="${haloCol}" stroke-width="1.5" stroke-dasharray="2.4 4.2" stroke-linecap="round" opacity="0.72" />`;
  } else if (effect === 'hud') {
    const hudCol = shadowCol.toLowerCase() !== '#0f1115' ? shadowCol : '#2563eb';
    const o = 5.5;
    const len = 10;
    overMarkup +=
      `<g fill="none" stroke="${hudCol}" stroke-width="1.65" stroke-linecap="round">` +
      `<path d="M ${(-o).toFixed(1)} ${(len - o).toFixed(1)} V ${(-o).toFixed(1)} H ${(len - o).toFixed(1)}" />` +
      `<path d="M ${(w + o - len).toFixed(1)} ${(-o).toFixed(1)} H ${(w + o).toFixed(1)} V ${(len - o).toFixed(1)}" />` +
      `<path d="M ${(-o).toFixed(1)} ${(h + o - len).toFixed(1)} V ${(h + o).toFixed(1)} H ${(len - o).toFixed(1)}" />` +
      `<path d="M ${(w + o - len).toFixed(1)} ${(h + o).toFixed(1)} H ${(w + o).toFixed(1)} V ${(h + o - len).toFixed(1)}" />` +
      `</g>` +
      `<circle cx="${(w + o).toFixed(1)}" cy="${(-o).toFixed(1)}" r="2" fill="${hudCol}" />` +
      `<line x1="${(w * 0.22).toFixed(1)}" y1="${(-o).toFixed(1)}" x2="${(w * 0.34).toFixed(1)}" y2="${(-o).toFixed(1)}" stroke="${hudCol}" stroke-width="1.8" stroke-linecap="round" opacity="0.75" />`;
  } else if (effect === 'blob-back') {
    const auraCol = shadowCol.toLowerCase() !== '#0f1115' ? shadowCol : '#a78bfa';
    const blobD = buildBlobPath(w + 18, h + 16);
    underMarkup = `<path d="${blobD}" transform="translate(-8, -6) rotate(-1.6 ${(w / 2).toFixed(1)} ${(h / 2).toFixed(1)})" fill="${auraCol}" fill-opacity="0.26" stroke="none" />`;
  } else if (effect === 'tilt') {
    const backCol = shadowCol.toLowerCase() !== '#0f1115' ? shadowCol : '#e2e8f0';
    const backStroke = shadowCol.toLowerCase() !== '#0f1115' ? shadowCol : effectiveInk;
    underMarkup = `<g transform="rotate(-2.7 ${(w / 2).toFixed(1)} ${(h / 2).toFixed(1)}) translate(1, 2)" fill="${backCol}" fill-opacity="${shadowCol.toLowerCase() !== '#0f1115' ? '0.26' : '0.82'}" stroke="${backStroke}" stroke-width="${Math.max(1.2, shadowSw)}" stroke-linejoin="round"><path d="${mainPath}" />${shadowExtras}</g>`;
  }

  const softFilter = effect === 'soft' ? ' style="filter:drop-shadow(0 8px 18px rgba(15,17,21,0.12));"' : '';
  const pressDepth = baseShape === 'doodle-offset' ? 6.5 : Math.max(4.5, Math.min(7.5, Number(offShift) || 5.5));
  const hasUnderAttr = underMarkup ? ' data-has-under="1"' : '';
  const svgStyle = effect === 'soft'
    ? ` style="--hlink-press-x:${pressDepth}px;--hlink-press-y:${pressDepth}px;filter:drop-shadow(0 8px 18px rgba(15,17,21,0.12));"`
    : ` style="--hlink-press-x:${pressDepth}px;--hlink-press-y:${pressDepth}px;"`;
  const underLayer = underMarkup ? `<g class="node-shape-under">${underMarkup}</g>` : '';
  const faceLayer = `<g class="node-shape-face">${frontBody}${borderExtraMarkup}${shapeExtras}${frameMountMarkup}${overMarkup}</g>`;

  return `<svg class="node-shape-svg" viewBox="0 0 ${w} ${h}" aria-hidden="true"${hasUnderAttr}${svgStyle}>${defsMarkup}${underLayer}${faceLayer}</svg>`;
}

function renderStickerSVG(type, color = '#facc15', ink = '#18181b', accent = '') {
  const c = color || '#facc15';
  const k = ink || '#18181b';
  const a = accent || '';
  switch (type) {
    case 'sparkles':
      return `<svg viewBox="0 0 28 24" aria-hidden="true"><path d="M11 2 Q11 11 19 11 Q11 11 11 20 Q11 11 3 11 Q11 11 11 2 Z" fill="${c}" stroke="${k}" stroke-width="1.3" stroke-linejoin="round"/><path d="M22 12 Q22 17 26 17 Q22 17 22 22 Q22 17 18 17 Q22 17 22 12 Z" fill="${a || k}"/></svg>`;
    case 'ribbon-bow':
      return `<svg viewBox="0 0 28 24" aria-hidden="true"><path d="M14 11 C9 3 2 5 3 11 C2 16 9 18 14 11 Z M14 11 C19 3 26 5 25 11 C26 16 19 18 14 11 Z" fill="${c}" stroke="${k}" stroke-width="1.3" stroke-linejoin="round"/><path d="M12 13 L8 22 L13 19 Z M16 13 L20 22 L15 19 Z" fill="${c}" stroke="${k}" stroke-width="1.2" stroke-linejoin="round"/><circle cx="14" cy="11" r="2.6" fill="${a || c}" stroke="${k}" stroke-width="1.3"/></svg>`;
    case 'flower-blossom':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="6" r="4" fill="${c}" stroke="${k}" stroke-width="1.2"/><circle cx="17.7" cy="10.2" r="4" fill="${c}" stroke="${k}" stroke-width="1.2"/><circle cx="15.5" cy="16.8" r="4" fill="${c}" stroke="${k}" stroke-width="1.2"/><circle cx="8.5" cy="16.8" r="4" fill="${c}" stroke="${k}" stroke-width="1.2"/><circle cx="6.3" cy="10.2" r="4" fill="${c}" stroke="${k}" stroke-width="1.2"/><circle cx="12" cy="12" r="3" fill="${a || '#ffe169'}" stroke="${k}" stroke-width="1.2"/></svg>`;
    case 'twin-hearts':
      return `<svg viewBox="0 0 28 22" aria-hidden="true"><path d="M10 18 C4 14 2 9 5.5 6.5 C7.5 5 10 6.8 10 8.8 C10 6.8 12.5 5 14.5 6.5 C18 9 16 14 10 18 Z" fill="${c}" stroke="${k}" stroke-width="1.3"/><path d="M20 13 C16.5 10.5 15.5 7.5 17.5 6 C18.8 5 20 6 20 7.2 C20 6 21.2 5 22.5 6 C24.5 7.5 23.5 10.5 20 13 Z" fill="${a || c}" stroke="${k}" stroke-width="1.2"/></svg>`;
    case 'triple-alert':
      return `<svg viewBox="0 0 28 24" aria-hidden="true"><g fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"><line x1="7" y1="5" x2="8.5" y2="14"/><line x1="14" y1="3" x2="14" y2="13"/><line x1="21" y1="5" x2="19.5" y2="14"/></g><circle cx="9" cy="18.5" r="1.5" fill="${a || c}"/><circle cx="14" cy="18" r="1.5" fill="${a || c}"/><circle cx="19" cy="18.5" r="1.5" fill="${a || c}"/></svg>`;
    case 'check-seal':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="${c}" stroke="${k}" stroke-width="1.5"/><path d="M7.5 12.2 L10.6 15.2 L16.6 8.8" fill="none" stroke="${a || k}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    case 'star-seal':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="${c}" stroke="${k}" stroke-width="1.5"/><path d="M12 6.2 L13.7 9.7 L17.6 10.2 L14.8 12.9 L15.5 16.8 L12 14.9 L8.5 16.8 L9.2 12.9 L6.4 10.2 L10.3 9.7 Z" fill="${a || k}"/></svg>`;
    case 'postmark':
      return `<svg viewBox="0 0 44 24" aria-hidden="true"><path d="M2 7 q4-3 8 0 t8 0 M2 12 q4-3 8 0 t8 0 M2 17 q4-3 8 0 t8 0" fill="none" stroke="${k}" stroke-width="1.15" stroke-linecap="round"/><circle cx="31" cy="12" r="9" fill="${a || '#ffffff'}" stroke="${k}" stroke-width="1.3"/><circle cx="31" cy="12" r="6.2" fill="none" stroke="${c}" stroke-width="1.1"/></svg>`;
    case 'lightbulb-crest':
      return `<svg viewBox="0 0 36 32" aria-hidden="true"><path d="M18 3 V1 M9 6 L6 3 M27 6 L30 3 M6 14 H3 M30 14 H33" stroke="${a || k}" stroke-width="1.5" stroke-linecap="round"/><path d="M13 22 C13 19 9 16.5 9 12 A9 9 0 1 1 27 12 C27 16.5 23 19 23 22 Z" fill="${c}" stroke="${k}" stroke-width="1.6" stroke-linejoin="round"/><path d="M14 25 H22 M15 28 H21" stroke="${k}" stroke-width="1.6" stroke-linecap="round"/></svg>`;
    case 'rim-arc':
      return `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 4 A12 12 0 0 1 28 16 A12 12 0 0 1 16 28" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/></svg>`;
    default:
      return '';
  }
}

function renderMountSVG(type, color = '#facc15', ink = '#18181b') {
  const c = color || '#facc15';
  const k = ink || '#18181b';
  switch (type) {
    case 'top-tape':
      return `<svg viewBox="0 0 64 18" aria-hidden="true"><rect x="3" y="2" width="58" height="14" rx="1.5" fill="${c}" fill-opacity="0.72" stroke="${k}" stroke-opacity="0.35" stroke-width="1"/><line x1="8" y1="8" x2="56" y2="8" stroke="#ffffff" stroke-opacity="0.4" stroke-width="1"/></svg>`;
    case 'corner-tape':
      return `<svg viewBox="0 0 44 16" aria-hidden="true"><rect x="2" y="2" width="40" height="12" rx="1.5" fill="${c}" fill-opacity="0.82" stroke="${k}" stroke-width="1.3"/></svg>`;
    case 'washi-diagonal':
      return `<svg viewBox="0 0 54 18" aria-hidden="true"><path d="M3 2 L51 2 L49 6 L52 9 L49 12 L51 16 L3 16 L5 12 L2 9 L5 6 Z" fill="${c}" stroke="${k}" stroke-width="1.4" stroke-linejoin="round"/><circle cx="15" cy="7" r="1.5" fill="#fff"/><circle cx="27" cy="11" r="1.5" fill="#fff"/><circle cx="39" cy="7" r="1.5" fill="#fff"/></svg>`;
    case 'paperclip':
      return `<svg viewBox="0 0 22 34" aria-hidden="true"><path d="M6 12 V25 A5 5 0 0 0 16 25 V8 A3.2 3.2 0 0 0 9.6 8 V23" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/></svg>`;
    case 'pushpin':
      return `<svg viewBox="0 0 24 26" aria-hidden="true"><line x1="12" y1="16" x2="12" y2="24" stroke="${k}" stroke-width="1.8" stroke-linecap="round"/><path d="M6 15 H18 L15 7 L18 4 C18 2 6 2 6 4 L9 7 Z" fill="${c}" stroke="${k}" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
    case 'photo-corners':
      return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g fill="${c}" stroke="${k}" stroke-width="1.5"><path d="M0 0 H18 V6 H6 V18 H0 Z"/><path d="M100 0 H82 V6 H94 V18 H100 Z"/><path d="M0 100 H18 V94 H6 V82 H0 Z"/><path d="M100 100 H82 V94 H94 V82 H100 Z"/></g></svg>`;
    case 'tech-corners':
      return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"><path d="M2 16 V2 H16"/><path d="M84 2 H98 V16"/><path d="M2 84 V98 H16"/><path d="M84 98 H98 V84"/></g></svg>`;
    default:
      return '';
  }
}

function renderDividerSVG(style, color = 'currentColor') {
  const c = color || 'currentColor';
  if (style === 'wavy') {
    return `<svg viewBox="0 0 120 10" preserveAspectRatio="none" aria-hidden="true"><path d="M0 5 Q7.5 1 15 5 T30 5 T45 5 T60 5 T75 5 T90 5 T105 5 T120 5" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/></svg>`;
  }
  if (style === 'three-dots') {
    return `<svg viewBox="0 0 60 10" aria-hidden="true"><circle cx="18" cy="5" r="2.2" fill="${c}"/><circle cx="30" cy="5" r="2.2" fill="${c}"/><circle cx="42" cy="5" r="2.2" fill="${c}"/></svg>`;
  }
  if (style === 'pin-ends') {
    return `<svg viewBox="0 0 120 10" preserveAspectRatio="none" aria-hidden="true"><circle cx="4" cy="5" r="2.5" fill="${c}"/><line x1="6" y1="5" x2="114" y2="5" stroke="${c}" stroke-width="1.5"/><circle cx="116" cy="5" r="2.5" fill="${c}"/></svg>`;
  }
  if (style === 'diamond') {
    return `<svg viewBox="0 0 120 12" preserveAspectRatio="none" aria-hidden="true"><line x1="0" y1="6" x2="53" y2="6" stroke="${c}" stroke-width="1.3"/><polygon points="60,2 65,6 60,10 55,6" fill="${c}"/><line x1="67" y1="6" x2="120" y2="6" stroke="${c}" stroke-width="1.3"/></svg>`;
  }
  return '';
}


function cardIconSVG(iconId, iconStyle = 'line', colors = null) {
  const meta = CARD_ICON_MAP[iconId];
  if (!meta || iconId === 'none') return '';
  if (meta.rawSvg) return meta.rawSvg;
  const strokeCol = (colors && colors.stroke) || 'currentColor';
  const fillCol = (colors && colors.fill) || (iconStyle === 'solid' ? 'currentColor' : 'none');
  if (iconStyle === 'solid') {
    if (meta.solidPath) {
      return `<svg viewBox="0 0 20 20" fill="${fillCol}" stroke="${colors && colors.stroke ? strokeCol : 'none'}" stroke-width="${colors && colors.stroke ? '1.1' : '0'}" aria-hidden="true">${meta.solidPath}</svg>`;
    }
    return `<svg viewBox="0 0 20 20" fill="${fillCol}" fill-opacity="${colors && colors.fill ? '0.9' : '0.22'}" stroke="${strokeCol}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${meta.path}</svg>`;
  }
  return `<svg viewBox="0 0 20 20" fill="${colors && colors.fill ? fillCol : 'none'}" fill-opacity="${colors && colors.fill ? '0.28' : '1'}" stroke="${strokeCol}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${meta.path}</svg>`;
}


const DUOTONE_DIGIT_PATHS = {
  '0': 'M 41 1.5 C 60.5 1.5 70 19 70 50 C 70 81 60.5 98.5 41 98.5 C 21.5 98.5 12 81 12 50 C 12 19 21.5 1.5 41 1.5 Z M 41 16.5 C 31 16.5 27.5 28 27.5 50 C 27.5 72 31 83.5 41 83.5 C 51 83.5 54.5 72 54.5 50 C 54.5 28 51 16.5 41 16.5 Z',
  '1': 'M 37 1.5 L 53 1.5 L 53 98.5 L 36.5 98.5 L 36.5 21.5 L 20.5 34.5 L 10.5 22.5 Z',
  '2': 'M 12 98.5 L 12 84.5 L 43 51 C 50 43.2 52.5 36.5 52.5 30 C 52.5 21.2 46.5 16 38.5 16 C 30.2 16 25.5 21.5 24 31 L 9 28.5 C 11.2 11.5 22.5 1.5 39 1.5 C 56.5 1.5 68 12.2 68 29 C 68 40 63.5 49.2 53.5 60 L 32.5 83.5 L 69 83.5 L 69 98.5 Z',
  '3': 'M 38.5 1.5 C 56.2 1.5 67 11.5 67 26.2 C 67 36.2 61.5 43.8 52.5 47.4 C 63.2 50.8 70 59.5 70 71.2 C 70 88.2 57.5 98.5 39 98.5 C 22 98.5 11.5 89.2 8.5 74.5 L 23.5 71 C 25.5 79.5 30.8 84 39.2 84 C 48.2 84 54.2 78.8 54.2 70.5 C 54.2 61.5 47.8 55.8 36.5 55.8 L 31 55.8 L 31 42.2 L 36 42.2 C 46 42.2 51.5 37.2 51.5 28.5 C 51.5 20.8 46.5 16 38.2 16 C 30.8 16 26.2 20.2 24.5 27.8 L 10 24.5 C 12.8 10.5 23.2 1.5 38.5 1.5 Z',
  '4': 'M 44.5 1.5 L 58 1.5 L 58 64.5 L 70 64.5 L 70 79 L 58 79 L 58 98.5 L 42 98.5 L 42 79 L 9 79 L 9 65.5 Z M 42 27.5 L 24 64.5 L 42 64.5 Z',
  '5': 'M 19 1.5 L 65.5 1.5 L 65.5 16 L 33.5 16 L 31.5 36.8 C 34.8 35.2 38.8 34.4 43.2 34.4 C 59.5 34.4 70 46.5 70 65.5 C 70 86.2 57.5 98.5 39 98.5 C 22.8 98.5 11.8 89.5 8.8 75.5 L 23.8 72 C 25.8 79.8 31 84 39 84 C 48.5 84 54.5 76.8 54.5 66 C 54.5 55.2 48.2 48.8 39 48.8 C 32.8 48.8 28.2 51.2 25.2 55.2 L 13 51.5 Z',
  '6': 'M 40 1.5 L 57.5 1.5 L 37.5 35 C 39.2 34.7 41 34.5 42.8 34.5 C 59.8 34.5 71 47.5 71 66 C 71 85.8 58.2 98.5 41 98.5 C 23.8 98.5 11 85.8 11 66 C 11 55.5 14.5 45.8 20.5 35.5 Z M 41 50.5 C 32.2 50.5 26.2 57 26.2 66.5 C 26.2 76 32.2 83 41 83 C 49.8 83 55.8 76 55.8 66.5 C 55.8 57 49.8 50.5 41 50.5 Z',
  '7': 'M 12 1.5 L 69 1.5 L 69 15.5 L 31.5 98.5 L 14.5 98.5 L 50 16.5 L 12 16.5 Z',
  '8': 'M 41 1.5 C 57.5 1.5 67.5 11.5 67.5 25.5 C 67.5 35.5 62 43 54 46.8 C 63.8 50.8 70.5 59.5 70.5 71.5 C 70.5 88 58.2 98.5 41 98.5 C 23.8 98.5 11.5 88 11.5 71.5 C 11.5 59.5 18.2 50.8 28 46.8 C 20 43 14.5 35.5 14.5 25.5 C 14.5 11.5 24.5 1.5 41 1.5 Z M 41 15.5 C 34 15.5 29.5 20 29.5 26.5 C 29.5 33 34 37.5 41 37.5 C 48 37.5 52.5 33 52.5 26.5 C 52.5 20 48 15.5 41 15.5 Z M 41 55.5 C 32.5 55.5 27 61.5 27 70.5 C 27 79.5 32.5 84.5 41 84.5 C 49.5 84.5 55 79.5 55 70.5 C 55 61.5 49.5 55.5 41 55.5 Z',
  '9': 'M 41 1.5 C 58.2 1.5 71 14.2 71 34 C 71 44.5 67.5 54.2 61.5 64.5 L 42 98.5 L 24.5 98.5 L 44.5 65 C 42.8 65.3 41 65.5 39.2 65.5 C 22.2 65.5 11 52.5 11 34 C 11 14.2 23.8 1.5 41 1.5 Z M 41 17 C 32.2 17 26.2 24 26.2 33.5 C 26.2 43 32.2 49.5 41 49.5 C 49.8 49.5 55.8 43 55.8 33.5 C 55.8 24 49.8 17 41 17 Z'
};

function renderDuotoneNumeralSVG(label) {
  const txt = String(label || '1').trim() || '1';
  if (/^[0-9]$/.test(txt) && DUOTONE_DIGIT_PATHS[txt]) {
    const d = DUOTONE_DIGIT_PATHS[txt];
    return `<svg class="duotone-num-svg" viewBox="0 0 88 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true">` +
      `<path class="duotone-num-fill" d="${d}" fill-rule="evenodd" transform="translate(6.5, 0)" />` +
      `<path class="duotone-num-stroke" d="${d}" fill-rule="evenodd" />` +
      `</svg>`;
  }
  if (/^[0-9]{2}$/.test(txt) && DUOTONE_DIGIT_PATHS[txt[0]] && DUOTONE_DIGIT_PATHS[txt[1]]) {
    const d1 = DUOTONE_DIGIT_PATHS[txt[0]];
    const d2 = DUOTONE_DIGIT_PATHS[txt[1]];
    return `<svg class="duotone-num-svg is-multi-digit" viewBox="0 0 154 100" preserveAspectRatio="xMinYMid meet" aria-hidden="true">` +
      `<g transform="translate(2, 12) scale(0.76)">` +
        `<path class="duotone-num-fill" d="${d1}" fill-rule="evenodd" transform="translate(6.5, 0)" />` +
        `<path class="duotone-num-stroke" d="${d1}" fill-rule="evenodd" />` +
      `</g>` +
      `<g transform="translate(70, 12) scale(0.76)">` +
        `<path class="duotone-num-fill" d="${d2}" fill-rule="evenodd" transform="translate(6.5, 0)" />` +
        `<path class="duotone-num-stroke" d="${d2}" fill-rule="evenodd" />` +
      `</g>` +
      `</svg>`;
  }
  const len = txt.length;
  const vbW = len <= 1 ? 88 : (len === 2 ? 148 : Math.min(220, 62 * len));
  const fontSize = len <= 1 ? 104 : (len === 2 ? 78 : 62);
  const y = len <= 1 ? 90 : (len === 2 ? 78 : 72);
  const strokeX = Math.round(vbW / 2 - 3);
  const fillX = Math.round(vbW / 2 + 3);
  const safeTxt = escapeHTML(txt);
  const aspect = len >= 2 ? 'xMinYMid meet' : 'xMidYMid meet';
  return `<svg class="duotone-num-svg${len >= 2 ? ' is-multi-digit' : ''}" viewBox="0 0 ${vbW} 100" preserveAspectRatio="${aspect}" aria-hidden="true">` +
    `<text class="duotone-num-fill" x="${fillX}" y="${y}" text-anchor="middle" font-size="${fontSize}">${safeTxt}</text>` +
    `<text class="duotone-num-stroke" x="${strokeX}" y="${y}" text-anchor="middle" font-size="${fontSize}">${safeTxt}</text>` +
    `</svg>`;
}


// ---------- Visual Themes, Starter Templates & Canvas Backdrops ----------
const CANVAS_THEMES_META = [
  { id: 'dots', label: 'Dot Grid', swatchStyle: 'background-color:#fcfcfd;background-image:radial-gradient(#cbd5e1 1px,transparent 1px);background-size:9px 9px;' },
  { id: 'grid', label: 'Graph', swatchStyle: 'background-color:#fafbfd;background-image:linear-gradient(to right,#e2e8f0 1px,transparent 1px),linear-gradient(to bottom,#e2e8f0 1px,transparent 1px);background-size:10px 10px;' },
  { id: 'ruled', label: 'Notebook', swatchStyle: 'background-color:#fffdf8;background-image:linear-gradient(to bottom,transparent 7px,#dbeafe 8px);background-size:100% 8px;' },
  { id: 'cream', label: 'Warm Paper', swatchStyle: 'background-color:#f6f1e7;background-image:radial-gradient(#d6cbba 1px,transparent 1px);background-size:9px 9px;' },
  { id: 'sky', label: 'Sky Tint', swatchStyle: 'background:linear-gradient(180deg,#e0f2fe 0%,#f0f9ff 100%);' },
  { id: 'clean', label: 'Pure White', swatchStyle: 'background:#ffffff;' },
  { id: 'chalk', label: 'Chalkboard', swatchStyle: 'background-color:#1c2520;background-image:radial-gradient(rgba(255,255,255,0.16) 1px,transparent 1px);background-size:10px 10px;' },
  { id: 'midnight', label: 'Midnight', swatchStyle: 'background-color:#11141d;background-image:radial-gradient(rgba(148,163,184,0.22) 1px,transparent 1px);background-size:9px 9px;' }
];

const VISUAL_THEMES = [
  {
    id: 'minimal-editorial',
    name: 'Minimal Editorial',
    sub: 'Clean serif cards · ink accents',
    previewBg: '#fcfcfd',
    previewChips: [
      { bg: '#0f1115', fg: '#ffffff', bd: '#0f1115', txt: '01' },
      { bg: '#ffffff', fg: '#0f1115', bd: '#d4d8e0', txt: 'Aa' }
    ],
    settings: {
      canvasTheme: 'dots',
      curve: 'curved',
      pattern: 'solid',
      arrow: 'none',
      lineColor: '',
      width: 2,
      font: 'serif',
      size: 15,
      bold: false,
      italic: false,
      align: 'left',
      shape: 'rounded',
      fill: '#ffffff',
      borderColor: '#d4d8e0',
      borderStyle: 'solid',
      borderWidth: 1,
      shadow: 'soft',
      shadowColor: '#0f1115',
      badgeMode: 'none',
      badgeStyle: 'corner',
      headerStyle: 'none',
      progressMode: 'none',
      widgetColor: ''
    },
    rootStyle: { shape: 'rounded', fill: '#0f1115', borderColor: '#0f1115', borderWidth: 2, shadow: 'soft', bold: true },
    branchPalette: [
      { fill: '#ffffff', borderColor: '#0f1115', borderWidth: 1.5, shadow: 'soft', widgetColor: '#0f1115', leafFill: '#ffffff', leafBorder: '#d4d8e0' },
      { fill: '#f8fafc', borderColor: '#334155', borderWidth: 1.5, shadow: 'soft', widgetColor: '#334155', leafFill: '#ffffff', leafBorder: '#cbd5e1' },
      { fill: '#fafafa', borderColor: '#18181b', borderWidth: 1.5, shadow: 'soft', widgetColor: '#18181b', leafFill: '#ffffff', leafBorder: '#d4d4d8' }
    ]
  },
  {
    id: 'sketchbook-pop',
    name: 'Sketchbook Pop',
    sub: 'Hand-drawn · tape & pastel notes',
    previewBg: '#f6f1e7',
    previewChips: [
      { bg: '#fef08a', fg: '#111111', bd: '#111111', txt: '★' },
      { bg: '#fbcfe8', fg: '#111111', bd: '#111111', txt: 'A' }
    ],
    settings: {
      canvasTheme: 'cream',
      curve: 'wave',
      pattern: 'solid',
      arrow: 'open-arrow',
      lineColor: '#27272a',
      width: 2,
      font: 'patrick',
      size: 16,
      bold: false,
      italic: false,
      align: 'left',
      shape: 'rounded',
      edgeCut: 'hand-drawn',
      fill: '#fffdf7',
      borderColor: '#18181b',
      borderStyle: 'solid',
      borderWidth: 2,
      shadow: 'hatch',
      shadowColor: '#18181b',
      badgeMode: 'none',
      badgeStyle: 'pill',
      headerStyle: 'none',
      progressMode: 'none',
      widgetColor: ''
    },
    rootStyle: { shape: 'wiggle', fill: '#fde047', borderColor: '#18181b', borderWidth: 2, shadow: 'hatch', shadowColor: '#18181b', bold: true },
    branchPalette: [
      { shape: 'notebook', fill: '#fef9c3', borderColor: '#18181b', borderWidth: 2, shadow: 'tape', shadowColor: '#f59e0b', widgetColor: '#d97706', leafShape: 'rounded', leafEdgeCut: 'hand-drawn', leafFill: '#fffdf5', leafBorder: '#27272a', leafShadow: 'hatch' },
      { shape: 'torn', fill: '#fce7f3', borderColor: '#18181b', borderWidth: 2, shadow: 'tape', shadowColor: '#ec4899', widgetColor: '#db2777', leafShape: 'rounded', leafEdgeCut: 'hand-drawn', leafFill: '#fff7fb', leafBorder: '#27272a', leafShadow: 'hatch' },
      { shape: 'notebook', fill: '#e0f2fe', borderColor: '#18181b', borderWidth: 2, shadow: 'tape', shadowColor: '#0284c7', widgetColor: '#0284c7', leafShape: 'rounded', leafEdgeCut: 'hand-drawn', leafFill: '#f4fbff', leafBorder: '#27272a', leafShadow: 'hatch' },
      { shape: 'torn', fill: '#dcfce7', borderColor: '#18181b', borderWidth: 2, shadow: 'tape', shadowColor: '#16a34a', widgetColor: '#15803d', leafShape: 'rounded', leafEdgeCut: 'hand-drawn', leafFill: '#f5fff8', leafBorder: '#27272a', leafShadow: 'hatch' }
    ]
  },
  {
    id: 'neo-brutalist',
    name: 'Neo-Brutalist',
    sub: 'Hard offsets · bold numbered steps',
    previewBg: '#fafbfd',
    previewChips: [
      { bg: '#facc15', fg: '#0f1115', bd: '#0f1115', txt: '01' },
      { bg: '#60a5fa', fg: '#0f1115', bd: '#0f1115', txt: '02' }
    ],
    settings: {
      canvasTheme: 'grid',
      curve: 'elbow',
      pattern: 'solid',
      arrow: 'arrow',
      lineColor: '#0f1115',
      width: 2,
      font: 'space-grotesk',
      size: 15,
      bold: true,
      italic: false,
      align: 'left',
      shape: 'sharp',
      fill: '#ffffff',
      borderColor: '#0f1115',
      borderStyle: 'solid',
      borderWidth: 2,
      shadow: 'offset',
      shadowColor: '#0f1115',
      badgeMode: 'num',
      badgeStyle: 'corner',
      headerStyle: 'none',
      progressMode: 'none',
      widgetColor: '#0f1115'
    },
    rootStyle: { shape: 'parallelogram', fill: '#facc15', borderColor: '#0f1115', borderWidth: 2, shadow: 'offset', shadowColor: '#0f1115', badgeMode: 'none', bold: true },
    branchPalette: [
      { shape: 'sharp', fill: '#fef08a', borderColor: '#0f1115', borderWidth: 2, shadow: 'offset', shadowColor: '#0f1115', widgetColor: '#0f1115', leafShape: 'sharp', leafFill: '#ffffff', leafBorder: '#0f1115', leafShadow: 'offset', leafShadowColor: '#eab308' },
      { shape: 'sharp', fill: '#bfdbfe', borderColor: '#0f1115', borderWidth: 2, shadow: 'offset', shadowColor: '#0f1115', widgetColor: '#1d4ed8', leafShape: 'sharp', leafFill: '#ffffff', leafBorder: '#0f1115', leafShadow: 'offset', leafShadowColor: '#2563eb' },
      { shape: 'sharp', fill: '#fecdd3', borderColor: '#0f1115', borderWidth: 2, shadow: 'offset', shadowColor: '#0f1115', widgetColor: '#dc2626', leafShape: 'sharp', leafFill: '#ffffff', leafBorder: '#0f1115', leafShadow: 'offset', leafShadowColor: '#dc2626' },
      { shape: 'sharp', fill: '#bbf7d0', borderColor: '#0f1115', borderWidth: 2, shadow: 'offset', shadowColor: '#0f1115', widgetColor: '#15803d', leafShape: 'sharp', leafFill: '#ffffff', leafBorder: '#0f1115', leafShadow: 'offset', leafShadowColor: '#16a34a' }
    ]
  },
  {
    id: 'cloud-dreamscape',
    name: 'Cloud Dreamscape',
    sub: 'Fluffy clouds · soft sky backdrop',
    previewBg: '#e0f2fe',
    previewChips: [
      { bg: '#ffffff', fg: '#1e3a8a', bd: '#60a5fa', txt: '☁' },
      { bg: '#fdf2f8', fg: '#831843', bd: '#f472b6', txt: '✦' }
    ],
    settings: {
      canvasTheme: 'sky',
      curve: 'curved',
      pattern: 'solid',
      arrow: 'dot',
      lineColor: '#3b82f6',
      width: 2,
      font: 'outfit',
      size: 15,
      bold: false,
      italic: false,
      align: 'center',
      shape: 'cloud',
      fill: '#ffffff',
      borderColor: '#3b82f6',
      borderStyle: 'solid',
      borderWidth: 2,
      shadow: 'dual',
      shadowColor: '#93c5fd',
      badgeMode: 'none',
      badgeStyle: 'circle',
      headerStyle: 'none',
      progressMode: 'none',
      widgetColor: '#2563eb'
    },
    rootStyle: { shape: 'cloud', fill: '#ffffff', borderColor: '#1d4ed8', borderWidth: 2, shadow: 'sparkle', shadowColor: '#60a5fa', bold: true },
    branchPalette: [
      { shape: 'cloud', fill: '#ffffff', borderColor: '#2563eb', borderWidth: 2, shadow: 'dual', shadowColor: '#93c5fd', widgetColor: '#2563eb', leafShape: 'blob', leafFill: '#f0f9ff', leafBorder: '#60a5fa', leafShadow: 'soft' },
      { shape: 'cloud', fill: '#fff1f2', borderColor: '#db2777', borderWidth: 2, shadow: 'dual', shadowColor: '#f9a8d4', widgetColor: '#db2777', leafShape: 'blob', leafFill: '#fdf2f8', leafBorder: '#f472b6', leafShadow: 'soft' },
      { shape: 'cloud', fill: '#f5f3ff', borderColor: '#7c3aed', borderWidth: 2, shadow: 'dual', shadowColor: '#c4b5fd', widgetColor: '#7c3aed', leafShape: 'blob', leafFill: '#faf5ff', leafBorder: '#a78bfa', leafShadow: 'soft' },
      { shape: 'cloud', fill: '#ecfdf5', borderColor: '#059669', borderWidth: 2, shadow: 'dual', shadowColor: '#6ee7b7', widgetColor: '#059669', leafShape: 'blob', leafFill: '#f0fdfa', leafBorder: '#34d399', leafShadow: 'soft' }
    ]
  },
  {
    id: 'chalkboard-studio',
    name: 'Chalkboard Studio',
    sub: 'Dark slate board · chalk sketches',
    previewBg: '#1c2520',
    previewChips: [
      { bg: '#27332d', fg: '#f8fafc', bd: '#e2e8f0', txt: '✎' },
      { bg: '#27332d', fg: '#fde68a', bd: '#fde68a', txt: 'Aa' }
    ],
    settings: {
      canvasTheme: 'chalk',
      curve: 'curved',
      pattern: 'dashed',
      arrow: 'open-arrow',
      lineColor: '#e2e8f0',
      width: 2,
      font: 'kalam',
      size: 16,
      bold: false,
      italic: false,
      align: 'left',
      shape: 'rounded',
      edgeCut: 'hand-drawn',
      fill: '#232e28',
      borderColor: '#e2e8f0',
      borderStyle: 'solid',
      borderWidth: 2,
      shadow: 'dotted-halo',
      shadowColor: '#cbd5e1',
      badgeMode: 'none',
      badgeStyle: 'inline',
      headerStyle: 'none',
      progressMode: 'none',
      widgetColor: '#fde68a'
    },
    rootStyle: { shape: 'ribbon', fill: '#2c3a33', borderColor: '#fde68a', borderWidth: 2, shadow: 'sparkle', shadowColor: '#fde68a', bold: true },
    branchPalette: [
      { shape: 'rounded', edgeCut: 'hand-drawn', fill: '#232e28', borderColor: '#fde68a', borderWidth: 2, shadow: 'dotted-halo', shadowColor: '#fde68a', widgetColor: '#fde68a', leafShape: 'rounded', leafEdgeCut: 'hand-drawn', leafFill: '#1f2924', leafBorder: '#e2e8f0', leafShadow: 'none' },
      { shape: 'rounded', edgeCut: 'hand-drawn', fill: '#232e28', borderColor: '#f9a8d4', borderWidth: 2, shadow: 'dotted-halo', shadowColor: '#f9a8d4', widgetColor: '#f9a8d4', leafShape: 'rounded', leafEdgeCut: 'hand-drawn', leafFill: '#1f2924', leafBorder: '#e2e8f0', leafShadow: 'none' },
      { shape: 'rounded', edgeCut: 'hand-drawn', fill: '#232e28', borderColor: '#93c5fd', borderWidth: 2, shadow: 'dotted-halo', shadowColor: '#93c5fd', widgetColor: '#93c5fd', leafShape: 'rounded', leafEdgeCut: 'hand-drawn', leafFill: '#1f2924', leafBorder: '#e2e8f0', leafShadow: 'none' },
      { shape: 'rounded', edgeCut: 'hand-drawn', fill: '#232e28', borderColor: '#86efac', borderWidth: 2, shadow: 'dotted-halo', shadowColor: '#86efac', widgetColor: '#86efac', leafShape: 'rounded', leafEdgeCut: 'hand-drawn', leafFill: '#1f2924', leafBorder: '#e2e8f0', leafShadow: 'none' }
    ]
  },
  {
    id: 'midnight-gold',
    name: 'Midnight Gold',
    sub: 'Obsidian cards · gilded accents',
    previewBg: '#11141d',
    previewChips: [
      { bg: '#181c26', fg: '#fbbf24', bd: '#f59e0b', txt: '✦' },
      { bg: '#1e2433', fg: '#f8fafc', bd: '#94a3b8', txt: '01' }
    ],
    settings: {
      canvasTheme: 'midnight',
      curve: 'curved',
      pattern: 'solid',
      arrow: 'dot',
      lineColor: '#f59e0b',
      width: 2,
      font: 'playfair',
      size: 15,
      bold: false,
      italic: false,
      align: 'left',
      shape: 'notched',
      fill: '#181c26',
      borderColor: '#f59e0b',
      borderStyle: 'solid',
      borderWidth: 2,
      shadow: 'sparkle',
      shadowColor: '#f59e0b',
      badgeMode: 'num',
      badgeStyle: 'circle',
      headerStyle: 'underline',
      progressMode: 'none',
      widgetColor: '#f59e0b'
    },
    rootStyle: { shape: 'hexagon', fill: '#1f2433', borderColor: '#fbbf24', borderWidth: 2, shadow: 'sparkle', shadowColor: '#fbbf24', badgeMode: 'none', bold: true },
    branchPalette: [
      { shape: 'notched', fill: '#181c26', borderColor: '#f59e0b', borderWidth: 2, shadow: 'hud', shadowColor: '#f59e0b', widgetColor: '#f59e0b', leafShape: 'rounded', leafFill: '#151923', leafBorder: '#475569', leafShadow: 'none' },
      { shape: 'notched', fill: '#181c26', borderColor: '#38bdf8', borderWidth: 2, shadow: 'hud', shadowColor: '#38bdf8', widgetColor: '#38bdf8', leafShape: 'rounded', leafFill: '#151923', leafBorder: '#475569', leafShadow: 'none' },
      { shape: 'notched', fill: '#181c26', borderColor: '#a78bfa', borderWidth: 2, shadow: 'hud', shadowColor: '#a78bfa', widgetColor: '#a78bfa', leafShape: 'rounded', leafFill: '#151923', leafBorder: '#475569', leafShadow: 'none' },
      { shape: 'notched', fill: '#181c26', borderColor: '#34d399', borderWidth: 2, shadow: 'hud', shadowColor: '#34d399', widgetColor: '#34d399', leafShape: 'rounded', leafFill: '#151923', leafBorder: '#475569', leafShadow: 'none' }
    ]
  },
  {
    id: 'concept-pastel',
    name: 'Concept Pastel',
    sub: 'Organic pills · marker highlights',
    previewBg: '#f6f1e7',
    previewChips: [
      { bg: '#ede9fe', fg: '#4c1d95', bd: '#7c3aed', txt: 'A' },
      { bg: '#ccfbf1', fg: '#134e4a', bd: '#0d9488', txt: 'B' }
    ],
    settings: {
      canvasTheme: 'cream',
      curve: 'curved',
      pattern: 'solid',
      arrow: 'arrow',
      lineColor: '#64748b',
      width: 2,
      font: 'dm-sans',
      size: 15,
      bold: false,
      italic: false,
      align: 'left',
      shape: 'leaf',
      fill: '#ffffff',
      borderColor: '#cbd5e1',
      borderStyle: 'solid',
      borderWidth: 2,
      shadow: 'blob-back',
      shadowColor: '#a78bfa',
      badgeMode: 'alpha',
      badgeStyle: 'inline',
      headerStyle: 'highlight',
      progressMode: 'none',
      widgetColor: '#7c3aed'
    },
    rootStyle: { shape: 'pill', fill: '#1e1b4b', borderColor: '#1e1b4b', borderWidth: 2, shadow: 'blob-back', shadowColor: '#a78bfa', badgeMode: 'none', headerStyle: 'none', bold: true },
    branchPalette: [
      { shape: 'leaf', fill: '#ffffff', borderColor: '#7c3aed', borderWidth: 2, shadow: 'blob-back', shadowColor: '#c4b5fd', widgetColor: '#7c3aed', leafShape: 'rounded', leafFill: '#faf5ff', leafBorder: '#ddd6fe', leafShadow: 'none' },
      { shape: 'leaf', fill: '#ffffff', borderColor: '#0d9488', borderWidth: 2, shadow: 'blob-back', shadowColor: '#99f6e4', widgetColor: '#0d9488', leafShape: 'rounded', leafFill: '#f0fdfa', leafBorder: '#99f6e4', leafShadow: 'none' },
      { shape: 'leaf', fill: '#ffffff', borderColor: '#e11d48', borderWidth: 2, shadow: 'blob-back', shadowColor: '#fecdd3', widgetColor: '#e11d48', leafShape: 'rounded', leafFill: '#fff1f2', leafBorder: '#fecdd3', leafShadow: 'none' },
      { shape: 'leaf', fill: '#ffffff', borderColor: '#d97706', borderWidth: 2, shadow: 'blob-back', shadowColor: '#fde68a', widgetColor: '#d97706', leafShape: 'rounded', leafFill: '#fffbeb', leafBorder: '#fde68a', leafShadow: 'none' }
    ]
  },
  {
    id: 'technical-hud',
    name: 'Technical HUD',
    sub: 'Monospace · reticles & progress',
    previewBg: '#fafbfd',
    previewChips: [
      { bg: '#ffffff', fg: '#1e3a8a', bd: '#2563eb', txt: 'SYS' },
      { bg: '#f1f5f9', fg: '#0f172a', bd: '#475569', txt: '75%' }
    ],
    settings: {
      canvasTheme: 'grid',
      curve: 'elbow',
      pattern: 'solid',
      arrow: 'arrow',
      lineColor: '#334155',
      width: 2,
      font: 'mono',
      size: 14,
      bold: false,
      italic: false,
      align: 'left',
      shape: 'bracket',
      fill: '#ffffff',
      borderColor: '#334155',
      borderStyle: 'solid',
      borderWidth: 2,
      shadow: 'hud',
      shadowColor: '#2563eb',
      badgeMode: 'num',
      badgeStyle: 'strip',
      headerStyle: 'bar',
      progressMode: 'bar',
      widgetColor: '#2563eb'
    },
    rootStyle: { shape: 'hexagon', fill: '#0f172a', borderColor: '#2563eb', borderWidth: 2, shadow: 'hud', shadowColor: '#2563eb', badgeMode: 'none', headerStyle: 'none', progressMode: 'none', bold: true },
    branchPalette: [
      { shape: 'folder', fill: '#ffffff', borderColor: '#2563eb', borderWidth: 2, shadow: 'hud', shadowColor: '#2563eb', widgetColor: '#2563eb', leafShape: 'bracket', leafFill: '#f8fafc', leafBorder: '#64748b', leafShadow: 'none' },
      { shape: 'folder', fill: '#ffffff', borderColor: '#059669', borderWidth: 2, shadow: 'hud', shadowColor: '#059669', widgetColor: '#059669', leafShape: 'bracket', leafFill: '#f8fafc', leafBorder: '#64748b', leafShadow: 'none' },
      { shape: 'folder', fill: '#ffffff', borderColor: '#7c3aed', borderWidth: 2, shadow: 'hud', shadowColor: '#7c3aed', widgetColor: '#7c3aed', leafShape: 'bracket', leafFill: '#f8fafc', leafBorder: '#64748b', leafShadow: 'none' },
      { shape: 'folder', fill: '#ffffff', borderColor: '#d97706', borderWidth: 2, shadow: 'hud', shadowColor: '#d97706', widgetColor: '#d97706', leafShape: 'bracket', leafFill: '#f8fafc', leafBorder: '#64748b', leafShadow: 'none' }
    ]
  }
];


const STARTER_TEMPLATES = [
  {
    id: 'project-roadmap',
    name: 'Project Roadmap',
    sub: '4 phases · checklists & progress',
    mapName: 'Product Launch Roadmap',
    previewBg: '#fafbfd',
    previewChips: [
      { bg: '#2563eb', fg: '#ffffff', bd: '#2563eb', txt: '01' },
      { bg: '#16a34a', fg: '#ffffff', bd: '#16a34a', txt: '02' }
    ],
    settings: {
      layout: 'right',
      canvasTheme: 'grid',
      curve: 'elbow',
      pattern: 'solid',
      arrow: 'arrow',
      lineColor: '#334155',
      width: 2,
      font: 'space-grotesk',
      size: 15,
      shape: 'folder',
      fill: '#ffffff',
      borderColor: '#cbd5e1',
      borderStyle: 'solid',
      borderWidth: 2,
      shadow: 'soft',
      badgeMode: 'num',
      badgeStyle: 'corner',
      headerStyle: 'bar',
      progressMode: 'bar',
      widgetColor: '#2563eb'
    },
    nodes: [
      { id: 'r', parent: null, title: 'Q3 Product Launch', subtitle: 'Cross-functional release plan', style: { shape: 'rounded', fill: '#0f172a', borderColor: '#0f172a', badgeMode: 'none', headerStyle: 'none', progressMode: 'none', icon: 'rocket', widgetColor: '#38bdf8', bold: true } },
      { id: 'p1', parent: 'r', title: 'Discovery & Scope', style: { fill: '#eff6ff', borderColor: '#2563eb', widgetColor: '#2563eb', icon: 'search' }, content: { kind: 'check', items: [{ text: 'User interviews (12)', done: true }, { text: 'Success metrics sign-off', done: true }, { text: 'Finalize MVP cutline', done: false }] } },
      { id: 'p1a', parent: 'p1', title: 'Competitive Teardown', style: { shape: 'rounded', fill: '#ffffff', borderColor: '#93c5fd', badgeMode: 'none', headerStyle: 'none', progressVal: 100 } },
      { id: 'p2', parent: 'r', title: 'Design & Prototype', style: { fill: '#faf5ff', borderColor: '#7c3aed', widgetColor: '#7c3aed', icon: 'palette' }, content: { kind: 'check', items: [{ text: 'Wireframes & flows', done: true }, { text: 'Interactive Figma kit', done: true }, { text: 'Usability test round 2', done: false }] } },
      { id: 'p2a', parent: 'p2', title: 'Design Tokens & Spec', style: { shape: 'rounded', fill: '#ffffff', borderColor: '#c4b5fd', badgeMode: 'none', headerStyle: 'none', progressVal: 65 } },
      { id: 'p3', parent: 'r', title: 'Engineering Build', style: { fill: '#ecfdf5', borderColor: '#059669', widgetColor: '#059669', icon: 'code' }, content: { kind: 'check', items: [{ text: 'Core API & schema', done: true }, { text: 'Frontend integration', done: false }, { text: 'Performance audit', done: false }] } },
      { id: 'p4', parent: 'r', title: 'Go-To-Market', style: { fill: '#fffbeb', borderColor: '#d97706', widgetColor: '#d97706', icon: 'flag' }, content: { kind: 'check', items: [{ text: 'Launch video & deck', done: false }, { text: 'Beta cohort invites', done: false }] } }
    ]
  },
  {
    id: 'brainstorm-clouds',
    name: 'Brainstorm Clouds',
    sub: 'Fluffy ideation · wave links',
    mapName: 'Creative Brainstorm',
    previewBg: '#e0f2fe',
    previewChips: [
      { bg: '#ffffff', fg: '#1d4ed8', bd: '#3b82f6', txt: '☁' },
      { bg: '#fdf2f8', fg: '#be185d', bd: '#ec4899', txt: '💡' }
    ],
    settings: {
      layout: 'mindmap',
      canvasTheme: 'sky',
      curve: 'wave',
      pattern: 'solid',
      arrow: 'dot',
      lineColor: '#3b82f6',
      width: 2,
      font: 'outfit',
      size: 15,
      align: 'center',
      shape: 'cloud',
      fill: '#ffffff',
      borderColor: '#3b82f6',
      borderStyle: 'solid',
      borderWidth: 2,
      shadow: 'dual',
      shadowColor: '#93c5fd',
      widgetColor: '#2563eb'
    },
    nodes: [
      { id: 'r', parent: null, title: 'Big Campaign Idea', subtitle: 'Autumn Brand Refresh', style: { shape: 'cloud', fill: '#ffffff', borderColor: '#1d4ed8', shadow: 'sparkle', shadowColor: '#60a5fa', icon: 'bulb', bold: true } },
      { id: 'b1', parent: 'r', title: 'Visual Direction', style: { shape: 'cloud', fill: '#fff1f2', borderColor: '#db2777', shadowColor: '#f9a8d4', icon: 'palette', widgetColor: '#db2777' } },
      { id: 'b1a', parent: 'b1', title: 'Editorial Collage', style: { shape: 'blob', fill: '#fdf2f8', borderColor: '#f472b6', shadow: 'soft' } },
      { id: 'b1b', parent: 'b1', title: 'Warm Film Grain', style: { shape: 'blob', fill: '#fdf2f8', borderColor: '#f472b6', shadow: 'soft' } },
      { id: 'b2', parent: 'r', title: 'Key Hooks', style: { shape: 'cloud', fill: '#f5f3ff', borderColor: '#7c3aed', shadowColor: '#c4b5fd', icon: 'star', widgetColor: '#7c3aed' } },
      { id: 'b2a', parent: 'b2', title: 'Interactive Lookbook', style: { shape: 'blob', fill: '#faf5ff', borderColor: '#a78bfa', shadow: 'soft' } },
      { id: 'b3', parent: 'r', title: 'Channels', style: { shape: 'cloud', fill: '#ecfdf5', borderColor: '#059669', shadowColor: '#6ee7b7', icon: 'globe', widgetColor: '#059669' } },
      { id: 'b3a', parent: 'b3', title: 'Pop-up Studio Event', style: { shape: 'blob', fill: '#f0fdfa', borderColor: '#34d399', shadow: 'soft' } },
      { id: 'b4', parent: 'r', title: 'Wildcards', style: { shape: 'cloud', fill: '#fffbeb', borderColor: '#d97706', shadowColor: '#fde68a', icon: 'bolt', widgetColor: '#d97706' } }
    ]
  },
  {
    id: 'five-step-process',
    name: '5-Step Workflow',
    sub: 'Numbered stages · neo-brutalist',
    mapName: '5-Step Execution Flow',
    previewBg: '#fafbfd',
    previewChips: [
      { bg: '#fef08a', fg: '#0f1115', bd: '#0f1115', txt: 'STEP 01' },
      { bg: '#bfdbfe', fg: '#0f1115', bd: '#0f1115', txt: 'STEP 02' }
    ],
    settings: {
      layout: 'org',
      canvasTheme: 'grid',
      curve: 'elbow',
      pattern: 'solid',
      arrow: 'arrow',
      lineColor: '#0f1115',
      width: 2,
      font: 'space-grotesk',
      size: 15,
      bold: true,
      shape: 'parallelogram',
      fill: '#ffffff',
      borderColor: '#0f1115',
      borderStyle: 'solid',
      borderWidth: 2,
      shadow: 'offset',
      shadowColor: '#0f1115',
      badgeMode: 'step',
      badgeStyle: 'pill',
      widgetColor: '#0f1115'
    },
    nodes: [
      { id: 'r', parent: null, title: 'Design Sprint Playbook', subtitle: 'From brief to validated ship', style: { shape: 'ribbon', fill: '#0f1115', borderColor: '#0f1115', shadow: 'offset', shadowColor: '#facc15', badgeMode: 'none', icon: 'target', widgetColor: '#facc15' } },
      { id: 's1', parent: 'r', title: 'Frame Problem', style: { fill: '#fef08a', widgetColor: '#0f1115' }, content: { kind: 'bullets', items: ['Define outcome', 'Map constraints'] } },
      { id: 's2', parent: 'r', title: 'Diverge Fast', style: { fill: '#bfdbfe', widgetColor: '#1d4ed8' }, content: { kind: 'bullets', items: ['Crazy-8 sketches', 'Compare directions'] } },
      { id: 's3', parent: 'r', title: 'Pick Direction', style: { fill: '#fecdd3', widgetColor: '#dc2626' }, content: { kind: 'bullets', items: ['Dot-vote top pick', 'Storyboard flow'] } },
      { id: 's4', parent: 'r', title: 'Build Prototype', style: { fill: '#bbf7d0', widgetColor: '#15803d' }, content: { kind: 'bullets', items: ['Clickable slice', 'Real copy & data'] } },
      { id: 's5', parent: 'r', title: 'Test & Ship', style: { fill: '#e9d5ff', widgetColor: '#7c3aed' }, content: { kind: 'bullets', items: ['5 user sessions', 'Log action items'] } }
    ]
  },
  {
    id: 'concept-map',
    name: 'Concept Sketch Map',
    sub: 'Notebook cards · tape & ratings',
    mapName: 'Concept Synthesis',
    previewBg: '#f6f1e7',
    previewChips: [
      { bg: '#fef9c3', fg: '#18181b', bd: '#18181b', txt: '✎' },
      { bg: '#dcfce7', fg: '#18181b', bd: '#18181b', txt: '●●●' }
    ],
    settings: {
      layout: 'mindmap',
      canvasTheme: 'cream',
      curve: 'curved',
      pattern: 'solid',
      arrow: 'open-arrow',
      lineColor: '#27272a',
      width: 2,
      font: 'patrick',
      size: 16,
      shape: 'notebook',
      fill: '#fffdf7',
      borderColor: '#18181b',
      borderStyle: 'solid',
      borderWidth: 2,
      shadow: 'tape',
      shadowColor: '#f59e0b',
      progressMode: 'dots',
      widgetColor: '#d97706'
    },
    nodes: [
      { id: 'r', parent: null, title: 'Core Mental Models', subtitle: 'Key frameworks & confidence', style: { shape: 'wiggle', fill: '#fde047', borderColor: '#18181b', shadow: 'hatch', shadowColor: '#18181b', progressMode: 'none', icon: 'brain', bold: true } },
      { id: 'c1', parent: 'r', title: 'First Principles', style: { shape: 'notebook', fill: '#fef9c3', shadowColor: '#f59e0b', widgetColor: '#d97706', ratingVal: 5 }, content: { kind: 'text', text: 'Break assumptions down to base truths before rebuilding.' } },
      { id: 'c1a', parent: 'c1', title: 'Cost-floor exercise', style: { shape: 'torn', fill: '#fffdf7', shadow: 'hatch', shadowColor: '#18181b', ratingVal: 4 } },
      { id: 'c2', parent: 'r', title: 'Second-Order Effects', style: { shape: 'notebook', fill: '#fce7f3', shadowColor: '#ec4899', widgetColor: '#db2777', ratingVal: 4 }, content: { kind: 'text', text: 'Always ask: and then what happens next?' } },
      { id: 'c3', parent: 'r', title: 'Inversion', style: { shape: 'notebook', fill: '#e0f2fe', shadowColor: '#0284c7', widgetColor: '#0284c7', ratingVal: 4 }, content: { kind: 'text', text: 'List how to guarantee failure, then avoid every trap.' } },
      { id: 'c4', parent: 'r', title: 'Feedback Loops', style: { shape: 'notebook', fill: '#dcfce7', shadowColor: '#16a34a', widgetColor: '#15803d', ratingVal: 3 }, content: { kind: 'text', text: 'Spot compounding habits vs. stabilizing constraints.' } }
    ]
  },
  {
    id: 'study-research',
    name: 'Study & Research',
    sub: 'Ruled paper · ring % & bookmarks',
    mapName: 'Research Dossier',
    previewBg: '#fffdf8',
    previewChips: [
      { bg: '#ffffff', fg: '#0f172a', bd: '#2563eb', txt: '75%' },
      { bg: '#f8fafc', fg: '#334155', bd: '#64748b', txt: 'A' }
    ],
    settings: {
      layout: 'right',
      canvasTheme: 'ruled',
      curve: 'curved',
      pattern: 'solid',
      arrow: 'none',
      lineColor: '#64748b',
      width: 2,
      font: 'book',
      size: 15,
      shape: 'tab-top',
      fill: '#ffffff',
      borderColor: '#94a3b8',
      borderStyle: 'solid',
      borderWidth: 2,
      shadow: 'soft',
      badgeMode: 'alpha',
      badgeStyle: 'inline',
      headerStyle: 'underline',
      progressMode: 'ring',
      widgetColor: '#2563eb'
    },
    nodes: [
      { id: 'r', parent: null, title: 'Literature Review', subtitle: 'Reading tracker & synthesis', style: { shape: 'rounded', fill: '#1e293b', borderColor: '#1e293b', badgeMode: 'none', headerStyle: 'none', progressMode: 'none', icon: 'bookmark', widgetColor: '#60a5fa', bold: true } },
      { id: 't1', parent: 'r', title: 'Primary Sources', style: { borderColor: '#2563eb', widgetColor: '#2563eb', icon: 'search', progressVal: 80 }, content: { kind: 'check', items: [{ text: 'Annotate seminal paper', done: true }, { text: 'Extract key tables', done: true }, { text: 'Cross-check citations', done: false }] } },
      { id: 't2', parent: 'r', title: 'Methodology Notes', style: { borderColor: '#059669', widgetColor: '#059669', icon: 'layers', progressVal: 50 }, content: { kind: 'bullets', items: ['Sample size & controls', 'Measurement instruments'] } },
      { id: 't3', parent: 'r', title: 'Open Questions', style: { borderColor: '#d97706', widgetColor: '#d97706', icon: 'chat', progressVal: 25 }, content: { kind: 'bullets', items: ['Edge cases in Cohort B', 'Replication timeline'] } },
      { id: 't4', parent: 'r', title: 'Final Synthesis Draft', style: { borderColor: '#7c3aed', widgetColor: '#7c3aed', icon: 'pencil', progressVal: 40 } }
    ]
  },
  {
    id: 'design-principles',
    name: 'Design System Kit',
    sub: 'Midnight HUD · geometric cards',
    mapName: 'Design System Architecture',
    previewBg: '#11141d',
    previewChips: [
      { bg: '#181c26', fg: '#fbbf24', bd: '#f59e0b', txt: 'HEX' },
      { bg: '#181c26', fg: '#38bdf8', bd: '#38bdf8', txt: 'HUD' }
    ],
    settings: {
      layout: 'mindmap',
      canvasTheme: 'midnight',
      curve: 'elbow',
      pattern: 'solid',
      arrow: 'dot',
      lineColor: '#f59e0b',
      width: 2,
      font: 'mono',
      size: 14,
      shape: 'notched',
      fill: '#181c26',
      borderColor: '#f59e0b',
      borderStyle: 'solid',
      borderWidth: 2,
      shadow: 'hud',
      shadowColor: '#f59e0b',
      badgeMode: 'num',
      badgeStyle: 'strip',
      widgetColor: '#f59e0b'
    },
    nodes: [
      { id: 'r', parent: null, title: 'Design System v2', subtitle: 'Tokens · Components · Motion', style: { shape: 'hexagon', fill: '#1f2433', borderColor: '#fbbf24', shadow: 'sparkle', shadowColor: '#fbbf24', badgeMode: 'none', icon: 'layers', widgetColor: '#fbbf24', bold: true } },
      { id: 'd1', parent: 'r', title: 'Foundations', style: { borderColor: '#f59e0b', shadowColor: '#f59e0b', widgetColor: '#f59e0b', icon: 'palette' }, content: { kind: 'bullets', items: ['Color scales & contrast', 'Type ramp & spacing'] } },
      { id: 'd1a', parent: 'd1', title: 'Semantic Tokens', style: { shape: 'bracket', fill: '#151923', borderColor: '#64748b', shadow: 'none', badgeMode: 'none' } },
      { id: 'd2', parent: 'r', title: 'Primitives', style: { borderColor: '#38bdf8', shadowColor: '#38bdf8', widgetColor: '#38bdf8', icon: 'code' }, content: { kind: 'bullets', items: ['Buttons & pills', 'Modals & popovers'] } },
      { id: 'd2a', parent: 'd2', title: 'Accessibility Specs', style: { shape: 'bracket', fill: '#151923', borderColor: '#64748b', shadow: 'none', badgeMode: 'none' } },
      { id: 'd3', parent: 'r', title: 'Governance', style: { borderColor: '#a78bfa', shadowColor: '#a78bfa', widgetColor: '#a78bfa', icon: 'shield' }, content: { kind: 'bullets', items: ['RFC review flow', 'Changelog & versioning'] } },
      { id: 'd4', parent: 'r', title: 'Motion Language', style: { borderColor: '#34d399', shadowColor: '#34d399', widgetColor: '#34d399', icon: 'bolt' }, content: { kind: 'bullets', items: ['Spring physics curves', 'Reduced-motion fallback'] } }
    ]
  }
];


// ---------- Pre-Laid-Out Art-Directed Card Templates, Visual Elements Library & Magnetic Snap Configs ----------
const OVERHANG_BANNER_PALETTE = [
  { widgetColor: '#d83a52', icon: 'person' },
  { widgetColor: '#ea4c2d', icon: 'chat-dots' },
  { widgetColor: '#f4b63d', icon: 'handshake' },
  { widgetColor: '#81ba41', icon: 'megaphone' },
  { widgetColor: '#2fb286', icon: 'cash' },
  { widgetColor: '#35a4dc', icon: 'bank' },
  { widgetColor: '#4b89dc', icon: 'bulb' },
  { widgetColor: '#9b6bcc', icon: 'chart' },
  { widgetColor: '#d963a2', icon: 'rocket' }
];

const DUOTONE_STEP_PALETTE = [
  { widgetColor: '#ecc62c' },
  { widgetColor: '#f2994a' },
  { widgetColor: '#ef6f73' },
  { widgetColor: '#eb7fa9' },
  { widgetColor: '#9b84d8' },
  { widgetColor: '#5fa0d7' },
  { widgetColor: '#4ac1c4' },
  { widgetColor: '#7bc17b' },
  { widgetColor: '#94c93d' }
];

const POP_EDITORIAL_SAMPLE = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.';

const CARD_TEMPLATES = [
  {
    id: 'navy-cutout-step',
    name: 'Navy Cutout Step',
    sub: 'Oversized yellow cutout # + navy frame',
    style: {
      shape: 'sharp',
      fill: '#ffffff',
      borderColor: '#1b1464',
      borderStyle: 'solid',
      borderWidth: 3,
      shadow: 'none',
      font: 'sans',
      size: 16,
      bold: true,
      fontWeight: 800,
      textTransform: 'uppercase',
      widgetColor: '#f3c616',
      textTint: 'title-accent',
      headerStyle: 'none',
      badgeMode: 'plain',
      badgeStyle: 'cutout-num',
      badgePos: 'left-spine',
      progressMode: 'none',
      textColor: '#1b1464',
      align: 'left'
    },
    seedSubtitle: 'IPSUM',
    seedContent: { kind: 'text', text: 'Simply dummy text of the printing and typesetting industry.' },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:3px;">
        <svg viewBox="0 0 112 64" style="width:100%;height:100%;overflow:visible;">
          <rect x="24" y="6" width="76" height="52" fill="#ffffff" stroke="#1b1464" stroke-width="2.5"/>
          <g transform="translate(8, 12) scale(0.42)">
            <path d="${DUOTONE_DIGIT_PATHS['4']}" fill="#ffffff" stroke="#ffffff" stroke-width="14" stroke-linejoin="round" fill-rule="evenodd"/>
            <path d="${DUOTONE_DIGIT_PATHS['4']}" fill="#ffd624" fill-rule="evenodd" transform="translate(4,4)"/>
            <path d="${DUOTONE_DIGIT_PATHS['4']}" fill="none" stroke="#1b1464" stroke-width="4.2" stroke-linejoin="round" fill-rule="evenodd"/>
          </g>
          <text x="44" y="21" font-size="8.5" font-weight="800" fill="#f5c518" font-family="Inter,sans-serif">LOREM</text>
          <text x="44" y="30" font-size="7.5" font-weight="600" fill="#1b1464" font-family="Inter,sans-serif">IPSUM</text>
          <rect x="44" y="36" width="44" height="2.4" rx="1" fill="#1b1464" opacity="0.32"/>
          <rect x="44" y="42" width="38" height="2.4" rx="1" fill="#1b1464" opacity="0.24"/>
          <rect x="44" y="48" width="42" height="2.4" rx="1" fill="#1b1464" opacity="0.2"/>
        </svg>
      </div>`
  },
  {
    id: 'geo-hex-quote',
    name: 'Geo Hex Quote',
    sub: 'Eggplant hexagon + broken dash-dot trace',
    style: {
      shape: 'geo-hex',
      fill: '#251842',
      borderColor: '#251842',
      borderStyle: 'none',
      borderWidth: 0,
      shadow: 'none',
      font: 'bebas',
      size: 20,
      bold: true,
      fontWeight: 700,
      textTransform: 'uppercase',
      widgetColor: '#f59e0b',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#ffffff',
      align: 'center'
    },
    seedContent: { kind: 'text', text: 'Lorem ipsum dolor sit amet, consectetuer adipiscing elit.' },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:3px;">
        <svg viewBox="0 0 112 64" style="width:100%;height:100%;overflow:visible;">
          <polygon points="32,8 78,8 94,32 78,56 32,56 16,32" fill="#251842"/>
          <path d="M81,11 L98,32 L81,59 H36" fill="none" stroke="#f59e0b" stroke-width="2.2" stroke-dasharray="14 5 2 5" stroke-linecap="round"/>
          <text x="55" y="29" text-anchor="middle" font-size="11" font-weight="800" fill="#ffffff" font-family="Impact,sans-serif">QUOTE</text>
          <rect x="37" y="36" width="36" height="2" rx="1" fill="#ffffff" opacity="0.62"/>
          <rect x="41" y="41" width="28" height="2" rx="1" fill="#ffffff" opacity="0.45"/>
        </svg>
      </div>`
  },
  {
    id: 'geo-tri-quote',
    name: 'Geo Triangle Quote',
    sub: 'Sunburst yellow triangle + dash-dot trace',
    style: {
      shape: 'geo-tri',
      fill: '#f6e54a',
      borderColor: '#251842',
      borderStyle: 'none',
      borderWidth: 0,
      shadow: 'none',
      font: 'bebas',
      size: 20,
      bold: true,
      fontWeight: 700,
      textTransform: 'uppercase',
      widgetColor: '#251842',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#251842',
      align: 'center'
    },
    seedContent: { kind: 'text', text: 'Lorem ipsum dolor sit amet, consectetuer adipiscing elit.' },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:3px;">
        <svg viewBox="0 0 112 64" style="width:100%;height:100%;overflow:visible;">
          <polygon points="54,7 94,55 14,55" fill="#f6e54a"/>
          <path d="M58,9 L99,59 H20" fill="none" stroke="#251842" stroke-width="2.2" stroke-dasharray="15 5 2 5" stroke-linecap="round"/>
          <text x="54" y="38" text-anchor="middle" font-size="10.5" font-weight="800" fill="#251842" font-family="Impact,sans-serif">QUOTE</text>
          <rect x="38" y="44" width="32" height="2" rx="1" fill="#251842" opacity="0.62"/>
        </svg>
      </div>`
  },
  {
    id: 'geo-rect-quote',
    name: 'Geo Box Quote',
    sub: 'Eggplant bold rect + offset dash-dot trace',
    style: {
      shape: 'geo-rect',
      fill: '#251842',
      borderColor: '#251842',
      borderStyle: 'none',
      borderWidth: 0,
      shadow: 'none',
      font: 'bebas',
      size: 20,
      bold: true,
      fontWeight: 700,
      textTransform: 'uppercase',
      widgetColor: '#f59e0b',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#ffffff',
      align: 'center'
    },
    seedContent: { kind: 'text', text: 'Lorem ipsum dolor sit amet, consectetuer adipiscing elit.' },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:3px;">
        <svg viewBox="0 0 112 64" style="width:100%;height:100%;overflow:visible;">
          <rect x="14" y="8" width="78" height="44" fill="#251842"/>
          <path d="M94,11 H98 V57 H20" fill="none" stroke="#f59e0b" stroke-width="2.2" stroke-dasharray="16 5 2 5" stroke-linecap="round"/>
          <text x="53" y="28" text-anchor="middle" font-size="11" font-weight="800" fill="#ffffff" font-family="Impact,sans-serif">QUOTE</text>
          <rect x="32" y="35" width="42" height="2" rx="1" fill="#ffffff" opacity="0.62"/>
          <rect x="37" y="40" width="32" height="2" rx="1" fill="#ffffff" opacity="0.45"/>
        </svg>
      </div>`
  },
  {
    id: 'geo-layered-quote',
    name: 'Layered Diamond',
    sub: 'Yellow diamond over eggplant square + trace',
    style: {
      shape: 'geo-diamond-back',
      fill: '#f6e54a',
      borderColor: '#251842',
      borderStyle: 'none',
      borderWidth: 0,
      shadow: 'none',
      font: 'bebas',
      size: 20,
      bold: true,
      fontWeight: 700,
      textTransform: 'uppercase',
      widgetColor: '#251842',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#251842',
      align: 'center'
    },
    seedContent: { kind: 'text', text: 'Lorem ipsum dolor sit amet, consectetuer adipiscing elit.' },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:3px;">
        <svg viewBox="0 0 112 64" style="width:100%;height:100%;overflow:visible;">
          <rect x="30" y="13" width="48" height="38" fill="#251842"/>
          <path d="M80,16 H84 V56 H34" fill="none" stroke="#251842" stroke-width="2" stroke-dasharray="12 4 2 4" stroke-linecap="round"/>
          <polygon points="54,4 88,32 54,60 20,32" fill="#f6e54a"/>
          <text x="54" y="32" text-anchor="middle" font-size="10.5" font-weight="800" fill="#251842" font-family="Impact,sans-serif">QUOTE</text>
          <rect x="38" y="38" width="32" height="2" rx="1" fill="#251842" opacity="0.62"/>
        </svg>
      </div>`
  },
  {
    id: 'geo-speech-quote',
    name: 'Geo Speech Quote',
    sub: 'Eggplant sharp callout tail + dash-dot trace',
    style: {
      shape: 'geo-speech',
      fill: '#251842',
      borderColor: '#251842',
      borderStyle: 'none',
      borderWidth: 0,
      shadow: 'none',
      font: 'bebas',
      size: 20,
      bold: true,
      fontWeight: 700,
      textTransform: 'uppercase',
      widgetColor: '#f59e0b',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#ffffff',
      align: 'center'
    },
    seedContent: { kind: 'text', text: 'Lorem ipsum dolor sit amet, consectetuer adipiscing elit.' },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:3px;">
        <svg viewBox="0 0 112 64" style="width:100%;height:100%;overflow:visible;">
          <path d="M14,8 H92 V58 L74,46 H14 Z" fill="#251842"/>
          <path d="M94,11 H98 V60 M70,51 H19" fill="none" stroke="#f59e0b" stroke-width="2.2" stroke-dasharray="14 5 2 5" stroke-linecap="round"/>
          <text x="53" y="27" text-anchor="middle" font-size="11" font-weight="800" fill="#ffffff" font-family="Impact,sans-serif">QUOTE</text>
          <rect x="32" y="33" width="42" height="2" rx="1" fill="#ffffff" opacity="0.62"/>
        </svg>
      </div>`
  },
  {
    id: 'geo-diamond-quote',
    name: 'Geo Diamond Quote',
    sub: 'Sunburst yellow diamond + dash-dot trace',
    style: {
      shape: 'geo-diamond',
      fill: '#f6e54a',
      borderColor: '#251842',
      borderStyle: 'none',
      borderWidth: 0,
      shadow: 'none',
      font: 'bebas',
      size: 20,
      bold: true,
      fontWeight: 700,
      textTransform: 'uppercase',
      widgetColor: '#251842',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#251842',
      align: 'center'
    },
    seedContent: { kind: 'text', text: 'Lorem ipsum dolor sit amet, consectetuer adipiscing elit.' },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:3px;">
        <svg viewBox="0 0 112 64" style="width:100%;height:100%;overflow:visible;">
          <polygon points="52,5 86,32 52,59 18,32" fill="#f6e54a"/>
          <path d="M57,7 L93,33 L57,61" fill="none" stroke="#251842" stroke-width="2.2" stroke-dasharray="14 5 2 5" stroke-linecap="round"/>
          <text x="52" y="32" text-anchor="middle" font-size="10.5" font-weight="800" fill="#251842" font-family="Impact,sans-serif">QUOTE</text>
          <rect x="36" y="38" width="32" height="2" rx="1" fill="#251842" opacity="0.62"/>
        </svg>
      </div>`
  },
  {
    id: 'pastel-memo-pad',
    name: 'Pastel Memo Pad',
    sub: 'Coral dot-grid & mint graph tear-strip pads',
    style: {
      shape: 'memo-dotgrid',
      fill: '#f8f9fb',
      borderColor: '#e2e6ec',
      borderStyle: 'solid',
      borderWidth: 1,
      shadow: 'soft',
      font: 'sans',
      size: 14,
      bold: true,
      fontWeight: 800,
      widgetColor: '#f38d8c',
      headerStyle: 'memo-strip',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#1f2229',
      align: 'left'
    },
    siblingPalette: [
      { shape: 'memo-dotgrid', widgetColor: '#f38d8c' },
      { shape: 'memo-graph', widgetColor: '#6ab499' }
    ],
    seedContent: { kind: 'text', text: '' },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;gap:6px;padding:4px;">
        <div style="width:46px;height:52px;background:#f8f9fb;border:1px solid #d9dee7;box-shadow:0 2px 5px rgba(0,0,0,0.08);overflow:hidden;">
          <div style="background:#f38d8c;border-bottom:1.5px dashed #1f2229;padding:2px 4px;font-size:6.5px;font-weight:800;color:#111;">memo.</div>
          <div style="height:36px;background-image:radial-gradient(#9ca3af 0.7px, transparent 0.7px);background-size:6px 6px;"></div>
        </div>
        <div style="width:46px;height:52px;background:#f8f9fb;border:1px solid #d9dee7;box-shadow:0 2px 5px rgba(0,0,0,0.08);overflow:hidden;">
          <div style="background:#6ab499;border-bottom:1.5px dashed #1f2229;padding:2px 4px;font-size:6.5px;font-weight:800;color:#111;">memo.</div>
          <div style="height:36px;background-image:linear-gradient(to right,#d1d5db 0.5px,transparent 0.5px),linear-gradient(to bottom,#d1d5db 0.5px,transparent 0.5px);background-size:7px 7px;"></div>
        </div>
      </div>`
  },
  {
    id: 'monthly-habit-card',
    name: 'Monthly Checklist',
    sub: 'Mint stationery card + 30-day clickable grid',
    style: {
      shape: 'sharp',
      fill: '#b2dbc2',
      borderColor: '#9bc9ad',
      borderStyle: 'none',
      borderWidth: 0,
      shadow: 'soft',
      font: 'sans',
      size: 13,
      bold: true,
      fontWeight: 800,
      textTransform: 'uppercase',
      letterSpacing: 'wide',
      widgetColor: '#f3c49d',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#18241d',
      align: 'center'
    },
    seedBlocks: [
      { id: 'tpl_m30', kind: 'widget', widgetType: 'monthly-30', widgetColor: '#f3c49d', metaLeft: '', metaRight: '', doneDays: [1, 2, 3] }
    ],
    blockOrder: ['head', 'tpl_m30'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;">
        <div style="width:100%;height:54px;background:#b2dbc2;padding:5px 6px;display:flex;flex-direction:column;gap:4px;box-shadow:0 2px 5px rgba(0,0,0,0.08);">
          <div style="font-size:6.5px;font-weight:800;color:#18241d;text-align:center;letter-spacing:0.06em;">MONTHLY CHECKLIST</div>
          <div style="height:7px;border:0.9px solid #2b2f36;background:#fdf9e8;display:flex;"><span style="width:20%;background:#f3c49d;border-right:0.8px solid #2b2f36;"></span></div>
          <div style="display:grid;grid-template-columns:repeat(10,1fr);gap:2px;">
            ${Array.from({ length: 20 }, (_, i) => `<span style="height:6px;border-radius:50%;background:${i < 4 ? '#2f7d57' : '#fff'};border:0.6px solid #6b7280;"></span>`).join('')}
          </div>
        </div>
      </div>`
  },
  {
    id: 'weekly-habit-card',
    name: 'Weekly Tracker',
    sub: 'Warm taupe card + MON–SUN interactive pills',
    style: {
      shape: 'sharp',
      fill: '#bda996',
      borderColor: '#a89380',
      borderStyle: 'none',
      borderWidth: 0,
      shadow: 'soft',
      font: 'sans',
      size: 13,
      bold: true,
      fontWeight: 800,
      textTransform: 'uppercase',
      letterSpacing: 'wide',
      widgetColor: '#ebd9be',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#4c3e35',
      align: 'center'
    },
    seedBlocks: [
      { id: 'tpl_wpills', kind: 'widget', widgetType: 'weekly-pills', widgetColor: '#ebd9be', metaLeft: '', metaRight: '', doneDays: [0, 1] }
    ],
    blockOrder: ['head', 'tpl_wpills'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;">
        <div style="width:100%;height:50px;background:#bda996;padding:6px;display:flex;flex-direction:column;gap:5px;box-shadow:0 2px 5px rgba(0,0,0,0.08);">
          <div style="font-size:6.5px;font-weight:800;color:#4c3e35;text-align:center;letter-spacing:0.06em;">WEEKLY TRACKER</div>
          <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px;">
            ${['M','T','W','T','F','S','S'].map((d, i) => `<span style="height:13px;border-radius:3px;background:${i < 3 ? '#594b42' : '#e6dfd8'};color:${i < 3 ? '#fff' : '#594b42'};border:0.8px solid #594b42;font-size:5.5px;font-weight:700;display:flex;align-items:center;justify-content:center;">${d}</span>`).join('')}
          </div>
          <div style="height:7px;border:0.8px solid #4c3e35;background:#fdf9e8;"></div>
        </div>
      </div>`
  },
  {
    id: 'top-3-goals',
    name: 'Top 3 Goals',
    sub: 'Coral card + rounded 3-column dot-grid goals',
    style: {
      shape: 'sharp',
      fill: '#f09a86',
      borderColor: '#e58873',
      borderStyle: 'none',
      borderWidth: 0,
      shadow: 'soft',
      font: 'sans',
      size: 14,
      bold: true,
      fontWeight: 800,
      textTransform: 'uppercase',
      letterSpacing: 'wide',
      widgetColor: '#ffffff',
      textTint: 'title-accent',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#ffffff',
      align: 'center'
    },
    seedBlocks: [
      { id: 'tpl_g_t1', kind: 'textbox', text: '', placeholder: '', height: 66, overflow: 'grow', blockPattern: 'dotgrid', blockBorder: 'none', blockRadius: 'sharp' },
      { id: 'tpl_g_t2', kind: 'textbox', text: '', placeholder: '', height: 66, overflow: 'grow', blockPattern: 'dotgrid', blockBorder: 'none', blockRadius: 'sharp' },
      { id: 'tpl_g_t3', kind: 'textbox', text: '', placeholder: '', height: 66, overflow: 'grow', blockPattern: 'dotgrid', blockBorder: 'none', blockRadius: 'sharp' },
      { id: 'tpl_g_c1', kind: 'container', title: '', flow: 'vertical', collapsed: false, blockBorder: 'none', containerPad: 'none', containerHeader: 'num-cell', containerBadge: '1', containerAccent: '#e98a75', children: ['tpl_g_t1'] },
      { id: 'tpl_g_c2', kind: 'container', title: '', flow: 'vertical', collapsed: false, blockBorder: 'none', containerPad: 'none', containerHeader: 'num-cell', containerBadge: '2', containerAccent: '#e98a75', children: ['tpl_g_t2'] },
      { id: 'tpl_g_c3', kind: 'container', title: '', flow: 'vertical', collapsed: false, blockBorder: 'none', containerPad: 'none', containerHeader: 'num-cell', containerBadge: '3', containerAccent: '#e98a75', children: ['tpl_g_t3'] },
      { id: 'tpl_t3g', kind: 'container', title: '', flow: 'horizontal', collapsed: false, locked: true, blockBg: '#ffffff', blockBorder: 'ink', blockBorderColor: '#2b2f36', blockRadius: 'round', containerPad: 'none', containerHeader: 'hidden', containerDividers: true, children: ['tpl_g_c1', 'tpl_g_c2', 'tpl_g_c3'] }
    ],
    blockOrder: ['head', 'tpl_t3g'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;">
        <div style="width:100%;height:52px;background:#f09a86;padding:5px 6px;display:flex;flex-direction:column;gap:4px;box-shadow:0 2px 5px rgba(0,0,0,0.08);">
          <div style="font-size:7.5px;font-weight:800;color:#ffffff;text-align:center;letter-spacing:0.06em;">TOP 3 GOALS</div>
          <div style="flex:1;background:#ffffff;border:1px solid #2b2f36;border-radius:5px;display:grid;grid-template-columns:repeat(3,1fr);overflow:hidden;">
            <span style="border-right:0.8px solid #2b2f36;font-size:6px;font-weight:800;color:#f09a86;padding:2px 3px;">1</span>
            <span style="border-right:0.8px solid #2b2f36;font-size:6px;font-weight:800;color:#f09a86;padding:2px 3px;">2</span>
            <span style="font-size:6px;font-weight:800;color:#f09a86;padding:2px 3px;">3</span>
          </div>
        </div>
      </div>`
  },
  {
    id: 'password-keeper',
    name: 'Password Keeper',
    sub: 'Powder blue card + white dashed rule & pill fields',
    style: {
      shape: 'sharp',
      fill: '#bed6eb',
      borderColor: '#abc6e0',
      borderStyle: 'none',
      borderWidth: 0,
      shadow: 'soft',
      font: 'sans',
      size: 15,
      bold: true,
      fontWeight: 800,
      widgetColor: '#ffffff',
      textTint: 'title-accent',
      headerStyle: 'dashed-center',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#ffffff',
      align: 'center'
    },
    seedBlocks: [
      { id: 'tpl_cred', kind: 'widget', widgetType: 'cred-fields', widgetColor: '#ffffff', metaLeft: '', metaRight: '' }
    ],
    blockOrder: ['head', 'tpl_cred'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;">
        <div style="width:100%;height:52px;background:#bed6eb;padding:5px 7px;display:flex;flex-direction:column;gap:4px;box-shadow:0 2px 5px rgba(0,0,0,0.08);">
          <div style="font-size:7.5px;font-weight:800;color:#ffffff;text-align:center;border-bottom:1.2px dashed #ffffff;padding-bottom:2px;">Password Keeper</div>
          <div style="display:flex;align-items:center;gap:4px;"><span style="font-size:5px;font-weight:700;color:#ffffff;">USER</span><span style="flex:1;height:8px;background:rgba(255,255,255,0.7);border-radius:2px;"></span></div>
          <div style="display:flex;align-items:center;gap:4px;"><span style="font-size:5px;font-weight:700;color:#ffffff;">PASS</span><span style="flex:1;height:8px;background:rgba(255,255,255,0.7);border-radius:2px;"></span></div>
        </div>
      </div>`
  },
  {
    id: 'pastel-checklist-card',
    name: 'Pastel Checklist',
    sub: 'Blush stationery card + ruled square checklist',
    style: {
      shape: 'sharp',
      fill: '#ecc9cb',
      borderColor: '#dfb6b9',
      borderStyle: 'none',
      borderWidth: 0,
      shadow: 'soft',
      font: 'sans',
      size: 14,
      bold: true,
      fontWeight: 800,
      textTransform: 'uppercase',
      letterSpacing: 'wide',
      widgetColor: '#5c9b8a',
      textTint: 'title-accent',
      headerStyle: 'none',
      badgeMode: 'none',
      checkStyle: 'pastel-ruled',
      checkColor: '#5c9b8a',
      progressMode: 'none',
      textColor: '#3d3334',
      align: 'center'
    },
    seedSubtitle: 'SHOPPING | FOOD | FREESTYLE | STUDY | MOVIE',
    seedBlocks: [
      { id: 'tpl_pc1', kind: 'textbox', paragraph: true, lineType: 'check', done: false, text: '', placeholder: '' },
      { id: 'tpl_pc2', kind: 'textbox', paragraph: true, lineType: 'check', done: false, text: '', placeholder: '' },
      { id: 'tpl_pc3', kind: 'textbox', paragraph: true, lineType: 'check', done: false, text: '', placeholder: '' },
      { id: 'tpl_pc4', kind: 'textbox', paragraph: true, lineType: 'check', done: false, text: '', placeholder: '' },
      { id: 'tpl_pc5', kind: 'textbox', paragraph: true, lineType: 'check', done: false, text: '', placeholder: '' },
      { id: 'tpl_pc6', kind: 'textbox', paragraph: true, lineType: 'check', done: false, text: '', placeholder: '' },
      { id: 'tpl_pc_grp', kind: 'container', listType: 'check', checkStyle: 'pastel-ruled', checkColor: '#5c9b8a', title: '', flow: 'vertical', collapsed: false, children: ['tpl_pc1', 'tpl_pc2', 'tpl_pc3', 'tpl_pc4', 'tpl_pc5', 'tpl_pc6'] }
    ],
    blockOrder: ['head', 'subtitle', 'tpl_pc_grp'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;">
        <div style="width:68px;height:56px;background:#ecc9cb;padding:5px 6px;display:flex;flex-direction:column;gap:3px;box-shadow:0 2px 5px rgba(0,0,0,0.08);">
          <div style="font-size:7px;font-weight:800;color:#5c9b8a;text-align:center;letter-spacing:0.06em;">CHECKLIST</div>
          ${[0,1,2,3].map(() => `<div style="display:flex;align-items:center;gap:4px;border-bottom:0.7px solid rgba(61,51,52,0.35);padding-bottom:2px;"><span style="width:5.5px;height:5.5px;background:#fff;border-radius:1px;"></span></div>`).join('')}
        </div>
      </div>`
  },
  {
    id: 'slate-todo-card',
    name: 'Slate To-Do List',
    sub: 'Light top header band + slate ruled checklist',
    style: {
      shape: 'sharp',
      fill: '#c4d0db',
      borderColor: '#5c6d7e',
      borderStyle: 'none',
      borderWidth: 0,
      shadow: 'soft',
      font: 'sans',
      size: 15,
      bold: true,
      fontWeight: 700,
      widgetColor: '#f3f5f7',
      headerStyle: 'band-tint',
      badgeMode: 'none',
      checkStyle: 'pastel-ruled',
      checkColor: '#4b647d',
      progressMode: 'none',
      textColor: '#657789',
      align: 'center'
    },
    seedBlocks: [
      { id: 'tpl_st1', kind: 'textbox', paragraph: true, lineType: 'check', done: false, text: '', placeholder: '' },
      { id: 'tpl_st2', kind: 'textbox', paragraph: true, lineType: 'check', done: false, text: '', placeholder: '' },
      { id: 'tpl_st3', kind: 'textbox', paragraph: true, lineType: 'check', done: false, text: '', placeholder: '' },
      { id: 'tpl_st4', kind: 'textbox', paragraph: true, lineType: 'check', done: false, text: '', placeholder: '' },
      { id: 'tpl_st5', kind: 'textbox', paragraph: true, lineType: 'check', done: false, text: '', placeholder: '' },
      { id: 'tpl_st6', kind: 'textbox', paragraph: true, lineType: 'check', done: false, text: '', placeholder: '' },
      { id: 'tpl_st_grp', kind: 'container', listType: 'check', checkStyle: 'pastel-ruled', checkColor: '#4b647d', title: '', flow: 'vertical', collapsed: false, children: ['tpl_st1', 'tpl_st2', 'tpl_st3', 'tpl_st4', 'tpl_st5', 'tpl_st6'] }
    ],
    blockOrder: ['head', 'tpl_st_grp'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;">
        <div style="width:68px;height:56px;background:#c4d0db;display:flex;flex-direction:column;box-shadow:0 2px 5px rgba(0,0,0,0.08);overflow:hidden;">
          <div style="background:#f3f5f7;padding:3px 0;text-align:center;font-size:6.5px;font-weight:700;color:#8d9cac;border-bottom:1px solid #6b7d90;">to do list</div>
          <div style="padding:4px 6px;display:flex;flex-direction:column;gap:3px;">
            ${[0,1,2,3].map(() => `<div style="display:flex;align-items:center;gap:4px;border-bottom:0.7px solid rgba(37,51,66,0.38);padding-bottom:2px;"><span style="width:5.5px;height:5.5px;background:#fff;border-radius:1px;"></span></div>`).join('')}
          </div>
        </div>
      </div>`
  },
  {
    id: 'money-tracker-card',
    name: 'Money Tracker',
    sub: 'Lavender budget card + ledger & TOTAL highlight',
    style: {
      shape: 'sharp',
      fill: '#d6ceee',
      borderColor: '#c3b8e3',
      borderStyle: 'none',
      borderWidth: 0,
      shadow: 'soft',
      font: 'sans',
      size: 13,
      bold: true,
      fontWeight: 800,
      widgetColor: '#fbf3bd',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#1f1d2b',
      align: 'left'
    },
    seedTable: {
      style: 'ledger',
      rows: [
        ['ITEM', 'DATE', 'PRICE'],
        ['', '', ''],
        ['', '', ''],
        ['', '', ''],
        ['', '', ''],
        ['', '', ''],
        ['TOTAL', '', '']
      ],
      colWidths: [52, 22, 26],
      rowHeights: [20, 20, 20, 20, 20, 20, 22]
    },
    blockOrder: ['head', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;">
        <div style="width:74px;height:56px;background:#d6ceee;padding:4px 5px;display:flex;flex-direction:column;gap:3px;box-shadow:0 2px 5px rgba(0,0,0,0.08);">
          <div style="font-size:6px;font-weight:800;color:#1f1d2b;">money tracker.</div>
          <div style="flex:1;background:#fff;border:0.9px solid #2b2f36;display:flex;flex-direction:column;">
            <div style="height:7px;border-bottom:0.7px solid #4b525e;font-size:4.5px;font-weight:700;display:flex;align-items:center;justify-content:space-around;"><span>ITEM</span><span>DATE</span><span>$</span></div>
            <div style="flex:1;border-bottom:0.7px solid #4b525e;"></div>
            <div style="height:8px;display:flex;font-size:4.5px;font-weight:800;"><span style="flex:1;padding-left:2px;">TOTAL</span><span style="width:32%;background:#fbf3bd;border-left:0.7px solid #4b525e;"></span></div>
          </div>
        </div>
      </div>`
  },
  {
    id: 'meal-plan-card',
    name: 'Meal Plan',
    sub: 'Pastel lime card + 4 meal pills & water cups',
    style: {
      shape: 'sharp',
      fill: '#d4ebb4',
      borderColor: '#bfdb99',
      borderStyle: 'none',
      borderWidth: 0,
      shadow: 'soft',
      font: 'sans',
      size: 13,
      bold: true,
      fontWeight: 800,
      textTransform: 'uppercase',
      letterSpacing: 'wide',
      widgetColor: '#69b7e8',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#1f2818',
      align: 'center'
    },
    seedBlocks: [
      {
        id: 'tpl_meal',
        kind: 'widget',
        widgetType: 'meal-plan',
        widgetColor: '#d4ebb4',
        meals: [
          { label: 'breakfast', text: '', cups: 0 },
          { label: 'lunch', text: '', cups: 0 },
          { label: 'dinner', text: '', cups: 0 },
          { label: 'snack', text: '', cups: 0 }
        ]
      }
    ],
    blockOrder: ['head', 'tpl_meal'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;">
        <div style="width:74px;height:56px;background:#d4ebb4;padding:4px 5px;display:flex;flex-direction:column;gap:2.5px;box-shadow:0 2px 5px rgba(0,0,0,0.08);">
          <div style="font-size:6px;font-weight:800;color:#1f2818;text-align:center;">MEAL PLAN</div>
          ${['breakfast','lunch','dinner'].map(() => `<div style="flex:1;background:#fff;border:0.8px solid #2b2f36;border-radius:6px;display:flex;overflow:hidden;"><span style="flex:1;"></span><span style="width:14px;border-left:0.7px solid #2b2f36;background:#eef8ff;"></span></div>`).join('')}
        </div>
      </div>`
  },
  {
    id: 'pastel-review-card',
    name: 'Review Card',
    sub: 'Butter yellow card + 2×3 categories, detail box & 5-star bar',
    style: {
      shape: 'sharp',
      fill: '#f0db91',
      borderColor: '#dec574',
      borderStyle: 'none',
      borderWidth: 0,
      shadow: 'soft',
      font: 'sans',
      size: 14,
      bold: true,
      fontWeight: 800,
      widgetColor: '#f59e0b',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#262114',
      align: 'left'
    },
    seedBlocks: [
      { id: 'tpl_rev_sheet', kind: 'widget', widgetType: 'review-sheet', widgetColor: '#f59e0b', selectedCats: [], detail: '', dateVal: '', ratingVal: 0 }
    ],
    blockOrder: ['head', 'tpl_rev_sheet'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;">
        <div style="width:74px;height:56px;background:#f0db91;padding:4px 5px;display:flex;flex-direction:column;gap:3px;box-shadow:0 2px 5px rgba(0,0,0,0.08);">
          <div style="font-size:6.5px;font-weight:800;color:#262114;border-bottom:0.8px solid #262114;padding-bottom:1px;">Review</div>
          <div style="flex:1;background:#ffffff;"></div>
          <div style="height:8px;border:0.8px solid #262114;display:flex;align-items:center;justify-content:space-between;padding:0 3px;font-size:5px;font-weight:700;"><span>DATE</span><span>☆☆☆☆☆</span></div>
        </div>
      </div>`
  },
  {
    id: 'series-watch-card',
    name: 'Series To Watch',
    sub: 'Split cream/pink spread + poster frame & 5-diamond rating',
    style: {
      shape: 'series-spread',
      fill: '#fceee9',
      borderColor: '#e8cbd0',
      borderStyle: 'none',
      borderWidth: 0,
      shadow: 'soft',
      font: 'sans',
      size: 13,
      bold: true,
      fontWeight: 800,
      widgetColor: '#3664b5',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#262522',
      align: 'left'
    },
    seedBlocks: [
      { id: 'tpl_sw_spread', kind: 'widget', widgetType: 'series-watch', widgetColor: '#3664b5', metaLeft: '', metaRight: '', detail: '', posterSrc: '', ratingVal: 0 }
    ],
    blockOrder: ['head', 'tpl_sw_spread'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;">
        <div style="width:94px;height:52px;background:linear-gradient(90deg,#fceee9 48%,#f7ced2 48%);padding:5px;display:flex;gap:5px;box-shadow:0 2px 5px rgba(0,0,0,0.08);">
          <div style="flex:1;font-size:5.5px;font-weight:800;color:#3664b5;line-height:1.15;">SERIES<br/>TO WATCH</div>
          <div style="flex:1;display:flex;flex-direction:column;gap:3px;">
            <div style="flex:1;background:#fff;border:0.8px solid #2b2f36;"></div>
            <div style="height:8px;background:#fff;border:0.8px solid #2b2f36;border-radius:99px;font-size:4.5px;text-align:center;color:#3664b5;">◇◇◇◇◇</div>
          </div>
        </div>
      </div>`
  },
  {
    id: 'this-week-card',
    name: 'This Week Grid',
    sub: 'Soft cool gray card + week pill & MONDAY–SUNDAY grid',
    style: {
      shape: 'sharp',
      fill: '#d6d8db',
      borderColor: '#c3c6cb',
      borderStyle: 'none',
      borderWidth: 0,
      shadow: 'soft',
      font: 'sans',
      size: 14,
      bold: true,
      fontWeight: 800,
      widgetColor: '#262522',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#1f2229',
      align: 'left'
    },
    seedBlocks: [
      {
        id: 'tpl_wkplan',
        kind: 'widget',
        widgetType: 'week-planner',
        widgetColor: '#2b2f36',
        weekTag: '',
        days: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'].map(label => ({ label, margin: '', text: '' }))
      }
    ],
    blockOrder: ['head', 'tpl_wkplan'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;">
        <div style="width:68px;height:56px;background:#d6d8db;padding:4px 5px;display:flex;flex-direction:column;gap:3px;box-shadow:0 2px 5px rgba(0,0,0,0.08);">
          <div style="display:flex;align-items:center;justify-content:space-between;"><span style="font-size:6px;font-weight:800;color:#1f2229;">this week.</span><span style="width:16px;height:5px;border-radius:99px;background:#fff;border:0.7px solid #2b2f36;"></span></div>
          <div style="flex:1;background:#fff;border:0.8px solid #2b2f36;display:flex;flex-direction:column;">
            ${[0,1,2,3].map(() => `<div style="flex:1;border-bottom:0.6px solid #6b7280;display:flex;"><span style="width:22%;border-right:0.6px solid #6b7280;"></span></div>`).join('')}
          </div>
        </div>
      </div>`
  },
  {
    id: 'clock-tracker-card',
    name: 'Clock Planner',
    sub: 'Warm sand stationery square + 12-hour dial',
    style: {
      shape: 'clock-card',
      fill: '#e4dfd2',
      borderColor: '#2c2b29',
      borderStyle: 'solid',
      borderWidth: 1.25,
      shadow: 'soft',
      font: 'sans',
      size: 13,
      bold: true,
      fontWeight: 700,
      widgetColor: '#2c2b29',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#2c2b29',
      align: 'center'
    },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;">
        <svg viewBox="0 0 60 60" style="width:52px;height:52px;">
          <rect x="3" y="3" width="54" height="54" fill="#e4dfd2"/>
          <circle cx="30" cy="30" r="22" fill="#ffffff" stroke="#2c2b29" stroke-width="1.3"/>
          <circle cx="30" cy="30" r="2" fill="#2c2b29"/>
          <line x1="30" y1="8" x2="30" y2="12" stroke="#2c2b29" stroke-width="1.2"/>
          <line x1="30" y1="48" x2="30" y2="52" stroke="#2c2b29" stroke-width="1.2"/>
          <line x1="8" y1="30" x2="12" y2="30" stroke="#2c2b29" stroke-width="1.2"/>
          <line x1="48" y1="30" x2="52" y2="30" stroke="#2c2b29" stroke-width="1.2"/>
        </svg>
      </div>`
  },
  {
    id: 'story-journal-card',
    name: 'Story Note',
    sub: 'Peach card + photo placeholder & lined story rules',
    style: {
      shape: 'sharp',
      fill: '#fbc295',
      borderColor: '#2c2b29',
      borderStyle: 'none',
      borderWidth: 0,
      shadow: 'soft',
      font: 'sans',
      size: 13,
      bold: true,
      fontWeight: 700,
      widgetColor: '#2c2b29',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#2c2b29',
      align: 'left'
    },
    seedBlocks: [
      { id: 'tpl_story_img', kind: 'image', src: '', height: 76, blockBg: '#fbfaf5', blockBorder: 'ink', blockBorderColor: '#2c2b29', blockRadius: 'round' },
      { id: 'tpl_story_txt', kind: 'textbox', text: '', placeholder: '', height: 112, overflow: 'grow', blockPattern: 'ruled', blockBorder: 'none', blockRadius: 'sharp' },
      { id: 'tpl_story_grp', kind: 'container', title: 'STORY', flow: 'vertical', collapsed: false, blockBorder: 'none', blockBorderColor: '#2c2b29', containerPad: 'none', containerHeader: 'bar', containerAccent: '#2c2b29', children: ['tpl_story_txt'] },
      { id: 'tpl_story_card', kind: 'container', title: '', flow: 'vertical', collapsed: false, locked: true, blockBorder: 'none', containerPad: 'none', containerHeader: 'hidden', children: ['tpl_story_img', 'tpl_story_grp'] }
    ],
    blockOrder: ['head', 'tpl_story_card'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;">
        <svg viewBox="0 0 64 64" style="width:54px;height:54px;">
          <rect x="6" y="3" width="52" height="58" fill="#fbc295"/>
          <rect x="12" y="9" width="40" height="16" rx="4" fill="#fbfaf5" stroke="#2c2b29" stroke-width="1.1"/>
          <line x1="12" y1="34" x2="52" y2="34" stroke="#2c2b29" stroke-width="0.9"/>
          <line x1="12" y1="42" x2="52" y2="42" stroke="#2c2b29" stroke-width="0.9"/>
          <line x1="12" y1="50" x2="52" y2="50" stroke="#2c2b29" stroke-width="0.9"/>
        </svg>
      </div>`
  },
  {
    id: 'time-tracker-card',
    name: 'Time Tracker',
    sub: 'Periwinkle card + vertical rail, 7 clocks & score pyramid',
    style: {
      shape: 'sharp',
      fill: '#7f98c4',
      borderColor: '#6983b0',
      borderStyle: 'none',
      borderWidth: 0,
      shadow: 'soft',
      font: 'sans',
      size: 13,
      bold: true,
      fontWeight: 800,
      textTransform: 'uppercase',
      letterSpacing: 'wide',
      widgetColor: '#fde68a',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#ffffff',
      align: 'left'
    },
    seedBlocks: [
      { id: 'tpl_tclk', kind: 'widget', widgetType: 'time-clocks', widgetColor: '#fde68a', metaLeft: '', metaRight: '', doneDays: [], ratingVal: 0 }
    ],
    blockOrder: ['head', 'tpl_tclk'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;">
        <div style="width:100%;height:52px;background:#7f98c4;padding:5px 6px;display:flex;gap:4px;box-shadow:0 2px 5px rgba(0,0,0,0.08);">
          <div style="writing-mode:vertical-rl;transform:rotate(180deg);font-size:5px;font-weight:800;color:#fff;letter-spacing:0.06em;">TIME TRACKER</div>
          <div style="flex:1;border:0.9px solid rgba(255,255,255,0.88);padding:3px;display:grid;grid-template-columns:repeat(4,1fr);gap:3px;align-items:center;justify-items:center;">
            ${[0,1,2,3,4,5,6].map(() => `<span style="width:10px;height:10px;border-radius:50%;border:0.9px solid #fff;"></span>`).join('')}
            <span style="font-size:4.5px;color:#fff;line-height:1;">◇◇<br/>◇◇◇</span>
          </div>
        </div>
      </div>`
  },
  {
    id: 'washi-callout',
    name: 'Washi Note',
    sub: 'Dotted pink washi tape + soft frame',
    style: {
      shape: 'washi-box',
      fill: '#ffffff',
      borderColor: '#262522',
      borderStyle: 'solid',
      borderWidth: 1.7,
      shadow: 'none',
      font: 'sans',
      size: 16,
      bold: true,
      fontWeight: 700,
      widgetColor: '#f8b6c4',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#262522',
      align: 'center'
    },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:3px;">
        <svg viewBox="0 0 112 64" style="width:100%;height:100%;overflow:visible;">
          <rect x="14" y="13" width="84" height="40" rx="4" fill="#d8dde4" opacity="0.55" transform="translate(2,3)"/>
          <rect x="14" y="13" width="84" height="40" rx="4" fill="#ffffff" stroke="#262522" stroke-width="1.6"/>
          <g transform="translate(20,16) rotate(-38)"><rect x="-13" y="-4.5" width="26" height="9" fill="#f8b6c4" stroke="#262522" stroke-width="1.2"/><circle cx="-5" cy="0" r="1.2" fill="#fff"/><circle cx="2" cy="0" r="1.2" fill="#fff"/></g>
          <g transform="translate(92,50) rotate(-38)"><rect x="-13" y="-4.5" width="26" height="9" fill="#f8b6c4" stroke="#262522" stroke-width="1.2"/><circle cx="-4" cy="0" r="1.2" fill="#fff"/><circle cx="4" cy="0" r="1.2" fill="#fff"/></g>
        </svg>
      </div>`
  },
  {
    id: 'sparkle-cloud-card',
    name: 'Sparkle Cloud',
    sub: 'Fluffy doodle cloud + gold 4-point star',
    style: {
      shape: 'sparkle-cloud',
      fill: '#ffffff',
      borderColor: '#262522',
      borderStyle: 'solid',
      borderWidth: 1.7,
      shadow: 'none',
      font: 'sans',
      size: 16,
      bold: true,
      fontWeight: 700,
      widgetColor: '#ffe08a',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#262522',
      align: 'center'
    },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:2px;">
        <svg viewBox="0 0 112 64" style="width:100%;height:100%;overflow:visible;">
          <path d="M22,22 C13,22 10,33 17,39 C11,46 18,56 30,54 C37,60 50,60 56,54 C65,59 79,59 86,52 C97,53 103,42 96,34 C101,24 92,15 81,18 C75,10 60,10 53,16 C45,9 29,11 22,22 Z" fill="#fce1e6" transform="translate(2.5,2.5)"/>
          <path d="M22,22 C13,22 10,33 17,39 C11,46 18,56 30,54 C37,60 50,60 56,54 C65,59 79,59 86,52 C97,53 103,42 96,34 C101,24 92,15 81,18 C75,10 60,10 53,16 C45,9 29,11 22,22 Z" fill="#ffffff" stroke="#262522" stroke-width="1.5"/>
          <path d="M94,8 Q95,15 101,16 Q95,17 94,24 Q93,17 87,16 Q93,15 94,8 Z" fill="#ffe08a" stroke="#262522" stroke-width="1.2"/>
        </svg>
      </div>`
  },
  {
    id: 'scallop-callout',
    name: 'Scallop Frame',
    sub: 'Wavy pastel blush border callout',
    style: {
      shape: 'scallop-box',
      fill: '#ffffff',
      borderColor: '#262522',
      borderStyle: 'solid',
      borderWidth: 1.65,
      shadow: 'none',
      font: 'sans',
      size: 16,
      bold: true,
      fontWeight: 700,
      widgetColor: '#f9c9d4',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#262522',
      align: 'center'
    },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;">
        <svg viewBox="0 0 112 62" style="width:100%;height:100%;overflow:visible;">
          <rect x="13" y="10" width="88" height="44" rx="8" fill="none" stroke="#f9c9d4" stroke-width="3.5" stroke-dasharray="6 2"/>
          <rect x="11" y="8" width="88" height="44" rx="8" fill="#ffffff" stroke="#262522" stroke-width="1.6"/>
        </svg>
      </div>`
  },
  {
    id: 'double-callout',
    name: 'Double Frame',
    sub: 'Minimal twin-line card + soft shadow',
    style: {
      shape: 'double-frame',
      fill: '#ffffff',
      borderColor: '#262522',
      borderStyle: 'solid',
      borderWidth: 1.65,
      shadow: 'none',
      font: 'sans',
      size: 16,
      bold: true,
      fontWeight: 700,
      widgetColor: '#d7dce2',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#262522',
      align: 'center'
    },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;">
        <svg viewBox="0 0 112 62" style="width:100%;height:100%;overflow:visible;">
          <rect x="16" y="13" width="84" height="40" rx="2.5" fill="#d7dce2" opacity="0.7"/>
          <rect x="12" y="9" width="84" height="40" rx="2.5" fill="#ffffff" stroke="#262522" stroke-width="1.6"/>
          <rect x="16" y="13" width="76" height="32" rx="1.5" fill="none" stroke="#262522" stroke-width="1.15"/>
        </svg>
      </div>`
  },
  {
    id: 'pin-banner-card',
    name: 'Pinned Banner',
    sub: 'Zigzag ribbon box + pastel pink pin',
    style: {
      shape: 'pin-banner',
      fill: '#ffffff',
      borderColor: '#262522',
      borderStyle: 'solid',
      borderWidth: 1.65,
      shadow: 'none',
      font: 'sans',
      size: 16,
      bold: true,
      fontWeight: 700,
      widgetColor: '#f9b8c8',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#262522',
      align: 'center'
    },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:3px;">
        <svg viewBox="0 0 112 64" style="width:100%;height:100%;overflow:visible;">
          <polygon points="14,22 98,22 92,32 98,42 92,50 98,56 14,56 20,46 14,36 20,28" fill="#fce1e6" transform="translate(2.5,2.5)"/>
          <polygon points="14,22 98,22 92,32 98,42 92,50 98,56 14,56 20,46 14,36 20,28" fill="#ffffff" stroke="#262522" stroke-width="1.5"/>
          <path d="M51,8 L61,8 L59,17 L62,20 L50,20 L53,17 Z" fill="#f9b8c8" stroke="#262522" stroke-width="1.3"/>
          <line x1="56" y1="20" x2="56" y2="26" stroke="#262522" stroke-width="1.5"/>
        </svg>
      </div>`
  },
  {
    id: 'corner-bracket-card',
    name: 'Corner Brackets',
    sub: 'Dashed frame + pastel pink L-brackets',
    style: {
      shape: 'corner-bracket',
      fill: '#ffffff',
      borderColor: '#262522',
      borderStyle: 'solid',
      borderWidth: 1.65,
      shadow: 'none',
      font: 'sans',
      size: 16,
      bold: true,
      fontWeight: 700,
      widgetColor: '#f9b8c8',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#262522',
      align: 'center'
    },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;">
        <svg viewBox="0 0 112 62" style="width:100%;height:100%;overflow:visible;">
          <rect x="14" y="10" width="84" height="42" fill="#ffffff" stroke="#262522" stroke-width="1.35" stroke-dasharray="4 4"/>
          <path d="M10,22 L10,7 L25,7 L25,11.5 L14.5,11.5 L14.5,22 Z" fill="#f9b8c8" stroke="#262522" stroke-width="1.2"/>
          <path d="M102,22 L102,7 L87,7 L87,11.5 L97.5,11.5 L97.5,22 Z" fill="#f9b8c8" stroke="#262522" stroke-width="1.2"/>
          <path d="M10,40 L10,55 L25,55 L25,50.5 L14.5,50.5 L14.5,40 Z" fill="#f9b8c8" stroke="#262522" stroke-width="1.2"/>
          <path d="M102,40 L102,55 L87,55 L87,50.5 L97.5,50.5 L97.5,40 Z" fill="#f9b8c8" stroke="#262522" stroke-width="1.2"/>
        </svg>
      </div>`
  },
  {
    id: 'pastel-ribbon-card',
    name: 'Pastel Ribbon',
    sub: 'Blush arched ribbon banner + tails',
    style: {
      shape: 'pastel-ribbon',
      fill: '#fce3ea',
      borderColor: '#2b2525',
      borderStyle: 'solid',
      borderWidth: 1.5,
      shadow: 'none',
      font: 'playfair',
      size: 16,
      bold: false,
      fontWeight: 600,
      widgetColor: '#f5c2d1',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#2b2525',
      align: 'center'
    },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;">
        <svg viewBox="0 0 112 56" style="width:100%;height:100%;overflow:visible;">
          <path d="M22,22 L6,24 L13,31 L6,39 L26,39 Z" fill="#f5c2d1" stroke="#2b2525" stroke-width="1.3"/>
          <path d="M90,22 L106,24 L99,31 L106,39 L86,39 Z" fill="#f5c2d1" stroke="#2b2525" stroke-width="1.3"/>
          <path d="M21,17 Q56,11 91,17 L88,36 Q56,31 24,36 Z" fill="#fce3ea" stroke="#2b2525" stroke-width="1.45"/>
        </svg>
      </div>`
  },
  {
    id: 'bow-cloud-card',
    name: 'Bow Cloud',
    sub: 'Pastel scalloped cloud + pink ribbon bow',
    style: {
      shape: 'bow-cloud',
      fill: '#ffffff',
      borderColor: '#2b2525',
      borderStyle: 'solid',
      borderWidth: 1.5,
      shadow: 'none',
      font: 'playfair',
      size: 16,
      bold: false,
      fontWeight: 600,
      widgetColor: '#f8bfd0',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#2b2525',
      align: 'center'
    },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;">
        <svg viewBox="0 0 112 56" style="width:100%;height:100%;overflow:visible;">
          <rect x="10" y="15" width="90" height="28" rx="14" fill="#fce1e8" transform="translate(2,2)"/>
          <rect x="10" y="15" width="90" height="28" rx="14" fill="#ffffff" stroke="#2b2525" stroke-width="1.45"/>
          <g transform="translate(88,16) rotate(12)"><ellipse cx="-5" cy="0" rx="5" ry="3.2" fill="#f8bfd0" stroke="#2b2525" stroke-width="1.1"/><ellipse cx="5" cy="0" rx="5" ry="3.2" fill="#f8bfd0" stroke="#2b2525" stroke-width="1.1"/><circle cx="0" cy="0" r="2" fill="#f8bfd0" stroke="#2b2525" stroke-width="1.1"/></g>
        </svg>
      </div>`
  },
  {
    id: 'torn-clip-card',
    name: 'Clipped Paper',
    sub: 'Torn notebook strip + pink paperclip',
    style: {
      shape: 'torn-clip',
      fill: '#ffffff',
      borderColor: '#2b2525',
      borderStyle: 'solid',
      borderWidth: 1.5,
      shadow: 'none',
      font: 'sans',
      size: 15,
      bold: true,
      fontWeight: 600,
      widgetColor: '#e47095',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#2b2525',
      align: 'left'
    },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;">
        <svg viewBox="0 0 112 56" style="width:100%;height:100%;overflow:visible;">
          <rect x="10" y="18" width="92" height="26" fill="#d9d5d0" opacity="0.55" transform="translate(1.5,2.5)"/>
          <rect x="10" y="18" width="92" height="26" fill="#ffffff" stroke="#2b2525" stroke-width="1.45"/>
          <path d="M21,28 L19,12 C18.5,8 25,7 25.5,11 L27,26 C27.4,29.5 22.5,30 22,26.5 L21,15" fill="none" stroke="#e47095" stroke-width="2" stroke-linecap="round"/>
        </svg>
      </div>`
  },
  {
    id: 'flower-stitch-card',
    name: 'Floral Stitch',
    sub: 'Dashed inner frame + pastel blossom',
    style: {
      shape: 'flower-stitch',
      fill: '#ffffff',
      borderColor: '#2b2525',
      borderStyle: 'solid',
      borderWidth: 1.45,
      shadow: 'none',
      font: 'playfair',
      size: 16,
      bold: false,
      fontWeight: 600,
      widgetColor: '#f8b4c9',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#2b2525',
      align: 'left'
    },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;">
        <svg viewBox="0 0 112 56" style="width:100%;height:100%;overflow:visible;">
          <rect x="8" y="14" width="90" height="28" fill="#ffffff" stroke="#2b2525" stroke-width="1.4"/>
          <rect x="12" y="18" width="82" height="20" fill="none" stroke="#2b2525" stroke-width="1" stroke-dasharray="5 3"/>
          <g transform="translate(95,30)"><circle cx="0" cy="-5" r="4" fill="#f8b4c9" stroke="#2b2525" stroke-width="1"/><circle cx="5" cy="-1" r="4" fill="#f8b4c9" stroke="#2b2525" stroke-width="1"/><circle cx="3" cy="5" r="4" fill="#f8b4c9" stroke="#2b2525" stroke-width="1"/><circle cx="-3" cy="5" r="4" fill="#f8b4c9" stroke="#2b2525" stroke-width="1"/><circle cx="-5" cy="-1" r="4" fill="#f8b4c9" stroke="#2b2525" stroke-width="1"/><circle cx="0" cy="0" r="2.8" fill="#ffe26a" stroke="#2b2525" stroke-width="1"/></g>
        </svg>
      </div>`
  },
  {
    id: 'wave-hearts-card',
    name: 'Hearts Ribbon',
    sub: 'Flowing wave banner + twin pink hearts',
    style: {
      shape: 'wave-hearts',
      fill: '#ffffff',
      borderColor: '#2b2525',
      borderStyle: 'solid',
      borderWidth: 1.5,
      shadow: 'none',
      font: 'playfair',
      size: 16,
      bold: false,
      fontWeight: 600,
      widgetColor: '#f7a6bf',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#2b2525',
      align: 'center'
    },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;">
        <svg viewBox="0 0 112 56" style="width:100%;height:100%;overflow:visible;">
          <path d="M12,18 Q36,11 60,18 T104,16 L97,29 L104,42 Q80,47 56,40 T12,41 Z" fill="#ffffff" stroke="#2b2525" stroke-width="1.45"/>
          <path d="M14,22 C14,19.5 10.5,19.5 10.5,22 C10.5,24.5 14,26.8 14,26.8 C14,26.8 17.5,24.5 17.5,22 C17.5,19.5 14,19.5 14,22 Z" fill="#f7a6bf" stroke="#2b2525" stroke-width="1"/>
        </svg>
      </div>`
  },
  {
    id: 'filmstrip-card',
    name: 'Filmstrip Banner',
    sub: 'Cinema sprocket frame card',
    style: {
      shape: 'filmstrip',
      fill: '#ffffff',
      borderColor: '#2b2525',
      borderStyle: 'solid',
      borderWidth: 1.5,
      shadow: 'none',
      font: 'space-grotesk',
      size: 15,
      bold: true,
      fontWeight: 700,
      widgetColor: '#2b2525',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#2b2525',
      align: 'center'
    },
    seedBlocks: [
      { id: 'tpl_film_img', kind: 'image', src: '', height: 84 }
    ],
    blockOrder: ['head', 'tpl_film_img'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;">
        <svg viewBox="0 0 112 56" style="width:100%;height:100%;overflow:visible;">
          <rect x="8" y="13" width="96" height="30" rx="1.5" fill="#ffffff" stroke="#2b2525" stroke-width="1.5"/>
          <line x1="21" y1="13" x2="21" y2="43" stroke="#2b2525" stroke-width="1.3"/>
          <line x1="91" y1="13" x2="91" y2="43" stroke="#2b2525" stroke-width="1.3"/>
          <rect x="12" y="16.5" width="5.5" height="4.5" rx="0.8" fill="none" stroke="#2b2525" stroke-width="1.1"/>
          <rect x="12" y="25.5" width="5.5" height="4.5" rx="0.8" fill="none" stroke="#2b2525" stroke-width="1.1"/>
          <rect x="12" y="34.5" width="5.5" height="4.5" rx="0.8" fill="none" stroke="#2b2525" stroke-width="1.1"/>
          <rect x="94.5" y="16.5" width="5.5" height="4.5" rx="0.8" fill="none" stroke="#2b2525" stroke-width="1.1"/>
          <rect x="94.5" y="25.5" width="5.5" height="4.5" rx="0.8" fill="none" stroke="#2b2525" stroke-width="1.1"/>
          <rect x="94.5" y="34.5" width="5.5" height="4.5" rx="0.8" fill="none" stroke="#2b2525" stroke-width="1.1"/>
        </svg>
      </div>`
  },
  {
    id: 'doodle-priority',
    name: 'Doodle Priority',
    sub: 'Chunky straddling tab + beige offset frame',
    style: {
      shape: 'doodle-offset',
      fill: '#ffffff',
      borderColor: '#111111',
      borderStyle: 'solid',
      borderWidth: 2.3,
      shadow: 'none',
      font: 'sans',
      size: 16,
      bold: true,
      fontWeight: 800,
      headerStyle: 'doodle-tab',
      widgetColor: '#e6d7c8',
      checkStyle: 'dotted-check',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#111111',
      align: 'center'
    },
    seedBlocks: [
      { id: 'dprio_1', kind: 'textbox', paragraph: true, lineType: 'check', checked: false, text: '', placeholder: '' },
      { id: 'dprio_2', kind: 'textbox', paragraph: true, lineType: 'check', checked: false, text: '', placeholder: '' },
      { id: 'dprio_3', kind: 'textbox', paragraph: true, lineType: 'check', checked: false, text: '', placeholder: '' },
      { id: 'dprio_list', kind: 'container', listType: 'check', checkStyle: 'dotted-check', title: '', flow: 'vertical', collapsed: false, children: ['dprio_1', 'dprio_2', 'dprio_3'] }
    ],
    blockOrder: ['head', 'dprio_list', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:3px;">
        <svg viewBox="0 0 112 66" style="width:100%;height:100%;overflow:visible;">
          <rect x="19" y="18" width="78" height="42" rx="7" fill="#e6d7c8" stroke="#111111" stroke-width="1.7"/>
          <rect x="15" y="14" width="78" height="42" rx="7" fill="#ffffff" stroke="#111111" stroke-width="1.8"/>
          <rect x="33" y="6" width="46" height="15" rx="4" fill="#e6d7c8" stroke="#111111" stroke-width="1.6"/>
          <text x="56" y="16" text-anchor="middle" font-size="7" font-weight="800" fill="#111111">PRIORITY</text>
          <line x1="25" y1="30" x2="82" y2="30" stroke="#cbd5e1" stroke-width="1.2" stroke-dasharray="2 2"/>
          <line x1="25" y1="40" x2="82" y2="40" stroke="#cbd5e1" stroke-width="1.2" stroke-dasharray="2 2"/>
          <line x1="25" y1="50" x2="82" y2="50" stroke="#cbd5e1" stroke-width="1.2" stroke-dasharray="2 2"/>
        </svg>
      </div>`
  },
  {
    id: 'alert-callout',
    name: 'Triple Alert Card',
    sub: 'Pastel brush title + triple exclamation sticker',
    style: {
      shape: 'washi-curl',
      fill: '#ffffff',
      borderColor: '#262522',
      borderStyle: 'solid',
      borderWidth: 1.6,
      shadow: 'none',
      font: 'sans',
      size: 15,
      bold: true,
      fontWeight: 700,
      headerStyle: 'brush-spark',
      widgetColor: '#fde0e4',
      icon: 'triple-alert',
      iconPos: 'top-right',
      iconStyle: 'line',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#262522',
      align: 'center'
    },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;position:relative;overflow:visible;">
        <svg viewBox="0 0 112 60" style="width:100%;height:100%;overflow:visible;">
          <rect x="10" y="14" width="90" height="36" rx="2" fill="#ffffff" stroke="#262522" stroke-width="1.5"/>
          <rect x="26" y="23" width="54" height="10" rx="5" fill="#fde0e4"/>
          <rect x="33" y="26.5" width="40" height="3" rx="1.5" fill="#262522"/>
          <g transform="translate(88,2) scale(0.56)">
            <g transform="rotate(-10 10 20)"><rect x="6" y="5" width="7" height="22" rx="3" fill="#f7b7c8" stroke="#18181b" stroke-width="2"/><circle cx="9.5" cy="34" r="3.6" fill="#f7b7c8" stroke="#18181b" stroke-width="2"/></g>
            <g transform="rotate(4 22 18)"><rect x="18" y="3" width="7.2" height="24" rx="3" fill="#f7b7c8" stroke="#18181b" stroke-width="2"/><circle cx="21.6" cy="34" r="3.6" fill="#f7b7c8" stroke="#18181b" stroke-width="2"/></g>
            <g transform="rotate(18 33 21)"><rect x="30" y="7" width="7" height="21" rx="3" fill="#f7b7c8" stroke="#18181b" stroke-width="2"/><circle cx="33.5" cy="35" r="3.6" fill="#f7b7c8" stroke="#18181b" stroke-width="2"/></g>
          </g>
        </svg>
      </div>`
  },
  {
    id: 'idea-bulb-card',
    name: 'Idea Bulb Box',
    sub: 'Continuous-line lightbulb callout box',
    style: {
      shape: 'idea-bulb',
      fill: '#ffffff',
      borderColor: '#111111',
      borderStyle: 'solid',
      borderWidth: 2,
      shadow: 'none',
      font: 'sans',
      size: 16,
      bold: true,
      fontWeight: 700,
      widgetColor: '#ffd633',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#111111',
      align: 'center'
    },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:3px;">
        <svg viewBox="0 0 112 66" style="width:100%;height:100%;overflow:visible;">
          <path d="M56,24 C63,24 67,18 66,12 C65,7 61,4 56,4 C51,4 47,7 46,12 C45,18 49,24 56,24" fill="#ffffff" stroke="#111111" stroke-width="1.6"/>
          <path d="M52,24 L60,24 M53,27 L59,27" stroke="#111111" stroke-width="1.4" stroke-linecap="round"/>
          <path d="M48,20 L16,20 Q11,20 11,25 L11,56 Q11,61 16,61 L96,61 Q101,61 101,56 L101,25 Q101,20 96,20 L64,20" fill="#ffffff" stroke="#111111" stroke-width="1.6"/>
          <rect x="30" y="34" width="52" height="3.5" rx="1.5" fill="#111111" opacity="0.65"/>
          <rect x="38" y="42" width="36" height="2.8" rx="1.4" fill="#111111" opacity="0.3"/>
        </svg>
      </div>`
  },
  {
    id: 'dotted-pill-step',
    name: 'Dotted Pill Step',
    sub: 'Pastel pill cap (1·2·3) + dotted shadow frame',
    style: {
      shape: 'dotted-pill',
      fill: '#ffffff',
      borderColor: '#111111',
      borderStyle: 'solid',
      borderWidth: 2.2,
      shadow: 'none',
      font: 'sans',
      size: 16,
      bold: true,
      fontWeight: 800,
      badgeMode: 'plain',
      badgeStyle: 'pill-cap',
      badgePos: 'left-spine',
      widgetColor: '#ffc36e',
      headerStyle: 'none',
      progressMode: 'none',
      textColor: '#111111',
      align: 'left'
    },
    siblingPalette: [
      { widgetColor: '#ffc36e' },
      { widgetColor: '#94dfff' },
      { widgetColor: '#c5b8f2' }
    ],
    sampleNote: 'Add your key step details or supporting notes right here.',
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:3px;">
        <svg viewBox="0 0 112 58" style="width:100%;height:100%;overflow:visible;">
          <rect x="8" y="13" width="98" height="36" rx="8" fill="#ffc36e"/>
          <rect x="5" y="10" width="98" height="36" rx="8" fill="#ffffff" stroke="#111111" stroke-width="1.6"/>
          <rect x="6" y="11" width="24" height="34" rx="7" fill="#ffc36e" stroke="#111111" stroke-width="1.6"/>
          <text x="18" y="33" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800">1</text>
          <rect x="37" y="19" width="46" height="3.2" rx="1.5" fill="#111111"/>
          <rect x="37" y="26.5" width="56" height="2.4" rx="1.2" fill="#111111" opacity="0.35"/>
          <rect x="37" y="32" width="42" height="2.4" rx="1.2" fill="#111111" opacity="0.28"/>
        </svg>
      </div>`
  },
  {
    id: 'yellow-arc-info',
    name: 'Gold Arc Step',
    sub: 'Yellow circle medallion + curved arc + 01–08 badge',
    style: {
      shape: 'arc-info',
      fill: '#ffffff',
      borderColor: '#161616',
      borderStyle: 'solid',
      borderWidth: 1.5,
      shadow: 'none',
      font: 'sans',
      size: 16,
      bold: true,
      fontWeight: 700,
      widgetColor: '#ffd000',
      badgeMode: 'num',
      badgeStyle: 'arc-medal',
      badgePos: 'top-right',
      icon: 'team-chat',
      iconPos: 'left-medallion',
      iconStyle: 'line',
      headerStyle: 'none',
      progressMode: 'none',
      textColor: '#161616',
      align: 'left'
    },
    siblingPalette: [
      { icon: 'team-chat', widgetColor: '#ffd000' },
      { icon: 'gears-search', widgetColor: '#ffd000' },
      { icon: 'bar-growth', widgetColor: '#ffd000' },
      { icon: 'idea-bulb', widgetColor: '#ffd000' },
      { icon: 'globe-grid', widgetColor: '#ffd000' },
      { icon: 'calendar-check', widgetColor: '#ffd000' },
      { icon: 'coin-stacks', widgetColor: '#ffd000' },
      { icon: 'team-group', widgetColor: '#ffd000' }
    ],
    sampleNote: 'Describe this milestone or insight in a concise paragraph.',
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:3px;">
        <svg viewBox="0 0 112 58" style="width:100%;height:100%;overflow:visible;">
          <path d="M22,8 L96,8 C104,17 104,41 96,50 L22,50 Z" fill="#ffffff" stroke="#161616" stroke-width="1.2"/>
          <path d="M97,10 C105,19 105,39 97,48" fill="none" stroke="#161616" stroke-width="1.35" stroke-linecap="round"/>
          <circle cx="19" cy="29" r="16" fill="#ffd000"/>
          <circle cx="19" cy="26" r="3.5" fill="none" stroke="#161616" stroke-width="1.3"/>
          <path d="M13,35 C13,31.5 25,31.5 25,35" fill="none" stroke="#161616" stroke-width="1.3"/>
          <circle cx="98" cy="11" r="7" fill="#ffd000"/>
          <text x="98" y="13.8" text-anchor="middle" fill="#161616" font-size="6.5" font-weight="800">01</text>
          <rect x="41" y="21" width="38" height="3.2" rx="1.5" fill="#161616"/>
          <rect x="41" y="28" width="48" height="2.2" rx="1.1" fill="#161616" opacity="0.35"/>
          <rect x="41" y="33.5" width="36" height="2.2" rx="1.1" fill="#161616" opacity="0.28"/>
        </svg>
      </div>`
  },
  {
    id: 'organic-quote',
    name: 'Organic Quote',
    sub: 'Pebble quote blob + gold contour + quote marks',
    style: {
      shape: 'organic-blob',
      fill: '#9c6b3b',
      borderColor: '#c9a96e',
      borderStyle: 'solid',
      borderWidth: 1.4,
      shadow: 'none',
      font: 'playfair',
      size: 16,
      bold: false,
      fontWeight: 500,
      headerStyle: 'quote-marks',
      widgetColor: '#f2d394',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#fffaf4',
      align: 'center'
    },
    siblingPalette: [
      { fill: '#9c6b3b', textColor: '#fffaf4', widgetColor: '#f2d394', borderColor: '#c9a96e' },
      { fill: '#e08963', textColor: '#ffffff', widgetColor: '#fff0e3', borderColor: '#c9a96e' },
      { fill: '#ffffff', textColor: '#4b433c', widgetColor: '#c9a96e', borderColor: '#c9a96e' },
      { fill: '#e06666', textColor: '#ffffff', widgetColor: '#fde8e8', borderColor: '#c9a96e' },
      { fill: '#fde2e4', textColor: '#4a3728', widgetColor: '#8a613c', borderColor: '#c9a96e' }
    ],
    sampleNote: 'Let it go and make space for what matters next.',
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:2px;">
        <svg viewBox="0 0 112 64" style="width:100%;height:100%;overflow:visible;">
          <path d="M22,12 C42,4 78,6 94,19 C108,31 104,50 86,56 C64,63 32,60 16,49 C4,40 6,19 22,12 Z" fill="#9c6b3b"/>
          <path d="M22,12 C42,4 78,6 94,19 C108,31 104,50 86,56 C64,63 32,60 16,49 C4,40 6,19 22,12 Z" fill="none" stroke="#c9a96e" stroke-width="1.35" transform="translate(3,3) rotate(-2 56 32)"/>
          <text x="27" y="28" fill="#d7be8a" font-family="Georgia,serif" font-size="16" font-weight="700">“</text>
          <rect x="38" y="25" width="38" height="3" rx="1.5" fill="#ffffff"/>
          <rect x="34" y="32" width="44" height="2.4" rx="1.2" fill="#ffffff" opacity="0.65"/>
          <text x="82" y="48" fill="#d7be8a" font-family="Georgia,serif" font-size="16" font-weight="700">”</text>
        </svg>
      </div>`
  },
  {
    id: 'retro-scoop-card',
    name: 'Retro Scoop Card',
    sub: 'Scooped corner Bauhaus box + yellow header band',
    style: {
      shape: 'scoop-card',
      fill: '#f9f6f0',
      borderColor: '#162447',
      borderStyle: 'solid',
      borderWidth: 1.5,
      shadow: 'none',
      font: 'space-grotesk',
      size: 16,
      bold: true,
      fontWeight: 700,
      headerStyle: 'retro-band',
      widgetColor: '#ffd600',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#162447',
      align: 'left'
    },
    sampleNote: 'Crisp retro geometry with a bold yellow header rule and corner scoop.',
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:3px;">
        <svg viewBox="0 0 112 62" style="width:100%;height:100%;overflow:visible;">
          <rect x="14" y="13" width="84" height="40" fill="#162447"/>
          <path d="M12,10 L96,10 L96,50 L25,50 A13,13 0 0 0 12,37 Z" fill="#f9f6f0" stroke="#162447" stroke-width="1.45"/>
          <rect x="12" y="15" width="84" height="10" fill="#ffd600" stroke="#162447" stroke-width="1.2"/>
          <rect x="20" y="31" width="54" height="2.5" rx="1" fill="#162447" opacity="0.55"/>
          <rect x="20" y="37" width="42" height="2.5" rx="1" fill="#162447" opacity="0.35"/>
          <circle cx="96" cy="50" r="3" fill="#ffd600" stroke="#162447" stroke-width="1.2"/>
        </svg>
      </div>`
  },
  {
    id: 'orbit-circle-card',
    name: 'Orbit Circle',
    sub: 'Retro circular node + yellow & navy orbital rings',
    style: {
      shape: 'orbit-circle',
      fill: '#ffffff',
      borderColor: '#162447',
      borderStyle: 'solid',
      borderWidth: 1.5,
      shadow: 'none',
      font: 'space-grotesk',
      size: 16,
      bold: true,
      fontWeight: 700,
      widgetColor: '#ffd600',
      headerStyle: 'none',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#162447',
      align: 'center'
    },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:2px;">
        <svg viewBox="0 0 112 64" style="width:100%;height:100%;overflow:visible;">
          <ellipse cx="56" cy="32" rx="44" ry="15" fill="none" stroke="#ffd600" stroke-width="2" transform="rotate(-18 56 32)"/>
          <ellipse cx="56" cy="32" rx="42" ry="14" fill="none" stroke="#162447" stroke-width="1.2" transform="rotate(14 56 32)"/>
          <circle cx="56" cy="32" r="21" fill="#ffffff" stroke="#162447" stroke-width="1.5"/>
          <circle cx="92" cy="18" r="3.5" fill="#ffd600" stroke="#162447" stroke-width="1.1"/>
          <rect x="43" y="29" width="26" height="3" rx="1.5" fill="#162447"/>
          <rect x="47" y="35" width="18" height="2.2" rx="1.1" fill="#162447" opacity="0.4"/>
        </svg>
      </div>`
  },
  {
    id: 'blush-offset-step',
    name: 'Offset Step',
    sub: 'Blush offset frame + rose corner circle',
    style: {
      shape: 'offset-blush',
      fill: '#f2d8ce',
      borderColor: '#574c48',
      borderStyle: 'solid',
      borderWidth: 1.25,
      shadow: 'none',
      font: 'cormorant',
      size: 16,
      bold: false,
      fontWeight: 500,
      badgeMode: 'plain',
      badgeStyle: 'corner-circle',
      badgePos: 'top-left',
      widgetColor: '#c98c8d',
      headerStyle: 'none',
      progressMode: 'none',
      textColor: '#4e433f',
      align: 'left'
    },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:4px;">
        <svg viewBox="0 0 112 58" style="width:100%;height:100%;overflow:visible;">
          <rect x="18" y="16" width="84" height="32" rx="6" fill="#f2d8ce"/>
          <rect x="12" y="10" width="84" height="32" rx="6" fill="none" stroke="#574c48" stroke-width="1.25"/>
          <circle cx="15" cy="13" r="10.5" fill="#c98c8d"/>
          <text x="15" y="17.2" text-anchor="middle" fill="#ffffff" font-family="Georgia,serif" font-size="11">1</text>
          <rect x="30" y="23" width="46" height="3" rx="1.5" fill="#574c48" opacity="0.45"/>
        </svg>
      </div>`
  },
  {
    id: 'blush-priorities',
    name: 'Blush Priorities',
    sub: 'Notch pill + blush circles + dotted rules',
    style: {
      shape: 'rounded',
      fill: '#fdf9f2',
      borderColor: '#8d906f',
      borderStyle: 'solid',
      borderWidth: 1.35,
      shadow: 'none',
      font: 'playfair',
      size: 17,
      bold: false,
      fontWeight: 500,
      headerStyle: 'notch-pill',
      widgetColor: '#fcd8d6',
      numberStyle: 'blush-dotted',
      icon: 'check',
      iconPos: 'top-right',
      iconStyle: 'line',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#484b3a',
      align: 'center'
    },
    seedBlocks: [
      { id: 'bprio_1', kind: 'textbox', paragraph: true, lineType: 'number', text: '', placeholder: '' },
      { id: 'bprio_2', kind: 'textbox', paragraph: true, lineType: 'number', text: '', placeholder: '' },
      { id: 'bprio_3', kind: 'textbox', paragraph: true, lineType: 'number', text: '', placeholder: '' },
      { id: 'bprio_list', kind: 'container', listType: 'number', numberStyle: 'blush-dotted', title: '', flow: 'vertical', collapsed: false, children: ['bprio_1', 'bprio_2', 'bprio_3'] }
    ],
    blockOrder: ['head', 'bprio_list', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="background:#fdf9f2;border:1.25px solid #8d906f;border-radius:8px;padding:11px 7px 6px;position:relative;overflow:visible;margin-top:5px;">
        <span style="position:absolute;top:-7px;left:50%;transform:translateX(-50%);background:#fcd8d6;border:1px solid rgba(196,146,144,0.55);border-radius:5px;padding:1px 9px;font-family:Georgia,serif;font-size:7px;color:#484b3a;white-space:nowrap;">Top priorities</span>
        <span style="position:absolute;top:5px;right:6px;width:9px;height:9px;border-radius:50%;border:1px solid #8d906f;font-size:6px;color:#8d906f;display:flex;align-items:center;justify-content:center;">✓</span>
        <div style="display:flex;flex-direction:column;gap:4px;margin-top:4px;">
          <div style="display:flex;align-items:center;gap:4px;"><span style="width:9px;height:9px;border-radius:50%;background:#fad4d2;font-size:6px;color:#484b3a;display:inline-flex;align-items:center;justify-content:center;">1</span><span style="flex:1;border-bottom:1.2px dotted #cfc6b9;"></span></div>
          <div style="display:flex;align-items:center;gap:4px;"><span style="width:9px;height:9px;border-radius:50%;background:#fad4d2;font-size:6px;color:#484b3a;display:inline-flex;align-items:center;justify-content:center;">2</span><span style="flex:1;border-bottom:1.2px dotted #cfc6b9;"></span></div>
          <div style="display:flex;align-items:center;gap:4px;"><span style="width:9px;height:9px;border-radius:50%;background:#fad4d2;font-size:6px;color:#484b3a;display:inline-flex;align-items:center;justify-content:center;">3</span><span style="flex:1;border-bottom:1.2px dotted #cfc6b9;"></span></div>
        </div>
      </div>`
  },
  {
    id: 'coquette-must-do',
    name: 'Must Do List',
    sub: 'Notch pill + ribbon bow + dotted checklist',
    style: {
      shape: 'rounded',
      fill: '#fdf9f2',
      borderColor: '#8d906f',
      borderStyle: 'solid',
      borderWidth: 1.35,
      shadow: 'none',
      font: 'playfair',
      size: 17,
      bold: false,
      fontWeight: 500,
      headerStyle: 'notch-pill',
      widgetColor: '#fcd8d6',
      checkStyle: 'dotted-check',
      checkColor: '#8d906f',
      icon: 'ribbon-bow',
      iconPos: 'top-right',
      iconStyle: 'line',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#484b3a',
      align: 'center'
    },
    seedBlocks: [
      { id: 'mdo_1', kind: 'textbox', paragraph: true, lineType: 'check', done: false, text: '', placeholder: '' },
      { id: 'mdo_2', kind: 'textbox', paragraph: true, lineType: 'check', done: false, text: '', placeholder: '' },
      { id: 'mdo_3', kind: 'textbox', paragraph: true, lineType: 'check', done: false, text: '', placeholder: '' },
      { id: 'mdo_4', kind: 'textbox', paragraph: true, lineType: 'check', done: false, text: '', placeholder: '' },
      { id: 'mdo_5', kind: 'textbox', paragraph: true, lineType: 'check', done: false, text: '', placeholder: '' },
      { id: 'mdo_list', kind: 'container', listType: 'check', checkStyle: 'dotted-check', checkColor: '#8d906f', title: '', flow: 'vertical', collapsed: false, children: ['mdo_1', 'mdo_2', 'mdo_3', 'mdo_4', 'mdo_5'] }
    ],
    blockOrder: ['head', 'mdo_list', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="background:#fdf9f2;border:1.25px solid #8d906f;border-radius:8px;padding:11px 7px 5px;position:relative;overflow:visible;margin-top:5px;">
        <span style="position:absolute;top:-7px;left:50%;transform:translateX(-50%);background:#fcd8d6;border:1px solid rgba(196,146,144,0.55);border-radius:5px;padding:1px 11px;font-family:Georgia,serif;font-size:7px;color:#484b3a;white-space:nowrap;">Must do</span>
        <svg viewBox="0 0 20 20" width="12" height="12" fill="none" stroke="#e69aa7" stroke-width="1.6" stroke-linecap="round" style="position:absolute;top:4px;right:5px;"><path d="M10 9.6c-2-2.6-5.3-3.9-6.2-2.2-.9 1.6 1.5 3.6 6.2 2.2Zm0 0c2-2.6 5.3-3.9 6.2-2.2.9 1.6-1.5 3.6-6.2 2.2Z"/><path d="M10 10.2c-1.8 2.2-3.6 3.9-5.5 4.8M10 10.2c1.2 2.4 2.2 4.1 3.3 5.5"/></svg>
        <div style="display:flex;flex-direction:column;gap:3px;margin-top:3px;">
          <div style="display:flex;align-items:center;gap:4px;"><span style="width:7px;height:7px;border:1px solid #8d906f;border-radius:1.5px;"></span><span style="flex:1;border-bottom:1.1px dotted #cfc6b9;"></span></div>
          <div style="display:flex;align-items:center;gap:4px;"><span style="width:7px;height:7px;border:1px solid #8d906f;border-radius:1.5px;"></span><span style="flex:1;border-bottom:1.1px dotted #cfc6b9;"></span></div>
          <div style="display:flex;align-items:center;gap:4px;"><span style="width:7px;height:7px;border:1px solid #8d906f;border-radius:1.5px;"></span><span style="flex:1;border-bottom:1.1px dotted #cfc6b9;"></span></div>
          <div style="display:flex;align-items:center;gap:4px;"><span style="width:7px;height:7px;border:1px solid #8d906f;border-radius:1.5px;"></span><span style="flex:1;border-bottom:1.1px dotted #cfc6b9;"></span></div>
        </div>
      </div>`
  },
  {
    id: 'weekly-overview',
    name: 'Weekly Overview',
    sub: 'Tinted serif header + 7-day ruled grid',
    style: {
      shape: 'rounded',
      fill: '#f6f2ec',
      borderColor: '#d2cbc1',
      borderStyle: 'solid',
      borderWidth: 1.15,
      shadow: 'none',
      font: 'cormorant',
      size: 14,
      bold: true,
      fontWeight: 600,
      headerStyle: 'band-tint',
      widgetColor: '#ede6dd',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#4f4a44',
      align: 'center'
    },
    seedTable: {
      style: 'schedule',
      rows: [
        ['MON', ''],
        ['TUE', ''],
        ['WED', ''],
        ['THU', ''],
        ['FRI', ''],
        ['SAT', ''],
        ['SUN', '']
      ],
      colWidths: [24, 76],
      rowHeights: [36, 36, 36, 36, 36, 36, 36]
    },
    blockOrder: ['head', 'table', 'subtitle', 'note', 'widget'],
    renderMini: () => `
      <div class="card-tpl-mini" style="background:#f6f2ec;border:1px solid #d2cbc1;border-radius:5px;padding:0;gap:0;overflow:hidden;">
        <div style="background:#ede6dd;border-bottom:1px solid #d2cbc1;padding:3px 4px;text-align:center;font-family:Georgia,serif;font-size:6px;letter-spacing:0.14em;color:#4f4a44;">WEEKLY OVERVIEW</div>
        <div style="display:flex;flex-direction:column;flex:1;">
          ${['MON','TUE','WED','THU','FRI'].map(d => `<div style="display:flex;border-bottom:0.8px solid #d9d2c8;flex:1;align-items:center;"><span style="width:24%;border-right:0.8px solid #d9d2c8;font-family:Georgia,serif;font-size:5px;color:#5a544d;padding-left:3px;">${d}</span><span style="flex:1;"></span></div>`).join('')}
        </div>
      </div>`
  },
  {
    id: 'mono-priorities',
    name: 'Sparkle Priorities',
    sub: 'Ink tag + 01–03 dashed rules + ✦ stars',
    style: {
      shape: 'rounded',
      fill: '#faf7f1',
      borderColor: '#4a4742',
      borderStyle: 'solid',
      borderWidth: 1.15,
      shadow: 'none',
      font: 'sans',
      size: 12,
      bold: true,
      fontWeight: 700,
      headerStyle: 'ink-tag',
      widgetColor: '#181818',
      numberStyle: 'sparkle-dashed',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#262522',
      align: 'left'
    },
    seedBlocks: [
      { id: 'sprio_1', kind: 'textbox', paragraph: true, lineType: 'number', text: '', placeholder: '' },
      { id: 'sprio_2', kind: 'textbox', paragraph: true, lineType: 'number', text: '', placeholder: '' },
      { id: 'sprio_3', kind: 'textbox', paragraph: true, lineType: 'number', text: '', placeholder: '' },
      { id: 'sprio_list', kind: 'container', listType: 'number', numberStyle: 'sparkle-dashed', title: '', flow: 'vertical', collapsed: false, children: ['sprio_1', 'sprio_2', 'sprio_3'] }
    ],
    blockOrder: ['head', 'sprio_list', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="background:#faf7f1;border:1px solid #4a4742;border-radius:6px;padding:5px 7px;gap:4px;">
        <span style="align-self:flex-start;background:#181818;color:#fff;font-size:5.5px;font-weight:700;letter-spacing:0.12em;padding:2px 6px;border-radius:2.5px;">TOP PRIORITIES</span>
        <div style="display:flex;flex-direction:column;gap:4px;margin-top:2px;">
          ${['01.','02.','03.'].map(num => `<div style="display:flex;align-items:center;gap:3px;"><span style="font-size:6.5px;font-weight:700;color:#2f2d2a;">${num}</span><span style="flex:1;border-bottom:1px dashed #7a7772;"></span><span style="font-size:7px;color:#181818;line-height:1;">✦</span></div>`).join('')}
        </div>
      </div>`
  },
  {
    id: 'ticket-stub',
    name: 'Ticket Stub',
    sub: 'Notched ticket + yellow stub + pill rule',
    style: {
      shape: 'ticket',
      fill: '#ffffff',
      borderColor: '#111111',
      borderStyle: 'solid',
      borderWidth: 2,
      shadow: 'offset',
      shadowColor: '#ffe033',
      font: 'poppins',
      size: 16,
      bold: true,
      fontWeight: 700,
      headerStyle: 'pill-rule',
      widgetColor: '#ffe033',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#111111',
      align: 'center'
    },
    seedContent: { kind: 'text', text: POP_EDITORIAL_SAMPLE },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:2px;">
        <svg viewBox="0 0 112 64" style="width:100%;height:100%;overflow:visible;">
          <path d="M9 5H29a3 3 0 0 0 6 0H103a4 4 0 0 1 4 4V27a4.5 4.5 0 0 0 0 9V55a4 4 0 0 1-4 4H35a3 3 0 0 0-6 0H9a4 4 0 0 1-4-4V36a4.5 4.5 0 0 0 0-9V9a4 4 0 0 1 4-4Z" fill="#ffe033" transform="translate(3,3)"/>
          <path d="M9 5H29a3 3 0 0 0 6 0H103a4 4 0 0 1 4 4V27a4.5 4.5 0 0 0 0 9V55a4 4 0 0 1-4 4H35a3 3 0 0 0-6 0H9a4 4 0 0 1-4-4V36a4.5 4.5 0 0 0 0-9V9a4 4 0 0 1 4-4Z" fill="#ffffff" stroke="#111111" stroke-width="1.8"/>
          <path d="M9 5H32V59H9a4 4 0 0 1-4-4V36a4.5 4.5 0 0 0 0-9V9a4 4 0 0 1 4-4Z" fill="#ffe033" stroke="#111111" stroke-width="1.6"/>
          <line x1="32" y1="8" x2="32" y2="56" stroke="#111111" stroke-width="1.2" stroke-dasharray="1.5 3"/>
          <circle cx="18.5" cy="31" r="8" fill="#ffffff" stroke="#111111" stroke-width="1.5"/>
          <polygon points="18.5,26.2 19.9,29.5 23.4,29.7 20.6,31.9 21.5,35.3 18.5,33.4 15.5,35.3 16.4,31.9 13.6,29.7 17.1,29.5" fill="#111111"/>
          <rect x="49" y="21" width="38" height="4" rx="2" fill="#111111"/>
          <rect x="53" y="28" width="30" height="3" rx="1.5" fill="#ffe033"/>
          <rect x="44" y="36" width="48" height="2.4" rx="1" fill="#111111" opacity="0.28"/>
          <rect x="48" y="42" width="40" height="2.4" rx="1" fill="#111111" opacity="0.22"/>
        </svg>
      </div>`
  },
  {
    id: 'paperclip-folder',
    name: 'Paperclip Folder',
    sub: 'Yellow tab + wire clip + wave rule',
    style: {
      shape: 'folder-clip',
      fill: '#ffffff',
      borderColor: '#111111',
      borderStyle: 'solid',
      borderWidth: 2,
      shadow: 'offset',
      shadowColor: '#ffe033',
      font: 'poppins',
      size: 16,
      bold: true,
      fontWeight: 700,
      headerStyle: 'wave-rule',
      widgetColor: '#ffe033',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#111111',
      align: 'center'
    },
    seedContent: { kind: 'text', text: POP_EDITORIAL_SAMPLE },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:2px;">
        <svg viewBox="0 0 112 64" style="width:100%;height:100%;overflow:visible;">
          <path d="M8 6H40L47 14H104a3 3 0 0 1 3 3V56a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3Z" fill="#ffe033" transform="translate(3,3)"/>
          <path d="M8 6H40L47 14H104a3 3 0 0 1 3 3V56a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3Z" fill="#ffffff" stroke="#111111" stroke-width="1.8"/>
          <path d="M8 6H40L47 14H5V9a3 3 0 0 1 3-3Z" fill="#ffe033"/>
          <path d="M8 6H40L47 14H104a3 3 0 0 1 3 3V56a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3Z" fill="none" stroke="#111111" stroke-width="1.8"/>
          <circle cx="12" cy="10" r="1.4" fill="#ffe033" stroke="#111111" stroke-width="1"/><circle cx="18" cy="10" r="1.4" fill="#ffe033" stroke="#111111" stroke-width="1"/><circle cx="24" cy="10" r="1.4" fill="#ffe033" stroke="#111111" stroke-width="1"/>
          <path d="M88 14V27a5 5 0 0 0 10 0V12a3 3 0 0 0-6 0V25" fill="none" stroke="#111111" stroke-width="1.8" stroke-linecap="round"/>
          <rect x="33" y="25" width="42" height="4" rx="2" fill="#111111"/>
          <path d="M35 34q4-3 8 0t8 0t8 0t8 0t8 0" fill="none" stroke="#ffe033" stroke-width="2.4" stroke-linecap="round"/>
          <rect x="24" y="42" width="58" height="2.4" rx="1" fill="#111111" opacity="0.28"/>
          <rect x="30" y="48" width="46" height="2.4" rx="1" fill="#111111" opacity="0.22"/>
        </svg>
      </div>`
  },
  {
    id: 'halftone-speech',
    name: 'Halftone Speech',
    sub: 'Pop speech bubble + halftone + 3-dot rule',
    style: {
      shape: 'speech-pop',
      fill: '#ffffff',
      borderColor: '#111111',
      borderStyle: 'solid',
      borderWidth: 2,
      shadow: 'offset',
      shadowColor: '#ffe033',
      font: 'poppins',
      size: 16,
      bold: true,
      fontWeight: 700,
      headerStyle: 'dot-rule',
      widgetColor: '#ffe033',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#111111',
      align: 'center'
    },
    seedContent: { kind: 'text', text: POP_EDITORIAL_SAMPLE },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:2px;">
        <svg viewBox="0 0 112 64" style="width:100%;height:100%;overflow:visible;">
          <path d="M16 5H96a10 10 0 0 1 10 10V40a10 10 0 0 1-10 10H35L21 60L24 50H16a10 10 0 0 1-10-10V15a10 10 0 0 1 10-10Z" fill="#ffe033" transform="translate(3,3)"/>
          <path d="M16 5H96a10 10 0 0 1 10 10V40a10 10 0 0 1-10 10H35L21 60L24 50H16a10 10 0 0 1-10-10V15a10 10 0 0 1 10-10Z" fill="#ffffff" stroke="#111111" stroke-width="1.8" stroke-linejoin="round"/>
          <circle cx="96" cy="12" r="2" fill="#ffe033"/><circle cx="89" cy="12" r="1.5" fill="#ffe033"/><circle cx="96" cy="19" r="1.5" fill="#ffe033"/>
          <rect x="36" y="17" width="40" height="4" rx="2" fill="#111111"/>
          <circle cx="48" cy="26" r="2" fill="#ffe033" stroke="#111111" stroke-width="1"/><circle cx="56" cy="26" r="2" fill="#111111"/><circle cx="64" cy="26" r="2" fill="#ffe033" stroke="#111111" stroke-width="1"/>
          <rect x="26" y="34" width="60" height="2.4" rx="1" fill="#111111" opacity="0.28"/>
          <rect x="32" y="40" width="48" height="2.4" rx="1" fill="#111111" opacity="0.22"/>
        </svg>
      </div>`
  },
  {
    id: 'taped-note',
    name: 'Taped Note',
    sub: 'Stacked paper + washi tape + marker',
    style: {
      shape: 'taped-note',
      fill: '#ffffff',
      borderColor: '#111111',
      borderStyle: 'solid',
      borderWidth: 2,
      shadow: 'none',
      shadowColor: '#ffe033',
      font: 'poppins',
      size: 16,
      bold: true,
      fontWeight: 700,
      headerStyle: 'highlight',
      widgetColor: '#ffe033',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#111111',
      align: 'center'
    },
    seedContent: { kind: 'text', text: POP_EDITORIAL_SAMPLE },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:2px;">
        <svg viewBox="0 0 112 64" style="width:100%;height:100%;overflow:visible;">
          <rect x="10" y="9" width="92" height="47" rx="2" fill="#ffe033" stroke="#111111" stroke-width="1.6" transform="rotate(2.6 56 32)"/>
          <rect x="10" y="9" width="92" height="47" rx="2" fill="#ffffff" stroke="#111111" stroke-width="1.8"/>
          <line x1="22" y1="9" x2="22" y2="56" stroke="#ffe033" stroke-width="1.4"/>
          <line x1="27" y1="36" x2="86" y2="36" stroke="#ffe033" stroke-width="1" opacity="0.8"/>
          <line x1="27" y1="43" x2="86" y2="43" stroke="#ffe033" stroke-width="1" opacity="0.8"/>
          <rect x="33" y="21" width="46" height="8" rx="3" fill="#ffe033"/>
          <rect x="38" y="23.5" width="36" height="3.2" rx="1.5" fill="#111111"/>
          <rect x="-12" y="-3.5" width="24" height="7" rx="1" fill="#ffe033" stroke="#111111" stroke-width="1.3" transform="translate(14,11) rotate(-35)"/>
          <rect x="-12" y="-3.5" width="24" height="7" rx="1" fill="#ffe033" stroke="#111111" stroke-width="1.3" transform="translate(98,11) rotate(35)"/>
          <circle cx="91" cy="46" r="5.5" fill="#ffe033" stroke="#111111" stroke-width="1.4"/>
          <path d="M88.5 46l1.7 1.8 3.4-3.4" fill="none" stroke="#111111" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </div>`
  },
  {
    id: 'retro-browser',
    name: 'Retro Browser',
    sub: 'Yellow window bar + cursor + barbell rule',
    style: {
      shape: 'browser-window',
      fill: '#ffffff',
      borderColor: '#111111',
      borderStyle: 'solid',
      borderWidth: 2,
      shadow: 'offset',
      shadowColor: '#111111',
      font: 'poppins',
      size: 16,
      bold: true,
      fontWeight: 700,
      headerStyle: 'barbell-rule',
      widgetColor: '#ffe033',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#111111',
      align: 'center'
    },
    seedContent: { kind: 'text', text: POP_EDITORIAL_SAMPLE },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:2px;">
        <svg viewBox="0 0 112 64" style="width:100%;height:100%;overflow:visible;">
          <rect x="6" y="5" width="98" height="53" rx="6" fill="#111111" transform="translate(3,3)"/>
          <rect x="6" y="5" width="98" height="53" rx="6" fill="#ffffff" stroke="#111111" stroke-width="1.8"/>
          <path d="M12 5H98a6 6 0 0 1 6 6v6H6v-6a6 6 0 0 1 6-6Z" fill="#ffe033" stroke="#111111" stroke-width="1.6"/>
          <circle cx="12" cy="11" r="1.5" fill="#ffe033" stroke="#111111" stroke-width="1"/><circle cx="17" cy="11" r="1.5" fill="#ffe033" stroke="#111111" stroke-width="1"/>
          <rect x="26" y="8" width="56" height="6" rx="3" fill="#ffffff" stroke="#111111" stroke-width="1"/>
          <rect x="35" y="25" width="40" height="4" rx="2" fill="#111111"/>
          <line x1="38" y1="33" x2="72" y2="33" stroke="#111111" stroke-width="1.2"/>
          <circle cx="38" cy="33" r="2" fill="#ffe033" stroke="#111111" stroke-width="1"/><circle cx="72" cy="33" r="2" fill="#ffe033" stroke="#111111" stroke-width="1"/>
          <rect x="26" y="40" width="54" height="2.4" rx="1" fill="#111111" opacity="0.28"/>
          <polygon points="86,44 95,50 91,51 92,55 89,56 87.5,52 85,54" fill="#ffe033" stroke="#111111" stroke-width="1.2" stroke-linejoin="round"/>
        </svg>
      </div>`
  },
  {
    id: 'postage-stamp',
    name: 'Postage Stamp',
    sub: 'Perforated stamp + postmark + diamond rule',
    style: {
      shape: 'stamp',
      fill: '#ffffff',
      borderColor: '#111111',
      borderStyle: 'solid',
      borderWidth: 2,
      shadow: 'offset',
      shadowColor: '#ffe033',
      font: 'poppins',
      size: 16,
      bold: true,
      fontWeight: 700,
      headerStyle: 'diamond-rule',
      widgetColor: '#ffe033',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#111111',
      align: 'center'
    },
    seedContent: { kind: 'text', text: POP_EDITORIAL_SAMPLE },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;padding:2px;">
        <svg viewBox="0 0 112 64" style="width:100%;height:100%;overflow:visible;">
          <rect x="7" y="5" width="96" height="52" rx="2" fill="#ffe033" transform="translate(3,3)"/>
          <rect x="7" y="5" width="96" height="52" fill="#ffffff" stroke="#111111" stroke-width="1.8" stroke-dasharray="4 2.2"/>
          <rect x="13" y="11" width="84" height="40" fill="none" stroke="#ffe033" stroke-width="2.8"/>
          <rect x="16" y="14" width="78" height="34" fill="none" stroke="#111111" stroke-width="1"/>
          <circle cx="85" cy="21" r="4.5" fill="#ffffff" stroke="#111111" stroke-width="1"/>
          <rect x="35" y="24" width="40" height="4" rx="2" fill="#111111"/>
          <line x1="30" y1="32.5" x2="80" y2="32.5" stroke="#111111" stroke-width="1.2"/>
          <polygon points="55,29 58.5,32.5 55,36 51.5,32.5" fill="#ffe033" stroke="#111111" stroke-width="1.1"/>
          <rect x="28" y="40" width="52" height="2.4" rx="1" fill="#111111" opacity="0.28"/>
          <circle cx="87" cy="43" r="4.2" fill="#ffe033" stroke="#111111" stroke-width="1.2"/>
        </svg>
      </div>`
  },
  {
    id: 'pastel-tasks',
    name: 'Pastel Tasks',
    sub: 'Split-rule shelf + pastel numbered slots',
    style: {
      shape: 'sharp',
      fill: '#ffffff',
      borderColor: '#2b2f36',
      borderStyle: 'solid',
      borderWidth: 1.5,
      shadow: 'soft',
      shadowColor: '#0f1115',
      font: 'bebas',
      size: 30,
      bold: false,
      fontWeight: 400,
      textTransform: 'uppercase',
      headerStyle: 'split-rule',
      numberStyle: 'pastel-slots',
      badgeMode: 'none',
      progressMode: 'none',
      textColor: '#111111',
      align: 'center'
    },
    seedBlocks: [
      { id: 'ptask_1', kind: 'textbox', paragraph: true, lineType: 'number', text: '', placeholder: '' },
      { id: 'ptask_2', kind: 'textbox', paragraph: true, lineType: 'number', text: '', placeholder: '' },
      { id: 'ptask_3', kind: 'textbox', paragraph: true, lineType: 'number', text: '', placeholder: '' },
      { id: 'ptask_list', kind: 'container', listType: 'number', numberStyle: 'pastel-slots', title: '', flow: 'vertical', collapsed: false, children: ['ptask_1', 'ptask_2', 'ptask_3'] }
    ],
    blockOrder: ['head', 'ptask_list', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="background:#ffffff;border:1.3px solid #2b2f36;border-radius:0;box-shadow:0 3px 8px rgba(15,17,21,0.14);padding:0;gap:0;overflow:hidden;">
        <div style="display:flex;align-items:center;gap:4px;padding:4px 0 3px;border-bottom:1px solid rgba(43,47,54,0.15);box-shadow:0 2px 3px -1px rgba(15,17,21,0.12);">
          <span style="flex:1;height:1px;background:#2b2f36;"></span>
          <span style="font-family:'Bebas Neue',Impact,sans-serif;font-size:10px;letter-spacing:0.18em;color:#111111;line-height:1;">TASKS</span>
          <span style="flex:1;height:1px;background:#2b2f36;"></span>
        </div>
        <div style="display:flex;flex-direction:column;gap:3px;padding:4px 6px;">
          <div style="background:#fff69e;border:1px solid #2b2f36;padding:1px 3px;font-family:'Bebas Neue',Impact,sans-serif;font-size:7.5px;color:#111;line-height:1.25;">1.</div>
          <div style="background:#ffc0b1;border:1px solid #2b2f36;padding:1px 3px;font-family:'Bebas Neue',Impact,sans-serif;font-size:7.5px;color:#111;line-height:1.25;">2.</div>
          <div style="background:#96ffee;border:1px solid #2b2f36;padding:1px 3px;font-family:'Bebas Neue',Impact,sans-serif;font-size:7.5px;color:#111;line-height:1.25;">3.</div>
        </div>
      </div>`
  },
  {
    id: 'duotone-step',
    name: 'Duotone Step',
    sub: 'Offset # + chevron bracket + 9 colors',
    style: {
      shape: 'chevron-bracket',
      fill: '#ffffff',
      borderColor: '#2b2f36',
      borderStyle: 'solid',
      borderWidth: 1.5,
      shadow: 'none',
      shadowColor: '#2b2f36',
      font: 'outfit',
      size: 14,
      bold: true,
      fontWeight: 700,
      align: 'left',
      badgeMode: 'plain',
      badgeStyle: 'duotone',
      badgePos: 'left-spine',
      icon: 'none',
      textTint: 'title-accent',
      headerStyle: 'none',
      progressMode: 'none',
      widgetColor: '#ecc62c',
      customWidth: 336
    },
    siblingPalette: DUOTONE_STEP_PALETTE,
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    seedContent: { kind: 'text', text: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.' },
    renderMini: () => `
      <div class="card-tpl-mini" style="background:transparent;padding:4px 2px;align-items:center;justify-content:center;">
        <svg viewBox="0 0 132 46" style="width:100%;height:44px;overflow:visible;">
          <path d="M40 3H121V17L129 23L121 29V43H16" fill="#ffffff" stroke="#2b2f36" stroke-width="1.35" stroke-linecap="square" stroke-linejoin="miter"/>
          <g transform="translate(2, 2.4) scale(0.415)">
            <path d="${DUOTONE_DIGIT_PATHS['1']}" fill="#f4ce33" transform="translate(6.5, 0)"/>
            <path d="${DUOTONE_DIGIT_PATHS['1']}" fill="none" stroke="#2b2f36" stroke-width="2.9" stroke-linejoin="round"/>
          </g>
          <text x="41" y="19" font-family="'Outfit',sans-serif" font-weight="700" font-size="7.4" fill="#e5be20" letter-spacing="0.2">LOREM IPSUM</text>
          <rect x="41" y="23" width="70" height="2" rx="1" fill="#3a3f47" opacity="0.62"/>
          <rect x="41" y="28" width="64" height="2" rx="1" fill="#3a3f47" opacity="0.48"/>
          <rect x="41" y="33" width="50" height="2" rx="1" fill="#3a3f47" opacity="0.38"/>
        </svg>
      </div>`
  },
  {
    id: 'overhang-banner',
    name: 'Overhang Banner',
    sub: 'Overhang # + bold border + solid icon',
    style: {
      shape: 'sharp',
      fill: '#ffffff',
      borderColor: '#111111',
      borderStyle: 'solid',
      borderWidth: 3,
      shadow: 'none',
      shadowColor: '#0f1115',
      font: 'inter',
      size: 16,
      bold: true,
      align: 'left',
      badgeMode: 'plain',
      badgeStyle: 'overhang',
      badgePos: 'left-spine',
      icon: 'person',
      iconPos: 'right',
      iconStyle: 'solid',
      textTint: 'accent',
      headerStyle: 'none',
      progressMode: 'none',
      widgetColor: '#d83a52',
      customWidth: 370
    },
    siblingPalette: OVERHANG_BANNER_PALETTE,
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    seedContent: { kind: 'text', text: 'Structured summary aligned beside the overhang number block and right-hand silhouette emblem.' },
    renderMini: () => `
      <div class="card-tpl-mini" style="background:transparent;padding:5px 4px;align-items:center;justify-content:center;">
        <div style="position:relative;width:100%;height:42px;background:#ffffff;display:flex;align-items:center;padding:0 24px 0 34px;box-sizing:border-box;">
          <span style="position:absolute;top:-4px;bottom:-4px;left:-4px;width:30px;background:#d83a52;color:#ffffff;font-family:Inter,sans-serif;font-size:17px;font-weight:700;display:flex;align-items:center;justify-content:center;padding-left:3px;z-index:1;">1</span>
          <div style="position:relative;z-index:2;display:flex;flex-direction:column;gap:2.5px;width:100%;">
            <div style="font-size:6.8px;font-weight:700;color:#d83a52;line-height:1;">Lorem Ipsum</div>
            <div style="height:2px;width:90%;background:#d83a52;opacity:0.45;border-radius:1px;"></div>
            <div style="height:2px;width:78%;background:#d83a52;opacity:0.35;border-radius:1px;"></div>
            <div style="height:2px;width:62%;background:#d83a52;opacity:0.28;border-radius:1px;"></div>
          </div>
          <svg viewBox="0 0 20 20" style="position:absolute;right:5px;top:50%;transform:translateY(-50%);width:15px;height:15px;fill:#d83a52;z-index:2;"><path d="M10 2.7a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2Zm0 8.5c3.5 0 6.2 2.1 6.7 5.4.1.6-.3 1.1-.9 1.1H4.2c-.6 0-1-.5-.9-1.1.5-3.3 3.2-5.4 6.7-5.4Z"/></svg>
          <span style="position:absolute;inset:0;border:2px solid #111111;pointer-events:none;z-index:3;"></span>
        </div>
      </div>`
  },
  {
    id: 'editorial-yellow',
    name: 'Yellow Editorial',
    sub: 'Gold title band + wireframe shift',
    style: { shape: 'rounded', fill: '#faf9f5', borderColor: '#0f1115', borderStyle: 'solid', borderWidth: 1.5, shadow: 'shift', shadowColor: '#0f1115', font: 'space-grotesk', bold: true, headerStyle: 'banner', headerPos: 'top', widgetColor: '#facc15', badgeMode: 'none', progressMode: 'none', icon: 'none', align: 'left' },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    seedContent: { kind: 'text', text: 'Core editorial insight framed in high-contrast print hierarchy.' },
    renderMini: () => `
      <div class="card-tpl-mini" style="background:#faf9f5;border:1.5px solid #0f1115;border-radius:7px 7px 14px 7px;box-shadow:3px 3px 0 #0f1115;padding:5px 6px;gap:4px;">
        <div style="background:#facc15;color:#0f1115;font-weight:800;font-size:7px;letter-spacing:0.06em;padding:2.5px 5px;border-radius:3px;border-top:1px solid #0f1115;border-bottom:1px solid #0f1115;">EDITORIAL</div>
        <div style="height:3px;width:82%;background:#0f1115;opacity:0.22;border-radius:2px;"></div>
        <div style="height:3px;width:64%;background:#0f1115;opacity:0.16;border-radius:2px;"></div>
      </div>`
  },
  {
    id: 'midnight-gold',
    name: 'Midnight Gold',
    sub: 'Deep navy card + gold hairline',
    style: { shape: 'rounded', fill: '#0b396b', borderColor: '#facc15', borderStyle: 'solid', borderWidth: 2, shadow: 'shift', shadowColor: '#facc15', font: 'space-grotesk', bold: true, headerStyle: 'underline', widgetColor: '#facc15', badgeMode: 'none', progressMode: 'none', icon: 'none', align: 'left' },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    seedContent: { kind: 'text', text: 'High-contrast blueprint statement for strategic anchors.' },
    renderMini: () => `
      <div class="card-tpl-mini" style="background:#0b396b;border:1.5px solid #facc15;border-radius:8px;box-shadow:2.5px 2.5px 0 rgba(11,57,107,0.35);padding:6px 7px;gap:4px;color:#fff;">
        <div style="font-size:7px;font-weight:700;letter-spacing:0.05em;border-bottom:1.5px solid #facc15;padding-bottom:2px;width:72%;">BLUEPRINT</div>
        <div style="height:3px;width:85%;background:rgba(255,255,255,0.45);border-radius:2px;"></div>
        <div style="height:3px;width:58%;background:rgba(255,255,255,0.3);border-radius:2px;"></div>
      </div>`
  },
  {
    id: 'feature-01',
    name: '01 Feature Spec',
    sub: 'Accent bar + 01 tag + clean spec',
    style: { shape: 'rounded', fill: '#ffffff', borderColor: '#d4d8e0', borderStyle: 'solid', borderWidth: 1.5, shadow: 'soft', badgeMode: 'num', badgeStyle: 'inline', badgePos: 'inline', headerStyle: 'bar', headerPos: 'top-accent', widgetColor: '#16a34a', font: 'inter', bold: true, progressMode: 'none', icon: 'none', align: 'left' },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    seedContent: { kind: 'text', text: 'Structured feature note with numbered eyebrow index.' },
    renderMini: () => `
      <div class="card-tpl-mini" style="background:#ffffff;border:1px solid #d4d8e0;border-radius:7px;box-shadow:0 3px 8px rgba(15,17,21,0.08);padding:8px 7px 6px;gap:4px;position:relative;">
        <span style="position:absolute;top:0;left:8px;width:24px;height:3px;background:#16a34a;border-radius:0 0 3px 3px;"></span>
        <div style="display:flex;align-items:center;gap:4px;">
          <span style="background:#16a34a;color:#fff;font-size:6.5px;font-weight:800;padding:1px 4px;border-radius:99px;">01</span>
          <span style="font-size:7.5px;font-weight:700;color:#0f1115;">Feature</span>
        </div>
        <div style="height:3px;width:86%;background:#0f1115;opacity:0.18;border-radius:2px;"></div>
        <div style="height:3px;width:62%;background:#0f1115;opacity:0.12;border-radius:2px;"></div>
      </div>`
  },
  {
    id: 'media-profile',
    name: 'Media Profile',
    sub: '2-column image + notes layout',
    style: { shape: 'rounded', fill: '#ffffff', borderColor: '#0f1115', borderStyle: 'solid', borderWidth: 1.5, shadow: 'soft', font: 'inter', headerStyle: 'none', badgeMode: 'none', progressMode: 'none', align: 'left' },
    seedBlocks: [
      { id: 'blk_img', kind: 'image', src: '', height: 78 },
      { id: 'blk_txt', kind: 'textbox', text: 'Subject details & context notes', height: 72, overflow: 'grow' }
    ],
    seedRows: [
      { id: 'row_media', cols: [{ keys: ['blk_img'], weight: 0.9 }, { keys: ['blk_txt'], weight: 1.1 }] }
    ],
    blockOrder: ['head', 'row_media', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="background:#ffffff;border:1.5px solid #0f1115;border-radius:7px;padding:5px;gap:4px;">
        <div style="height:4px;width:48%;background:#0f1115;border-radius:2px;"></div>
        <div style="display:flex;gap:4px;flex:1;align-items:stretch;">
          <div style="flex:0.85;border:1px dashed #64748b;border-radius:4px;background:#f1f5f9;display:flex;align-items:center;justify-content:center;font-size:9px;color:#475569;">▣</div>
          <div style="flex:1.15;display:flex;flex-direction:column;gap:3px;justify-content:center;">
            <div style="height:3px;width:90%;background:#0f1115;opacity:0.25;border-radius:2px;"></div>
            <div style="height:3px;width:76%;background:#0f1115;opacity:0.18;border-radius:2px;"></div>
            <div style="height:3px;width:58%;background:#0f1115;opacity:0.15;border-radius:2px;"></div>
          </div>
        </div>
      </div>`
  },
  {
    id: 'split-kpi',
    name: 'Split Metric',
    sub: '2-column side-by-side stat boxes',
    style: { shape: 'rounded', fill: '#ffffff', borderColor: '#0f1115', borderStyle: 'solid', borderWidth: 1.5, shadow: 'offset', shadowColor: '#0f1115', font: 'space-grotesk', headerStyle: 'bar', headerPos: 'top', widgetColor: '#0f1115', badgeMode: 'none', progressMode: 'none', align: 'left' },
    seedBlocks: [
      { id: 'blk_kpi_a', kind: 'textbox', text: 'TARGET\n94%', height: 48, overflow: 'grow' },
      { id: 'blk_kpi_b', kind: 'textbox', text: 'STATUS\nActive', height: 48, overflow: 'grow' }
    ],
    seedRows: [
      { id: 'row_kpi', cols: [{ keys: ['blk_kpi_a'], weight: 1 }, { keys: ['blk_kpi_b'], weight: 1 }] }
    ],
    blockOrder: ['head', 'row_kpi', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="background:#ffffff;border:1.5px solid #0f1115;border-radius:7px;box-shadow:2.5px 2.5px 0 #0f1115;padding:7px 5px 5px;gap:4px;position:relative;overflow:hidden;">
        <span style="position:absolute;top:0;left:0;right:0;height:4px;background:#0f1115;"></span>
        <div style="display:flex;gap:4px;flex:1;">
          <div style="flex:1;background:#f4f5f7;border-radius:4px;padding:3px 4px;"><div style="font-size:5.5px;opacity:0.55;">TARGET</div><div style="font-size:9px;font-weight:800;">94%</div></div>
          <div style="flex:1;background:#f4f5f7;border-radius:4px;padding:3px 4px;"><div style="font-size:5.5px;opacity:0.55;">STATUS</div><div style="font-size:8px;font-weight:700;">Live</div></div>
        </div>
      </div>`
  },
  {
    id: 'quote-callout',
    name: 'Editorial Quote',
    sub: 'Bold quote marks + Playfair serif',
    style: { shape: 'rounded', fill: '#faf8f3', borderColor: '#0f1115', borderStyle: 'solid', borderWidth: 1.5, shadow: 'quote', shadowColor: '#0f1115', font: 'playfair', italic: true, headerStyle: 'none', badgeMode: 'none', progressMode: 'none', align: 'center' },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    seedContent: { kind: 'text', text: 'Clarity emerges when ideas take spatial form.' },
    renderMini: () => `
      <div class="card-tpl-mini" style="background:#faf8f3;border:1.5px solid #0f1115;border-radius:6px;padding:6px 8px;align-items:center;text-align:center;position:relative;">
        <span style="position:absolute;top:-4px;left:5px;font-family:Georgia,serif;font-size:16px;font-weight:900;line-height:1;color:#0f1115;">“</span>
        <div style="font-family:Georgia,serif;font-style:italic;font-size:8px;font-weight:700;color:#0f1115;">Quote</div>
        <div style="height:2.5px;width:74%;background:#0f1115;opacity:0.25;border-radius:2px;margin-top:3px;"></div>
        <span style="position:absolute;bottom:-8px;right:5px;font-family:Georgia,serif;font-size:16px;font-weight:900;line-height:1;color:#0f1115;">”</span>
      </div>`
  },
  {
    id: 'neon-wireframe',
    name: 'Neon Wireframe',
    sub: 'Acid lime card + offset ink frame',
    style: { shape: 'rounded', fill: '#bef264', borderColor: '#0f1115', borderStyle: 'solid', borderWidth: 2, shadow: 'shift', shadowColor: '#0f1115', font: 'syne', bold: true, headerStyle: 'none', badgeMode: 'num', badgeStyle: 'corner', badgePos: 'top-left', widgetColor: '#0f1115', progressMode: 'none', align: 'left' },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    seedContent: { kind: 'bullets', items: ['High-energy focal card', 'Graphic offset contour'] },
    renderMini: () => `
      <div class="card-tpl-mini" style="background:#bef264;border:1.5px solid #0f1115;border-radius:8px;box-shadow:3px 3px 0 #0f1115;padding:6px 7px;gap:3px;position:relative;">
        <span style="position:absolute;top:-5px;left:6px;background:#0f1115;color:#bef264;font-size:6px;font-weight:800;padding:1px 4px;border-radius:3px;">01</span>
        <div style="font-size:7.5px;font-weight:800;color:#0f1115;margin-top:2px;">GRAPHIC</div>
        <div style="height:3px;width:78%;background:#0f1115;opacity:0.35;border-radius:2px;"></div>
      </div>`
  },
  {
    id: 'pastel-cloud',
    name: 'Mind Cloud',
    sub: 'Fluffy cloud + pastel shadow + ink',
    style: { shape: 'cloud', fill: '#eff6ff', borderColor: '#0f1115', borderStyle: 'solid', borderWidth: 2, shadow: 'offset', shadowColor: '#a855f7', font: 'patrick', headerStyle: 'none', badgeMode: 'none', progressMode: 'none', align: 'center' },
    blockOrder: ['head', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="align-items:center;justify-content:center;">
        <svg viewBox="0 0 110 60" style="width:94%;height:94%;overflow:visible;">
          <path d="M26 48h58a14 14 0 0 0 4-27.4 18 18 0 0 0-34-6.6 15 15 0 0 0-24 6.5A14 14 0 0 0 26 48Z" fill="#e9d5ff" stroke="#a855f7" stroke-width="2" transform="translate(3,3)"/>
          <path d="M26 48h58a14 14 0 0 0 4-27.4 18 18 0 0 0-34-6.6 15 15 0 0 0-24 6.5A14 14 0 0 0 26 48Z" fill="#eff6ff" stroke="#0f1115" stroke-width="2"/>
          <text x="55" y="34" text-anchor="middle" font-size="9" font-weight="700" fill="#0f1115">Idea Cloud</text>
        </svg>
      </div>`
  },
  {
    id: 'idea-scorecard',
    name: 'Idea Scorecard',
    sub: 'IDEA 1 badge + 5-dot score + tasks',
    style: { shape: 'rounded', fill: '#fffdf7', borderColor: '#0f1115', borderStyle: 'solid', borderWidth: 1.5, shadow: 'offset', shadowColor: '#f59e0b', badgeMode: 'step', badgeStyle: 'pill', badgePos: 'top-left', badgePrefix: 'IDEA', headerStyle: 'highlight', widgetColor: '#f59e0b', progressMode: 'dots', ratingVal: 4, icon: 'bulb', align: 'left' },
    blockOrder: ['head', 'subtitle', 'widget', 'note', 'table'],
    seedContent: { kind: 'check', items: [{ text: 'Validate concept', done: true }, { text: 'Prototype flow', done: false }] },
    renderMini: () => `
      <div class="card-tpl-mini" style="background:#fffdf7;border:1.5px solid #0f1115;border-radius:8px;box-shadow:2.5px 2.5px 0 #f59e0b;padding:7px 6px 5px;gap:4px;position:relative;">
        <span style="position:absolute;top:-6px;left:6px;background:#f59e0b;color:#0f1115;font-size:5.8px;font-weight:800;padding:1px 5px;border-radius:99px;">IDEA 1</span>
        <div style="font-size:7.5px;font-weight:700;background:rgba(250,204,21,0.45);width:fit-content;padding:0 3px;border-radius:2px;">Concept</div>
        <div style="display:flex;gap:3px;">
          <span style="width:6px;height:6px;border-radius:50%;background:#f59e0b;"></span>
          <span style="width:6px;height:6px;border-radius:50%;background:#f59e0b;"></span>
          <span style="width:6px;height:6px;border-radius:50%;background:#f59e0b;"></span>
          <span style="width:6px;height:6px;border-radius:50%;background:#f59e0b;"></span>
          <span style="width:6px;height:6px;border-radius:50%;border:1px solid #cbd5e1;"></span>
        </div>
      </div>`
  },
  {
    id: 'data-matrix',
    name: 'Data Matrix',
    sub: 'Top bar + interactive 3×3 grid',
    style: { shape: 'rounded', fill: '#ffffff', borderColor: '#0f1115', borderStyle: 'solid', borderWidth: 1.5, shadow: 'soft', headerStyle: 'bar', headerPos: 'top', widgetColor: '#2563eb', badgeMode: 'none', progressMode: 'none', icon: 'layers', align: 'left' },
    blockOrder: ['head', 'subtitle', 'table', 'note', 'widget'],
    seedTable: { rows: [['Metric', 'Owner', 'Target'], ['Speed', 'Core', '60fps'], ['Clarity', 'UX', '100%']], colWidths: [34, 32, 34], rowHeights: [null, null, null] },
    renderMini: () => `
      <div class="card-tpl-mini" style="background:#ffffff;border:1.5px solid #0f1115;border-radius:7px;padding:7px 5px 5px;gap:3px;position:relative;overflow:hidden;">
        <span style="position:absolute;top:0;left:0;right:0;height:4px;background:#2563eb;"></span>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:1px;background:#cbd5e1;border:1px solid #cbd5e1;border-radius:3px;overflow:hidden;flex:1;">
          <span style="background:#eff6ff;"></span><span style="background:#eff6ff;"></span><span style="background:#eff6ff;"></span>
          <span style="background:#fff;"></span><span style="background:#fff;"></span><span style="background:#fff;"></span>
          <span style="background:#fff;"></span><span style="background:#fff;"></span><span style="background:#fff;"></span>
        </div>
      </div>`
  },
  {
    id: 'media-container',
    name: 'Container Group',
    sub: 'Nested group box + media slot',
    style: { shape: 'rounded', fill: '#ffffff', borderColor: '#0f1115', borderStyle: 'solid', borderWidth: 1.5, shadow: 'soft', headerStyle: 'pill-cap', headerPos: 'top-left', widgetColor: '#7c3aed', badgeMode: 'none', progressMode: 'none', align: 'left' },
    capLabel: 'GROUP',
    seedBlocks: [
      { id: 'blk_vid', kind: 'video', url: '', embedUrl: '', isDirectVideo: false, height: 112 },
      { id: 'blk_ctr', kind: 'container', title: 'Media Group', flow: 'vertical', collapsed: false, children: ['blk_vid'] }
    ],
    blockOrder: ['head', 'blk_ctr', 'subtitle', 'note', 'widget', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="background:#ffffff;border:1.5px solid #0f1115;border-radius:7px;padding:7px 5px 5px;gap:3px;position:relative;">
        <span style="position:absolute;top:-6px;left:7px;background:#7c3aed;color:#fff;font-size:5.5px;font-weight:800;padding:1px 5px;border-radius:99px;">GROUP</span>
        <div style="border:1px solid rgba(15,17,21,0.2);background:#f8fafc;border-radius:4px;padding:3px 4px;flex:1;display:flex;flex-direction:column;gap:3px;">
          <div style="font-size:5.5px;font-weight:700;opacity:0.55;">CONTAINER</div>
          <div style="flex:1;border:1px dashed #94a3b8;border-radius:3px;display:flex;align-items:center;justify-content:center;font-size:8px;color:#475569;">▶</div>
        </div>
      </div>`
  },
  {
    id: 'hud-ring',
    name: 'HUD Ring Metric',
    sub: 'Obsidian tech frame + spine + ring %',
    style: { shape: 'notched', fill: '#0f172a', borderColor: '#38bdf8', borderStyle: 'solid', borderWidth: 1.5, shadow: 'hud', shadowColor: '#38bdf8', font: 'mono', badgeMode: 'num', badgeStyle: 'strip', badgePos: 'left-spine', headerStyle: 'none', progressMode: 'ring', progressVal: 78, widgetColor: '#38bdf8', icon: 'bolt', align: 'left' },
    blockOrder: ['head', 'subtitle', 'widget', 'note', 'table'],
    renderMini: () => `
      <div class="card-tpl-mini" style="background:#0f172a;border:1.5px solid #38bdf8;border-radius:6px;padding:5px 7px 5px 15px;color:#fff;position:relative;overflow:hidden;gap:3px;">
        <span style="position:absolute;left:0;top:0;bottom:0;width:10px;background:#38bdf8;color:#0f172a;font-size:6px;font-weight:800;display:flex;align-items:center;justify-content:center;">01</span>
        <div style="font-size:6.8px;font-family:monospace;color:#e0f2fe;">TELEMETRY</div>
        <div style="display:flex;align-items:center;gap:5px;">
          <svg viewBox="0 0 24 24" style="width:16px;height:16px;"><circle cx="12" cy="12" r="8" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="3"/><circle cx="12" cy="12" r="8" fill="none" stroke="#38bdf8" stroke-width="3" stroke-dasharray="38 14" transform="rotate(-90 12 12)"/></svg>
          <span style="font-size:8px;font-weight:700;color:#38bdf8;">78%</span>
        </div>
      </div>`
  },
  {
    id: 'audio-clean',
    name: 'Clean Track',
    sub: 'Minimal card + play button + bar',
    category: 'audio',
    audioOnly: true,
    audioConfig: { navigator: 'bar', playStyle: 'soft' },
    style: { shape: 'rounded', fill: '#ffffff', borderColor: '#0f1115', borderStyle: 'solid', borderWidth: 1.5, shadow: 'soft', font: 'inter', size: 14, bold: true, align: 'left', paper: 'none', edgeCut: 'smooth', headerBand: 'none' },
    renderMini: () => `
      <div class="card-tpl-mini" style="background:#ffffff;border:1.4px solid #18181b;border-radius:8px;padding:6px 7px;gap:5px;justify-content:center;">
        <div style="display:flex;align-items:center;gap:5px;">
          <span style="width:14px;height:14px;border-radius:4px;background:#f4f4f5;color:#18181b;display:inline-flex;align-items:center;justify-content:center;font-size:6.5px;flex-shrink:0;">▶</span>
          <span style="height:3.5px;width:58%;border-radius:2px;background:#18181b;opacity:0.8;"></span>
        </div>
        <div style="height:3px;width:100%;border-radius:99px;background:#e4e4e7;position:relative;"><span style="position:absolute;left:0;top:0;bottom:0;width:44%;border-radius:99px;background:#18181b;"></span></div>
      </div>`
  },
  {
    id: 'audio-waveform',
    name: 'Studio Waveform',
    sub: 'Dark obsidian + waveform scrubber',
    category: 'audio',
    audioOnly: true,
    audioConfig: { navigator: 'waveform', playStyle: 'solid' },
    style: { shape: 'rounded', fill: '#18181b', borderColor: '#27272a', borderStyle: 'solid', borderWidth: 1.5, shadow: 'elevated', font: 'dm-sans', size: 14, bold: true, textColor: '#fafafa', align: 'left', paper: 'none', edgeCut: 'smooth', headerBand: 'none' },
    renderMini: () => `
      <div class="card-tpl-mini" style="background:#18181b;border:1.2px solid #27272a;border-radius:8px;padding:6px 7px;gap:5px;justify-content:center;color:#fff;">
        <div style="display:flex;align-items:center;gap:5px;">
          <span style="width:14px;height:14px;border-radius:99px;background:#ffffff;color:#18181b;display:inline-flex;align-items:center;justify-content:center;font-size:6px;flex-shrink:0;">▶</span>
          <span style="height:3.5px;width:54%;border-radius:2px;background:#f4f4f5;opacity:0.9;"></span>
        </div>
        <div style="display:flex;align-items:center;gap:1.5px;height:10px;">
          ${[35,62,88,48,78,100,56,42,84,68,38,72,50,30].map((h, i) => `<span style="flex:1;height:${h}%;border-radius:1px;background:${i < 6 ? '#ffffff' : 'rgba(255,255,255,0.28)'};"></span>`).join('')}
        </div>
      </div>`
  },
  {
    id: 'audio-editorial',
    name: 'Editorial Cover',
    sub: 'Cover art + full transport player',
    category: 'audio',
    audioOnly: true,
    audioConfig: { navigator: 'editorial', playStyle: 'circle' },
    style: { shape: 'sharp', fill: '#ffffff', borderColor: '#d6cdc4', borderStyle: 'solid', borderWidth: 1, shadow: 'soft', font: 'patrick-hand', size: 16, bold: false, textColor: '#5c5651', align: 'left', paper: 'none', edgeCut: 'smooth', headerBand: 'none' },
    renderMini: () => `
      <div class="card-tpl-mini" style="background:#ffffff;border:1px solid #d6cdc4;border-radius:4px;padding:0;flex-direction:row;overflow:hidden;">
        <div style="width:30%;background:linear-gradient(160deg,#ebe5de,#b89c84);flex-shrink:0;"></div>
        <div style="flex:1;padding:5px 6px;display:flex;flex-direction:column;justify-content:space-between;">
          <div style="display:flex;justify-content:space-between;align-items:center;"><span style="height:3px;width:58%;background:#68635e;border-radius:2px;"></span><span style="font-size:6px;color:#d8a38d;">♥</span></div>
          <div style="height:2px;background:#e3ddd7;border-radius:2px;position:relative;"><span style="position:absolute;left:0;top:0;bottom:0;width:40%;background:#8d837a;"></span></div>
          <div style="display:flex;justify-content:center;"><span style="width:11px;height:11px;border-radius:50%;background:#8d837a;color:#fff;font-size:5.5px;display:inline-flex;align-items:center;justify-content:center;">▶</span></div>
        </div>
      </div>`
  },
  {
    id: 'audio-minimal',
    name: 'Hairline Note',
    sub: 'Editorial serif + slim progress line',
    category: 'audio',
    audioOnly: true,
    audioConfig: { navigator: 'minimal', playStyle: 'ghost' },
    style: { shape: 'rounded', fill: '#faf8f5', borderColor: '#e2dcd3', borderStyle: 'solid', borderWidth: 1, shadow: 'none', font: 'playfair', size: 15, bold: false, italic: true, textColor: '#1f1d1b', align: 'left', paper: 'none', edgeCut: 'smooth', headerBand: 'none' },
    renderMini: () => `
      <div class="card-tpl-mini" style="background:#faf8f5;border:1px solid #e2dcd3;border-radius:8px;padding:7px;gap:6px;justify-content:center;">
        <div style="display:flex;align-items:center;gap:5px;">
          <span style="font-size:8px;color:#1f1d1b;">▶</span>
          <span style="font-family:Georgia,serif;font-style:italic;font-size:7px;color:#1f1d1b;">Midnight Tape</span>
        </div>
        <div style="height:1.5px;width:100%;background:rgba(31,29,27,0.14);position:relative;"><span style="position:absolute;left:0;top:0;bottom:0;width:52%;background:#1f1d1b;"></span></div>
      </div>`
  },
  {
    id: 'audio-ticket',
    name: 'Vinyl Ticket',
    sub: 'Notched ticket + warm paper + bar',
    category: 'audio',
    audioOnly: true,
    audioConfig: { navigator: 'bar', playStyle: 'outline' },
    style: { shape: 'ticket', fill: '#fbf7ee', borderColor: '#2c2b29', borderStyle: 'dashed', borderWidth: 1.5, shadow: 'offset', shadowColor: '#2c2b29', font: 'fraunces', size: 15, bold: true, textColor: '#23201c', align: 'left', paper: 'dotgrid', edgeCut: 'smooth', headerBand: 'none' },
    renderMini: () => `
      <div class="card-tpl-mini" style="background:#fbf7ee;border:1.3px dashed #2c2b29;border-radius:4px;padding:6px 7px;gap:5px;justify-content:center;box-shadow:2px 2px 0 #2c2b29;">
        <div style="display:flex;align-items:center;gap:5px;">
          <span style="width:13px;height:13px;border-radius:50%;border:1.2px solid #2c2b29;color:#2c2b29;display:inline-flex;align-items:center;justify-content:center;font-size:5.5px;">▶</span>
          <span style="height:3.5px;width:56%;border-radius:2px;background:#2c2b29;"></span>
        </div>
        <div style="height:2.5px;width:100%;border-radius:99px;background:rgba(44,43,41,0.18);position:relative;"><span style="position:absolute;left:0;top:0;bottom:0;width:62%;background:#2c2b29;border-radius:99px;"></span></div>
      </div>`
  },
  {
    id: 'audio-compact',
    name: 'Compact Pill',
    sub: 'Play button + title only, no scrubber',
    category: 'audio',
    audioOnly: true,
    audioConfig: { navigator: 'none', playStyle: 'solid' },
    style: { shape: 'pill', fill: '#ffffff', borderColor: '#d4d4d8', borderStyle: 'solid', borderWidth: 1.5, shadow: 'soft', font: 'inter', size: 14, bold: true, textColor: '#18181b', align: 'left', paper: 'none', edgeCut: 'smooth', headerBand: 'none' },
    renderMini: () => `
      <div class="card-tpl-mini" style="background:#ffffff;border:1.4px solid #d4d4d8;border-radius:99px;padding:5px 8px;justify-content:center;">
        <div style="display:flex;align-items:center;gap:5px;">
          <span style="width:15px;height:15px;border-radius:50%;background:#18181b;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:6px;flex-shrink:0;">▶</span>
          <span style="height:3.5px;width:62%;border-radius:2px;background:#18181b;opacity:0.85;"></span>
        </div>
      </div>`
  },
  {
    id: 'audio-vinyl',
    name: 'Vinyl Mixer',
    sub: 'Top vinyl disc + 10×10 dot matrix',
    category: 'audio',
    audioOnly: true,
    audioConfig: { navigator: 'vinyl', playStyle: 'solid' },
    style: { shape: 'rounded', fill: '#ffffff', borderColor: '#e4e4e7', borderStyle: 'solid', borderWidth: 1, shadow: 'soft', font: 'inter', size: 18, bold: true, textColor: '#18181b', align: 'center', paper: 'none', edgeCut: 'smooth', headerBand: 'none' },
    renderMini: () => `
      <div class="card-tpl-mini" style="background:#ffffff;border:1px solid #e4e4e7;border-radius:10px;padding:0 7px 6px;flex-direction:column;align-items:center;justify-content:space-between;overflow:hidden;position:relative;">
        <div style="width:46px;height:46px;border-radius:50%;margin-top:-24px;background:radial-gradient(circle at center,#ffffff 0 3.5px,rgba(255,255,255,0.45) 3.5px 6px,transparent 6px),linear-gradient(145deg,#c4b5fd,#6d28d9,#4c1d95);flex-shrink:0;"></div>
        <div style="display:flex;gap:1.5px;opacity:0.65;margin-top:2px;">
          <span style="width:1.6px;height:1.6px;border-radius:50%;background:#18181b;"></span>
          <span style="width:1.6px;height:1.6px;border-radius:50%;background:#18181b;"></span>
          <span style="width:1.6px;height:1.6px;border-radius:50%;background:#18181b;"></span>
          <span style="width:1.6px;height:1.6px;border-radius:50%;background:#18181b;"></span>
        </div>
        <div style="display:flex;flex-direction:column;align-items:center;gap:2px;width:100%;">
          <span style="height:2px;width:30%;background:#a1a1aa;border-radius:2px;"></span>
          <span style="height:3px;width:68%;background:#18181b;border-radius:2px;"></span>
        </div>
        <div style="height:1.5px;width:86%;background:#e4e4e7;"></div>
        <div style="display:flex;align-items:center;justify-content:center;gap:6px;width:100%;">
          <span style="font-size:5px;color:#a1a1aa;">⇄</span>
          <span style="width:10px;height:10px;border-radius:50%;background:#09090b;color:#fff;font-size:4.5px;display:inline-flex;align-items:center;justify-content:center;">▶</span>
          <span style="font-size:5px;color:#a1a1aa;">↻</span>
        </div>
      </div>`
  },
  {
    id: 'audio-vinyl-sleeve',
    name: 'Vinyl Sleeve',
    sub: 'Sliding grooved disc + sleeve play overlay',
    category: 'audio',
    audioOnly: true,
    audioConfig: { navigator: 'vinyl-sleeve', playStyle: 'solid' },
    style: { shape: 'rounded', fill: 'transparent', borderColor: '#bdbdbd', borderStyle: 'none', borderWidth: 0, shadow: 'none', font: 'inter', size: 14, bold: false, textColor: '#18181b', align: 'left', paper: 'none', edgeCut: 'smooth', headerBand: 'none' },
    renderMini: () => `
      <div class="card-tpl-mini" style="background:linear-gradient(180deg,#5f6572,#4e535f);border:none;border-radius:8px;padding:6px 8px;flex-direction:row;align-items:center;justify-content:center;position:relative;overflow:hidden;">
        <div style="position:relative;width:54px;height:36px;">
          <div style="position:absolute;left:20px;top:1px;width:34px;height:34px;border-radius:50%;background:radial-gradient(circle at center,#585d69 0 2px,#1e161f 2px 2.8px,#F0A700 2.8px 5.5px,#bd8400 5.5px 6.6px,#121316 6.6px 10px,#1a1a1a 10px 10.7px,#121316 10.7px 13px,#0b0b0b 13px 13.7px,#121316 13.7px 17px);box-shadow:0 0 0 1px #111;"></div>
          <div style="position:absolute;left:0;top:0;width:36px;height:36px;border-radius:2px;background:linear-gradient(145deg,#d6c7b4,#9f826a);box-shadow:inset 0 0 0 1px rgba(255,255,255,0.35),inset 0 0 18px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;">
            <span style="width:0;height:0;border-left:9px solid rgba(255,255,255,0.85);border-top:5.5px solid transparent;border-bottom:5.5px solid transparent;margin-left:2px;"></span>
          </div>
          <div style="position:absolute;left:-2px;bottom:-4px;width:58px;height:3px;border-radius:50%;background:rgba(0,0,0,0.45);filter:blur(2px);"></div>
        </div>
      </div>`
  }
];

const PICKER_AUDIO_NAVIGATORS = [
  { id: 'bar', label: 'Progress Bar' },
  { id: 'waveform', label: 'Waveform' },
  { id: 'minimal', label: 'Minimal Line' },
  { id: 'editorial', label: 'Cover Player' },
  { id: 'vinyl', label: 'Vinyl Mixer' },
  { id: 'vinyl-sleeve', label: 'Vinyl Sleeve' },
  { id: 'none', label: 'No Navigator' }
];

const PICKER_AUDIO_PLAY_STYLES = [
  { id: 'soft', label: 'Soft Square' },
  { id: 'circle', label: 'Circle' },
  { id: 'solid', label: 'Solid Ink' },
  { id: 'outline', label: 'Outline' },
  { id: 'ghost', label: 'Minimal' }
];

const CARD_TEMPLATE_CATEGORY_MAP = {
  // Planners & Habits
  'monthly-habit-card': 'planners',
  'weekly-habit-card': 'planners',
  'money-tracker-card': 'planners',
  'meal-plan-card': 'planners',
  'this-week-card': 'planners',
  'clock-tracker-card': 'planners',
  'time-tracker-card': 'planners',
  'weekly-overview': 'planners',
  // Lists & Goals
  'top-3-goals': 'lists',
  'password-keeper': 'lists',
  'pastel-checklist-card': 'lists',
  'slate-todo-card': 'lists',
  'doodle-priority': 'lists',
  'blush-priorities': 'lists',
  'coquette-must-do': 'lists',
  'mono-priorities': 'lists',
  'pastel-tasks': 'lists',
  'idea-scorecard': 'lists',
  'data-matrix': 'lists',
  // Numbered Steps
  'navy-cutout-step': 'steps',
  'dotted-pill-step': 'steps',
  'blush-offset-step': 'steps',
  'duotone-step': 'steps',
  'overhang-banner': 'steps',
  'feature-01': 'steps',
  'split-kpi': 'steps',
  'hud-ring': 'steps',
  'yellow-arc-info': 'steps',
  'orbit-circle-card': 'steps',
  'retro-scoop-card': 'steps',
  // Notes, Media & Reviews
  'pastel-memo-pad': 'notes',
  'pastel-review-card': 'notes',
  'series-watch-card': 'notes',
  'story-journal-card': 'notes',
  'washi-callout': 'notes',
  'scallop-callout': 'notes',
  'double-callout': 'notes',
  'corner-bracket-card': 'notes',
  'torn-clip-card': 'notes',
  'flower-stitch-card': 'notes',
  'filmstrip-card': 'notes',
  'ticket-stub': 'notes',
  'paperclip-folder': 'notes',
  'taped-note': 'notes',
  'retro-browser': 'notes',
  'postage-stamp': 'notes',
  'editorial-yellow': 'notes',
  'midnight-gold': 'notes',
  'media-profile': 'notes',
  'neon-wireframe': 'notes',
  'media-container': 'notes',
  // Quotes & Fun
  'geo-hex-quote': 'quotes',
  'geo-tri-quote': 'quotes',
  'geo-rect-quote': 'quotes',
  'geo-layered-quote': 'quotes',
  'geo-speech-quote': 'quotes',
  'geo-diamond-quote': 'quotes',
  'sparkle-cloud-card': 'quotes',
  'pin-banner-card': 'quotes',
  'pastel-ribbon-card': 'quotes',
  'bow-cloud-card': 'quotes',
  'wave-hearts-card': 'quotes',
  'alert-callout': 'quotes',
  'idea-bulb-card': 'quotes',
  'organic-quote': 'quotes',
  'halftone-speech': 'quotes',
  'quote-callout': 'quotes',
  'pastel-cloud': 'quotes'
};
CARD_TEMPLATES.forEach(t => { if (!t.category) t.category = CARD_TEMPLATE_CATEGORY_MAP[t.id] || 'notes'; });

const ELEMENT_LIBRARY_SECTIONS = [
  {
    label: 'Layout & Containers',
    items: [
      {
        id: 'el-row-2col', label: '2-Col Row', kind: 'row', cols: 2,
        renderMini: () => `<div style="display:flex;gap:4px;width:100%;height:26px;"><div style="flex:1;background:#fff;border:1px solid #cbd5e1;border-radius:4px;"></div><div style="width:2px;background:#2563eb;border-radius:2px;"></div><div style="flex:1;background:#fff;border:1px solid #cbd5e1;border-radius:4px;"></div></div>`
      },
      {
        id: 'el-container', label: 'Container', kind: 'custom-block', blockKind: 'container',
        renderMini: () => `<div style="width:100%;border:1px solid #94a3b8;background:#fff;border-radius:5px;padding:3px 5px;display:flex;flex-direction:column;gap:2px;"><span style="font-size:6.5px;font-weight:700;color:#64748b;letter-spacing:0.04em;">GROUP</span><div style="height:10px;border:1px dashed #cbd5e1;border-radius:3px;"></div></div>`
      },
      {
        id: 'el-textbox', label: 'Text Box', kind: 'custom-block', blockKind: 'textbox',
        renderMini: () => `<div style="width:100%;border:1px dashed #94a3b8;background:#fff;border-radius:5px;padding:4px 5px;display:flex;flex-direction:column;gap:3px;"><div style="height:3px;width:78%;background:#0f1115;opacity:0.32;border-radius:2px;"></div><div style="height:3px;width:54%;background:#0f1115;opacity:0.2;border-radius:2px;"></div></div>`
      },
      {
        id: 'el-heading-box', label: 'Heading Box', kind: 'custom-block', blockKind: 'heading',
        renderMini: () => `<div style="width:100%;border:1px dashed #94a3b8;background:#fff;border-radius:5px;padding:4px 6px;font-size:10px;font-weight:800;color:#0f1115;letter-spacing:-0.02em;">Heading</div>`
      },
      {
        id: 'el-split-grid-ctr', label: 'Split Grid', kind: 'split-grid',
        renderMini: () => `<div style="width:100%;height:28px;background:#fff;border:1.1px solid #2b2f36;border-radius:5px;display:grid;grid-template-columns:repeat(3,1fr);overflow:hidden;"><span style="border-right:0.8px solid #2b2f36;font-size:6px;font-weight:800;color:#e98a75;padding:1px 3px;">1</span><span style="border-right:0.8px solid #2b2f36;font-size:6px;font-weight:800;color:#e98a75;padding:1px 3px;">2</span><span style="font-size:6px;font-weight:800;color:#e98a75;padding:1px 3px;">3</span></div>`
      },
      {
        id: 'el-dotgrid-box', label: 'Dot-Grid Box', kind: 'custom-block', blockKind: 'dotgrid-box',
        renderMini: () => `<div style="width:100%;height:26px;background:#fff;background-image:radial-gradient(#94a3b8 0.85px,transparent 0.85px);background-size:6px 6px;border:1px solid #2b2f36;border-radius:5px;"></div>`
      },
      {
        id: 'el-graph-box', label: 'Graph Box', kind: 'custom-block', blockKind: 'graph-box',
        renderMini: () => `<div style="width:100%;height:26px;background:#fff;background-image:linear-gradient(to right,rgba(148,163,184,0.4) 1px,transparent 1px),linear-gradient(to bottom,rgba(148,163,184,0.4) 1px,transparent 1px);background-size:6px 6px;border:1px solid #2b2f36;border-radius:4px;"></div>`
      },
      {
        id: 'el-ruled-box', label: 'Ruled Box', kind: 'custom-block', blockKind: 'ruled-box',
        renderMini: () => `<div style="width:100%;height:26px;background:#fff;background-image:repeating-linear-gradient(to bottom,transparent 0,transparent 6px,rgba(44,43,41,0.45) 6px,rgba(44,43,41,0.45) 7px);border:1px solid #cbd5e1;border-radius:4px;"></div>`
      }
    ]
  },
  {
    label: 'Media & Data',
    items: [
      {
        id: 'el-image', label: 'Image', kind: 'custom-block', blockKind: 'image',
        renderMini: () => `<div style="width:100%;height:30px;border:1.2px dashed #64748b;border-radius:5px;background:#eef2f6;display:flex;align-items:center;justify-content:center;color:#334155;"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-4.5-4.5L7 20"/></svg></div>`
      },
      {
        id: 'el-video', label: 'Video', kind: 'custom-block', blockKind: 'video',
        renderMini: () => `<div style="width:100%;height:30px;border-radius:5px;background:#0f172a;display:flex;align-items:center;justify-content:center;color:#fff;"><span style="width:18px;height:18px;border-radius:50%;background:rgba(255,255,255,0.2);display:inline-flex;align-items:center;justify-content:center;font-size:8px;padding-left:1px;">▶</span></div>`
      },
      {
        id: 'el-audio', label: 'Audio', kind: 'custom-block', blockKind: 'audio',
        renderMini: () => `<div style="width:100%;height:30px;border-radius:3px;background:#fff;border:1px solid rgba(141,131,122,0.22);box-shadow:0 2px 6px rgba(96,84,72,0.12);display:flex;overflow:hidden;"><div style="width:28%;height:100%;background:linear-gradient(160deg,#ebe5de 0%,#d7cabd 55%,#b89c84 100%);flex-shrink:0;"></div><div style="flex:1;padding:3px 5px;display:flex;flex-direction:column;justify-content:space-between;min-width:0;"><div style="display:flex;align-items:center;justify-content:space-between;gap:2px;"><span style="height:2.5px;width:62%;border-radius:2px;background:#68635e;opacity:0.75;"></span><span style="font-size:6.5px;color:#e3b8a6;line-height:1;">♥</span></div><div style="height:1.5px;width:100%;background:#e3ddd7;border-radius:2px;position:relative;"><span style="position:absolute;left:0;top:0;bottom:0;width:36%;background:#8d837a;border-radius:2px;"></span><span style="position:absolute;left:36%;top:50%;width:4px;height:4px;border-radius:50%;background:#8d837a;transform:translate(-50%,-50%);"></span></div><div style="display:flex;align-items:center;justify-content:center;gap:4px;"><span style="width:10px;height:10px;border-radius:50%;background:#8d837a;color:#fff;font-size:5px;display:inline-flex;align-items:center;justify-content:center;">❚❚</span></div></div></div>`
      },
      {
        id: 'el-accordion-gallery', label: 'Accordion Gallery', kind: 'custom-block', blockKind: 'gallery', galleryLayout: 'accordion',
        renderMini: () => `<div style="width:100%;height:30px;padding:3px;border-radius:6px;background:#0b0b0c;display:flex;gap:2px;overflow:hidden;box-sizing:border-box;"><span style="flex:1;border-radius:3px;background:linear-gradient(180deg,#5f6368 0%,#26292e 100%);filter:grayscale(1);"></span><span style="flex:1;border-radius:3px;background:linear-gradient(180deg,#70757a 0%,#30343a 100%);filter:grayscale(1);"></span><span style="flex:1;border-radius:3px;background:linear-gradient(180deg,#52565c 0%,#212428 100%);filter:grayscale(1);"></span><span style="flex:1;border-radius:3px;background:linear-gradient(180deg,#646970 0%,#272a2f 100%);filter:grayscale(1);"></span><span style="flex:4.4;border-radius:3px;background:linear-gradient(160deg,#667067 0%,#3c4d49 52%,#141a1d 100%);position:relative;display:flex;align-items:flex-end;padding:3px 4px;gap:2.5px;"><span style="width:1.5px;height:6px;border-radius:1px;background:#ffffff;box-shadow:0 0 4px rgba(255,255,255,0.6);"></span><span style="height:2.5px;width:44%;border-radius:1px;background:rgba(255,255,255,0.92);"></span></span></div>`
      },
      {
        id: 'el-mini-table', label: 'Table (3×3)', kind: 'table',
        renderMini: () => `<div style="width:100%;height:28px;display:grid;grid-template-columns:repeat(3,1fr);gap:1px;background:#94a3b8;border:1px solid #94a3b8;border-radius:4px;overflow:hidden;"><span style="background:#dbeafe;"></span><span style="background:#dbeafe;"></span><span style="background:#dbeafe;"></span><span style="background:#fff;"></span><span style="background:#fff;"></span><span style="background:#fff;"></span><span style="background:#fff;"></span><span style="background:#fff;"></span><span style="background:#fff;"></span></div>`
      },
      {
        id: 'el-checklist', label: 'Checklist', kind: 'content', value: 'check',
        renderMini: () => `<div style="width:100%;display:flex;flex-direction:column;gap:4px;"><div style="display:flex;align-items:center;gap:4px;"><span style="width:9px;height:9px;border-radius:2px;background:#0f1115;color:#fff;font-size:7px;display:inline-flex;align-items:center;justify-content:center;">✓</span><span style="height:3px;flex:1;background:#0f1115;opacity:0.45;border-radius:2px;"></span></div><div style="display:flex;align-items:center;gap:4px;"><span style="width:9px;height:9px;border-radius:2px;border:1.3px solid #0f1115;"></span><span style="height:3px;width:62%;background:#0f1115;opacity:0.25;border-radius:2px;"></span></div></div>`
      },
      {
        id: 'el-bullets', label: 'Bullet List', kind: 'content', value: 'bullets',
        renderMini: () => `<div style="width:100%;display:flex;flex-direction:column;gap:5px;"><div style="display:flex;align-items:center;gap:5px;"><span style="width:4px;height:4px;border-radius:50%;background:#0f1115;"></span><span style="height:3px;flex:1;background:#0f1115;opacity:0.45;border-radius:2px;"></span></div><div style="display:flex;align-items:center;gap:5px;"><span style="width:4px;height:4px;border-radius:50%;background:#0f1115;"></span><span style="height:3px;width:66%;background:#0f1115;opacity:0.25;border-radius:2px;"></span></div></div>`
      },
      {
        id: 'el-pastel-tasks', label: 'Pastel Task Slots', kind: 'content', value: 'pastel-tasks',
        renderMini: () => `<div style="width:100%;display:flex;flex-direction:column;gap:2.5px;"><div style="background:#fff69e;border:1px solid #2b2f36;padding:0.5px 3px;font-size:7px;font-weight:800;color:#111;line-height:1.3;">1.</div><div style="background:#ffc0b1;border:1px solid #2b2f36;padding:0.5px 3px;font-size:7px;font-weight:800;color:#111;line-height:1.3;">2.</div><div style="background:#96ffee;border:1px solid #2b2f36;padding:0.5px 3px;font-size:7px;font-weight:800;color:#111;line-height:1.3;">3.</div></div>`
      },
      {
        id: 'el-blush-dotted', label: 'Blush Dotted List', kind: 'content', value: 'blush-dotted',
        renderMini: () => `<div style="width:100%;display:flex;flex-direction:column;gap:4px;"><div style="display:flex;align-items:center;gap:4px;"><span style="width:10px;height:10px;border-radius:50%;background:#fad4d2;font-size:6.5px;color:#484b3a;display:inline-flex;align-items:center;justify-content:center;">1</span><span style="flex:1;border-bottom:1.3px dotted #b9b1a5;"></span></div><div style="display:flex;align-items:center;gap:4px;"><span style="width:10px;height:10px;border-radius:50%;background:#fad4d2;font-size:6.5px;color:#484b3a;display:inline-flex;align-items:center;justify-content:center;">2</span><span style="flex:1;border-bottom:1.3px dotted #b9b1a5;"></span></div></div>`
      },
      {
        id: 'el-dotted-check', label: 'Dotted Checklist', kind: 'content', value: 'dotted-check',
        renderMini: () => `<div style="width:100%;display:flex;flex-direction:column;gap:4px;"><div style="display:flex;align-items:center;gap:4px;"><span style="width:9px;height:9px;border:1.2px solid #8d906f;border-radius:1.8px;"></span><span style="flex:1;border-bottom:1.3px dotted #b9b1a5;"></span></div><div style="display:flex;align-items:center;gap:4px;"><span style="width:9px;height:9px;border:1.2px solid #8d906f;border-radius:1.8px;"></span><span style="flex:1;border-bottom:1.3px dotted #b9b1a5;"></span></div></div>`
      },
      {
        id: 'el-sparkle-dashed', label: 'Sparkle Priorities', kind: 'content', value: 'sparkle-dashed',
        renderMini: () => `<div style="width:100%;display:flex;flex-direction:column;gap:4px;"><div style="display:flex;align-items:center;gap:3px;"><span style="font-size:7px;font-weight:800;color:#181818;">01.</span><span style="flex:1;border-bottom:1.1px dashed #6b6863;"></span><span style="font-size:7.5px;color:#181818;">✦</span></div><div style="display:flex;align-items:center;gap:3px;"><span style="font-size:7px;font-weight:800;color:#181818;">02.</span><span style="flex:1;border-bottom:1.1px dashed #6b6863;"></span><span style="font-size:7.5px;color:#181818;">✦</span></div></div>`
      },
      {
        id: 'el-weekly-table', label: 'Weekly Schedule', kind: 'table', value: 'schedule',
        renderMini: () => `<div style="width:100%;height:28px;border:1px solid #d2cbc1;border-radius:3px;background:#f6f2ec;overflow:hidden;display:flex;flex-direction:column;">${['MON','TUE','WED'].map(d => `<div style="flex:1;display:flex;border-bottom:0.8px solid #d2cbc1;align-items:center;"><span style="width:28%;border-right:0.8px solid #d2cbc1;font-family:Georgia,serif;font-size:5.5px;color:#534e48;padding-left:2px;">${d}</span></div>`).join('')}</div>`
      },
      {
        id: 'el-pastel-ruled-check', label: 'Ruled Checklist', kind: 'content', value: 'pastel-ruled',
        renderMini: () => `<div style="width:100%;background:#ecc9cb;border-radius:4px;padding:3px 5px;display:flex;flex-direction:column;gap:3px;"><div style="display:flex;align-items:center;gap:4px;border-bottom:0.8px solid rgba(38,43,52,0.4);padding-bottom:1.5px;"><span style="width:7px;height:7px;background:#fff;border-radius:1.2px;"></span></div><div style="display:flex;align-items:center;gap:4px;border-bottom:0.8px solid rgba(38,43,52,0.4);padding-bottom:1.5px;"><span style="width:7px;height:7px;background:#fff;border-radius:1.2px;"></span></div></div>`
      },
      {
        id: 'el-ledger-table', label: 'Ledger Table', kind: 'table', value: 'ledger',
        renderMini: () => `<div style="width:100%;height:28px;background:#fff;border:1.1px solid #2b2f36;border-radius:3px;overflow:hidden;display:flex;flex-direction:column;"><div style="height:8px;background:#faf9fc;border-bottom:0.8px solid #4b525e;font-size:5px;font-weight:800;display:flex;justify-content:space-around;align-items:center;"><span>ITEM</span><span>PRICE</span></div><div style="flex:1;border-bottom:0.8px solid #4b525e;"></div><div style="height:8px;display:flex;font-size:5px;font-weight:800;"><span style="flex:1;padding-left:3px;">TOTAL</span><span style="width:36%;background:#fbf3bd;border-left:0.8px solid #4b525e;"></span></div></div>`
      },
      {
        id: 'el-monthly-30', label: '30-Day Habit Grid', kind: 'custom-block', blockKind: 'monthly-30',
        renderMini: () => `<div style="width:100%;background:#b2dbc2;border-radius:4px;padding:3px 4px;display:grid;grid-template-columns:repeat(6,1fr);gap:2px;">${Array.from({length:12},(_,i)=>`<span style="height:7px;border-radius:50%;background:${i<4?'#2f7d57':'#fff'};border:0.6px solid #6b7280;"></span>`).join('')}</div>`
      },
      {
        id: 'el-weekly-pills', label: 'Weekly Pills', kind: 'custom-block', blockKind: 'weekly-pills',
        renderMini: () => `<div style="width:100%;background:#bda996;border-radius:4px;padding:4px 3px;display:grid;grid-template-columns:repeat(5,1fr);gap:2px;">${['M','T','W','T','F'].map((d,i)=>`<span style="height:14px;border-radius:3px;background:${i<2?'#594b42':'#e6dfd8'};color:${i<2?'#fff':'#594b42'};border:0.8px solid #594b42;font-size:6px;font-weight:700;display:flex;align-items:center;justify-content:center;">${d}</span>`).join('')}</div>`
      },
      {
        id: 'el-meal-plan', label: 'Meal & Water Log', kind: 'custom-block', blockKind: 'meal-plan',
        renderMini: () => `<div style="width:100%;background:#d4ebb4;border-radius:4px;padding:3px 4px;display:flex;flex-direction:column;gap:2.5px;"><div style="height:10px;background:#fff;border:0.9px solid #2b2f36;border-radius:6px;display:flex;overflow:hidden;"><span style="flex:1;font-size:5.5px;padding-left:4px;color:#4b5563;">breakfast</span><span style="width:14px;border-left:0.8px solid #2b2f36;background:#dff2fe;"></span></div><div style="height:10px;background:#fff;border:0.9px solid #2b2f36;border-radius:6px;display:flex;overflow:hidden;"><span style="flex:1;font-size:5.5px;padding-left:4px;color:#4b5563;">lunch</span><span style="width:14px;border-left:0.8px solid #2b2f36;background:#dff2fe;"></span></div></div>`
      },
      {
        id: 'el-star-rating', label: 'Date & 5-Star Bar', kind: 'custom-block', blockKind: 'star-rating',
        renderMini: () => `<div style="width:100%;height:18px;background:#fff;border:1px solid #2b2f36;border-radius:3px;display:flex;align-items:center;justify-content:space-between;padding:0 4px;font-size:6px;font-weight:800;"><span>DATE</span><span style="color:#f59e0b;letter-spacing:0.5px;">★★★★☆</span></div>`
      },
      {
        id: 'el-time-clocks', label: '7-Day Time Clocks', kind: 'custom-block', blockKind: 'time-clocks',
        renderMini: () => `<div style="width:100%;height:28px;background:#7f98c4;border-radius:4px;padding:3px 4px;display:flex;align-items:center;justify-content:space-around;">${[0,1,2].map(i=>`<span style="width:14px;height:14px;border-radius:50%;border:1.1px solid #fff;background:${i<2?'rgba(253,230,138,0.45)':'transparent'};"></span>`).join('')}<span style="font-size:6.5px;color:#fde68a;">◆◆</span></div>`
      },
      {
        id: 'el-cred-fields', label: 'Credential Fields', kind: 'custom-block', blockKind: 'cred-fields',
        renderMini: () => `<div style="width:100%;height:28px;background:#bed6eb;border-radius:4px;padding:4px 5px;display:flex;flex-direction:column;justify-content:center;gap:3px;"><div style="display:flex;align-items:center;gap:4px;"><span style="font-size:5px;font-weight:800;color:#fff;">USER</span><span style="flex:1;height:6px;background:rgba(255,255,255,0.75);border-radius:2px;"></span></div><div style="display:flex;align-items:center;gap:4px;"><span style="font-size:5px;font-weight:800;color:#fff;">PASS</span><span style="flex:1;height:6px;background:rgba(255,255,255,0.75);border-radius:2px;"></span></div></div>`
      },
      {
        id: 'el-review-sheet', label: 'Review Sheet', kind: 'custom-block', blockKind: 'review-sheet',
        renderMini: () => `<div style="width:100%;height:28px;background:#f0db91;border-radius:4px;padding:3px 5px;display:flex;flex-direction:column;gap:2px;"><div style="flex:1;background:#fff;"></div><div style="height:7px;border:0.8px solid #262114;display:flex;align-items:center;justify-content:space-between;padding:0 3px;font-size:4.5px;font-weight:700;"><span>DATE</span><span>★★★★☆</span></div></div>`
      },
      {
        id: 'el-series-watch', label: 'Series Spread', kind: 'custom-block', blockKind: 'series-watch',
        renderMini: () => `<div style="width:100%;height:28px;background:linear-gradient(90deg,#fceee9 48%,#f7ced2 48%);border-radius:4px;padding:3px 4px;display:flex;gap:4px;"><div style="flex:1;font-size:5px;font-weight:800;color:#3664b5;line-height:1.1;">SERIES</div><div style="flex:1;background:#fff;border:0.8px solid #2b2f36;"></div></div>`
      },
      {
        id: 'el-top-goals', label: 'Top 3 Goals Grid', kind: 'custom-block', blockKind: 'top-goals',
        renderMini: () => `<div style="width:100%;height:28px;background:#f09a86;border-radius:4px;padding:3px 4px;"><div style="width:100%;height:100%;background:#fff;border:0.9px solid #2b2f36;border-radius:4px;display:grid;grid-template-columns:repeat(3,1fr);"><span style="border-right:0.7px solid #2b2f36;font-size:6px;font-weight:800;color:#f09a86;padding:1px 3px;">1</span><span style="border-right:0.7px solid #2b2f36;font-size:6px;font-weight:800;color:#f09a86;padding:1px 3px;">2</span><span style="font-size:6px;font-weight:800;color:#f09a86;padding:1px 3px;">3</span></div></div>`
      },
      {
        id: 'el-week-planner', label: 'This Week Grid', kind: 'custom-block', blockKind: 'week-planner',
        renderMini: () => `<div style="width:100%;height:28px;background:#d6d8db;border-radius:4px;padding:3px 4px;"><div style="width:100%;height:100%;background:#fff;border:0.9px solid #2b2f36;display:flex;flex-direction:column;"><div style="flex:1;border-bottom:0.6px solid #6b7280;display:flex;"><span style="width:24%;border-right:0.6px solid #6b7280;"></span></div><div style="flex:1;display:flex;"><span style="width:24%;border-right:0.6px solid #6b7280;"></span></div></div></div>`
      },
      {
        id: 'el-story-card', label: 'Story Photo Note', kind: 'custom-block', blockKind: 'story-card',
        renderMini: () => `<div style="width:100%;height:28px;background:#fbc295;border-radius:4px;padding:3px 5px;display:flex;flex-direction:column;gap:2px;"><div style="height:12px;background:#fbfaf5;border:0.8px solid #2c2b29;border-radius:3px;"></div><div style="height:1px;background:rgba(44,43,41,0.55);margin-top:2px;"></div><div style="height:1px;background:rgba(44,43,41,0.55);"></div></div>`
      }
    ]
  },
  {
    label: 'Progress & Metrics',
    items: [
      {
        id: 'el-progress-bar', label: 'Progress Bar', kind: 'progress', value: 'bar',
        renderMini: () => `<div style="width:100%;display:flex;align-items:center;gap:5px;"><div style="flex:1;height:6px;background:#e2e8f0;border-radius:99px;overflow:hidden;"><div style="width:68%;height:100%;background:#2563eb;border-radius:99px;"></div></div><span style="font-size:8px;font-weight:700;color:#0f1115;">68%</span></div>`
      },
      {
        id: 'el-progress-ring', label: 'Ring %', kind: 'progress', value: 'ring',
        renderMini: () => `<div style="display:flex;align-items:center;gap:6px;"><svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="#e2e8f0" stroke-width="3"/><circle cx="12" cy="12" r="8.5" fill="none" stroke="#16a34a" stroke-width="3" stroke-linecap="round" stroke-dasharray="40 16" transform="rotate(-90 12 12)"/></svg><span style="font-size:9px;font-weight:700;color:#0f1115;">75%</span></div>`
      },
      {
        id: 'el-rating-dots', label: '5-Dot Score', kind: 'progress', value: 'dots',
        renderMini: () => `<div style="display:flex;gap:4px;"><span style="width:9px;height:9px;border-radius:50%;background:#f59e0b;"></span><span style="width:9px;height:9px;border-radius:50%;background:#f59e0b;"></span><span style="width:9px;height:9px;border-radius:50%;background:#f59e0b;"></span><span style="width:9px;height:9px;border-radius:50%;background:#f59e0b;"></span><span style="width:9px;height:9px;border-radius:50%;border:1.5px solid #cbd5e1;"></span></div>`
      },
      {
        id: 'el-progress-off', label: 'Clear Progress', kind: 'progress', value: 'none',
        renderMini: () => `<span style="font-size:13px;color:#94a3b8;">⊘</span>`
      }
    ]
  },
  {
    label: 'Header Accents',
    items: [
      {
        id: 'el-hdr-banner', label: 'Color Banner', kind: 'header', value: 'banner',
        renderMini: () => `<div style="width:100%;height:30px;background:#fff;border:1px solid #cbd5e1;border-radius:5px;padding:3px;display:flex;flex-direction:column;gap:3px;"><div style="background:#facc15;color:#0f1115;font-size:6.5px;font-weight:800;padding:2px 4px;border-radius:3px;">TITLE BAND</div><div style="height:2.5px;width:68%;background:#94a3b8;border-radius:2px;"></div></div>`
      },
      {
        id: 'el-hdr-bar', label: 'Edge Bar', kind: 'header', value: 'bar',
        renderMini: () => `<div style="width:100%;height:30px;background:#fff;border:1px solid #cbd5e1;border-radius:5px;position:relative;overflow:hidden;padding:8px 5px 4px;"><span style="position:absolute;top:0;left:0;right:0;height:4.5px;background:#0f1115;"></span><div style="height:3px;width:65%;background:#0f1115;opacity:0.4;border-radius:2px;"></div></div>`
      },
      {
        id: 'el-hdr-cap', label: 'Editable Cap', kind: 'header', value: 'pill-cap',
        renderMini: () => `<div style="width:100%;height:26px;background:#fff;border:1px solid #cbd5e1;border-radius:5px;position:relative;margin-top:6px;"><span style="position:absolute;top:-7px;left:50%;transform:translateX(-50%);background:#0f1115;color:#fff;font-size:6px;font-weight:700;padding:1.5px 7px;border-radius:99px;">LABEL</span></div>`
      },
      {
        id: 'el-hdr-highlight', label: 'Text Marker', kind: 'header', value: 'highlight',
        renderMini: () => `<div style="font-size:9.5px;font-weight:700;color:#0f1115;background:linear-gradient(180deg,transparent 35%,rgba(250,204,21,0.68) 35%);padding:0 4px;">Marked Title</div>`
      },
      {
        id: 'el-hdr-rule', label: 'Header Rule', kind: 'header', value: 'underline',
        renderMini: () => `<div style="width:100%;padding:0 4px;"><div style="font-size:8.5px;font-weight:700;color:#0f1115;border-bottom:2px solid #2563eb;padding-bottom:2px;width:78%;">Section Title</div></div>`
      },
      {
        id: 'el-hdr-pill-rule', label: 'Pill Rule', kind: 'header', value: 'pill-rule',
        renderMini: () => `<svg viewBox="0 0 68 18" width="60" height="16"><rect x="8" y="3" width="52" height="5" rx="2.5" fill="#ffe033"/><line x1="18" y1="12.5" x2="50" y2="12.5" stroke="#111111" stroke-width="1.5" stroke-linecap="round"/></svg>`
      },
      {
        id: 'el-hdr-wave-rule', label: 'Wave Rule', kind: 'header', value: 'wave-rule',
        renderMini: () => `<svg viewBox="0 0 74 14" width="62" height="14"><path d="M4 7Q10 2 16 7T28 7T40 7T52 7T64 7" fill="none" stroke="#ffe033" stroke-width="3.2" stroke-linecap="round"/></svg>`
      },
      {
        id: 'el-hdr-dot-rule', label: 'Tri-Dot Rule', kind: 'header', value: 'dot-rule',
        renderMini: () => `<svg viewBox="0 0 40 14" width="38" height="14"><circle cx="9" cy="7" r="3.2" fill="#ffe033" stroke="#111111" stroke-width="1.3"/><circle cx="20" cy="7" r="3.2" fill="#111111"/><circle cx="31" cy="7" r="3.2" fill="#ffe033" stroke="#111111" stroke-width="1.3"/></svg>`
      },
      {
        id: 'el-hdr-barbell-rule', label: 'Barbell Rule', kind: 'header', value: 'barbell-rule',
        renderMini: () => `<svg viewBox="0 0 68 14" width="60" height="14"><line x1="10" y1="7" x2="58" y2="7" stroke="#111111" stroke-width="1.4"/><circle cx="7" cy="7" r="3.2" fill="#ffe033" stroke="#111111" stroke-width="1.3"/><circle cx="61" cy="7" r="3.2" fill="#ffe033" stroke="#111111" stroke-width="1.3"/></svg>`
      },
      {
        id: 'el-hdr-diamond-rule', label: 'Diamond Rule', kind: 'header', value: 'diamond-rule',
        renderMini: () => `<svg viewBox="0 0 74 16" width="64" height="15"><line x1="4" y1="8" x2="31" y2="8" stroke="#111111" stroke-width="1.4" stroke-linecap="round"/><line x1="43" y1="8" x2="70" y2="8" stroke="#111111" stroke-width="1.4" stroke-linecap="round"/><polygon points="37,3 42,8 37,13 32,8" fill="#ffe033" stroke="#111111" stroke-width="1.3" stroke-linejoin="round"/></svg>`
      },
      {
        id: 'el-hdr-split-rule', label: 'Split Shelf', kind: 'header', value: 'split-rule',
        renderMini: () => `<div style="width:100%;background:#fff;border:1px solid #cbd5e1;padding:4px 0;box-shadow:0 2px 3px -1px rgba(15,17,21,0.14);display:flex;align-items:center;gap:4px;"><span style="flex:1;height:1px;background:#2b2f36;"></span><span style="font-family:'Bebas Neue',Impact,sans-serif;font-size:9px;letter-spacing:0.15em;color:#111;">TASKS</span><span style="flex:1;height:1px;background:#2b2f36;"></span></div>`
      },
      {
        id: 'el-hdr-notch-pill', label: 'Notch Pill', kind: 'header', value: 'notch-pill',
        renderMini: () => `<div style="width:100%;height:24px;background:#fdf9f2;border:1px solid #8d906f;border-radius:6px;position:relative;margin-top:6px;"><span style="position:absolute;top:-7px;left:50%;transform:translateX(-50%);background:#fcd8d6;border:1px solid rgba(196,146,144,0.55);color:#484b3a;font-family:Georgia,serif;font-size:6.5px;padding:1px 8px;border-radius:4px;white-space:nowrap;">Priorities</span></div>`
      },
      {
        id: 'el-hdr-band-tint', label: 'Tinted Band', kind: 'header', value: 'band-tint',
        renderMini: () => `<div style="width:100%;height:28px;background:#f6f2ec;border:1px solid #d2cbc1;border-radius:4px;overflow:hidden;"><div style="background:#ede6dd;border-bottom:1px solid #d2cbc1;padding:3px 0;text-align:center;font-family:Georgia,serif;font-size:6px;letter-spacing:0.12em;color:#4f4a44;">OVERVIEW</div></div>`
      },
      {
        id: 'el-hdr-ink-tag', label: 'Ink Tag', kind: 'header', value: 'ink-tag',
        renderMini: () => `<div style="width:100%;height:26px;background:#faf7f1;border:1px solid #4a4742;border-radius:4px;padding:4px 5px;display:flex;align-items:flex-start;"><span style="background:#181818;color:#fff;font-size:6px;font-weight:700;letter-spacing:0.1em;padding:2px 6px;border-radius:2.5px;">PRIORITIES</span></div>`
      },
      {
        id: 'el-hdr-doodle-tab', label: 'Doodle Tab', kind: 'header', value: 'doodle-tab',
        renderMini: () => `<div style="width:100%;height:24px;background:#fff;border:1.8px solid #111;border-radius:5px;position:relative;margin-top:6px;"><span style="position:absolute;top:-7px;left:50%;transform:translateX(-50%);background:#e6d7c8;border:1.5px solid #111;color:#111;font-size:6px;font-weight:800;padding:1px 7px;border-radius:4px;white-space:nowrap;">PRIORITY</span></div>`
      },
      {
        id: 'el-hdr-quote-marks', label: 'Quote Marks', kind: 'header', value: 'quote-marks',
        renderMini: () => `<div style="display:flex;align-items:center;justify-content:center;gap:4px;font-family:Georgia,serif;color:#c9a96e;font-size:15px;font-weight:700;line-height:1;"><span>“</span><span style="font-size:8px;color:#475569;font-weight:600;">Quote</span><span>”</span></div>`
      },
      {
        id: 'el-hdr-retro-band', label: 'Retro Band', kind: 'header', value: 'retro-band',
        renderMini: () => `<div style="width:100%;background:#ffd600;border-top:1.4px solid #162447;border-bottom:1.4px solid #162447;padding:3px 6px;font-size:6.5px;font-weight:800;letter-spacing:0.1em;color:#162447;text-align:left;">LOREM IPSUM</div>`
      },
      {
        id: 'el-hdr-brush-spark', label: 'Brush Spark', kind: 'header', value: 'brush-spark',
        renderMini: () => `<div style="display:flex;align-items:center;gap:3px;font-size:8px;color:#262522;"><span>✦</span><span style="background:#fde0e4;padding:2px 8px;border-radius:99px;font-size:6.5px;font-weight:800;letter-spacing:0.05em;">CALLOUT</span><span>✦</span></div>`
      },
      {
        id: 'el-hdr-memo-strip', label: 'Memo Tear-Strip', kind: 'header', value: 'memo-strip',
        renderMini: () => `<div style="width:100%;height:26px;background:#f8f9fb;border:1px solid #cbd5e1;border-radius:3px;overflow:hidden;"><div style="background:#f38d8c;border-bottom:1.5px dashed #1f2229;padding:2px 5px;font-size:6.5px;font-weight:800;color:#111;">memo.</div></div>`
      },
      {
        id: 'el-hdr-dashed-center', label: 'Dashed Rule', kind: 'header', value: 'dashed-center',
        renderMini: () => `<div style="width:100%;background:#c5dbf0;border-radius:4px;padding:5px 6px;"><div style="font-size:6.5px;font-weight:800;color:#fff;text-align:center;border-bottom:1.5px dashed #fff;padding-bottom:2px;">Password Keeper</div></div>`
      },
      {
        id: 'el-hdr-none', label: 'Clear Header', kind: 'header', value: 'none',
        renderMini: () => `<span style="font-size:13px;color:#94a3b8;">⊘</span>`
      }
    ]
  },
  {
    label: 'Step Badges (Drag to Snap)',
    items: [
      {
        id: 'el-badge-plain', label: '1 · 2 (Plain)', kind: 'badge', mode: 'plain', style: 'corner', pos: 'top-left',
        renderMini: () => `<div style="display:flex;gap:5px;"><span style="background:#0f1115;color:#fff;font-size:8px;font-weight:800;padding:2px 7px;border-radius:5px;">1</span><span style="background:#e2e8f0;color:#0f1115;font-size:8px;font-weight:800;padding:2px 7px;border-radius:5px;">2</span></div>`
      },
      {
        id: 'el-badge-num', label: '01 · 02 (Numbers)', kind: 'badge', mode: 'num', style: 'corner', pos: 'top-left',
        renderMini: () => `<div style="display:flex;gap:5px;"><span style="background:#0f1115;color:#fff;font-size:8px;font-weight:800;padding:2px 6px;border-radius:5px;">01</span><span style="background:#e2e8f0;color:#0f1115;font-size:8px;font-weight:800;padding:2px 6px;border-radius:5px;">02</span></div>`
      },
      {
        id: 'el-badge-pill', label: 'Pill 01', kind: 'badge', mode: 'num', style: 'pill', pos: 'top-left',
        renderMini: () => `<div style="display:flex;gap:4px;"><span style="background:#0f1115;color:#fff;font-size:7.5px;font-weight:800;padding:2px 8px;border-radius:99px;">01</span><span style="background:#e2e8f0;color:#0f1115;font-size:7.5px;font-weight:800;padding:2px 8px;border-radius:99px;">02</span></div>`
      },
      {
        id: 'el-badge-step', label: 'STEP 1 (Prefix)', kind: 'badge', mode: 'step', style: 'pill', pos: 'top-left', badgePrefix: 'STEP',
        renderMini: () => `<div style="display:flex;gap:4px;"><span style="background:#0f1115;color:#fff;font-size:7px;font-weight:800;padding:2px 6px;border-radius:99px;">STEP 1</span><span style="background:#e2e8f0;color:#0f1115;font-size:7px;font-weight:800;padding:2px 5px;border-radius:99px;">STEP 2</span></div>`
      },
      {
        id: 'el-badge-prefix', label: 'Prefix # (IDEA 1)', kind: 'badge', mode: 'step', style: 'pill', pos: 'top-left', badgePrefix: 'IDEA',
        renderMini: () => `<div style="display:flex;gap:4px;"><span style="background:#f59e0b;color:#0f1115;font-size:7px;font-weight:800;padding:2px 6px;border-radius:99px;">IDEA 1</span><span style="background:#fef3c7;color:#92400e;font-size:7px;font-weight:800;padding:2px 5px;border-radius:99px;">IDEA 2</span></div>`
      },
      {
        id: 'el-badge-circle', label: 'Medal 01', kind: 'badge', mode: 'num', style: 'circle', pos: 'top-left',
        renderMini: () => `<span style="width:24px;height:24px;border-radius:50%;background:#0f1115;color:#fff;font-size:9px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(15,17,21,0.2);">01</span>`
      },
      {
        id: 'el-badge-overhang', label: 'Overhang #', kind: 'badge', mode: 'plain', style: 'overhang', pos: 'left-spine',
        renderMini: () => `<div style="position:relative;width:100%;height:26px;background:#fff;border:1.8px solid #111111;overflow:visible;"><span style="position:absolute;left:-3px;top:-3px;bottom:-3px;width:18px;background:#d83a52;color:#fff;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;z-index:1;">1</span><span style="position:absolute;inset:-1.8px;border:1.8px solid #111111;pointer-events:none;z-index:2;"></span></div>`
      },
      {
        id: 'el-badge-duotone', label: 'Duotone #', kind: 'badge', mode: 'plain', style: 'duotone', pos: 'left-spine',
        renderMini: () => `<svg viewBox="0 0 64 30" style="width:58px;height:28px;overflow:visible;"><g transform="translate(4, 1) scale(0.28)"><path d="${DUOTONE_DIGIT_PATHS['1']}" fill="#f4ce33" transform="translate(7, 0)"/><path d="${DUOTONE_DIGIT_PATHS['1']}" fill="none" stroke="#2b2f36" stroke-width="4" stroke-linejoin="round"/></g><g transform="translate(31, 1) scale(0.28)"><path d="${DUOTONE_DIGIT_PATHS['2']}" fill="#f2994a" transform="translate(7, 0)"/><path d="${DUOTONE_DIGIT_PATHS['2']}" fill="none" stroke="#2b2f36" stroke-width="4" stroke-linejoin="round"/></g></svg>`
      },
      {
        id: 'el-badge-corner-circle', label: 'Corner Circle', kind: 'badge', mode: 'plain', style: 'corner-circle', pos: 'top-left',
        renderMini: () => `<div style="display:flex;gap:6px;align-items:center;"><span style="width:22px;height:22px;border-radius:50%;background:#c98c8d;color:#fff;font-family:Georgia,serif;font-size:11px;display:inline-flex;align-items:center;justify-content:center;">1</span><span style="width:22px;height:22px;border-radius:50%;background:#c98c8d;color:#fff;font-family:Georgia,serif;font-size:11px;display:inline-flex;align-items:center;justify-content:center;">2</span></div>`
      },
      {
        id: 'el-badge-pill-cap', label: 'Pill Cap #', kind: 'badge', mode: 'plain', style: 'pill-cap', pos: 'left-spine',
        renderMini: () => `<div style="display:flex;gap:4px;"><span style="width:20px;height:24px;border-radius:6px;background:#ffc36e;border:1.6px solid #111;color:#fff;font-size:11px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;">1</span><span style="width:20px;height:24px;border-radius:6px;background:#94dfff;border:1.6px solid #111;color:#fff;font-size:11px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;">2</span></div>`
      },
      {
        id: 'el-badge-arc-medal', label: 'Arc Medal 01', kind: 'badge', mode: 'num', style: 'arc-medal', pos: 'top-right',
        renderMini: () => `<div style="display:flex;gap:5px;align-items:center;"><span style="width:22px;height:22px;border-radius:50%;background:#ffd000;color:#161616;font-size:8.5px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;">01</span><span style="width:22px;height:22px;border-radius:50%;background:#ffd000;color:#161616;font-size:8.5px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;">02</span></div>`
      },
      {
        id: 'el-badge-cutout-num', label: 'Navy Cutout #', kind: 'badge', mode: 'plain', style: 'cutout-num', pos: 'left-spine',
        renderMini: () => `<svg viewBox="0 0 64 30" style="width:58px;height:28px;overflow:visible;"><rect x="18" y="3" width="40" height="24" fill="#fff" stroke="#1b1464" stroke-width="1.8"/><g transform="translate(8, 2) scale(0.26)"><path d="${DUOTONE_DIGIT_PATHS['4']}" fill="#fff" stroke="#fff" stroke-width="14" fill-rule="evenodd"/><path d="${DUOTONE_DIGIT_PATHS['4']}" fill="#ffd624" fill-rule="evenodd" transform="translate(4,4)"/><path d="${DUOTONE_DIGIT_PATHS['4']}" fill="none" stroke="#1b1464" stroke-width="4.5" fill-rule="evenodd"/></g></svg>`
      },
      {
        id: 'el-badge-strip', label: 'Side Spine', kind: 'badge', mode: 'num', style: 'strip', pos: 'left-spine',
        renderMini: () => `<div style="width:100%;height:28px;background:#fff;border:1px solid #cbd5e1;border-radius:5px;position:relative;overflow:hidden;"><span style="position:absolute;left:0;top:0;bottom:0;width:14px;background:#0f1115;color:#fff;font-size:7px;font-weight:800;display:flex;align-items:center;justify-content:center;">01</span></div>`
      },
      {
        id: 'el-badge-alpha', label: 'Inline A · B', kind: 'badge', mode: 'alpha', style: 'inline', pos: 'inline',
        renderMini: () => `<div style="display:flex;align-items:center;gap:5px;"><span style="background:#2563eb;color:#fff;font-size:8px;font-weight:800;padding:1.5px 6px;border-radius:99px;">A</span><span style="font-size:9px;font-weight:600;color:#0f1115;">Title</span></div>`
      },
      {
        id: 'el-badge-off', label: 'Clear Badge', kind: 'badge', mode: 'none', style: 'corner', pos: 'auto',
        renderMini: () => `<span style="font-size:13px;color:#94a3b8;">⊘</span>`
      }
    ]
  },
  {
    label: 'Frames, Emblems & Styling',
    items: [
      {
        id: 'el-shape-chevron-bracket', label: 'Chevron Bracket', kind: 'shape', value: 'chevron-bracket',
        renderMini: () => `<svg viewBox="0 0 74 30" style="width:100%;height:28px;overflow:visible;"><path d="M12 3H62V11L69 15L62 19V27H3" fill="#ffffff" stroke="#2b2f36" stroke-width="1.45" stroke-linecap="square" stroke-linejoin="miter"/><rect x="13" y="10" width="32" height="2.6" rx="1" fill="#2b2f36" opacity="0.65"/><rect x="13" y="16" width="40" height="2" rx="1" fill="#2b2f36" opacity="0.28"/><rect x="13" y="20.5" width="28" height="2" rx="1" fill="#2b2f36" opacity="0.22"/></svg>`
      },
      {
        id: 'el-shape-ticket', label: 'Ticket Frame', kind: 'shape', value: 'ticket',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><path d="M6 3H21a2 2 0 0 0 4 0H68a3 3 0 0 1 3 3V14a3 3 0 0 0 0 6V28a3 3 0 0 1-3 3H25a2 2 0 0 0-4 0H6a3 3 0 0 1-3-3V20a3 3 0 0 0 0-6V6a3 3 0 0 1 3-3Z" fill="#ffe033" transform="translate(2,2)"/><path d="M6 3H21a2 2 0 0 0 4 0H68a3 3 0 0 1 3 3V14a3 3 0 0 0 0 6V28a3 3 0 0 1-3 3H25a2 2 0 0 0-4 0H6a3 3 0 0 1-3-3V20a3 3 0 0 0 0-6V6a3 3 0 0 1 3-3Z" fill="#ffffff" stroke="#111111" stroke-width="1.5"/><path d="M6 3H23V31H6a3 3 0 0 1-3-3V20a3 3 0 0 0 0-6V6a3 3 0 0 1 3-3Z" fill="#ffe033" stroke="#111111" stroke-width="1.3"/><circle cx="13" cy="17" r="4.8" fill="#ffffff" stroke="#111111" stroke-width="1.2"/></svg>`
      },
      {
        id: 'el-shape-folder-clip', label: 'Clip Folder', kind: 'shape', value: 'folder-clip',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><path d="M6 4H26L31 10H68a2 2 0 0 1 2 2V29a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" fill="#ffe033" transform="translate(2,2)"/><path d="M6 4H26L31 10H68a2 2 0 0 1 2 2V29a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" fill="#ffffff" stroke="#111111" stroke-width="1.5"/><path d="M6 4H26L31 10H4V6a2 2 0 0 1 2-2Z" fill="#ffe033"/><path d="M6 4H26L31 10H68a2 2 0 0 1 2 2V29a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" fill="none" stroke="#111111" stroke-width="1.5"/><path d="M56 10V19a3.5 3.5 0 0 0 7 0V8a2 2 0 0 0-4 0V17" fill="none" stroke="#111111" stroke-width="1.4" stroke-linecap="round"/></svg>`
      },
      {
        id: 'el-shape-speech-pop', label: 'Pop Speech', kind: 'shape', value: 'speech-pop',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><path d="M11 3H63a7 7 0 0 1 7 7V20a7 7 0 0 1-7 7H24L14 33L16 27H11a7 7 0 0 1-7-7V10a7 7 0 0 1 7-7Z" fill="#ffe033" transform="translate(2,2)"/><path d="M11 3H63a7 7 0 0 1 7 7V20a7 7 0 0 1-7 7H24L14 33L16 27H11a7 7 0 0 1-7-7V10a7 7 0 0 1 7-7Z" fill="#ffffff" stroke="#111111" stroke-width="1.5" stroke-linejoin="round"/><circle cx="62" cy="8" r="1.4" fill="#ffe033"/><circle cx="57" cy="8" r="1" fill="#ffe033"/><circle cx="62" cy="13" r="1" fill="#ffe033"/></svg>`
      },
      {
        id: 'el-shape-taped-note', label: 'Taped Note', kind: 'shape', value: 'taped-note',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><rect x="8" y="6" width="58" height="24" rx="1.5" fill="#ffe033" stroke="#111111" stroke-width="1.3" transform="rotate(2.6 37 18)"/><rect x="8" y="6" width="58" height="24" rx="1.5" fill="#ffffff" stroke="#111111" stroke-width="1.5"/><rect x="-8" y="-2.5" width="16" height="5" fill="#ffe033" stroke="#111111" stroke-width="1.1" transform="translate(11,8) rotate(-35)"/><rect x="-8" y="-2.5" width="16" height="5" fill="#ffe033" stroke="#111111" stroke-width="1.1" transform="translate(63,8) rotate(35)"/><circle cx="58" cy="24" r="3.6" fill="#ffe033" stroke="#111111" stroke-width="1.2"/></svg>`
      },
      {
        id: 'el-shape-browser', label: 'Browser Frame', kind: 'shape', value: 'browser-window',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><rect x="5" y="3" width="62" height="27" rx="4" fill="#111111" transform="translate(2,2)"/><rect x="5" y="3" width="62" height="27" rx="4" fill="#ffffff" stroke="#111111" stroke-width="1.5"/><path d="M9 3H63a4 4 0 0 1 4 4v4H5V7a4 4 0 0 1 4-4Z" fill="#ffe033" stroke="#111111" stroke-width="1.3"/><rect x="19" y="5" width="32" height="4" rx="2" fill="#ffffff" stroke="#111111" stroke-width="0.9"/></svg>`
      },
      {
        id: 'el-shape-stamp', label: 'Postage Stamp', kind: 'shape', value: 'stamp',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><rect x="6" y="3" width="60" height="27" fill="#ffe033" transform="translate(2,2)"/><rect x="6" y="3" width="60" height="27" fill="#ffffff" stroke="#111111" stroke-width="1.5" stroke-dasharray="3.2 1.8"/><rect x="10.5" y="7.5" width="51" height="18" fill="none" stroke="#ffe033" stroke-width="2.2"/><rect x="12.5" y="9.5" width="47" height="14" fill="none" stroke="#111111" stroke-width="0.9"/></svg>`
      },
      {
        id: 'el-shape-offset-blush', label: 'Offset Outline', kind: 'shape', value: 'offset-blush',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><rect x="11" y="9" width="56" height="21" rx="4.5" fill="#f2d8ce"/><rect x="6" y="4" width="56" height="21" rx="4.5" fill="none" stroke="#574c48" stroke-width="1.25"/></svg>`
      },
      {
        id: 'el-shape-washi-box', label: 'Washi Box', kind: 'shape', value: 'washi-box',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><rect x="10" y="6" width="54" height="22" rx="3" fill="#fff" stroke="#262522" stroke-width="1.4"/><g transform="translate(14,8) rotate(-35)"><rect x="-8" y="-2.5" width="16" height="5" fill="#f8b6c4" stroke="#262522" stroke-width="1"/></g><g transform="translate(60,26) rotate(-35)"><rect x="-8" y="-2.5" width="16" height="5" fill="#f8b6c4" stroke="#262522" stroke-width="1"/></g></svg>`
      },
      {
        id: 'el-shape-sparkle-cloud', label: 'Sparkle Cloud', kind: 'shape', value: 'sparkle-cloud',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><path d="M16,12 C10,12 8,19 13,22 C10,27 16,32 24,30 C30,33 42,33 48,30 C57,32 65,26 61,20 C65,14 58,9 51,11 C46,6 34,6 29,10 C24,6 18,8 16,12 Z" fill="#fff" stroke="#262522" stroke-width="1.3"/><path d="M62,3 Q63,7 67,8 Q63,9 62,13 Q61,9 57,8 Q61,7 62,3 Z" fill="#ffe08a" stroke="#262522" stroke-width="1"/></svg>`
      },
      {
        id: 'el-shape-scallop-box', label: 'Scallop Box', kind: 'shape', value: 'scallop-box',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><rect x="10" y="6" width="56" height="23" rx="5" fill="none" stroke="#f9c9d4" stroke-width="2.5" stroke-dasharray="4 1.5"/><rect x="9" y="5" width="56" height="23" rx="5" fill="#fff" stroke="#262522" stroke-width="1.35"/></svg>`
      },
      {
        id: 'el-shape-double-frame', label: 'Double Frame', kind: 'shape', value: 'double-frame',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><rect x="11" y="7" width="54" height="23" rx="2" fill="#d7dce2"/><rect x="8" y="4" width="54" height="23" rx="2" fill="#fff" stroke="#262522" stroke-width="1.4"/><rect x="11" y="7" width="48" height="17" rx="1" fill="none" stroke="#262522" stroke-width="1"/></svg>`
      },
      {
        id: 'el-shape-pin-banner', label: 'Pinned Banner', kind: 'shape', value: 'pin-banner',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><polygon points="9,12 65,12 61,19 65,26 61,31 9,31 13,24 9,18" fill="#fff" stroke="#262522" stroke-width="1.35"/><path d="M34,3 L40,3 L39,9 L41,11 L33,11 L35,9 Z" fill="#f9b8c8" stroke="#262522" stroke-width="1.1"/></svg>`
      },
      {
        id: 'el-shape-corner-bracket', label: 'Corner Brackets', kind: 'shape', value: 'corner-bracket',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><rect x="10" y="6" width="54" height="22" fill="#fff" stroke="#262522" stroke-width="1.1" stroke-dasharray="3 3"/><path d="M7,14 L7,4 L17,4 L17,7 L10,7 L10,14 Z" fill="#f9b8c8" stroke="#262522" stroke-width="1"/><path d="M67,14 L67,4 L57,4 L57,7 L64,7 L64,14 Z" fill="#f9b8c8" stroke="#262522" stroke-width="1"/></svg>`
      },
      {
        id: 'el-shape-pastel-ribbon', label: 'Pastel Ribbon', kind: 'shape', value: 'pastel-ribbon',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><path d="M16,13 L5,15 L10,20 L5,25 L19,25 Z" fill="#f5c2d1" stroke="#2b2525" stroke-width="1.1"/><path d="M58,13 L69,15 L64,20 L69,25 L55,25 Z" fill="#f5c2d1" stroke="#2b2525" stroke-width="1.1"/><path d="M16,10 Q37,6 58,10 L56,23 Q37,19 18,23 Z" fill="#fce3ea" stroke="#2b2525" stroke-width="1.3"/></svg>`
      },
      {
        id: 'el-shape-bow-cloud', label: 'Bow Cloud', kind: 'shape', value: 'bow-cloud',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><rect x="8" y="9" width="58" height="18" rx="9" fill="#fff" stroke="#2b2525" stroke-width="1.3"/><ellipse cx="56" cy="9" rx="4" ry="2.4" fill="#f8bfd0" stroke="#2b2525" stroke-width="1"/><ellipse cx="63" cy="11" rx="4" ry="2.4" fill="#f8bfd0" stroke="#2b2525" stroke-width="1"/></svg>`
      },
      {
        id: 'el-shape-torn-clip', label: 'Clipped Strip', kind: 'shape', value: 'torn-clip',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><rect x="8" y="11" width="58" height="17" fill="#fff" stroke="#2b2525" stroke-width="1.3"/><path d="M16,18 L15,7 C14.5,4.5 19,4 19.5,6.5 L20.5,17" fill="none" stroke="#e47095" stroke-width="1.6" stroke-linecap="round"/></svg>`
      },
      {
        id: 'el-shape-washi-curl', label: 'Taped Curl', kind: 'shape', value: 'washi-curl',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><path d="M9,8 L65,8 L65,22 L57,28 L9,28 Z" fill="#fff" stroke="#2b2525" stroke-width="1.3"/><polygon points="57,28 57,22 65,22" fill="#ece7e1" stroke="#2b2525" stroke-width="1"/><g transform="translate(11,9) rotate(-35)"><rect x="-7" y="-2.2" width="14" height="4.4" fill="#cbbbe8" stroke="#2b2525" stroke-width="0.9"/></g><g transform="translate(63,9) rotate(35)"><rect x="-7" y="-2.2" width="14" height="4.4" fill="#cbbbe8" stroke="#2b2525" stroke-width="0.9"/></g></svg>`
      },
      {
        id: 'el-shape-flower-stitch', label: 'Floral Stitch', kind: 'shape', value: 'flower-stitch',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><rect x="7" y="8" width="56" height="19" fill="#fff" stroke="#2b2525" stroke-width="1.25"/><rect x="10" y="11" width="50" height="13" fill="none" stroke="#2b2525" stroke-width="0.9" stroke-dasharray="3.5 2"/><circle cx="62" cy="18" r="5" fill="#f8b4c9" stroke="#2b2525" stroke-width="1"/><circle cx="62" cy="18" r="2" fill="#ffe26a"/></svg>`
      },
      {
        id: 'el-shape-wave-hearts', label: 'Hearts Ribbon', kind: 'shape', value: 'wave-hearts',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><path d="M8,10 Q24,5 40,10 T68,9 L63,18 L68,26 Q52,30 36,25 T8,25 Z" fill="#fff" stroke="#2b2525" stroke-width="1.3"/><circle cx="11" cy="15" r="2.6" fill="#f7a6bf" stroke="#2b2525" stroke-width="0.9"/></svg>`
      },
      {
        id: 'el-shape-filmstrip', label: 'Filmstrip', kind: 'shape', value: 'filmstrip',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><rect x="6" y="7" width="62" height="20" fill="#fff" stroke="#2b2525" stroke-width="1.3"/><line x1="15" y1="7" x2="15" y2="27" stroke="#2b2525" stroke-width="1.1"/><line x1="59" y1="7" x2="59" y2="27" stroke="#2b2525" stroke-width="1.1"/><rect x="9" y="10" width="3.5" height="3" fill="none" stroke="#2b2525" stroke-width="0.9"/><rect x="9" y="21" width="3.5" height="3" fill="none" stroke="#2b2525" stroke-width="0.9"/><rect x="61.5" y="10" width="3.5" height="3" fill="none" stroke="#2b2525" stroke-width="0.9"/><rect x="61.5" y="21" width="3.5" height="3" fill="none" stroke="#2b2525" stroke-width="0.9"/></svg>`
      },
      {
        id: 'el-shape-pastel-ticket', label: 'Pastel Ticket', kind: 'shape', value: 'pastel-ticket',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><path d="M8,7 H66 V14 A3,3 0 0 0 66,20 V27 H8 V20 A3,3 0 0 0 8,14 Z" fill="#fff" stroke="#2b2525" stroke-width="1.3"/><path d="M52,7 H66 V14 A3,3 0 0 0 66,20 V27 H52 Z" fill="#fce1e8"/><line x1="52" y1="7" x2="52" y2="27" stroke="#2b2525" stroke-width="1.1" stroke-dasharray="2.5 2"/></svg>`
      },
      {
        id: 'el-shape-doodle-offset', label: 'Doodle Offset', kind: 'shape', value: 'doodle-offset',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><rect x="13" y="8" width="52" height="22" rx="4.5" fill="#e6d7c8" stroke="#111" stroke-width="1.4"/><rect x="9" y="4" width="52" height="22" rx="4.5" fill="#fff" stroke="#111" stroke-width="1.5"/></svg>`
      },
      {
        id: 'el-shape-idea-bulb', label: 'Idea Bulb Box', kind: 'shape', value: 'idea-bulb',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><circle cx="37" cy="8" r="5" fill="#fff" stroke="#111" stroke-width="1.3"/><path d="M31,12 H10 Q7,12 7,15 V28 Q7,31 10,31 H64 Q67,31 67,28 V15 Q67,12 64,12 H43" fill="#fff" stroke="#111" stroke-width="1.35"/></svg>`
      },
      {
        id: 'el-shape-dotted-pill', label: 'Dotted Pill', kind: 'shape', value: 'dotted-pill',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><rect x="10" y="9" width="58" height="21" rx="6" fill="#ffc36e"/><rect x="7" y="6" width="58" height="21" rx="6" fill="#fff" stroke="#111" stroke-width="1.4"/></svg>`
      },
      {
        id: 'el-shape-arc-info', label: 'Gold Arc Card', kind: 'shape', value: 'arc-info',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><path d="M12,6 H60 C66,12 66,22 60,28 H12 Z" fill="#fff" stroke="#161616" stroke-width="1.2"/><circle cx="14" cy="17" r="8" fill="#ffd000"/><circle cx="62" cy="8" r="4.2" fill="#ffd000"/></svg>`
      },
      {
        id: 'el-shape-organic-blob', label: 'Organic Blob', kind: 'shape', value: 'organic-blob',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><path d="M14,8 C28,2 54,4 63,12 C70,19 67,29 54,31 C38,33 18,32 10,25 C3,19 5,11 14,8 Z" fill="#9c6b3b"/><path d="M14,8 C28,2 54,4 63,12 C70,19 67,29 54,31 C38,33 18,32 10,25 C3,19 5,11 14,8 Z" fill="none" stroke="#c9a96e" stroke-width="1.2" transform="translate(2,1.5)"/></svg>`
      },
      {
        id: 'el-shape-scoop-card', label: 'Retro Scoop', kind: 'shape', value: 'scoop-card',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><rect x="12" y="7" width="54" height="23" fill="#162447"/><path d="M9,5 H63 V28 H19 A10,10 0 0 0 9,18 Z" fill="#f9f6f0" stroke="#162447" stroke-width="1.35"/><circle cx="63" cy="28" r="2.4" fill="#ffd600" stroke="#162447" stroke-width="1"/></svg>`
      },
      {
        id: 'el-shape-orbit-circle', label: 'Orbit Circle', kind: 'shape', value: 'orbit-circle',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><ellipse cx="37" cy="17" rx="28" ry="9" fill="none" stroke="#ffd600" stroke-width="1.6" transform="rotate(-16 37 17)"/><circle cx="37" cy="17" r="11" fill="#fff" stroke="#162447" stroke-width="1.35"/><circle cx="60" cy="9" r="2.4" fill="#ffd600" stroke="#162447" stroke-width="0.9"/></svg>`
      },
      {
        id: 'el-shape-geo-hex', label: 'Geo Hex', kind: 'shape', value: 'geo-hex',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><polygon points="22,4 50,4 61,17 50,30 22,30 11,17" fill="#251842"/><path d="M53,6 L65,17 L53,32 H25" fill="none" stroke="#f59e0b" stroke-width="1.6" stroke-dasharray="8 3 1.5 3" stroke-linecap="round"/></svg>`
      },
      {
        id: 'el-shape-geo-tri', label: 'Geo Triangle', kind: 'shape', value: 'geo-tri',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><polygon points="36,4 62,29 10,29" fill="#f6e54a"/><path d="M39,6 L66,32 H15" fill="none" stroke="#251842" stroke-width="1.6" stroke-dasharray="8 3 1.5 3" stroke-linecap="round"/></svg>`
      },
      {
        id: 'el-shape-geo-rect', label: 'Geo Box', kind: 'shape', value: 'geo-rect',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><rect x="10" y="5" width="50" height="23" fill="#251842"/><path d="M62,7 H65 V31 H14" fill="none" stroke="#f59e0b" stroke-width="1.6" stroke-dasharray="9 3 1.5 3" stroke-linecap="round"/></svg>`
      },
      {
        id: 'el-shape-geo-diamond-back', label: 'Layered Diamond', kind: 'shape', value: 'geo-diamond-back',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><rect x="21" y="7" width="32" height="20" fill="#251842"/><polygon points="37,2 58,17 37,32 16,17" fill="#f6e54a"/></svg>`
      },
      {
        id: 'el-shape-geo-speech', label: 'Geo Speech', kind: 'shape', value: 'geo-speech',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><path d="M10,5 H60 V31 L48,24 H10 Z" fill="#251842"/><path d="M62,7 H65 V32 M45,27 H14" fill="none" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="8 3 1.5 3" stroke-linecap="round"/></svg>`
      },
      {
        id: 'el-shape-geo-diamond', label: 'Geo Diamond', kind: 'shape', value: 'geo-diamond',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><polygon points="35,3 57,17 35,31 13,17" fill="#f6e54a"/><path d="M39,4 L62,18 L39,32" fill="none" stroke="#251842" stroke-width="1.6" stroke-dasharray="8 3 1.5 3" stroke-linecap="round"/></svg>`
      },
      {
        id: 'el-shape-memo-dotgrid', label: 'Memo Dot Grid', kind: 'shape', value: 'memo-dotgrid',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><rect x="13" y="4" width="48" height="26" fill="#f8f9fb" stroke="#cbd5e1" stroke-width="1.1"/><rect x="13" y="4" width="48" height="7" fill="#f38d8c"/><line x1="13" y1="11" x2="61" y2="11" stroke="#1f2229" stroke-width="1" stroke-dasharray="2.5 2"/><circle cx="24" cy="19" r="0.9" fill="#9ca3af"/><circle cx="37" cy="19" r="0.9" fill="#9ca3af"/><circle cx="50" cy="19" r="0.9" fill="#9ca3af"/><circle cx="24" cy="25" r="0.9" fill="#9ca3af"/><circle cx="37" cy="25" r="0.9" fill="#9ca3af"/><circle cx="50" cy="25" r="0.9" fill="#9ca3af"/></svg>`
      },
      {
        id: 'el-shape-memo-graph', label: 'Memo Graph', kind: 'shape', value: 'memo-graph',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><rect x="13" y="4" width="48" height="26" fill="#f8f9fb" stroke="#cbd5e1" stroke-width="1.1"/><rect x="13" y="4" width="48" height="7" fill="#6ab499"/><line x1="13" y1="11" x2="61" y2="11" stroke="#1f2229" stroke-width="1" stroke-dasharray="2.5 2"/><path d="M25 11v19M37 11v19M49 11v19M13 18h48M13 24h48" stroke="#cbd5e1" stroke-width="0.7"/></svg>`
      },
      {
        id: 'el-shape-clock-card', label: 'Clock Face', kind: 'shape', value: 'clock-card',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><rect x="20" y="3" width="34" height="28" fill="#e4dfd2"/><circle cx="37" cy="17" r="11" fill="#fff" stroke="#2c2b29" stroke-width="1.1"/><circle cx="37" cy="17" r="1.4" fill="#2c2b29"/></svg>`
      },
      {
        id: 'el-shape-story-note', label: 'Story Note', kind: 'shape', value: 'story-note',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><rect x="17" y="3" width="40" height="28" fill="#fbc295"/><rect x="22" y="6" width="30" height="9" rx="2.5" fill="#fbfaf5" stroke="#2c2b29" stroke-width="0.9"/><line x1="22" y1="20" x2="52" y2="20" stroke="#2c2b29" stroke-width="0.8"/><line x1="22" y1="25" x2="52" y2="25" stroke="#2c2b29" stroke-width="0.8"/></svg>`
      },
      {
        id: 'el-shape-series-spread', label: 'Series Spread', kind: 'shape', value: 'series-spread',
        renderMini: () => `<svg viewBox="0 0 74 34" style="width:100%;height:30px;overflow:visible;"><rect x="8" y="3" width="28" height="28" fill="#fceee9"/><rect x="36" y="3" width="30" height="28" fill="#f7ced2"/><line x1="36" y1="3" x2="36" y2="31" stroke="#b8989d" stroke-width="1" stroke-dasharray="2.5 2"/><rect x="41" y="7" width="20" height="16" fill="#fff" stroke="#2b2f36" stroke-width="0.9"/></svg>`
      },
      {
        id: 'el-icon-triple-alert', label: 'Triple Alert !!!', kind: 'icon', value: 'triple-alert', iconPos: 'top-right', iconStyle: 'line',
        renderMini: () => `<div style="display:flex;align-items:center;justify-content:center;width:100%;height:28px;">${cardIconSVG('triple-alert', 'line')}</div>`
      },
      {
        id: 'el-icon-gold-medallion', label: 'Gold Medallion', kind: 'icon', value: 'team-chat', iconPos: 'left-medallion', iconStyle: 'line',
        renderMini: () => `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:#ffd000;color:#161616;padding:4px;">${cardIconSVG('team-chat', 'line')}</div>`
      },
      {
        id: 'el-icon-idea-bulb', label: 'Idea Bulb Icon', kind: 'icon', value: 'idea-bulb', iconPos: 'left-medallion', iconStyle: 'line',
        renderMini: () => `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:#ffd000;color:#161616;padding:4px;">${cardIconSVG('idea-bulb', 'line')}</div>`
      },
      {
        id: 'el-icon-team-chat', label: 'Team Chat Icon', kind: 'icon', value: 'team-chat', iconPos: 'inline', iconStyle: 'line',
        renderMini: () => `<div style="display:flex;align-items:center;justify-content:center;width:24px;height:24px;color:#161616;">${cardIconSVG('team-chat', 'line')}</div>`
      },
      {
        id: 'el-icon-gears-search', label: 'Gears Search', kind: 'icon', value: 'gears-search', iconPos: 'left-medallion', iconStyle: 'line',
        renderMini: () => `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:#ffd000;color:#161616;padding:4px;">${cardIconSVG('gears-search', 'line')}</div>`
      },
      {
        id: 'el-icon-bar-growth', label: 'Bar Growth', kind: 'icon', value: 'bar-growth', iconPos: 'left-medallion', iconStyle: 'line',
        renderMini: () => `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:#ffd000;color:#161616;padding:4px;">${cardIconSVG('bar-growth', 'line')}</div>`
      },
      {
        id: 'el-icon-globe-grid', label: 'Globe Grid', kind: 'icon', value: 'globe-grid', iconPos: 'left-medallion', iconStyle: 'line',
        renderMini: () => `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:#ffd000;color:#161616;padding:4px;">${cardIconSVG('globe-grid', 'line')}</div>`
      },
      {
        id: 'el-icon-calendar-check', label: 'Calendar Check', kind: 'icon', value: 'calendar-check', iconPos: 'left-medallion', iconStyle: 'line',
        renderMini: () => `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:#ffd000;color:#161616;padding:4px;">${cardIconSVG('calendar-check', 'line')}</div>`
      },
      {
        id: 'el-icon-coin-stacks', label: 'Coin Stacks', kind: 'icon', value: 'coin-stacks', iconPos: 'left-medallion', iconStyle: 'line',
        renderMini: () => `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:#ffd000;color:#161616;padding:4px;">${cardIconSVG('coin-stacks', 'line')}</div>`
      },
      {
        id: 'el-icon-team-group', label: 'Team Group', kind: 'icon', value: 'team-group', iconPos: 'left-medallion', iconStyle: 'line',
        renderMini: () => `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:#ffd000;color:#161616;padding:4px;">${cardIconSVG('team-group', 'line')}</div>`
      },
      {
        id: 'el-icon-flower-blossom', label: 'Flower Blossom', kind: 'icon', value: 'flower-blossom', iconPos: 'top-right', iconStyle: 'line',
        renderMini: () => `<div style="display:flex;align-items:center;justify-content:center;width:26px;height:26px;">${cardIconSVG('flower-blossom', 'line')}</div>`
      },
      {
        id: 'el-icon-top-right-bow', label: 'Corner Bow', kind: 'icon', value: 'ribbon-bow', iconPos: 'top-right', iconStyle: 'line',
        renderMini: () => `<div style="width:100%;height:26px;background:#fdf9f2;border:1px solid #8d906f;border-radius:5px;position:relative;"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="#e69aa7" stroke-width="1.6" stroke-linecap="round" style="position:absolute;top:4px;right:5px;"><path d="M10 9.6c-2-2.6-5.3-3.9-6.2-2.2-.9 1.6 1.5 3.6 6.2 2.2Zm0 0c2-2.6 5.3-3.9 6.2-2.2.9 1.6-1.5 3.6-6.2 2.2Z"/><path d="M10 10.2c-1.8 2.2-3.6 3.9-5.5 4.8M10 10.2c1.2 2.4 2.2 4.1 3.3 5.5"/></svg></div>`
      },
      {
        id: 'el-accent-title', label: 'Accent Title', kind: 'text-tint', value: 'title-accent',
        renderMini: () => `<div style="display:flex;flex-direction:column;gap:2.5px;width:100%;padding:0 3px;"><span style="font-size:8px;font-weight:800;color:#f2994a;letter-spacing:0.03em;">STEP TITLE</span><span style="height:2.5px;width:86%;background:#3a3f47;opacity:0.55;border-radius:1px;"></span><span style="height:2px;width:64%;background:#3a3f47;opacity:0.35;border-radius:1px;"></span></div>`
      },
      {
        id: 'el-icon-right-solid', label: 'Right Solid Icon', kind: 'icon', value: 'person', iconPos: 'right', iconStyle: 'solid',
        renderMini: () => `<div style="width:100%;height:26px;background:#fff;border:1px solid #cbd5e1;border-radius:4px;display:flex;align-items:center;justify-content:space-between;padding:0 5px;"><div style="display:flex;flex-direction:column;gap:2.5px;width:54%;"><span style="height:2.5px;background:#d83a52;border-radius:1px;"></span><span style="height:2px;width:72%;background:#d83a52;opacity:0.4;border-radius:1px;"></span></div><svg viewBox="0 0 20 20" width="15" height="15" fill="#d83a52"><path d="M10 2.7a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2Zm0 8.5c3.5 0 6.2 2.1 6.7 5.4.1.6-.3 1.1-.9 1.1H4.2c-.6 0-1-.5-.9-1.1.5-3.3 3.2-5.4 6.7-5.4Z"/></svg></div>`
      }
    ]
  },
  {
    label: 'Text Tint & Widget Accent',
    items: [
      {
        id: 'el-accent-auto', label: 'Default Ink Text', kind: 'text-tint', value: 'auto',
        renderMini: () => `<div style="display:flex;flex-direction:column;gap:2.5px;width:100%;padding:0 3px;"><span style="font-size:8px;font-weight:700;color:#0f1115;">Default Title</span><span style="height:2.5px;width:82%;background:#0f1115;opacity:0.45;border-radius:1px;"></span></div>`
      },
      {
        id: 'el-accent-title', label: 'Accent Title', kind: 'text-tint', value: 'title-accent',
        renderMini: () => `<div style="display:flex;flex-direction:column;gap:2.5px;width:100%;padding:0 3px;"><span style="font-size:8px;font-weight:800;color:#f2994a;letter-spacing:0.03em;">STEP TITLE</span><span style="height:2.5px;width:86%;background:#3a3f47;opacity:0.55;border-radius:1px;"></span><span style="height:2px;width:64%;background:#3a3f47;opacity:0.35;border-radius:1px;"></span></div>`
      },
      {
        id: 'el-accent-text', label: 'Accent Text', kind: 'text-tint', value: 'accent',
        renderMini: () => `<div style="display:flex;flex-direction:column;gap:2px;width:100%;padding:0 3px;"><span style="font-size:8.5px;font-weight:700;color:#d83a52;">Accent Title</span><span style="height:2.5px;width:82%;background:#d83a52;opacity:0.55;border-radius:1px;"></span></div>`
      }
    ]
  }
];

const BADGE_SNAP_CONFIGS = [
  { id: 'top-left', label: 'Top L', badgePos: 'top-left', rx: 0.06, ry: 0.0 },
  { id: 'top-center', label: 'Top', badgePos: 'top-center', rx: 0.5, ry: 0.0 },
  { id: 'top-right', label: 'Top R', badgePos: 'top-right', rx: 0.94, ry: 0.0 },
  { id: 'left-spine', label: 'L Spine', badgePos: 'left-spine', badgeStyle: 'strip', rx: 0.0, ry: 0.5 },
  { id: 'right-spine', label: 'R Spine', badgePos: 'right-spine', badgeStyle: 'strip', rx: 1.0, ry: 0.5 },
  { id: 'inline', label: 'Inline', badgePos: 'inline', badgeStyle: 'inline', rx: 0.3, ry: 0.34 },
  { id: 'bottom-left', label: 'Bot L', badgePos: 'bottom-left', rx: 0.06, ry: 1.0 },
  { id: 'bottom-center', label: 'Bot', badgePos: 'bottom-center', rx: 0.5, ry: 1.0 },
  { id: 'bottom-right', label: 'Bot R', badgePos: 'bottom-right', rx: 0.94, ry: 1.0 }
];

const HEADER_SNAP_CONFIGS = {
  bar: [
    { id: 'top', label: 'Top Bar', headerPos: 'top', rx: 0.5, ry: 0.0 },
    { id: 'top-accent', label: 'Top Accent', headerPos: 'top-accent', rx: 0.16, ry: 0.04 },
    { id: 'bottom', label: 'Bottom Bar', headerPos: 'bottom', rx: 0.5, ry: 1.0 },
    { id: 'left', label: 'Left Bar', headerPos: 'left', rx: 0.0, ry: 0.5 },
    { id: 'right', label: 'Right Bar', headerPos: 'right', rx: 1.0, ry: 0.5 }
  ],
  banner: [
    { id: 'top', label: 'Top Banner', headerPos: 'top', rx: 0.5, ry: 0.15 },
    { id: 'bottom', label: 'Bottom Banner', headerPos: 'bottom', rx: 0.5, ry: 0.85 }
  ],
  'pill-cap': [
    { id: 'top-left', label: 'Cap Left', headerPos: 'top-left', rx: 0.16, ry: 0.0 },
    { id: 'top-center', label: 'Cap Center', headerPos: 'top-center', rx: 0.5, ry: 0.0 },
    { id: 'top-right', label: 'Cap Right', headerPos: 'top-right', rx: 0.84, ry: 0.0 }
  ]
};

