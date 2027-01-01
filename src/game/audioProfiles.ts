import type { WeaponId } from './types';

export type FootstepSurface = 'concrete' | 'metal' | 'wood' | 'earth';
export type MovementAudioMode = 'prone' | 'crouch' | 'walk' | 'sprint';
export type ReloadStageKind = 'mag_out' | 'mag_in' | 'bolt_pull' | 'bolt_release';

export interface ShotAudioProfile {
  crackHighpassHz: number;
  crackGain: number;
  crackDurationSec: number;
  blastBandpassHz: number;
  blastQ: number;
  blastGain: number;
  blastDurationSec: number;
  thumpStartHz: number;
  thumpEndHz: number;
  thumpGain: number;
  thumpDurationSec: number;
  boltDelaySec: number;
  boltFreqHz: number;
  boltGain: number;
  casingDelaySec: number;
  casingFreqHz: number;
  casingGain: number;
  reverbSend: number;
}

export interface FootstepAudioProfile {
  noiseFilterType: 'bandpass' | 'lowpass' | 'highpass';
  noiseFreqHz: number;
  noiseQ: number;
  noiseGain: number;
  noiseDurationSec: number;
  thudStartHz: number;
  thudEndHz: number;
  thudGain: number;
  thudDurationSec: number;
  ringFreqHz: number;
  ringGain: number;
}

export interface ReloadAudioCue {
  kind: ReloadStageKind;
  delaySec: number;
  durationSec: number;
  freqStartHz: number;
  freqEndHz: number;
  gain: number;
}

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function computeLandingGain(impactSpeedMs: number): number {
  if (!Number.isFinite(impactSpeedMs) || impactSpeedMs <= 0.5) return 0;
  return Math.min(1, (impactSpeedMs - 0.5) / 11.5);
}

