import test from 'node:test';
import assert from 'node:assert/strict';
import { loadProfiles, storageKey, rename, select } from '../app/profiles.js';

test('três perfis; o primeiro é Maurício e usa a chave antiga (dados preservados)', () => {
  const p = loadProfiles(null);
  assert.deepEqual(p.names, ['Maurício', 'Perfil 2', 'Perfil 3']);
  assert.equal(p.current, 0);
  assert.equal(storageKey(0), 'hangul.v1');
  assert.equal(new Set([0, 1, 2].map(storageKey)).size, 3);
});

test('renomear apara espaços, limita o tamanho e recusa vazio ou repetido', () => {
  const p = loadProfiles(null);
  assert.equal(rename(p, 1, '  Ana  ').names[1], 'Ana');
  assert.equal(rename(p, 1, 'x'.repeat(50)).names[1].length, 20);
  assert.equal(rename(p, 1, '   '), null);
  assert.equal(rename(p, 1, null), null);
  assert.equal(rename(p, 1, 'maurício'), null);
});

test('trocar de perfil e reler o que foi salvo', () => {
  const p = select(loadProfiles(null), 2);
  assert.deepEqual(loadProfiles(JSON.stringify(p)), p);
});

test('cadastro corrompido volta ao padrão sem quebrar', () => {
  for (const bad of ['x', '{}', '{"names":["a"],"current":0}', '{"names":["a","b","c"],"current":7}', '{"names":["a","b",5],"current":0}']) {
    assert.equal(loadProfiles(bad).names[0], 'Maurício', bad);
  }
});
