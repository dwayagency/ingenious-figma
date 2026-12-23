// B38 Multicolumn videos: one video of the section plays at a time (D-3), and a video started from the keyboard takes the
// focus, since its play button is hidden once the video is loaded. The section loads this only when a column has a video.
if (!customElements.get('fx-multicolumn-videos')) {
  customElements.define(
    'fx-multicolumn-videos',
    class MulticolumnVideos extends HTMLElement {
      connectedCallback() {
        this.abortController = new AbortController();
        const { signal } = this.abortController;

        this.addEventListener('video:play', this.handleVideoPlay, { signal });
        // Capture: `video-element` stops the click of its play button from bubbling
        this.addEventListener('click', this.handlePlayButtonClick, { capture: true, signal });
      }

      disconnectedCallback() {
        this.abortController?.abort();
      }

      handleVideoPlay = (event) => {
        this.querySelectorAll('video-element[playing]').forEach((videoElement) => {
          if (videoElement !== event.target) videoElement.pause();
        });
      };

      handlePlayButtonClick = (event) => {
        // A click from the keyboard or a screen reader has no click count
        if (event.detail !== 0) return;

        const videoElement = event.target.closest('.media__poster')?.closest('video-element');
        if (!videoElement) return;

        // `video-element` adds the player in its own click handler, right after this one
        requestAnimationFrame(() => videoElement.querySelector('video, iframe')?.focus());
      };
    }
  );
}