export function getShotProfile(weaponId: WeaponId): ShotAudioProfile {
  if (weaponId === 'mk18-blackout') {
    return {
      crackHighpassHz: 2900,
      crackGain: 0.34,
      crackDurationSec: 0.032,
      blastBandpassHz: 1450,
      blastQ: 0.72,
      blastGain: 0.42,
      blastDurationSec: 0.14,
      thumpStartHz: 185,
      thumpEndHz: 38,
      thumpGain: 0.44,
      thumpDurationSec: 0.11,
      boltDelaySec: 0.044,
      boltFreqHz: 2150,
      boltGain: 0.09,
      casingDelaySec: 0.31,
      casingFreqHz: 4650,
      casingGain: 0.032,
      reverbSend: 0.36,
    };
  }

  if (weaponId === 'mp5-tactical') {
    return {
      crackHighpassHz: 3400,
      crackGain: 0.24,
      crackDurationSec: 0.022,
      blastBandpassHz: 1620,
      blastQ: 0.92,
      blastGain: 0.28,
      blastDurationSec: 0.095,
      thumpStartHz: 168,
      thumpEndHz: 52,
      thumpGain: 0.3,
      thumpDurationSec: 0.075,
      boltDelaySec: 0.032,
      boltFreqHz: 2450,
      boltGain: 0.1,
      casingDelaySec: 0.28,
      casingFreqHz: 5300,
      casingGain: 0.024,
      reverbSend: 0.22,
    };
  }

  if (weaponId === 'm870-breacher') {
    return {
      crackHighpassHz: 1650,
      crackGain: 0.42,
      crackDurationSec: 0.048,
      blastBandpassHz: 680,
      blastQ: 0.55,
      blastGain: 0.56,
      blastDurationSec: 0.23,
      thumpStartHz: 140,
      thumpEndHz: 28,
      thumpGain: 0.62,
      thumpDurationSec: 0.18,
      boltDelaySec: 0.26,
      boltFreqHz: 980,
      boltGain: 0.18,
      casingDelaySec: 0.48,
      casingFreqHz: 3200,
      casingGain: 0.04,
      reverbSend: 0.48,
    };
  }

  if (weaponId === 'l96-ghost') {
    return {
      crackHighpassHz: 2600,
      crackGain: 0.46,
      crackDurationSec: 0.056,
      blastBandpassHz: 940,
      blastQ: 0.6,
      blastGain: 0.54,
      blastDurationSec: 0.32,
      thumpStartHz: 195,
      thumpEndHz: 26,
      thumpGain: 0.64,
      thumpDurationSec: 0.24,
      boltDelaySec: 0.48,
      boltFreqHz: 1520,
      boltGain: 0.16,
      casingDelaySec: 0.66,
      casingFreqHz: 4100,
      casingGain: 0.036,
      reverbSend: 0.62,
    };
  }

  if (weaponId === 'akr-74') {
    return {
      crackHighpassHz: 2400,
      crackGain: 0.38,
      crackDurationSec: 0.04,
      blastBandpassHz: 1120,
      blastQ: 0.66,
      blastGain: 0.48,
      blastDurationSec: 0.17,
      thumpStartHz: 160,
      thumpEndHz: 34,
      thumpGain: 0.5,
      thumpDurationSec: 0.13,
      boltDelaySec: 0.05,
      boltFreqHz: 1800,
      boltGain: 0.12,
      casingDelaySec: 0.34,
      casingFreqHz: 4400,
      casingGain: 0.034,
      reverbSend: 0.44,
    };
  }

  if (weaponId === 'vector-9') {
    return {
      crackHighpassHz: 3600,
      crackGain: 0.22,
      crackDurationSec: 0.02,
      blastBandpassHz: 1750,
      blastQ: 0.95,
      blastGain: 0.26,
      blastDurationSec: 0.088,
      thumpStartHz: 155,
      thumpEndHz: 55,
      thumpGain: 0.28,
      thumpDurationSec: 0.07,
      boltDelaySec: 0.03,
      boltFreqHz: 2600,
      boltGain: 0.1,
      casingDelaySec: 0.26,
      casingFreqHz: 5600,
      casingGain: 0.024,
      reverbSend: 0.2,
    };
  }

  if (weaponId === 'breach-12') {
    return {
      crackHighpassHz: 1500,
      crackGain: 0.4,
      crackDurationSec: 0.045,
      blastBandpassHz: 640,
      blastQ: 0.52,
      blastGain: 0.58,
      blastDurationSec: 0.21,
      thumpStartHz: 130,
      thumpEndHz: 26,
      thumpGain: 0.6,
      thumpDurationSec: 0.17,
      boltDelaySec: 0.22,
      boltFreqHz: 1050,
      boltGain: 0.17,
      casingDelaySec: 0.44,
      casingFreqHz: 3000,
      casingGain: 0.038,
      reverbSend: 0.46,
    };
  }

  if (weaponId === 'longbow-dmr') {
    return {
      crackHighpassHz: 2500,
      crackGain: 0.42,
      crackDurationSec: 0.05,
      blastBandpassHz: 860,
      blastQ: 0.58,
      blastGain: 0.5,
      blastDurationSec: 0.26,
      thumpStartHz: 175,
      thumpEndHz: 30,
      thumpGain: 0.56,
      thumpDurationSec: 0.2,
      boltDelaySec: 0.38,
      boltFreqHz: 1350,
      boltGain: 0.15,
      casingDelaySec: 0.56,
      casingFreqHz: 3800,
      casingGain: 0.032,
      reverbSend: 0.54,
    };
  }

  if (weaponId === 'judge-357') {
    return {
      crackHighpassHz: 2050,
      crackGain: 0.4,
      crackDurationSec: 0.036,
      blastBandpassHz: 940,
      blastQ: 0.72,
      blastGain: 0.5,
      blastDurationSec: 0.19,
      thumpStartHz: 145,
      thumpEndHz: 36,
      thumpGain: 0.52,
      thumpDurationSec: 0.14,
      boltDelaySec: 0.14,
      boltFreqHz: 1250,
      boltGain: 0.2,
      casingDelaySec: 0.4,
      casingFreqHz: 4200,
      casingGain: 0.03,
      reverbSend: 0.4,
    };
  }

  // CORP-9 9mm tactical pistol
  return {
    crackHighpassHz: 2200,
    crackGain: 0.28,
    crackDurationSec: 0.026,
    blastBandpassHz: 1080,
    blastQ: 0.85,
    blastGain: 0.34,
    blastDurationSec: 0.115,
    thumpStartHz: 152,
    thumpEndHz: 44,
    thumpGain: 0.36,
    thumpDurationSec: 0.095,
    boltDelaySec: 0.056,
    boltFreqHz: 1750,
    boltGain: 0.11,
    casingDelaySec: 0.36,
    casingFreqHz: 5100,
    casingGain: 0.028,
    reverbSend: 0.28,
  };
}

export function getFootstepProfile(
  surface: FootstepSurface,
  mode: MovementAudioMode,
  stepIndex: number,
): FootstepAudioProfile {
  const modeGain =
    mode === 'prone' ? 0.26 : mode === 'crouch' ? 0.38 : mode === 'sprint' ? 1.25 : 0.78;
  const sideAsym = stepIndex % 2 === 0 ? 1.0 : 1.07;

  if (surface === 'metal') {
    return {
      noiseFilterType: 'bandpass',
      noiseFreqHz: 1950 * sideAsym,
      noiseQ: 2.2,
      noiseGain: 0.12 * modeGain,
      noiseDurationSec: 0.055,
      thudStartHz: 170 * sideAsym,
      thudEndHz: 68,
      thudGain: 0.16 * modeGain,
      thudDurationSec: 0.09,
      ringFreqHz: 520 * sideAsym,
      ringGain: 0.08 * modeGain,
    };
  }

  if (surface === 'wood') {
    return {
      noiseFilterType: 'bandpass',
      noiseFreqHz: 860 * sideAsym,
      noiseQ: 1.4,
      noiseGain: 0.1 * modeGain,
      noiseDurationSec: 0.06,
      thudStartHz: 240 * sideAsym,
      thudEndHz: 82,
      thudGain: 0.2 * modeGain,
      thudDurationSec: 0.085,
      ringFreqHz: 0,
      ringGain: 0,
    };
  }

  if (surface === 'earth') {
    return {
      noiseFilterType: 'lowpass',
      noiseFreqHz: 620 * sideAsym,
      noiseQ: 0.8,
      noiseGain: 0.15 * modeGain,
      noiseDurationSec: 0.085,
      thudStartHz: 95 * sideAsym,
      thudEndHz: 38,
      thudGain: 0.11 * modeGain,
      thudDurationSec: 0.075,
      ringFreqHz: 0,
      ringGain: 0,
    };
  }

  // Concrete / tarmac default
  return {
    noiseFilterType: 'bandpass',
    noiseFreqHz: 1180 * sideAsym,
    noiseQ: 1.15,
    noiseGain: 0.13 * modeGain,
    noiseDurationSec: 0.062,
    thudStartHz: 132 * sideAsym,
    thudEndHz: 46,
    thudGain: 0.15 * modeGain,
    thudDurationSec: 0.072,
    ringFreqHz: 0,
    ringGain: 0,
  };
}

