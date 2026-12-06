// Live recording case list (ep-live-case-list.js): every substrate sits in exactly one named
// clinical group, every group has TR/EN names, and an unknown id falls into "Other".
import assert from 'node:assert/strict';
import { LIVE_CASES } from '../../src/eps/ep-live-substrates.js';
import { LIVE_CASE_TEXT } from '../../src/eps/ep-live-text.js';
import { LIVE_CASE_GROUPS, liveCaseGroups } from '../../src/eps/ep-live-case-list.js';

const ids = Object.keys(LIVE_CASES);
const grouped = LIVE_CASE_GROUPS.flatMap((g) => g.cases);
assert.equal(new Set(grouped).size, grouped.length, 'no case in two groups');
assert.deepEqual([...grouped].sort(), [...ids].sort(), 'every live case is in a named group and every grouped id is a live case');
for (const g of LIVE_CASE_GROUPS) {
  assert.ok(g.tr && g.en && g.cases.length, `group ${g.id} named and not empty`);
  assert.ok(!(g.tr + g.en).includes(String.fromCharCode(0x2014)), `group ${g.id}: no em dash`);
}
for (const id of ids) assert.ok(LIVE_CASE_TEXT[id]?.tr?.name && LIVE_CASE_TEXT[id]?.en?.name, `${id} has TR/EN names for its row`);
assert.equal(liveCaseGroups(ids).some((g) => g.id === 'other'), false, 'no Other group for the current cases');
const extra = liveCaseGroups([...ids, 'new-case']);
assert.deepEqual(extra.at(-1), { id: 'other', tr: 'Diğer', en: 'Other', cases: ['new-case'] }, 'a new substrate still shows');
assert.deepEqual(liveCaseGroups(['normal', 'vt-scar']).map((g) => g.id), ['conduction', 'vt'], 'empty groups dropped, order kept');
console.log(`PASS ep-live-case-list: ${ids.length} cases in ${LIVE_CASE_GROUPS.length} groups, TR/EN names, Other fallback`);
