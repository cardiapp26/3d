/*
 * Practical cards of the live EP laboratory console (text: ep-live-text-prep.js, LIVE_TEXT[lang].prep): one
 * collapsible card each for patient preparation, sedation with two baseline findings, and programmed ventricular
 * stimulation (Handbook 1.2B, 2.1C, ch. 7, 7.3D). They sit under the case bar, readable before any run. The panel
 * builds the box with createPrepCards and calls render() with the console.
 */

/**
 * @param {Document} doc
 * @param {{ el: Function, text: Function }} io  text(): LIVE_TEXT[lang].prep ({ cards: [{ id, title, items }] })
 * @returns {{ element: HTMLElement, render: Function }}
 */
export function createPrepCards(doc, { el, text }) {
  const box = el('div', 'ep-live-prep', { 'data-ep-live-prep': '' });
  const cards = text().cards.map(({ id }) => {
    const card = el('details', 'ep-live-vt12-card', { 'data-ep-live-prep-card': id });
    const title = el('summary'); const list = el('ul', 'ep-live-hints');
    card.append(title, list);
    box.append(card);
    return { id, title, list };
  });

  function render() {
    const byId = Object.fromEntries(text().cards.map((c) => [c.id, c]));
    for (const { id, title, list } of cards) {
      title.textContent = byId[id].title;
      list.replaceChildren(...byId[id].items.map((item) => { const li = el('li'); li.textContent = item; return li; }));
    }
  }

  return { element: box, render };
}
