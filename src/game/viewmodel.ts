import * as THREE from 'three';
import type { WeaponId } from './types';

export interface ViewModelPose {
  position: [number, number, number];
  rotation: [number, number, number];
}

export interface ViewModelProfile {
  hip: ViewModelPose;
  ads: ViewModelPose;
  hipFov: number;
  adsFov: number;
}

const profile = (
  hipPosition: [number, number, number],
  hipRotation: [number, number, number],
  adsPosition: [number, number, number],
  hipFov: number,
  adsFov: number,
): ViewModelProfile => ({
  hip: { position: hipPosition, rotation: hipRotation },
  ads: { position: adsPosition, rotation: [0, 0, 0] },
  hipFov,
  adsFov,
});

export const VIEWMODEL_PROFILES: Record<WeaponId, ViewModelProfile> = {
  'mk18-blackout': profile([0.155, -0.118, -0.36], [0.01, -0.05, 0.035], [0, -0.072, -0.27], 55, 47),
  'm9-blackout': profile([0.146, -0.113, -0.33], [0.014, -0.045, 0.028], [0, -0.055, -0.29], 57, 52),
  'mp5-tactical': profile([0.151, -0.116, -0.34], [0.012, -0.052, 0.032], [0, -0.06, -0.26], 54, 48),
  'm870-breacher': profile([0.159, -0.12, -0.38], [0.008, -0.055, 0.038], [0, -0.064, -0.28], 53, 47),
  'l96-ghost': profile([0.163, -0.123, -0.4], [0.006, -0.058, 0.03], [0, -0.081, -0.28], 52, 36),
  'akr-74': profile([0.158, -0.12, -0.37], [0.01, -0.06, 0.04], [0, -0.075, -0.28], 54, 46),
  'vector-9': profile([0.148, -0.114, -0.33], [0.013, -0.05, 0.034], [0, -0.058, -0.25], 55, 49),
  'breach-12': profile([0.156, -0.119, -0.37], [0.009, -0.056, 0.036], [0, -0.062, -0.27], 53, 48),
  'longbow-dmr': profile([0.158, -0.121, -0.39], [0.007, -0.056, 0.03], [0, -0.068, -0.28], 53, 42),
  'judge-357': profile([0.148, -0.115, -0.32], [0.014, -0.048, 0.03], [0, -0.057, -0.29], 56, 51),
};

export function getViewModelProfile(weaponId: WeaponId): ViewModelProfile {
  return VIEWMODEL_PROFILES[weaponId];
}

export function getPortraitFactor(aspect: number): number {
  return Math.max(0, Math.min(1, (1.1 - aspect) / 0.65));
}

export function getViewModelPose(
  weaponId: WeaponId,
  adsBlend: number,
  aspect = 1.777,
): ViewModelPose {
  const profile = getViewModelProfile(weaponId);
  const blend = Math.max(0, Math.min(1, adsBlend));
  const portraitFactor = getPortraitFactor(aspect);
  const hipX = profile.hip.position[0] - portraitFactor * 0.055;
  const hipY = profile.hip.position[1] - portraitFactor * 0.015;
  const hipZ = profile.hip.position[2] - portraitFactor * 0.04;

  return {
    position: [
      THREE.MathUtils.lerp(hipX, profile.ads.position[0], blend),
      THREE.MathUtils.lerp(hipY, profile.ads.position[1], blend),
      THREE.MathUtils.lerp(hipZ, profile.ads.position[2], blend),
    ],
    rotation: [
      THREE.MathUtils.lerp(profile.hip.rotation[0], profile.ads.rotation[0], blend),
      THREE.MathUtils.lerp(profile.hip.rotation[1], profile.ads.rotation[1], blend),
      THREE.MathUtils.lerp(profile.hip.rotation[2], profile.ads.rotation[2], blend),
    ],
  };
}

export function getViewModelRenderFov(
  weaponId: WeaponId,
  adsBlend: number,
  aspect = 1.777,
  userFovOffset = 0,
): number {
  const profile = getViewModelProfile(weaponId);
  const blend = Math.max(0, Math.min(1, adsBlend));
  const baseFov = profile.hipFov + userFovOffset + getPortraitFactor(aspect) * 11;
  return THREE.MathUtils.lerp(baseFov, profile.adsFov, blend);
}

export type ViewModelAgentId = 'pose' | 'ads' | 'fov' | 'mobile';

export interface ViewModelFinding {
  agent: ViewModelAgentId;
  weaponId: WeaponId;
  message: string;
}

export function auditViewModelAgents(): ViewModelFinding[] {
  const findings: ViewModelFinding[] = [];
  for (const [weaponId, item] of Object.entries(VIEWMODEL_PROFILES) as Array<[WeaponId, ViewModelProfile]>) {
    const [hipX, hipY, hipZ] = item.hip.position;
    const [adsX, adsY, adsZ] = item.ads.position;
    if (!(hipX > 0.08 && hipY < 0 && Number.isFinite(hipZ))) {
      findings.push({ agent: 'pose', weaponId, message: 'Hip pose deve ficar à direita e abaixo do centro.' });
    }
    if (!(Math.abs(adsX) < 0.001 && adsZ > hipZ && adsY < 0)) {
      findings.push({ agent: 'ads', weaponId, message: 'ADS deve alinhar a mira e avançar em direção ao olho.' });
    }
    if (!(item.adsFov < item.hipFov && item.adsFov >= 30 && item.hipFov <= 58)) {
      findings.push({ agent: 'fov', weaponId, message: 'FOV deve fechar no ADS sem distorcer o modelo.' });
    }
    if (hipX < 0.1 || hipZ < -0.45) {
      findings.push({ agent: 'mobile', weaponId, message: 'Modelo pode ocupar área essencial da HUD em telas pequenas.' });
    }
  }
  return findings;
}
