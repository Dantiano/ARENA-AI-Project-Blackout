import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDeviceCapabilityReport,
  type MinimalContext,
} from '../platform/deviceCapabilities';

const MAX_TEXTURE_SIZE = 0x0d33;
const MAX_RENDERBUFFER_SIZE = 0x84e8;
const MAX_SAMPLES = 0x8d57;
const MAX_COMBINED_TEXTURE_IMAGE_UNITS = 0x8b4d;
const MAX_VERTEX_TEXTURE_IMAGE_UNITS = 0x8b4c;
const MAX_TEXTURE_IMAGE_UNITS = 0x8872;
const UNMASKED_RENDERER = 37445;
const UNMASKED_VENDOR = 37446;

function createContext(options: {
  renderer: string;
  vendor: string;
  maxTextureSize: number;
  maxRenderbufferSize: number;
  maxSamples: number;
  lost?: () => void;
}): MinimalContext {
  const values = new Map<number, unknown>([
    [MAX_TEXTURE_SIZE, options.maxTextureSize],
    [MAX_RENDERBUFFER_SIZE, options.maxRenderbufferSize],
    [MAX_SAMPLES, options.maxSamples],
    [MAX_COMBINED_TEXTURE_IMAGE_UNITS, 32],
    [MAX_VERTEX_TEXTURE_IMAGE_UNITS, 16],
    [MAX_TEXTURE_IMAGE_UNITS, 16],
    [UNMASKED_RENDERER, options.renderer],
    [UNMASKED_VENDOR, options.vendor],
  ]);

  return {
    getParameter(parameter: number) {
      return values.get(parameter) ?? null;
    },
    getExtension(name: string) {
      if (name === 'WEBGL_debug_renderer_info') {
        return { UNMASKED_RENDERER_WEBGL: UNMASKED_RENDERER, UNMASKED_VENDOR_WEBGL: UNMASKED_VENDOR };
      }
      if (name === 'WEBGL_lose_context') {
        return { loseContext: options.lost };
      }
      return null;
    },
    getSupportedExtensions() {
      return new Array(18).fill('extension');
    },
  };
}

test('reports unsupported when neither WebGL context exists', () => {
  const report = createDeviceCapabilityReport({ getContext: () => null });

  assert.equal(report.capability, 'unsupported');
  assert.equal(report.recommendedGraphicsQuality, 'low');
  assert.equal(report.webgl1Supported, false);
  assert.equal(report.webgl2Supported, false);
  assert.equal(report.maxTextureSize, 0);
  assert.equal(report.maxSamples, 0);
});

test('classifies software WebGL2 as low quality without treating it as hardware capable', () => {
  let lost = false;
  const report = createDeviceCapabilityReport({
    getContext: (kind) => kind === 'webgl2'
      ? createContext({
          renderer: 'SwiftShader',
          vendor: 'Google',
          maxTextureSize: 8192,
          maxRenderbufferSize: 8192,
          maxSamples: 8,
          lost: () => { lost = true; },
        })
      : null,
  });

  assert.equal(report.capability, 'software');
  assert.equal(report.softwareRenderer, true);
  assert.equal(report.webgl2Supported, true);
  assert.equal(report.recommendedGraphicsQuality, 'low');
  assert.equal(lost, true);
});

test('classifies hardware WebGL1 as basic regardless of texture size', () => {
  const report = createDeviceCapabilityReport({
    getContext: (kind) => kind === 'webgl'
      ? createContext({
          renderer: 'Mali-G78',
          vendor: 'ARM',
          maxTextureSize: 4096,
          maxRenderbufferSize: 4096,
          maxSamples: 0,
        })
      : null,
  });

  assert.equal(report.capability, 'basic');
  assert.equal(report.webgl1Supported, true);
  assert.equal(report.webgl2Supported, false);
  assert.equal(report.recommendedGraphicsQuality, 'low');
});

test('identifies a capable Android WebView and recommends medium quality', () => {
  const report = createDeviceCapabilityReport({
    getContext: (kind) => kind === 'webgl2'
      ? createContext({
          renderer: 'Mali-G78',
          vendor: 'ARM',
          maxTextureSize: 4096,
          maxRenderbufferSize: 4096,
          maxSamples: 4,
        })
      : null,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko); wv) Chrome/120.0.0.0 Mobile Safari/537.36',
    coarsePointer: true,
    viewportWidth: 820,
    devicePixelRatio: 2.625,
    hardwareConcurrency: 8,
    deviceMemoryGB: 6,
  });
  assert.equal(report.profile, 'android-webview');
  assert.equal(report.androidWebView, true);
  assert.equal(report.capability, 'capable');
  assert.equal(report.recommendedGraphicsQuality, 'medium');
  assert.equal(report.maxSamples, 4);
});

test('identifies an advanced desktop GPU and recommends ultra quality', () => {
  const report = createDeviceCapabilityReport({
    getContext: (kind) => kind === 'webgl2'
      ? createContext({
          renderer: 'NVIDIA GeForce RTX 4070',
          vendor: 'NVIDIA',
          maxTextureSize: 16384,
          maxRenderbufferSize: 16384,
          maxSamples: 8,
        })
      : null,
    userAgent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/120.0.0.0 Safari/537.36',
    coarsePointer: false,
    viewportWidth: 1920,
    devicePixelRatio: 1,
    hardwareConcurrency: 16,
    deviceMemoryGB: 16,
  });

  assert.equal(report.profile, 'desktop');
  assert.equal(report.androidWebView, false);
  assert.equal(report.capability, 'advanced');
  assert.equal(report.recommendedGraphicsQuality, 'ultra');
});
