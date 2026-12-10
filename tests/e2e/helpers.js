// @ts-check
const { expect } = require('@playwright/test');

const BASE_URL = process.env.BASE_URL || 'http://localhost:8086';

/**
 * Ensures local test backend is UP and connected to SQL Server.
 * Never skips silently when backend is expected.
 */
async function assertBackendHealthy(request) {
  const res = await request.get(`${BASE_URL}/api/health`);
  expect(res.ok(), `Expected /api/health 200 OK, got ${res.status()}`).toBeTruthy();
  const body = await res.json();
  const data = body?.data || body || {};
  expect(data.status).toBe('UP');
  expect(data.database).toBe('CONNECTED');
  return data;
}

/**
 * Registers a unique throwaway QA user via the real Spring Boot auth endpoint.
 */
async function createQaUser(request, prefix = 'qa_v1') {
  const stamp = `${Date.now().toString(36)}_${Math.floor(Math.random() * 9000 + 1000)}`;
  const username = `${prefix}_${stamp}`.slice(0, 32);
  const email = `${username}@lexraid.local`;
  const password = `QaV1!${stamp}`;
  const displayName = `QA Knight ${stamp.slice(-4)}`;

  const res = await request.post(`${BASE_URL}/api/v1/auth/register`, {
    data: { username, email, password, displayName }
  });
  expect(res.ok(), `Register failed: ${res.status()} ${await res.text()}`).toBeTruthy();
  const json = await res.json();
  const auth = json?.data || json;
  expect(auth?.accessToken, 'Expected JWT accessToken on register').toBeTruthy();
  return { username, email, password, displayName, auth };
}

/**
 * Injects an authenticated session into localStorage (same format & key as api.js saveAuth).
 */
async function injectAuth(page, auth) {
  await page.addInitScript((authPayload) => {
    window.localStorage.setItem('glp.auth', JSON.stringify({
      ...authPayload,
      jwtEnabled: true,
      savedAt: new Date().toISOString()
    }));
  }, auth);
}

/**
 * Finds indices of a target word on a 5x7 board tile array (letters: string[]).
 * Any non-repeating tile order is accepted in LexRaid.
 */
function findTilesForWord(letters, word) {
  const used = new Set();
  const path = [];
  for (const ch of word.toUpperCase()) {
    let found = -1;
    for (let i = 0; i < letters.length; i++) {
      if (!used.has(i) && letters[i].toUpperCase() === ch) {
        found = i;
        break;
      }
    }
    if (found === -1) return null;
    used.add(found);
    path.push(found);
  }
  return path;
}

/**
 * Picks a valid English word that can be spelled from the current 5x7 board letters.
 */
function findAnyPlayableWord(letters, candidates) {
  for (const w of candidates) {
    const path = findTilesForWord(letters, w);
    if (path) return { word: w, path };
  }
  return null;
}

const COMMON_WORDS = [
  'ACTION', 'RUNNING', 'PLAYED', 'CODING', 'TESTING', 'BUILD', 'CODE', 'DATA', 'NODE', 'LOOP',
  'PORT', 'HOST', 'FILE', 'BYTE', 'TIME', 'RATE', 'LINE', 'LINK', 'LIST', 'LOAD', 'LOCK',
  'CARE', 'RATE', 'STAR', 'NEAR', 'READ', 'SEND', 'TEST', 'TEXT', 'TYPE', 'USER', 'WORD',
  'WORK', 'GAME', 'PLAY', 'TURN', 'CAST', 'FIRE', 'HERO', 'BOSS', 'KING', 'GOLD', 'RING',
  'CAT', 'DOG', 'RUN', 'SET', 'GET', 'NET', 'WEB', 'API', 'LOG', 'TAG', 'KEY', 'MAP',
  'CAR', 'ART', 'EAR', 'ERA', 'ARE', 'ATE', 'EAT', 'TEA', 'SEA', 'SUN', 'TOP', 'TAP',
  'TIP', 'TEN', 'ONE', 'TWO', 'RED', 'BED', 'BAD', 'SAD', 'MAN', 'PAN', 'RAN', 'TAN',
  'SIN', 'SIT', 'HIT', 'BIT', 'FIT', 'LET', 'MET', 'PET', 'NET', 'NOT', 'HOT', 'LOT',
  'POT', 'DOT', 'OUT', 'OUR', 'OWN', 'NOW', 'HOW', 'LOW', 'ROW', 'BOW', 'COW', 'NEW',
  'FEW', 'DEW', 'AIR', 'AGE', 'AID', 'AIM', 'ALL', 'AND', 'ANY', 'ARM', 'ASK', 'ICE',
  'USE', 'END', 'ADD', 'ACT', 'ACE', 'AGO', 'ANT', 'APE', 'APT', 'ARC', 'ASH'
];

module.exports = {
  BASE_URL,
  assertBackendHealthy,
  createQaUser,
  injectAuth,
  findTilesForWord,
  findAnyPlayableWord,
  COMMON_WORDS
};
