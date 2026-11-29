import {
  shouldShowDownloadPopup,
  DownloadPopupState,
} from '../src/components/MushafLocalStoreGate/shouldShowDownloadPopup';

const base: DownloadPopupState = {
  isAuthenticated: true,
  isReady: false,
  hasError: false,
  needsDownload: null,
  delayElapsed: false,
};

describe('shouldShowDownloadPopup', () => {
  it('never shows while signed out', () => {
    expect(
      shouldShowDownloadPopup({
        ...base,
        isAuthenticated: false,
        needsDownload: true,
        delayElapsed: true,
        hasError: true,
      }),
    ).toBe(false);
  });

  it('stays hidden during the cache check, even after the delay', () => {
    expect(shouldShowDownloadPopup(base)).toBe(false);
    expect(
      shouldShowDownloadPopup({
        ...base,
        delayElapsed: true,
        needsDownload: null,
      }),
    ).toBe(false);
  });

  it('never shows when the cache is already complete, not even one frame', () => {
    expect(
      shouldShowDownloadPopup({
        ...base,
        needsDownload: false,
        delayElapsed: false,
      }),
    ).toBe(false);
    expect(
      shouldShowDownloadPopup({
        ...base,
        needsDownload: false,
        delayElapsed: true,
        isReady: false,
      }),
    ).toBe(false);
  });

  it('stays hidden until the delay elapses when a download is required', () => {
    expect(
      shouldShowDownloadPopup({
        ...base,
        needsDownload: true,
        delayElapsed: false,
      }),
    ).toBe(false);
    expect(
      shouldShowDownloadPopup({
        ...base,
        needsDownload: true,
        delayElapsed: true,
      }),
    ).toBe(true);
  });

  it('shows immediately when a download error needs a retry', () => {
    expect(
      shouldShowDownloadPopup({
        ...base,
        hasError: true,
        needsDownload: true,
        delayElapsed: false,
      }),
    ).toBe(true);
  });

  it('hides once the store is ready, including after a font version rebuild', () => {
    expect(
      shouldShowDownloadPopup({
        ...base,
        isReady: true,
        needsDownload: true,
        delayElapsed: true,
      }),
    ).toBe(false);
  });
});
