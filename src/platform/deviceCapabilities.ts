const GL_MAX_TEXTURE_SIZE = 0x0d33;
const GL_MAX_RENDERBUFFER_SIZE = 0x84e8;
const GL_MAX_SAMPLES = 0x8d57;
const GL_MAX_COMBINED_TEXTURE_IMAGE_UNITS = 0x8b4d;
const GL_MAX_VERTEX_TEXTURE_IMAGE_UNITS = 0x8b4c;
const GL_MAX_TEXTURE_IMAGE_UNITS = 0x8872;

export type DeviceCapabilityLevel = 'unsupported' | 'software' | 'basic' | 'capable' | 'advanced';

export type DeviceProfileId = 'android-webview' | 'mobile-browser' | 'desktop' | 'unknown';

export type RecommendedGraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export interface DeviceCapabilityReport {
  capability: DeviceCapabilityLevel;
  profile: DeviceProfileId;
  androidWebView: boolean;
  webgl2Supported: boolean;
  webgl1Supported: boolean;
  softwareRenderer: boolean;
  renderer: string;
  vendor: string;
  maxTextureSize: number;
  maxRenderbufferSize: number;
  maxSamples: number;
  maxCombinedTextureUnits: number;
  maxVertexTextureUnits: number;
  maxFragmentTextureUnits: number;
  extensionCount: number;
  devicePixelRatio: number;
  hardwareConcurrency: number | null;
  deviceMemoryGB: number | null;
  coarsePointer: boolean;
  narrowViewport: boolean;
  reducedMotion: boolean;
  recommendedGraphicsQuality: RecommendedGraphicsQuality;
}

export interface MinimalContext {
  getParameter(parameter: number): unknown;
  getExtension(name: string): unknown;
  getSupportedExtensions(): string[] | null;
}

type ContextKind = 'webgl2' | 'webgl';

export interface DeviceCapabilityOverrides {
  getContext?: (kind: ContextKind) => MinimalContext | null;
  userAgent?: string | null;
  devicePixelRatio?: number;
  viewportWidth?: number;
  hardwareConcurrency?: number | null;
  deviceMemoryGB?: number | null;
  coarsePointer?: boolean;
  reducedMotion?: boolean;
}

interface DebugRendererInfo {
  readonly UNMASKED_RENDERER_WEBGL?: number;
  readonly UNMASKED_VENDOR_WEBGL?: number;
}

interface LoseContextExtension {
  loseContext?: () => void;
}

function safeInteger(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : fallback;
}

function safeOptionalInteger(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.floor(value)
    : null;
}

function safePositiveNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

function safeText(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback;
}

function getParameter(context: MinimalContext, parameter: number): unknown {
  try {
    return context.getParameter(parameter);
  } catch {
    return null;
  }
}

function getContextExtension(context: MinimalContext, name: string): unknown {
  try {
    return context.getExtension(name);
  } catch {
    return null;
  }
}

function getSupportedExtensions(context: MinimalContext): string[] {
  try {
    return context.getSupportedExtensions() ?? [];
  } catch {
    return [];
  }
}

function isSoftwareRenderer(renderer: string): boolean {
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
}

function isAndroidUserAgent(userAgent: string): boolean {
  return /Android/i.test(userAgent);
}

function isWebViewUserAgent(userAgent: string): boolean {
  if (/; wv\)/i.test(userAgent)) return true;
  const hasVersion = /Version\/\d+\.\d+/i.test(userAgent);
  const hasChrome = /Chrome\/\d+\.\d+/i.test(userAgent);
  const isChromeBrowser = /Chrome\/\d+\.\d+\.\d+\.\d+/i.test(userAgent);
  return hasVersion && hasChrome && !isChromeBrowser;
}

function determineProfile(
  userAgent: string,
  coarsePointer: boolean,
  narrowViewport: boolean,
): DeviceProfileId {
  if (isAndroidUserAgent(userAgent)) return 'android-webview';
  if (coarsePointer || narrowViewport) return 'mobile-browser';
  return 'desktop';
}

function determineCapability(
  report: Omit<DeviceCapabilityReport, 'capability' | 'recommendedGraphicsQuality'>,
): DeviceCapabilityLevel {
  if (!report.webgl1Supported && !report.webgl2Supported) return 'unsupported';
  if (report.softwareRenderer) return 'software';
  if (
    !report.webgl2Supported ||
    report.maxTextureSize < 2048 ||
    report.maxRenderbufferSize < 2048 ||
    report.maxSamples < 4
  ) {
    return 'basic';
  }
  const powerfulDevice =
    report.maxTextureSize >= 8192 &&
    (report.hardwareConcurrency === null || report.hardwareConcurrency >= 8) &&
    (report.deviceMemoryGB === null || report.deviceMemoryGB >= 8);
  return powerfulDevice ? 'advanced' : 'capable';
}

