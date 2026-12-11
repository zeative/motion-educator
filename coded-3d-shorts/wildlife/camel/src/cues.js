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
  fifty: W(1, "Fifty"), shade: W(1, "shade"), noShade: W(1, "no"),
  camel: W(2, "camel"), walks: W(2, "walks"), straight: W(2, "straight"), water0: W(2, "water"), days0: W(2, "days"),
  lose: W(3, "lose"), quarter: W(3, "quarter"), weight: W(3, "weight"), keep: W(3, "keep"), walking: W(3, "walking"),
  // loop 1: sand
  wind: W(4, "wind"), lifts: W(4, "lifts"), wall: W(4, "wall"), sand: W(4, "sand"),
  breath: W(5, "breath"), blink: W(5, "blink"), grit: W(5, "grit"),
  look1: S(6),
  nostrils: W(7, "nostrils"), squeeze: W(7, "squeeze"), shut: WE(7, "shut"), lashes: W(7, "lashes"), catch: W(7, "catch"),
  clear: W(7, "clear"), third: W(7, "third"), sweeps: W(7, "sweeps"), wiper: W(7, "wiper"),
  shieldsTag: W(8, "sand"), shieldsEnd: E(8),
  // loop 2: thorns
  storm: W(9, "storm"), passes: W(9, "passes"), lunch: W(9, "lunch"), thorn: W(9, "thorn"),
  spines: W(10, "Spines"), shred: W(10, "shred"), mouth0: W(10, "mouth"),
  look2: S(11),
  lined: W(12, "lined"), hard: W(12, "hard"), cone: W(12, "cone-shaped"), point: W(12, "point"), throat: W(12, "throat"),
  lips: W(12, "lips"), leather: W(12, "leather"),
  papTag: W(13, "mouth"),
  // loop 3: the hump
  daysGo: W(14, "Days"), nothing: W(14, "nothing"), drink0: W(14, "drink"),
  heard: W(15, "heard"), survives: W(15, "survives"), drinking: W(15, "drinking"), hump: W(15, "hump"),
  look3: S(16),
  fat: W(17, "fat"), kilos: W(17, "kilos"), lump: W(17, "lump"), lean: W(17, "lean"), loses: W(17, "loses"), heatFast: W(17, "heat"),
  food: W(18, "food"), burns: W(18, "burns"), sags: W(18, "sags"),
  fatTag: W(19, "fat"),
  // loop 4: water and blood
  last: W(20, "last"), finds: W(20, "finds"), water: W(20, "water"),
  gulps: W(21, "gulps"), hundred: W(21, "hundred"), ten: W(21, "ten"),
  much: W(22, "much"), fast: W(22, "fast"), burst: W(22, "burst"), animals: W(22, "animals'"),
  look4: S(23),
  red: W(24, "red"), oval: W(24, "oval"), slip: W(24, "slip"), thick: W(24, "thick"), swell: W(24, "swell"), twice: W(24, "twice"), without: W(24, "without"),
  bloodTag: W(25, "oval"),
  // the false ending
  shields: W(26, "Shields"), spikes: W(26, "spikes"), fuel: W(26, "fuel"), blood: W(26, "blood", 1), built: W(26, "built"), inside: W(26, "inside"),
  reading: W(27, "reading"), wrong: W(27, "wrong"),
  // the twist
  afternoon: W(28, "afternoon"), past: W(28, "past"), forty: W(28, "forty"),
  instinct: W(29, "looks"), overheating: W(29, "overheating"), sweat: W(29, "sweat"), cool: W(29, "cool"), likeWe: W(29, "like", 2),
  again: S(30),
  nothingWrong: S(31), day: W(31, "day"), warm: W(31, "warm"), t34: W(31, "thirty-four"), t41: W(31, "forty-one"), barely: W(31, "barely"),
  stored: W(32, "stored"), never: W(32, "never"), almost: W(32, "almost"), five: W(32, "five"),
  night: W(33, "night"), cold: W(33, "cold"), takes: W(33, "takes"), free: W(33, "free"),
  fifties: W(34, "fifties"), sahara: W(34, "Sahara"), caught: W(34, "caught"), exactly: W(34, "exactly"),
  // the rule
  desert: W(35, "desert"), staying: W(35, "staying"), costs: W(35, "costs"),
  doesnt: W(36, "doesn't"), runs: W(36, "runs"), hot: W(36, "hot"), hotEnd: WE(36, "hot"),
};
