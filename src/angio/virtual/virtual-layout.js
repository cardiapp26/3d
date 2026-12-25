// Static page skeleton of the virtual coronary page (filled by virtual-app.js and main.js).

/** Logical size of the cine canvas (the renderer scales with CSS). */
export const CINE_SIZE = Object.freeze({ w: 560, h: 520 });

/**
 * Page skeleton markup.
 * @returns {string}
 */
export function layoutHtml() {
  return `
    <section class="vc-head">
      <div><h1 data-vc-heading></h1><p class="vc-lead" data-vc-lead></p></div>
      <p class="vc-disclaimer-inline" data-vc-disclaimer-inline></p>
    </section>
    <div class="vc-controls" data-vc-controls>
      <div class="vc-toolbar" data-vc-toolbar></div>
      <div class="vc-views" data-vc-views></div>
    </div>
    <div class="vc-stage" data-vc-stage>
      <figure class="vc-pane">
        <figcaption data-vc-cap3d></figcaption>
        <div class="vc-3d" data-vc-3d>
          <div class="vc-angle" data-vc-angle></div>
          <div class="vc-gizmo" data-vc-gizmo></div>
          <div class="vc-carm" data-vc-carm></div>
        </div>
      </figure>
      <figure class="vc-pane">
        <figcaption data-vc-capcine></figcaption>
        <div class="vc-cine-wrap"><canvas class="vc-cine" data-vc-cine width="${CINE_SIZE.w}" height="${CINE_SIZE.h}"></canvas></div>
      </figure>
    </div>
    <div class="vc-lower">
      <section class="vc-card" data-vc-lesions></section>
      <section class="vc-card" data-vc-anatomy></section>
    </div>`;
}