function recommendQuality(report: DeviceCapabilityReport): RecommendedGraphicsQuality {
  if (report.capability === 'unsupported' || report.capability === 'software' || report.capability === 'basic') {
    return 'low';
  }
  const mobileLike = report.profile !== 'desktop' || report.narrowViewport || report.coarsePointer;
  if (report.capability === 'capable') return mobileLike ? 'medium' : 'high';
  return mobileLike ? 'high' : 'ultra';
}

function defaultContextFactory(): (kind: ContextKind) => MinimalContext | null {
  if (typeof document === 'undefined') return () => null;
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  return (kind) => {
    try {
      return canvas.getContext(kind) as MinimalContext | null;
    } catch {
      return null;
    }
  };
}

export function createDeviceCapabilityReport(
  overrides: DeviceCapabilityOverrides = {},
): DeviceCapabilityReport {
  const getContext = overrides.getContext ?? defaultContextFactory();
  const gl2 = getContext('webgl2');
  const gl1 = gl2 ?? getContext('webgl');
  const active = gl2 ?? gl1;

  let renderer = 'unknown';
  let vendor = 'unknown';
  if (active) {
    const debugInfo = getContextExtension(active, 'WEBGL_debug_renderer_info') as DebugRendererInfo | null;
    if (debugInfo) {
      if (typeof debugInfo.UNMASKED_RENDERER_WEBGL === 'number') {
        renderer = safeText(getParameter(active, debugInfo.UNMASKED_RENDERER_WEBGL), renderer);
      }
      if (typeof debugInfo.UNMASKED_VENDOR_WEBGL === 'number') {
        vendor = safeText(getParameter(active, debugInfo.UNMASKED_VENDOR_WEBGL), vendor);
      }
    }
  }

  const userAgent = safeText(overrides.userAgent ?? (typeof navigator === 'undefined' ? null : navigator.userAgent), '');
  const coarsePointer = overrides.coarsePointer ?? false;
  const narrowViewport = (overrides.viewportWidth ?? 1280) < 900;
  const profile = determineProfile(userAgent, coarsePointer, narrowViewport);
  const androidWebView = isAndroidUserAgent(userAgent) && isWebViewUserAgent(userAgent);

  const partialReport: Omit<DeviceCapabilityReport, 'capability' | 'recommendedGraphicsQuality'> = {
    profile,
    androidWebView,
    webgl2Supported: Boolean(gl2),
    webgl1Supported: !gl2 && Boolean(gl1),
    softwareRenderer: isSoftwareRenderer(renderer),
    renderer,
    vendor,
    maxTextureSize: active ? safeInteger(getParameter(active, GL_MAX_TEXTURE_SIZE)) : 0,
    maxRenderbufferSize: active ? safeInteger(getParameter(active, GL_MAX_RENDERBUFFER_SIZE)) : 0,
    maxSamples: gl2 ? safeInteger(getParameter(gl2, GL_MAX_SAMPLES)) : 0,
    maxCombinedTextureUnits: active ? safeInteger(getParameter(active, GL_MAX_COMBINED_TEXTURE_IMAGE_UNITS)) : 0,
    maxVertexTextureUnits: active ? safeInteger(getParameter(active, GL_MAX_VERTEX_TEXTURE_IMAGE_UNITS)) : 0,
    maxFragmentTextureUnits: active ? safeInteger(getParameter(active, GL_MAX_TEXTURE_IMAGE_UNITS)) : 0,
    extensionCount: active ? getSupportedExtensions(active).length : 0,
    devicePixelRatio: safePositiveNumber(overrides.devicePixelRatio ?? (typeof window === 'undefined' ? null : window.devicePixelRatio)) ?? 1,
    hardwareConcurrency: safeOptionalInteger(
      overrides.hardwareConcurrency ?? (typeof navigator === 'undefined' ? null : navigator.hardwareConcurrency),
    ),
    deviceMemoryGB: safeOptionalInteger(
      overrides.deviceMemoryGB ?? (typeof navigator === 'undefined' ? null : (navigator as Navigator & { deviceMemory?: number }).deviceMemory),
    ),
    coarsePointer,
    narrowViewport,
    reducedMotion: overrides.reducedMotion ?? false,
  };

  const report: DeviceCapabilityReport = {
    ...partialReport,
    capability: determineCapability(partialReport),
    recommendedGraphicsQuality: 'low',
  };
  report.recommendedGraphicsQuality = recommendQuality(report);

  if (active) {
    const loseContext = getContextExtension(active, 'WEBGL_lose_context') as LoseContextExtension | null;
    loseContext?.loseContext?.();
  }

  return report;
}
