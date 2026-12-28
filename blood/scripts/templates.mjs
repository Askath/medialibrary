// Convert checked-in HTML templates to typed Blood renderers. No runtime JS rendering.
// Ordinary slots are HTML-escaped. Triple braces are ONLY for server-rendered
// fragments or fixed attribute flags, never for untrusted text.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const templateRoot = join(root, 'templates');
const paths = (await readdir(templateRoot, {recursive:true, withFileTypes:true}))
  .filter(entry => entry.isFile() && entry.name.endsWith('.html'))
  .map(entry => join(entry.parentPath, entry.name)).sort();
const names = new Set();
const output = ['// Generated from templates/**/*.html by scripts/templates.mjs. Do not edit.', 'namespace medialibrary', ''];
const pattern = /\{\{\{([a-z][a-z0-9_]*)\}\}\}|\{\{([a-z][a-z0-9_]*)\}\}/g;
function literal(value) {
  // Blood normal string literals use $ interpolation; double literal dollars.
  return JSON.stringify(value.replaceAll('$', '$$'));
}
for (const path of paths) {
  const name = basename(path).replace(/\.html$/, '').replaceAll('-', '_');
  if (!/^[a-z][a-z0-9_]*$/.test(name) || names.has(name)) throw Error('Invalid or duplicate template name: '+name);
  names.add(name);
  const type = 'Tpl' + name.split('_').map(part => part[0].toUpperCase()+part.slice(1)).join('');
  const html = (await readFile(path,'utf8')).trimEnd();
  const slots = new Map(), statements = [];
  let pos = 0;
  function text(value) { if(value) statements.push('    out.push('+literal(value)+')'); }
  for(const match of html.matchAll(pattern)) {
    const raw = Boolean(match[1]), slot = match[1] || match[2];
    text(html.slice(pos,match.index));
    if(slots.has(slot) && slots.get(slot) !== raw) throw Error('Conflicting slot escaping: '+path+' '+slot);
    slots.set(slot,raw);
    statements.push('    out.push('+(raw ? 't.'+slot : 'esc(t.'+slot+')')+')');
    pos = match.index+match[0].length;
  }
  text(html.slice(pos));
  if (html.replace(pattern,'').includes('{{')) throw Error('Invalid placeholder: '+path);
  if(slots.size) output.push('struct '+type+' { '+[...slots.keys()].map(s=>s+': str').join(', ')+' }');
  output.push('fn tpl_'+name+'('+(slots.size?'t: '+type:'')+') -> str {', '    let out = ""', ...statements, '    out', '}', '');
}
await writeFile(join(root,'templates.generated.blood'),output.join('\n'));
console.log('Generated '+names.size+' Blood templates.');
