import type { WeaponId } from './types';

export type ChallengeId = 'pistol-only' | 'no-ads' | 'headshot-only';

export interface ChallengeDefinition {
  id: ChallengeId;
  name: string;
  description: string;
}

export const CHALLENGE_DEFINITIONS: readonly ChallengeDefinition[] = [
  {
    id: 'pistol-only',
    name: 'Só Pistola',
    description: 'Apenas a M9 Blackout está disponível durante a partida.',
  },
  {
    id: 'no-ads',
    name: 'Sem ADS',
    description: 'Mira de ombro desativada: apenas hipfire.',
  },
  {
    id: 'headshot-only',
    name: 'Headshot Only',
    description: 'Tiros no corpo causam dano mínimo; só a cabeça derruba rápido.',
  },
];

export interface ChallengeModifiers {
  readonly allowedWeaponIds: readonly WeaponId[] | null;
  readonly allowAds: boolean;
  readonly bodyDamageMultiplier: number;
}

export const NO_CHALLENGE_MODIFIERS: ChallengeModifiers = {
  allowedWeaponIds: null,
  allowAds: true,
  bodyDamageMultiplier: 1,
};

const BODY_DAMAGE_PENALTY = 0.15;

export function parseChallengeParam(value: string | null | undefined): ChallengeId[] {
  if (!value) return [];
  const valid = new Set<string>(CHALLENGE_DEFINITIONS.map((challenge) => challenge.id));
  return value
    .split(',')
    .map((part) => part.trim())
    .filter((part): part is ChallengeId => valid.has(part));
}

export function getChallengeModifiers(ids: readonly ChallengeId[]): ChallengeModifiers {
  if (ids.length === 0) return NO_CHALLENGE_MODIFIERS;
  let allowedWeaponIds: readonly WeaponId[] | null = null;
  let allowAds = true;
  let bodyDamageMultiplier = 1;
  for (const id of ids) {
    if (id === 'pistol-only') allowedWeaponIds = ['m9-blackout'];
    if (id === 'no-ads') allowAds = false;
    if (id === 'headshot-only') bodyDamageMultiplier = BODY_DAMAGE_PENALTY;
  }
  return { allowedWeaponIds, allowAds, bodyDamageMultiplier };
}

export function getChallengeLabel(ids: readonly ChallengeId[]): string {
  const names = CHALLENGE_DEFINITIONS
    .filter((challenge) => ids.includes(challenge.id))
    .map((challenge) => challenge.name);
  return names.join(' · ');
}
