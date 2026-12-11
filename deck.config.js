/* Deck settings. Edited by hand or by tools/new_deck.py. */
window.DECK_CONFIG = {
  title: 'Evidence Desk',
  minutes: 3,                 // talk length: drives the pace bar and slide time windows; 0 hides the bar
  numbering: true,            // "01 TITLE" tag top right on every slide (a slide can opt out with tag: false)
  lang: 'en-GB',              // number formatting (1,234.5); 'nl-BE' gives 1.234,5
  clickToAdvance: false,      // mouse click on empty stage = next build
  logos: [
    // bottom-left, original colours, no box. Trim the file's own padding first (tools/new_deck.py --logo does this).
    // { src: 'assets/logos/<file>.png', alt: 'Organiser', height: 40 },
  ],
  qa: {
    maxWords: 20,             // visible words per build (source captions excluded)
    minFont: 18,              // px on the 1920 x 1080 stage (source captions excluded)
    wpm: 130,                 // speaking rate for the time-window check
    forbid: ['real-time', 'caused by', 'guarantee', 'predicts', 'proves', 'the AI calculates'],               // claims the deck must never make, e.g. 'real-time', 'guaranteed', 'AI engine'
  },
};
