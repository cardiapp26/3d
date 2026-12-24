// Minimal DOM for the workbench unit tests: enough for createElement,
// attributes, children, listeners and text. Not a test file itself.
class Node {
  constructor(tag) {
    this.tag = tag; this.children = []; this.attributes = {}; this.listeners = {};
    this.className = ''; this.textContent = ''; this.hidden = false; this.value = ''; this.disabled = false;
  }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  getAttribute(k) { return this.attributes[k] ?? null; }
  append(...kids) { this.children.push(...kids); }
  appendChild(k) { this.children.push(k); return k; }
  replaceChildren(...kids) { this.children = [...kids]; }
  addEventListener(type, fn) { this.listeners[type] = fn; }
}
export const makeDoc = () => ({ createElement: (tag) => new Node(tag), createElementNS: (ns, tag) => new Node(tag) });
export const walk = (n, out = []) => { out.push(n); n.children.forEach((c) => walk(c, out)); return out; };
