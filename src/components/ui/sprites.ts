/**
 * Every sprite on the site, drawn by hand on a 12 × 12 grid. Rows are separated by "/", and short rows are filled up.
 * "." is empty, "#" takes the text colour, and the letters below are fixed colours.
 */
export const INKS: Record<string, string> = { o: "#ff765e", w: "#fffdf8", y: "#ffc94d", s: "#7fa35c", d: "#4c78b0", k: "#e0b57c", b: "#8a5a36", g: "#9aa4ae", p: "#f7a8b8", r: "#d9402a", t: "#46b5b0", v: "#8f6bb8" };

const drawings = {
  // The home scene
  papers: "/.#########/.#wwwwwww##/.#woooowww#/.#wwwwwwww#/.#w######w#/.#wwwwwwww#/.#w######w#/.#wwwwwwww#/.#w####www#/.##########",
  laptop: "/.##########/.#wwwwwwww#/.#woowwwww#/.#wwwoowww#/.#woooowww#/.#wwwwwwww#/.##########/############/#gggggggggg#/############",
  me: "....####/...#ssss#/..#skkkks#/..#skkkks#/..#skkkks#/..#ssssss#/...######/..#ssssss#/.#ssssssss#/.#ssssssss#/.##########",
  camera: "/...####/..#gggg#/############/#ggggggggoo#/#ggg####ggg#/#gg#wood#gg#/#gg#oood#gg#/#ggg####ggg#/#gggggggggg#/############",
  coffee: "...g..g/..g..g/...g..g//##########/#wwwwwwww###/#wwwwwwww#.#/#oooooooo#.#/#oooooooo###/#oooooooo#/.########",
  pens: "........##/.......#kk#/......#kkk#/.....#kkk#/....#kkk#/...#kkk#/..#kkk#/.#wkk#/.#ww#/.#ow#/.####",
  // Around the site
  letter: "/############/##wwwwwwww##/#w#wwwwww#w#/#ww#wwww#ww#/#www####www#/#wwwwoowwww#/#wwwoooowww#/#wwwwoowwww#/#wwwwwwwwww#/############",
  heart: "/..###..###/.#ooo##ooo#/#owwooooooo#/#owoooooooo#/#oooooooooo#/.#oooooooo#/..#oooooo#/...#oooo#/....#oo#/.....##",
  sun: ".....##/.#...##...#/..#......#/....####/...######/##.######.##/##.######.##/...######/....####/..#......#/.#...##...#/.....##",
  moon: "....####/..####/.####/.####/####/####/####/#####.....#/.#####...##/.##########/..########/....####",
  sound: "/.....##/....###..#/...####...#/#######.#.#/#######..##/#######..##/#######.#.#/...####...#/....###..#/.....##",
  mute: "/.....##/....###/...####/#######.r..r/#######..rr/#######..rr/#######.r..r/...####/....###/.....##",
  flag: "..#/..#oooo/..#oooooo/..#oooooooo/..#oooooooo/..#oooooo/..#oooo/..#/..#/..#/.###/#####",
  chip: "..#..#..#/..#..#..#/.##########/##ssssssss##/.#sswwwwss#/.#swssssws#/##swssssws##/.#sswwwwss#/.#ssssssss#/##########/..#..#..#/..#..#..#",
  star: ".....##/.....##/....#yy#/....#yy#/#####yy#####/#yyyyyyyyyy#/.#yyyyyyyy#/..#yyyyyy#/..#yyyyyy#/.#yyy##yyy#/.#y##..##y#/.##......##",
  gem: "/..########/.#twwttttt#/#twwttttttt#/############/#tttttttttt#/.#tttttttt#/..#tttttt#/...#tttt#/....#tt#/.....##",
  boat: ".....#/....w#/...ww#w/..www#ww/..www#www/.wwww#wwww/wwwww#wwwww/.....#/############/.#bbbbbbbb#/..########",
  fish: "////....####/#..#dddd#/##.#dddwd#/#.#dddddd#/##.#dddd#/#...####",
  ghost: "/...######/..#wwwwww#/.#wwwwwwww#/.#w##ww##w#/.#w##ww##w#/.#wwwwwwww#/.#wwwwwwww#/.#wwwwwwww#/.#w#ww#ww#w/.##.##.##.#",
  // Teaching machines
  banana: ".......##/.......#b#/.......#y#/......#yy#/......#yy#/.....#yyy#/....#yyyy#/..##yyyy#/.#yyyyyy#/#yyyyyy#/.######",
  easel: ".....##/.##########/.#wwwwwwww#/.#wwoowwww#/.#wwoowyyw#/.#wwoowyyw#/.#wwwwwwww#/.##########/...#.##.#/..#..##..#/.#...##...#",
  crate: "/....####/...#oooo#/...#oooo#/...#oooo#/.##########/#ssss##yyyy#/#ssss##yyyy#/#ssss##yyyy#/.##########",
  folder: "/.#####/#yyyyy#/#yyyyyy#####/#yyyyyyyyyy#/#y########y#/#ykkkkkkkky#/#ykkkkkkkky#/#ykkkkkkkky#/############",
  badge: "...######/..#yyyyyy#/.#yywwwwyy#/.#ywwyywwy#/.#ywyyyywy#/.#ywwyywwy#/.#yywwwwyy#/..#yyyyyy#/...######/..#oo##oo#/..#oo##oo#/..##....##",
  window: "/############/#r#y#s#gggg#/############/#wwwwwwwwww#/#wwww#wwwww#/#wwww##wwww#/#wwww###www#/#wwww##wwww#/#wwwwwwwwww#/############",
  chat: "/..########/.#tttttttt#/#tttttttttt#/#tt##tt##tt#/#tt##tt##tt#/#tttttttttt#/.#tttttttt#/..###t####/....#t#/....##",
  telescope: "/........##/.......#oo#/.....##oooo#/...##dd#oo#/..#dddd###/.#dd###.#/.###...###/......#.#.#/.....#..#..#/....#...#...",
  notebook: "/..#########/.##ooooooo#/.#wowwwwwo#/.##owwwwwo#/.#wooooooo#/.##ooooooo#/.#wooooooo#/.##ooooooo#/.#wooooooo#/..#########",
  brain: "/...##.##/..#pp#pp#/.#p#ppp#p#/#pppp#pppp#/#p##p#p##p#/#pppp#pppp#/#p#pp#pp#p#/.#ppp#ppp#/..#pp#pp#/...##.##",
  book: "/....yy/.y..yy..y/..y....y//#####.#####/#www###www#/#w#w#w#w#w#/#www#w#www#/#w#w#w#w#w#/#####w#####/....###",
  robots: "...#/..###.....#/.#w#w#...###/.#####..#w#w/..###...####/.#ooo#...##/.#ooo#..#dd#/.#ooo#..#dd#/..#.#...#dd#/..#.#....##/.##.##..#..#",
  chain: "/.####/#gggg#/#g##g#/#g#.#g#/#gg##gg#/.##gg##gg#/...#gg##gg#/....#g#.#g#/.....#g##g#/.....#gggg#/......####",
  graph: "/.###/#ooo#/#ooo####/.###...##/..#...#dd#/..#...#dd#/..#....##/.###...#/#sss###/#sss#/.###",
  crew: "//..##....##/.#oo#..#dd#/.#oo#..#dd#/..##....##/.....##/....#yy#/.####yy####/#oo##yy##dd#/#oo#yyyy#dd#/############",
  bots: ".####/#wwww#/#w##w#/#wwww#/.####/..#..####/....#dddd#/....#d##d#/....#dddd#/.....####/.......#",
  finddots: "/..####/.#wwww#/#wowwdw#/#wwwoww#/#wdwwow#/.#wwww#/..#####/......##/.......##/........##",
  hug: "/..#######/.#yyyyyyy#/#yy#yyy#yy#/#y#y#y#y#y#/#yyyyyyyyy#/#yy#####yy#/#yyy#r#yyy#/kk#yy#yy#kk/kkk#####kkk/.kk.....kk",
  llama: "..#.#/..###/.#www#/.#w#w#/.#www#/.#www####/.#wwwwwww#/.#wwwwwww#/.#wwwwwww#/.#w#####w#/.#w#...#w#/.##....##",
  flame: ".....#/....##/....#o#/...#oo#.#/..#ooo##o#/.#oooooooo#/.#ooyyooo#/#ooyyyyoo#/#ooywwyoo#/.#oywwyo#/..######",
  cubes: "....###/...#ooo#/..#ooooo#/...#ooo#/.######.###/#yyy#.##yyy#/#yyyy##yyyy#/#yyyy##yyyy#/.#yy#..#yy#/..##....##",
  layers: "/.....##/...##rr##/.##rrrrrr##/...##rr##/.##..##..##/.##oo##oo##/...##oo##/.##..##..##/.##yy##yy##/...##yy##/.....##",
  // Asking data questions
  snake: "/..#####/.#sssss#/.#s#sss#/.#ssssss#/oo#####ss#/.....#sss#/..####ss#/.#sssss#/#ss####....#/#sssssssss#/.#########",
  panda: "/##......##/###wwww###/.#wwwwwwww/#ww##ww##w#/#w#w#ww#w##/#w###ww####/#wwww##www#/.#wwwwwww#/..#w###w#/...#####",
  grid: "/###########/#o#w#w#w#o#/###########/#w#o#w#o#w#/###########/#w#w#d#w#w#/###########/#w#o#w#o#w#/###########",
  scatter: "/#.........o/#.......o#/#.....d.#/#......#..o/#.o...#/#....#..d/#..o#/#..#..o/#.#.d/#/###########",
  linechart: "/#.........r/#........r/#.......r/#..r...r/#.r.r.r/#r...r/#..d/#.d.dd..dd/#d....dd/#/###########",
  heatmap: "/###########/#rr#oo#yy#/#rr#oo#yy#/##########/#oo#yy#tt#/#oo#yy#tt#/##########/#yy#tt#dd#/#yy#tt#dd#/##########",
  clusters: "..oo/.oooo..../.oooo...dd/..oo...dddd/........dddd/.........dd//....ss/...ssss/..sssss/...sss",
  coins: "/......####/.....#yyyy#/.....#yyyy#/......####/.####.#yyy#/#yyyy#.###/#yyyy##yyyy#/.####.#yyyy#/#yyyy#.####/#yyyy##yyyy#/.####..####",
  bell: ".....##/....#oo#/....#oo#/...#oooo#/...#oooo#/..#oooooo#/..#oooooo#/.#oooooooo#/##oooooooo##/############",
  // Building the thing
  keycap: "/.#########/#wwwwwwwww#/#ww#####ww#/#wwww#wwww#/#wwww#wwww#/#wwww#wwww#/#wwwwwwwww#/#ggggggggg#/.#########",
  braces: "/...##...##/..#.....#/..#.....#/..#..o..#/.#...o...#/..#..o..#/..#.....#/..#..o..#/...##...##",
  next: "/###########/#wwwwwwwww#/###########/#wwwowwwww#/#wwwoowwww#/#wwwooowww#/#wwwoowwww#/#wwwowwwww#/###########",
  bolt: "......###/.....#yy#/....#yy#/...#yy#/..#yyy###/.#yyyyyy#/..###yy#/....#yy#/...#yy#/...#y#/...##",
  wave: "//..####/.#tttt#/#tt##tt#/#t#..###/#t#/#tt#...##/#ttt###tt###/#tttttttttt#/#ttwwttwwtt#/############",
  sliders: "//#######ooo#/.......ooo//##ooo######/..ooo//#####ooo###/.....ooo",
  database: "..#######/.#sssssss#/#sssssssss#/##sssssss##/#s#######s#/#sssssssss#/##sssssss##/#s#######s#/#sssssssss#/.#sssssss#/..#######",
  branch: ".###/#ooo#/#ooo#...###/.###...#ddd#/..#....#ddd#/..#.....###/..#......#/..#######/..#/.###/#sss#/.###",
  cloud: "//....####/...#wwww#/..#wwwwww##/.#wwwwwwwww#/#wwwwwwwwww#/#wwwwwwwwww#/.##########/....#..#/...o..o..o",
  // Finding the words
  ain: "....#####/...##..##/...##/...######/....####/..###/.###/.##/.##/.###....##/..########/....####",
  latin: "/....###/...#ooo#/...#o#o#/..#oo#oo#/..#o#.#o#/.#oo###oo#/.#ooooooo#/#oo#####oo#/#oo#...#oo#/####...####",
  dallah: ".....#/....#y#/...#yyy#/....###/##.#yyy#.##/.#yyyyyy#..#/..#yyyyy#..#/...#yyyy#.#/...#yyyy##/..#yyyyyy#/..#yyyyyy#/..########",
  pencil: "........##/.......#pp#/......#gpp#/.....#ygg#/....#yyy#/...#yyy#/..#yyy#/.#kyy#/.#kk#/.##k#/.###//",
  clapper: "/##w##w##w##/#w##w##w##w/############/#gggggggggg#/#gwwwwwwgg#/#gggggggggg#/#gwwwwggggg#/#gggggggggg#/############",
  pointer: "/#########/#ooooooo#/#o#####o#/#ooooooo#/########/....#w#/....#ww##/....#www#/....#w##/....##",
  megaphone: "/.........##/.......##o#/.....##ooo#/#####ooooo#./#www#ooooo#o/#www#ooooo#o/#####ooooo#/.#w#.##ooo#/.#w#...##o#/.###.....##",
  storyboard: "/############/#ddd##yyy###/#dwd##yoy#/#ddd##yyy#/###########/#pp###sss#/#prp##sws#/#ppp##sss#/###########",
  // Getting it seen
  search: "/..####/.#tttt#/#twwttt#/#twtttt#/#tttttt#/#tttttt#/.#tttt##/..#####k#/......#kk#/.......#kk#/........###",
  link: "/......####/.....#....#/....#..##..#/...#..#..#.#/......#..#.#/.#.##..#..#/#.#..#...#/#.#..#..#/#..##..#/.#....#/..####",
  target: "/...#####/..#rrrrr#/.#rwwwwwr#/#rwwrrrwwr#/#rwrwwwrwr#/#rwrwrwrwr#/#rwrwwwrwr#/#rwwrrrwwr#/.#rwwwwwr#/..#rrrrr#/...#####",
  frog: "/.###...###/#www#.#www#/#w#w###w#w#/#sssssssss#/#sssssssss#/#s#######s#/#ss#rrr#ss#/.#ss###ss#/#s#sssss#s#/##.#####.##",
  surf: ".......###/......#oo#/.....#oow#/....#oww#/....#wwo#/...#wwoo#/...#woo#/..#ooo#/..#oo#..tt/tt.##..tttt/ttttttttwwtt/twwttttttttt",
  bars: "/.......###/.......#o#/.......#o#/...###.#o#/...#y#.#o#/...#y#.#o#/###y#.#o#/#s#y#.#o#/#s#y#.#o#/###########",
  tag: "/######/#yyyyy#/#y##yyy#/#y##yyyy#/#yyyyyyyy#/#yyyyyyyyy#/.#yyyyyyy#/..#yyyyy#/...#yyy#/....#y#/.....#",
  briefcase: "/...#####/...#...#/###########/#bbbbbbbbb#/#bbbbbbbbb#/#####y#####/#bbb#y#bbb#/#bbbb#bbbb#/#bbbbbbbbb#/###########",
  page: "/###########/#o#y#s#www#/###########/#wwwwwwwww#/#w##ww###w#/#w##wwwwww#/#wwwww###w#/#w#####www#/#wwwwwwwww#/###########",
  // Making it look right
  palette: "/...######/.##kkkkkk#/#kkrkkykkk#/#kkkkkkkkk#/#kdkkkkksk#/#kkkkkkkk#/#kkkk##k#/.#kkk##k#/..#kkkk#/...####",
  scissors: "#........#/##......##/.##....##/..##..##/...####/....##/...####/.##.##.##/#oo##.#oo#/#o.o#.#o.o#/#oo#...#oo#/.##.....##",
  eye: "//...#####/.##wwwww##/#wwwdddwww#/#wwd###dww#/#wwd#w#dww#/#wwwdddwww#/.##wwwww##/...#####",
  wand: ".y.......y/yyy.....yyy/.y...y...y/....yyy/.....y##/.....#ww#/....#ww#/...###/..###/.###/###/##",
} as const;

export type Sprite = keyof typeof drawings;
export const SPRITES: Record<Sprite, readonly string[]> = Object.fromEntries(Object.entries(drawings).map(([name, art]) => [name, Array.from({ length: 12 }, (_, y) => (art.split("/")[y] ?? "").padEnd(12, "."))])) as Record<Sprite, string[]>;
