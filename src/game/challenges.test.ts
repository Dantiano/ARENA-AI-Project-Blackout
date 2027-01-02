import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CHALLENGE_DEFINITIONS,
  NO_CHALLENGE_MODIFIERS,
  getChallengeLabel,
  getChallengeModifiers,
  parseChallengeParam,
} from './challenges';

test('challenge catalog has unique ids with descriptions', () => {
  const ids = CHALLENGE_DEFINITIONS.map((challenge) => challenge.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const challenge of CHALLENGE_DEFINITIONS) {
    assert.ok(challenge.name.length > 0);
    assert.ok(challenge.description.length > 0);
  }
});

test('parseChallengeParam keeps valid ids and drops garbage', () => {
  assert.deepEqual(parseChallengeParam('pistol-only,no-ads'), ['pistol-only', 'no-ads']);
  assert.deepEqual(parseChallengeParam(' headshot-only , garbage ,no-ads'), ['headshot-only', 'no-ads']);
  assert.deepEqual(parseChallengeParam(null), []);
  assert.deepEqual(parseChallengeParam(''), []);
});

test('no challenges returns identity modifiers', () => {
  assert.equal(getChallengeModifiers([]), NO_CHALLENGE_MODIFIERS);
  const mods = getChallengeModifiers(parseChallengeParam(null));
  assert.equal(mods.allowAds, true);
  assert.equal(mods.allowedWeaponIds, null);
  assert.equal(mods.bodyDamageMultiplier, 1);
});

test('pistol-only restricts the arsenal to the M9', () => {
  const mods = getChallengeModifiers(['pistol-only']);
  assert.deepEqual(mods.allowedWeaponIds, ['m9-blackout']);
  assert.equal(mods.allowAds, true);
  assert.equal(mods.bodyDamageMultiplier, 1);
});

test('no-ads blocks aiming and headshot-only penalizes body damage', () => {
  const noAds = getChallengeModifiers(['no-ads']);
  assert.equal(noAds.allowAds, false);
  const headshot = getChallengeModifiers(['headshot-only']);
  assert.equal(headshot.allowAds, true);
  assert.ok(headshot.bodyDamageMultiplier < 0.2);
  const combined = getChallengeModifiers(['pistol-only', 'no-ads', 'headshot-only']);
  assert.deepEqual(combined.allowedWeaponIds, ['m9-blackout']);
  assert.equal(combined.allowAds, false);
  assert.ok(combined.bodyDamageMultiplier < 0.2);
});

test('challenge label joins names in catalog order', () => {
  assert.equal(getChallengeLabel([]), '');
  assert.equal(getChallengeLabel(['pistol-only', 'no-ads']), 'Só Pistola · Sem ADS');
});
