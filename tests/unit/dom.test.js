// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { html, raw } from '../../desk/js/dom.js';

const wrap = (frag) => { const d = document.createElement('div'); d.append(frag); return d; };
describe('safe DOM templating (studio desktop)', () => {
  it('inserts values as text, never as markup', () => {
    const d = wrap(html`<p>${'<img src=x onerror=alert(1)>'}</p>`);
    expect(d.querySelector('img')).toBeNull();
    expect(d.textContent).toBe('<img src=x onerror=alert(1)>');
  });
  it('drops event-handler and style attributes built from values', () => {
    const d = wrap(html`<a onclick="${'alert(1)'}" style="${'x'}" title="${'ok'}">x</a>`);
    const a = d.querySelector('a');
    expect(a.hasAttribute('onclick')).toBe(false); expect(a.hasAttribute('style')).toBe(false); expect(a.title).toBe('ok');
  });
  it('drops javascript:, data: and vbscript: URLs', () => {
    for (const u of ['javascript:alert(1)', ' data:text/html,x', 'VBScript:x']) expect(wrap(html`<a href="${u}">x</a>`).querySelector('a').hasAttribute('href')).toBe(false);
    expect(wrap(html`<a href="${'https://example.com/'}">x</a>`).querySelector('a').getAttribute('href')).toBe('https://example.com/');
  });
  it('raw() is only for constants written in the code (icons)', () => {
    expect(wrap(html`<span>${raw('<b>bold</b>')}</span>`).querySelector('b').textContent).toBe('bold');
  });
  it('lists and nodes are inserted in order', () => {
    const n = document.createElement('i'); n.textContent = 'node';
    expect(wrap(html`<p>${['a', n, 'b']}</p>`).textContent).toBe('anodeb');
  });
});
