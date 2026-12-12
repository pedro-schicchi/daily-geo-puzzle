import { describe, it, expect } from 'vitest';
import { fill, present } from '../src/ui.js';

/** Stand-in for a DOM node: records what replaceChildren() was given. */
const fakeNode = () => ({ children: null, replaceChildren(...c) { this.children = c; } });

describe('fill', () => {
  it('drops empty slots, which the DOM would otherwise show as the text "null"', () => {
    const node = fakeNode();
    fill(node, 'header', null, 'list', undefined, false, 'footer');
    expect(node.children).toEqual(['header', 'list', 'footer']);
  });

  it('keeps real content, including 0 and empty strings', () => {
    expect(present([0, '', 'x'])).toEqual([0, '', 'x']);
  });
});
