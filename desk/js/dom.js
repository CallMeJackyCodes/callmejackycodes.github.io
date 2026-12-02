// Safe DOM templating (no innerHTML).
//   html`<p class="x">${text}</p>` returns a DocumentFragment.
// Only the static parts written in the source code are parsed as markup. Every ${value}
// is inserted afterwards as a text node, a DOM node, a list of those, or a plain
// attribute value, so content can never turn into markup or script.
// raw(svgString) marks a constant written in this codebase (the icon SVGs) as markup.
const RAW = Symbol('raw');
export const raw = (markup) => ({ [RAW]: markup });

const mark = (i) => `__slot${i}__`;
const URL_ATTRS = new Set(['href', 'src', 'action', 'formaction', 'xlink:href']);

function scanTag(s, inTag) {
  for (const ch of s) { if (ch === '<') inTag = true; else if (ch === '>') inTag = false; }
  return inTag;
}

function toNodes(v, out) {
  if (v === null || v === undefined || v === false || v === '') return out;
  if (Array.isArray(v)) { v.forEach((x) => toNodes(x, out)); return out; }
  if (v instanceof Node) { out.push(v); return out; }
  if (v[RAW] !== undefined) { out.push(...parse(v[RAW]).childNodes); return out; }
  out.push(document.createTextNode(String(v)));
  return out;
}

function parse(markup) {
  const doc = new DOMParser().parseFromString(`<body>${markup}</body>`, 'text/html');
  const frag = document.createDocumentFragment();
  frag.append(...[...doc.body.childNodes].map((n) => document.adoptNode(n)));
  return frag;
}

export function html(strings, ...vals) {
  let src = '', inTag = false;
  strings.forEach((s, i) => {
    src += s; inTag = scanTag(s, inTag);
    if (i >= vals.length) return;
    const v = vals[i];
    if (v && v[RAW] !== undefined) { src += v[RAW]; inTag = scanTag(v[RAW], inTag); }
    else src += inTag ? mark(i) : `<template data-slot="${i}"></template>`;
  });
  const frag = parse(src);
  // attribute values
  for (const el of frag.querySelectorAll('*')) {
    for (const a of [...el.attributes]) {
      if (!a.value.includes('__slot')) continue;
      const val = a.value.replace(/__slot(\d+)__/g, (_, i) => String(vals[+i] ?? ''));
      if (/^on/i.test(a.name) || a.name === 'style' || (URL_ATTRS.has(a.name) && /^\s*(javascript|data|vbscript):/i.test(val))) { el.removeAttribute(a.name); continue; }
      el.setAttribute(a.name, val);
    }
  }
  // text / node slots
  for (const t of [...frag.querySelectorAll('template[data-slot]')]) t.replaceWith(...toNodes(vals[+t.dataset.slot], []));
  return frag;
}
