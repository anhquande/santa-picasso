import { type ReactNode } from 'react';

type Params = Record<string, string | number>;
type Part = string | { tag: string; children: Part[] };

const TAGS = ['b', 'small'];

// Splits a text of src/i18n/ at <b>, <small> and <br>. Any other tag stays plain text.
function parse(text: string): Part[] {
  const root: Part[] = [];
  const open: { tag: string; children: Part[] }[] = [];
  for (const piece of text.split(/(<\/?\w+>)/)) {
    const [, slash, tag] = /^<(\/?)(\w+)>$/.exec(piece) || [];
    const into = open.length ? open[open.length - 1].children : root;
    if (tag === 'br' && !slash) into.push({ tag, children: [] });
    else if (TAGS.includes(tag) && !slash) {
      const part = { tag, children: [] };
      into.push(part);
      open.push(part);
    } else if (slash && open.length && open[open.length - 1].tag === tag) open.pop();
    else if (piece) into.push(piece);
  }
  return root;
}

const fill = (text: string, params: Params) =>
  text.replace(/\{(\w+)\}/g, (all, name) => (name in params ? String(params[name]) : all));

const show = (parts: Part[], params: Params): ReactNode =>
  parts.map((part, index) => {
    if (typeof part === 'string') return fill(part, params);
    if (part.tag === 'br') return <br key={index} />;
    const Tag = part.tag as 'b' | 'small';
    return <Tag key={index}>{show(part.children, params)}</Tag>;
  });

// A text with a little markup. The parameters are filled in after the markup has been read, so a name that a
// player typed is always shown as typed.
export const Rich = ({ text, params = {} }: { text: string; params?: Params }) => <>{show(parse(text), params)}</>;
