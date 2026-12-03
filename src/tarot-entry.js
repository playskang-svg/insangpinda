import { CARDS, cardById } from './taro/cards.js';
import { GENRES, genreById } from './taro/genres.js';
import { makeDraw } from './taro/draw.js';
import { freeReading } from './taro/build.js';
import { DISCLAIMER } from './taro/frames.js';
let LIB = null;
const load = async () => LIB || (LIB = await (await fetch('/data/cards.json')).json());
globalThis.InsangTarot = { CARDS, cardById, GENRES, genreById, makeDraw, DISCLAIMER, load,
  read: async (genre, picks, question) => { const lib = await load(); return { free: freeReading(lib, { genre, picks, question }) }; } };   // 상세 풀이는 서버(/api/tarot/open)가 만든다

