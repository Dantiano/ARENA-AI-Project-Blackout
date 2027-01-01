/**
 * Quality presets inspired by Call of Duty Mobile's rendering tiers.
 * Reference: shadow cascade resolution, bloom mip count, SSAO sample count,
 * and adaptive resolution scale per tier.
 */
import type { GraphicsQuality } from './types';

export interface GraphicsPresetConfig {
  shadowMapSize: number;
  bloomMips: number;
  maxPixelRatio: number;
  ssaoSamples: number;
  fogDensityMul: number;
  anisotropy: number;
  /** CoD Mobile mobile resolution scale (0.65 for mobile tier) */
  resolutionScale: number;
  /** Additional FOV on mobile/narrow aspect (85° vs 74° default) */
  mobileFovBoost: number;
  /** Damage grade overlay strength when HP is low */
  lowHealthGradeStrength: number;
  /** Chromatic aberration strength at edges */
  chromaticAberration: number;
  /** Film grain intensity */
  filmGrain: number;
}

export const GRAPHICS_PRESETS: Readonly<Record<GraphicsQuality, GraphicsPresetConfig>> = {
  low: {
    shadowMapSize: 1024,
    bloomMips: 4,
    maxPixelRatio: 1.0,
    ssaoSamples: 0,
    fogDensityMul: 1.0,
    anisotropy: 1,
    resolutionScale: 0.65,
    mobileFovBoost: 11,
    lowHealthGradeStrength: 0.5,
    chromaticAberration: 0.0,
    filmGrain: 0.0,
  },
  medium: {
    shadowMapSize: 1536,
    bloomMips: 5,
    maxPixelRatio: 1.5,
    ssaoSamples: 0,
    fogDensityMul: 0.85,
    anisotropy: 4,
    resolutionScale: 0.85,
    mobileFovBoost: 6,
    lowHealthGradeStrength: 0.4,
    chromaticAberration: 0.3,
    filmGrain: 0.15,
  },
  high: {
    shadowMapSize: 2048,
    bloomMips: 6,
    maxPixelRatio: 2.0,
    ssaoSamples: 0,
    fogDensityMul: 0.72,
    anisotropy: 8,
    resolutionScale: 1.0,
    mobileFovBoost: 0,
    lowHealthGradeStrength: 0.35,
    chromaticAberration: 0.5,
    filmGrain: 0.25,
  },
  ultra: {
    shadowMapSize: 2048,
    bloomMips: 6,
    maxPixelRatio: 2.5,
    ssaoSamples: 0,
    fogDensityMul: 0.6,
    anisotropy: 16,
    resolutionScale: 1.0,
    mobileFovBoost: 0,
    lowHealthGradeStrength: 0.3,
    chromaticAberration: 0.6,
    filmGrain: 0.3,
  },
};

export function getPreset(quality: GraphicsQuality): GraphicsPresetConfig {
  return GRAPHICS_PRESETS[quality] ?? GRAPHICS_PRESETS.high;
}

export function isMobileTier(quality: GraphicsQuality): boolean {
  return quality === 'low';
}
