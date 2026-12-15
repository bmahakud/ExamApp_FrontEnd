import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeShareUrl } from '../src/react-app/utils/urlUtils.ts';

const link = 'https://exams.dashoapp.com/public-exam/test-token?source=share#exam';
const path = '/public-exam/test-token?source=share#exam';

test('legacy root URLs use the exam institute on localhost and production', () => {
  assert.equal(normalizeShareUrl(link, 'vishaka', 'http://localhost:5173'), 'http://vishaka.localhost:5173' + path);
  assert.equal(normalizeShareUrl(link, 'vishaka', 'https://exams.dashoapp.com'), 'https://vishaka.exams.dashoapp.com' + path);
  assert.equal(normalizeShareUrl('http://localhost:5173' + path, 'vishaka', 'http://localhost:5173'), 'http://vishaka.localhost:5173' + path);
});

test('canonical tenant URLs and external URLs retain their destination', () => {
  assert.equal(normalizeShareUrl('https://kiitis.exams.dashoapp.com' + path, 'vishaka', 'http://localhost:5173'), 'http://kiitis.localhost:5173' + path);
  assert.equal(normalizeShareUrl('https://example.org' + path, 'vishaka', 'http://localhost:5173'), 'https://example.org' + path);
});

test('unconfigured or invalid institute slugs keep the legacy root link', () => {
  assert.equal(normalizeShareUrl(link, undefined, 'http://localhost:5173'), 'http://localhost:5173' + path);
  assert.equal(normalizeShareUrl(link, 'not a slug', 'http://localhost:5173'), 'http://localhost:5173' + path);
});
