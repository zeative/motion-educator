// Every moment of the film as a named cue taken from a spoken word.
// No other file holds a second: change the voice, the rate or a sentence and the whole film follows.
const VO = window.VO;
// "Nîmes" is matched as "nimes": accents and punctuation are dropped before comparing
const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9']/g, "");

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
  roman: W(1, "roman"), century: W(1, "century"),
  job: W(2, "job"), spring: W(2, "spring"), twenty: W(2, "twenty"), kmAway: W(2, "away"), nimes: W(2, "nimes"),
  // only gravity
  pumps: W(3, "pumps"), engines: W(3, "engines"), gravity: W(3, "gravity"),
  // the fall
  barely: W(4, "barely"), higher: W(4, "higher"), city4: W(4, "city"),
  whole5: W(5, "whole"), drop5: W(5, "drop"), less: W(5, "less"), twenty5: W(5, "twenty"),
  slope: W(6, "slope"), wrong: W(6, "wrong"), stops: W(6, "stops"),
  // loop 1: the chorobates
  build7: W(7, "build"), cho7: W(7, "chorobates"), wooden: W(7, "wooden"), bench: W(7, "bench"), feet: W(7, "twenty"),
  groove: W(7, "groove"), top7: W(7, "top"),
  flat: W(8, "flat"), level: W(8, "level"), measure: W(8, "measure"), fall8: W(8, "fall"),
  choTag: W(9, "chorobates"),
  // loop 2: the winding route
  hills: W(10, "hills"), block10: W(10, "block"), climb: W(10, "climb"),
  around: W(11, "around"), hugs: W(11, "hugs"), curve1: W(11, "curve"), curve2: W(11, "curve", 2), height: W(11, "height"),
  crow: W(12, "crow"), becomes: W(12, "becomes"), fifty12: W(12, "fifty"), channel12: W(12, "channel"),
  routeTag: W(13, "winding"),
  // loop 3: the bridge
  gardon: W(14, "gardon"), valley: W(14, "valley"), fifty14: W(14, "fifty"), deep: W(14, "deep"),
  afford: W(15, "afford"), single: W(15, "single"), down15: W(15, "down"),
  bridge16: W(16, "bridge"), three: W(16, "three"), tiers: W(16, "tiers"), arches: W(16, "arches"), blocks16: W(16, "blocks"),
  six: W(16, "six"), tonnes: W(16, "tonnes"),
  men: W(17, "men"), walk: W(17, "walk"), wheels: W(17, "wheels"), hoist: W(17, "hoist"), laid: W(17, "laid"),
  without: W(17, "without"), mortar: W(17, "mortar"),
  pontTag: W(18, "pont"),
  // loop 4: the covered channel
  open19: W(19, "open"), leak: W(19, "leak"), fill19: W(19, "fill"), leaves: W(19, "leaves"), dirt: W(19, "dirt"),
  seal: W(20, "seal"), lining: W(20, "lining"), lime: W(20, "lime"), pottery: W(20, "pottery"), slabs: W(20, "slabs"),
  coverTag: W(21, "covered"),
  // false ending
  reaches: W(22, "reaches"), nimes22: W(22, "nimes"), job22: W(22, "job"), done: W(22, "done"),
  notQuite: W(23, "not"),
  // loop 5: the castellum
  pours: W(24, "pours"), spot: W(24, "spot"), whole24: W(24, "whole"), thirsty: W(24, "thirsty"),
  cast25: W(25, "castellum"), round: W(25, "round"), splits: W(25, "splits"), ten: W(25, "ten"), pipes: W(25, "pipes"),
  each: W(25, "each"), town: W(25, "town"),
  castTag: W(26, "castellum"),
  // twist
  slow: W(27, "slow"), day: W(27, "day"), arrive: W(27, "arrive"),
  instinct: W(28, "instinct"), steeper: W(28, "steeper"), rushes: W(28, "rushes"),
  spend: W(29, "spend"), fast: W(29, "fast"), runs: W(29, "runs"), before: W(29, "before"), nimes29: W(29, "nimes"),
  arrives: W(30, "arrives"), tooLow: W(30, "too"), flow30: W(30, "flow"), city30: W(30, "city"),
  romans: W(31, "romans"), opposite: W(31, "opposite"), across: W(31, "across"), bridge31: W(31, "bridge"),
  drops31: W(31, "drops"), two31: W(31, "two"), cm: W(31, "centimetres"),
  fifty32: W(32, "fifty"), see: W(32, "see"), carried: W(32, "carried"), centuries: W(32, "centuries"),
  // proof and rule
  pont33: W(33, "pont"), stands: W(33, "stands"), thousand: W(33, "thousand"), later: W(33, "later"),
  pumps34: W(34, "pumps"), engines34: W(34, "engines"),
  slowRule: W(35, "slow"), distance: W(35, "distance"),
};
