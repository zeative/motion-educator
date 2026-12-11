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
  open: 0,
  climbOut: W(3, "climbs"),
  walksOut: W(3, "walks"),
  lid: W(4, "lid"),
  damp: W(5, "damp"),
  gills1: W(5, "gills"),
  lidTag: W(6, "glass"),
  // heat
  night: S(7),
  hides: W(7, "hides"),
  tropical: W(8, "tropical"),
  mat: W(9, "mat"),
  thermostat: W(10, "thermostat"),
  warmEnd: W(10, "warm"),
  eighty: W(10, "eighty"),
  matTag: W(11, "heat"),
  // water
  morning: S(12),
  tiny: W(12, "tiny"),
  seawater: W(13, "seawater"),
  pool: W(14, "pool"),
  dunks: W(15, "dunks"),
  tops: W(15, "tops"),
  climbsOutRamp: W(15, "climbs"),
  poolTag: W(16, "salt"),
  // shells
  week: S(17),
  spilling: W(17, "spilling"),
  borrow: W(18, "borrow"),
  shells: W(19, "shells"),
  sizeUp: W(19, "size"),
  tests: W(20, "tests"),
  slips: W(20, "slips"),
  newOne: W(20, "new"),
  shellsTag: W(21, "spare"),
  // substrate
  digging: W(22, "digging"),
  sticks: W(22, "sticks"),
  bury: W(23, "bury"),
  molt1: W(23, "molt"),
  pour: W(24, "pour"),
  substrate: W(24, "substrate"),
  coconut: W(24, "coconut"),
  six: W(25, "six"),
  damp2: W(25, "damp"),
  tunnels: W(25, "tunnels"),
  substrateTag: W(26, "deep"),
  // everything
  everything: W(27, "everything"),
  except: W(28, "except"),
  // branch
  climbGlass: W(29, "climbing"),
  falling: W(29, "falling"),
  back: W(29, "back"),
  trees: W(30, "trees"),
  branch: W(31, "branch"),
  bark: W(32, "bark"),
  up: W(32, "up"),
  down: W(32, "down"),
  branchTag: W(33, "climbing"),
  // twist
  month: S(34),
  digsDown: W(34, "digs"),
  vanishes: W(34, "vanishes"),
  daysPass: S(35),
  instinct: S(36),
  digUp: W(36, "dig"),
  check: W(36, "check"),
  rewind: S(37),
  rewindEnd: E(37),
  molting: W(38, "molting"),
  shedding: W(38, "shedding"),
  bigger: W(38, "bigger"),
  weeks: W(39, "weeks"),
  soft: W(39, "soft"),
  kill: W(39, "kill"),
  done: W(40, "done"),
  eats: W(40, "eats"),
  calcium: W(40, "calcium"),
  // rule
  notGone: S(41),
  growing: W(41, "growing"),
  rule: S(42),
  vanishesRule: W(42, "vanishes"),
  alone: W(42, "alone"),
  aloneEnd: WE(42, "alone"),
  end: END,
};
