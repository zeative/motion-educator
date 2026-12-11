// Every moment of the film as a named cue taken from a spoken word.
// No other file holds a second: change the voice, the rate or a sentence and the whole film follows.
const VO = window.VO;
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, "");

function sentence(n) {
  const s = VO.sentences[n - 1];
  if (!s) throw new Error(`cues: no sentence ${n}`);
  return s;
}
function word(n, w, k = 1) {
  const s = sentence(n);
  const hits = s.words.filter((x) => norm(x.w) === norm(w));
  if (hits.length < k) throw new Error(`cues: no "${w}" (#${k}) in sentence ${n}: ${s.text}`);
  return hits[k - 1];
}

export const W = (n, w, k = 1) => word(n, w, k).s;          // when the word starts
export const WE = (n, w, k = 1) => word(n, w, k).e;         // when it ends
export const S = (n) => sentence(n).start;                  // sentence start
export const E = (n) => sentence(n).end;                    // sentence end
export const N = VO.sentences.length;
export const END = VO.total;                                // the last frame of the film
export const words = (n) => sentence(n).words;

// The cut into shot n: halfway through the pause before its sentence (the first shot starts at 0).
export const CUT = (n) => (n <= 1 ? 0 : (E(n - 1) + S(n)) / 2);

export const C = {
  // hook
  tower: W(1, "tower"), high: WE(1, "high"),
  sinking: W(3, "sinking"), soft: W(3, "soft"), leaning: W(3, "leaning"),
  piles: W(4, "piles"),
  deep: W(5, "deep"), fifteen: W(5, "fifteen-story"), carry: W(5, "carry"), weight: W(5, "weight"), past: W(5, "past"),
  pileTag: W(6, "pile"),
  // wind
  windy: S(7), sways: W(7, "sways"), across: W(7, "across"),
  peels: W(8, "peels"), left1: W(8, "left"), right: W(8, "right"), left2: W(8, "left", 2), shoving: W(8, "shoving"),
  notch: W(9, "notch"),
  stepped: W(10, "stepped"), breakUp: W(10, "break"), push: W(10, "push"), forty: W(10, "forty"),
  notchTag: W(11, "notched"),
  // damper
  top12: W(12, "top"), seasick: W(12, "seasick"),
  gentle: W(13, "gentle"), stomach: W(13, "stomach"),
  ball: W(14, "ball"),
  tonnes: W(15, "six"), tonnesEnd: W(15, "tonnes"),
  leans: W(16, "leans"), swings: W(16, "swings"), pulls: W(16, "pulls"),
  damperTag: W(17, "tuned"),
  // lightning
  storm: S(18), hit: W(18, "hit"),
  draw: W(19, "draw"), empire: W(19, "empire"), times: W(19, "twenty-three"),
  rod: W(20, "rod"),
  tip: W(21, "tip"), ground: W(21, "ground"), frame: W(21, "frame"), rooms: W(21, "rooms"),
  rodTag: W(22, "lightning"),
  // everything
  everything: W(23, "everything"), except: W(24, "except"),
  // water
  taps: W(25, "taps"), dry: W(25, "dry"),
  pushing: W(26, "pushing"), pressure: W(26, "pressure"), burst: W(26, "burst"),
  tanks: W(27, "tanks"),
  pumps: W(28, "pumps"), stage: W(28, "stage"), feeds: W(28, "feeds"),
  tankTag: W(29, "water"),
  // twist
  typhoon: S(30), meter: W(31, "meter"), further: W(31, "further"),
  instinct: W(32, "instinct"), lock: W(32, "lock"), loose: W(32, "loose"),
  working: W(34, "working"), absorbers: W(34, "absorbers"), heat: W(34, "heat"),
  lockIt: W(35, "lock"), energy: W(35, "energy"),
  real: W(36, "real"), taipei: W(36, "taipei"), swung: W(36, "swung"),
  // rule
  still: W(37, "still"),
  sway: W(38, "sway"),
};
