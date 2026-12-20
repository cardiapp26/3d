// Static page skeleton of the quick angio page (filled by quick-app.js).

/** Logical size of each cine canvas (the renderer scales with CSS). */
export const CINE_SIZE = Object.freeze({ w: 480, h: 440 });

const pane = i => `
      <figure class="qa-pane" data-qa-pane="${i}">
        <figcaption><button type="button" class="qa-pane-btn" data-qa-select="${i}"></button></figcaption>
        <div class="qa-cine-wrap"><canvas class="qa-cine" data-qa-cine="${i}" width="${CINE_SIZE.w}" height="${CINE_SIZE.h}" tabindex="0" role="img"></canvas></div>
      </figure>`;

/**
 * Page skeleton markup.
 * @returns {string}
 */
export function layoutHtml() {
  return `
    <section class="qa-head">
      <div><h1 data-qa-heading></h1><p class="qa-lead" data-qa-lead></p></div>
      <p class="qa-disclaimer-inline" data-qa-disclaimer-inline></p>
    </section>
    <div class="qa-bar" data-qa-bar></div>
    <div data-qa-play>
      <div class="qa-stage" data-qa-stage>${pane(0)}${pane(1)}
      </div>
      <p class="qa-hint" data-qa-hint></p>
      <div class="qa-viewbar" data-qa-viewbar></div>
      <section class="qa-answer" data-qa-answer></section>
    </div>
    <section class="qa-end" data-qa-end hidden></section>
    <p class="qa-sr" role="status" aria-live="polite" data-qa-live></p>`;
}