export function getReloadCues(weaponId: WeaponId, reloadDurationSec: number): ReloadAudioCue[] {
  const dur = Math.max(0.4, reloadDurationSec);
  if (weaponId === 'mk18-blackout') {
    return [
      {
        kind: 'mag_out',
        delaySec: dur * 0.05,
        durationSec: 0.13,
        freqStartHz: 540,
        freqEndHz: 240,
        gain: 0.16,
      },
      {
        kind: 'mag_in',
        delaySec: dur * 0.56,
        durationSec: 0.14,
        freqStartHz: 280,
        freqEndHz: 680,
        gain: 0.19,
      },
      {
        kind: 'bolt_pull',
        delaySec: dur * 0.78,
        durationSec: 0.11,
        freqStartHz: 920,
        freqEndHz: 1480,
        gain: 0.14,
      },
      {
        kind: 'bolt_release',
        delaySec: dur * 0.9,
        durationSec: 0.09,
        freqStartHz: 1680,
        freqEndHz: 420,
        gain: 0.21,
      },
    ];
  }

  if (weaponId === 'mp5-tactical') {
    return [
      { kind: 'mag_out', delaySec: dur * 0.05, durationSec: 0.1, freqStartHz: 720, freqEndHz: 320, gain: 0.14 },
      { kind: 'mag_in', delaySec: dur * 0.52, durationSec: 0.11, freqStartHz: 360, freqEndHz: 840, gain: 0.17 },
      { kind: 'bolt_pull', delaySec: dur * 0.74, durationSec: 0.09, freqStartHz: 1120, freqEndHz: 1680, gain: 0.14 },
      { kind: 'bolt_release', delaySec: dur * 0.88, durationSec: 0.08, freqStartHz: 1920, freqEndHz: 480, gain: 0.22 },
    ];
  }

  if (weaponId === 'm870-breacher') {
    return [
      { kind: 'mag_out', delaySec: dur * 0.08, durationSec: 0.14, freqStartHz: 420, freqEndHz: 210, gain: 0.18 },
      { kind: 'mag_in', delaySec: dur * 0.42, durationSec: 0.15, freqStartHz: 260, freqEndHz: 520, gain: 0.2 },
      { kind: 'bolt_pull', delaySec: dur * 0.7, durationSec: 0.15, freqStartHz: 620, freqEndHz: 1080, gain: 0.22 },
      { kind: 'bolt_release', delaySec: dur * 0.86, durationSec: 0.12, freqStartHz: 1280, freqEndHz: 310, gain: 0.24 },
    ];
  }

  if (weaponId === 'l96-ghost') {
    return [
      { kind: 'mag_out', delaySec: dur * 0.06, durationSec: 0.16, freqStartHz: 480, freqEndHz: 200, gain: 0.17 },
      { kind: 'mag_in', delaySec: dur * 0.54, durationSec: 0.17, freqStartHz: 240, freqEndHz: 620, gain: 0.21 },
      { kind: 'bolt_pull', delaySec: dur * 0.76, durationSec: 0.16, freqStartHz: 860, freqEndHz: 1580, gain: 0.19 },
      { kind: 'bolt_release', delaySec: dur * 0.9, durationSec: 0.12, freqStartHz: 1460, freqEndHz: 340, gain: 0.24 },
    ];
  }

  // CORP-9 pistol reload foley
  return [
    {
      kind: 'mag_out',
      delaySec: dur * 0.06,
      durationSec: 0.1,
      freqStartHz: 680,
      freqEndHz: 290,
      gain: 0.15,
    },
    {
      kind: 'mag_in',
      delaySec: dur * 0.58,
      durationSec: 0.11,
      freqStartHz: 320,
      freqEndHz: 760,
      gain: 0.18,
    },
    {
      kind: 'bolt_pull',
      delaySec: dur * 0.79,
      durationSec: 0.09,
      freqStartHz: 1200,
      freqEndHz: 1900,
      gain: 0.15,
    },
    {
      kind: 'bolt_release',
      delaySec: dur * 0.91,
      durationSec: 0.08,
      freqStartHz: 1980,
      freqEndHz: 510,
      gain: 0.22,
    },
  ];
}
