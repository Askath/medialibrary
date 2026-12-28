import { previewCsv, MAX_CSV_BYTES } from '../../frontend/src/app/import/csv-import';
import { newMedia, type MediaKind, type MediaDraft, type MediaItem } from '../../frontend/src/app/library/media.model';
import type { ImportSource } from '../../frontend/src/app/import/csv-import';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null;
async function api(path = '', init?: RequestInit) {
  const response = await fetch('/api/media' + path, init);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || 'Request failed (' + response.status + ')');
  }
  return response.status === 204 ? undefined : response.json();
}
function edit(id?: string) {
  const url = new URL(location.href);
  if (id) url.searchParams.set('edit', id); else url.searchParams.delete('edit');
  location.assign(url);
}
const theme = $<HTMLSelectElement>('theme');
if (theme) {
  function apply(mode: string) {
    if (mode === 'light' || mode === 'dark') document.documentElement.dataset.theme = mode;
    else delete document.documentElement.dataset.theme;
  }
  try { const saved = localStorage.getItem('medialibrary.theme'); if (saved === 'light' || saved === 'dark') theme.value = saved; } catch {}
  apply(theme.value);
  theme.addEventListener('change', () => {
    apply(theme.value);
    try { localStorage.setItem('medialibrary.theme', theme.value); } catch {}
  });
}
document.addEventListener('click', async event => {
  const target = (event.target as Element).closest<HTMLButtonElement>('button');
  if (!target) return;
  if (target.hasAttribute('data-add')) edit('new');
  if (target.hasAttribute('data-cancel')) edit();
  if (target.dataset.edit) edit(target.dataset.edit);
  if (target.dataset.delete && confirm('Delete this media entry?')) {
    target.disabled = true;
    try { await api('/' + encodeURIComponent(target.dataset.delete), {method:'DELETE'}); location.reload(); }
    catch (error) { alert((error as Error).message); target.disabled = false; }
  }
});
const editor = $<HTMLFormElement>('editor');
if (editor) {
  const field = (name: string) => editor.elements.namedItem(name) as HTMLInputElement;
  const kind = field('kind');
  function syncKind() {
    editor.querySelectorAll<HTMLElement>('[data-kind]').forEach(group => {
      group.hidden = group.dataset.kind !== kind.value;
      group.querySelectorAll('input').forEach(input => input.disabled = group.hidden);
    });
  }
  syncKind();
  kind.addEventListener('change', syncKind);
  editor.addEventListener('submit', async event => {
    event.preventDefault();
    const draft = newMedia(kind.value as MediaKind);
    const text = ['title','creator','series','genre','format','notes','status'] as const;
    for (const name of text) Object.assign(draft, {[name]: field(name).value});
    for (const name of ['year','seriesNumber','seriesTotal','rating','pages','pagesRead','gameLengthHours','hoursPlayed'] as const) {
      const input = field(name);
      draft[name] = input.disabled || !input.value ? null : Number(input.value);
    }
    draft.owned = field('owned').checked;
    draft.wishlist = field('wishlist').checked;
    const save = editor.querySelector<HTMLButtonElement>('button[type=submit]')!;
    const error = $<HTMLElement>('editor-error')!;
    error.hidden = true; save.disabled = true;
    try {
      const id = editor.dataset.id;
      await api(id ? '/' + encodeURIComponent(id) : '', {
        method: id ? 'PUT' : 'POST',
        headers: {'Content-Type':'application/json'}, body: JSON.stringify(draft)
      });
      edit();
    } catch (e) { error.textContent = (e as Error).message; error.hidden = false; save.disabled = false; }
  });
}
const importer = $<HTMLFormElement>('import-form');
if (importer) {
  const file = $<HTMLInputElement>('csv-file')!;
  const text = $<HTMLTextAreaElement>('csv-text')!;
  const confirmButton = $<HTMLButtonElement>('import-confirm')!;
  const preview = $<HTMLElement>('preview')!;
  const message = $<HTMLElement>('import-message')!;
  let drafts: MediaDraft[] = [];
  let generation = 0;
  function reset() { generation++; drafts = []; confirmButton.disabled = true; preview.replaceChildren(); message.textContent = ''; }
  file.addEventListener('change', async () => {
    reset();
    const selected = file.files?.[0];
    if (!selected) return;
    if (selected.size > MAX_CSV_BYTES) { message.textContent = 'CSV exceeds 2 MB.'; return; }
    text.value = await selected.text();
  });
  importer.addEventListener('input', reset);
  importer.addEventListener('submit', async event => {
    event.preventDefault(); reset(); const current = generation;
    try {
      const existing: MediaItem[] = await api();
      if (current !== generation) return;
      const source = (importer.elements.namedItem('source') as HTMLSelectElement).value as ImportSource;
      const kind = (importer.elements.namedItem('kind') as HTMLSelectElement).value as MediaKind;
      const rows = previewCsv(text.value, source, kind, existing);
      drafts = rows.flatMap(row => row.draft && !row.duplicate ? [row.draft] : []);
      message.textContent = drafts.length + ' valid new entries; ' + (rows.length - drafts.length) + ' skipped.';
      const table = document.createElement('table');
      table.className = 'preview-table';
      const head = table.createTHead().insertRow();
      for (const name of ['Row','Title','Result']) { const th = document.createElement('th'); th.textContent = name; head.append(th); }
      const body = table.createTBody();
      for (const row of rows) {
        const tr = body.insertRow();
        for (const value of [String(row.row), row.title, row.error || (row.duplicate ? 'Duplicate' : 'Ready')]) tr.insertCell().textContent = value;
      }
      preview.replaceChildren(table);
      confirmButton.disabled = drafts.length === 0;
    } catch (e) { message.textContent = (e as Error).message; }
  });
  confirmButton.addEventListener('click', async () => {
    confirmButton.disabled = true;
    try {
      const result = await api('/import', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({items:drafts})});
      reset(); message.textContent = 'Imported ' + result.imported + '; skipped ' + result.skipped + '.';
    } catch (e) { message.textContent = (e as Error).message; confirmButton.disabled = drafts.length === 0; }
  });
}
