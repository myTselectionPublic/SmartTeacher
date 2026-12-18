import { test } from 'node:test';
import assert from 'node:assert/strict';
import { smartschoolRpc } from '../bridge.js';

test('bridge uses same-origin authenticated requests with the captured RPC format', async () => {
  const oldFetch = globalThis.fetch;
  globalThis.location = { protocol: 'https:', hostname: 'example.smartschool.be', origin: 'https://example.smartschool.be' };
  globalThis.fetch = async (url, options) => {
    assert.equal(url, '/modules/Skore/backend/gradebook/rpc.php');
    assert.equal(options.credentials, 'same-origin');
    assert.equal(options.body.get('rpc_method'), 'getNavigation');
    assert.deepEqual(JSON.parse(options.body.get('rpc_params')), [42, 0]);
    assert.equal(JSON.parse(options.body.get('rpc_sessionobj')).teacher, 42);
    return { ok: true, json: async () => ({ result: { navigation: [] }, session: 1 }) };
  };
  try { assert.equal((await smartschoolRpc('getNavigation', [42, 0], 42)).ok, true); }
  finally { globalThis.fetch = oldFetch; delete globalThis.location; }
});
test('bridge blocks unscoped writes and unrelated hosts and handles expired sessions', async () => {
  const oldFetch = globalThis.fetch;
  globalThis.location = { protocol: 'https:', hostname: 'example.smartschool.be' };
  globalThis.fetch = async () => { throw new Error('Should not fetch'); };
  assert.equal((await smartschoolRpc('setScore', [], 42)).ok, false);
  for (const method of ['saveEvaluation', 'saveGrade', 'saveType']) {
    assert.equal((await smartschoolRpc(method, [], 42)).ok, false);
    assert.equal((await smartschoolRpc(method, [], 42, 'https://other.smartschool.be')).ok, false);
  }
  globalThis.location.hostname = 'smartschool.be.example.com';
  assert.equal((await smartschoolRpc('getSessionUser', [])).ok, false);
  globalThis.location.hostname = 'example.smartschool.be';
  try {
    globalThis.fetch = async () => ({ ok: true, json: async () => { throw new Error('HTML login page'); } });
    assert.match((await smartschoolRpc('getSessionUser', [])).error, /sessie/);
    globalThis.fetch = async () => ({ ok: true, json: async () => ({ result: null, session: 0 }) });
    assert.equal((await smartschoolRpc('getSessionUser', [])).ok, false);
  } finally { globalThis.fetch = oldFetch; delete globalThis.location; }
});
