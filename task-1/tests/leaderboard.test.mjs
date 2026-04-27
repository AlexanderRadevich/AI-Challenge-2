import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  year,
  quarter,
  activityMatches,
  score,
  rankedPeople,
  applySearch,
} from '../app.js';

test('year extracts the 4-digit year from an ISO date', () => {
  assert.equal(year('2025-12-17'), 2025);
  assert.equal(year('2024-01-01'), 2024);
});

test('quarter maps month to Q1..Q4', () => {
  assert.equal(quarter('2025-01-15'), 'Q1');
  assert.equal(quarter('2025-03-31'), 'Q1');
  assert.equal(quarter('2025-04-01'), 'Q2');
  assert.equal(quarter('2025-06-30'), 'Q2');
  assert.equal(quarter('2025-07-01'), 'Q3');
  assert.equal(quarter('2025-09-30'), 'Q3');
  assert.equal(quarter('2025-10-01'), 'Q4');
  assert.equal(quarter('2025-12-31'), 'Q4');
});

const a = {
  prefix: 'EDU',
  title: 'X',
  category: 'Public Speaking',
  date: '2025-07-10',
  points: 16,
};

test('activityMatches: all "all" passes', () => {
  assert.equal(activityMatches(a, { year: 'all', quarter: 'all', category: 'all' }), true);
});

test('activityMatches: year filter', () => {
  assert.equal(activityMatches(a, { year: 2025, quarter: 'all', category: 'all' }), true);
  assert.equal(activityMatches(a, { year: 2024, quarter: 'all', category: 'all' }), false);
});

test('activityMatches: quarter filter', () => {
  assert.equal(activityMatches(a, { year: 'all', quarter: 'Q3', category: 'all' }), true);
  assert.equal(activityMatches(a, { year: 'all', quarter: 'Q2', category: 'all' }), false);
});

test('activityMatches: category filter', () => {
  assert.equal(activityMatches(a, { year: 'all', quarter: 'all', category: 'Public Speaking' }), true);
  assert.equal(activityMatches(a, { year: 'all', quarter: 'all', category: 'Education' }), false);
});

test('activityMatches: all filters combined', () => {
  assert.equal(activityMatches(a, { year: 2025, quarter: 'Q3', category: 'Public Speaking' }), true);
  assert.equal(activityMatches(a, { year: 2025, quarter: 'Q3', category: 'Education' }), false);
});

const person = {
  id: 1, name: 'A B', role: 'Engineer', code: 'X.Y.Z', avatar: 'avatars/001.jpg',
  activities: [
    { prefix: 'EDU', title: 't1', category: 'Public Speaking',       date: '2025-01-15', points: 16 },
    { prefix: 'EDU', title: 't2', category: 'Public Speaking',       date: '2025-04-10', points: 32 },
    { prefix: 'REG', title: 't3', category: 'Education',             date: '2025-04-12', points: 64 },
    { prefix: 'UNI', title: 't4', category: 'University Partnership',date: '2024-11-30', points: 96 },
  ],
};

test('score: no filter sums all activities', () => {
  const r = score(person, { year: 'all', quarter: 'all', category: 'all' });
  assert.equal(r.total, 16 + 32 + 64 + 96);
  assert.deepEqual(r.counts, {
    'Public Speaking': 2,
    'Education': 1,
    'University Partnership': 1,
  });
  assert.equal(r.activities.length, 4);
});

test('score: year=2025 drops the 2024 activity', () => {
  const r = score(person, { year: 2025, quarter: 'all', category: 'all' });
  assert.equal(r.total, 16 + 32 + 64);
  assert.equal(r.counts['University Partnership'], 0);
  assert.equal(r.activities.length, 3);
});

test('score: 2025 + Q2 narrows further', () => {
  const r = score(person, { year: 2025, quarter: 'Q2', category: 'all' });
  assert.equal(r.total, 32 + 64);
  assert.equal(r.activities.length, 2);
});

test('score: category filter restricts both total and activities', () => {
  const r = score(person, { year: 'all', quarter: 'all', category: 'Education' });
  assert.equal(r.total, 64);
  assert.deepEqual(r.counts, { 'Public Speaking': 0, 'Education': 1, 'University Partnership': 0 });
  assert.equal(r.activities.length, 1);
});

const peopleFixture = [
  { id: 1, name: 'Alice',  role: 'E', code: 'X', avatar: 'avatars/001.jpg', activities: [
    { prefix: 'EDU', title: 't', category: 'Public Speaking', date: '2025-01-01', points: 100 }
  ]},
  { id: 2, name: 'Bob',    role: 'E', code: 'X', avatar: 'avatars/002.jpg', activities: [
    { prefix: 'EDU', title: 't', category: 'Public Speaking', date: '2025-01-01', points: 50 },
    { prefix: 'EDU', title: 't', category: 'Public Speaking', date: '2025-01-01', points: 50 }
  ]},
  { id: 3, name: 'Carol',  role: 'E', code: 'X', avatar: 'avatars/003.jpg', activities: [
    { prefix: 'EDU', title: 't', category: 'Public Speaking', date: '2024-01-01', points: 200 }
  ]},
  { id: 4, name: 'Dave',   role: 'E', code: 'X', avatar: 'avatars/004.jpg', activities: []},
];

test('rankedPeople: sorts by total desc, ties broken by name asc, drops zero totals', () => {
  const r = rankedPeople(peopleFixture, { year: 'all', quarter: 'all', category: 'all' });
  assert.deepEqual(r.map(p => [p.name, p.total, p.rank]), [
    ['Carol', 200, 1],
    ['Alice', 100, 2],
    ['Bob',   100, 3],
  ]);
});

test('rankedPeople: year=2025 reshuffles ranks', () => {
  const r = rankedPeople(peopleFixture, { year: 2025, quarter: 'all', category: 'all' });
  assert.deepEqual(r.map(p => [p.name, p.total, p.rank]), [
    ['Alice', 100, 1],
    ['Bob',   100, 2],
  ]);
});

test('rankedPeople: empty filter result returns empty array', () => {
  const r = rankedPeople(peopleFixture, { year: 2099, quarter: 'all', category: 'all' });
  assert.deepEqual(r, []);
});

const rankedFixture = [
  { id: 1, name: 'Alice Carter',   role: 'Senior Engineer',   rank: 1 },
  { id: 2, name: 'Bob Wong',       role: 'QA Engineer',       rank: 2 },
  { id: 3, name: 'Carol Smith',    role: 'Group Manager',     rank: 3 },
];

test('applySearch: empty query returns input unchanged', () => {
  assert.equal(applySearch(rankedFixture, '').length, 3);
  assert.equal(applySearch(rankedFixture, '   ').length, 3);
});

test('applySearch: matches name substring case-insensitively', () => {
  const r = applySearch(rankedFixture, 'CART');
  assert.deepEqual(r.map(p => p.name), ['Alice Carter']);
  assert.equal(r[0].rank, 1, 'rank is preserved');
});

test('applySearch: matches role substring', () => {
  const r = applySearch(rankedFixture, 'manager');
  assert.deepEqual(r.map(p => p.name), ['Carol Smith']);
  assert.equal(r[0].rank, 3);
});

test('applySearch: no matches → empty array', () => {
  assert.deepEqual(applySearch(rankedFixture, 'zzz'), []);
});
