export type WebviewLifecycleEvent =
  | 'hide'
  | 'pagehide'
  | 'freeze'
  | 'blur'
  | 'show'
  | 'pageshow'
  | 'resume'
  | 'orientationchange'
  | 'fullscreenchange'
  | 'resize'
  | 'contextrestored';

export type WebviewLifecycleAction = 'pause' | 'clear-inputs' | 'resize';

export function resolveLifecycleActions(event: WebviewLifecycleEvent): WebviewLifecycleAction[] {
  switch (event) {
    case 'hide':
    case 'pagehide':
    case 'freeze':
      return ['pause', 'clear-inputs'];
    case 'blur':
      return ['clear-inputs'];
    case 'orientationchange':
    case 'fullscreenchange':
    case 'resize':
    case 'contextrestored':
      return ['resize'];
    default:
      return [];
  }
}
