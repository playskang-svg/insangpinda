import { CARDS, cardById } from './taro/cards.js';
import { GENRES, genreById } from './taro/genres.js';
import { makeDraw } from './taro/draw.js';
import { freeReading, paidReading } from './taro/build.js';
import { DISCLAIMER } from './taro/frames.js';
let LIB = null;
const load = async () => LIB || (LIB = await (await fetch('/data/cards.json')).json());
globalThis.InsangTarot = { CARDS, cardById, GENRES, genreById, makeDraw, DISCLAIMER, load,
  read: async (genre, picks, question) => { const lib = await load(); return { free: freeReading(lib, { genre, picks, question }), full: paidReading(lib, { genre, picks, question }) }; } };

