// Every exercise drawing must pass the form rules in src/lib/moves/FORM.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MOVES } from '../src/lib/moves/library';
import { check } from '../src/lib/moves/form';

for (const [name, m] of Object.entries(MOVES)) {
  test(`form: ${name}`, () => assert.deepEqual(check(m), []));
}
