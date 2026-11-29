/**
 * Visibility rules for the Mushaf / QCF font download popup.
 *
 * The popup must never render (not even one frame) when the on-device cache
 * is already complete. It starts hidden, stays hidden while we don't yet
 * know whether a download is needed, and appears only after a short delay
 * once a download is confirmed — so a slightly slow cache check cannot
 * flash the popup on a later launch.
 */
export const DOWNLOAD_POPUP_DELAY_MS = 300;

export interface DownloadPopupState {
  isAuthenticated: boolean;
  /** True once the local store (and font phase) has finished this session. */
  isReady: boolean;
  hasError: boolean;
  /**
   * `null` while the fast cache check is still running, `false` when page
   * data and this font version are already on disk, `true` when a download
   * or rebuild is required (first install, stale data, or font version bump).
   */
  needsDownload: boolean | null;
  /** True once DOWNLOAD_POPUP_DELAY_MS has elapsed since the gate mounted. */
  delayElapsed: boolean;
}

export const shouldShowDownloadPopup = ({
  isAuthenticated,
  isReady,
  hasError,
  needsDownload,
  delayElapsed,
}: DownloadPopupState): boolean => {
  if (!isAuthenticated) {
    return false;
  }
  if (hasError) {
    return true;
  }
  if (isReady || needsDownload !== true) {
    return false;
  }
  return delayElapsed;
};
