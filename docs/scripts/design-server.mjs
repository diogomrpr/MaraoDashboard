import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

const sources = ['docs/src', 'docs/examples', 'docs/playground', 'docs/public', 'frontend_src', 'custom_components/marao_dashboard/frontend', 'custom_components/package.json', 'package.json', '.gitignore'];
export const selectionFile = '.marao-design-task';
const inventory = '.marao-design-files.json';
const privatePart = /^(?:\.|local\.json$|credentials|secrets)/i;

export function syncDesignSources(host, workspace) {
  workspace = fs.realpathSync(workspace);
  const previous = fs.existsSync(path.join(host, inventory)) ? JSON.parse(fs.readFileSync(path.join(host, inventory))) : [];
  const files = new Set(execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', ...sources], {cwd:workspace, encoding:'utf8'}).split('\0').filter(file => file));
  const copied = [];
  for (const file of files) {
    if (file !== '.gitignore' && file.split('/').some(part => privatePart.test(part))) continue;
    const source = path.join(workspace, file), destination = path.join(host, file);
    if (!fs.lstatSync(source, {throwIfNoEntry:false})?.isFile() || fs.realpathSync(source) !== source) continue;
    const bytes = fs.readFileSync(source);
    if (!fs.existsSync(destination) || !bytes.equals(fs.readFileSync(destination))) {
      fs.mkdirSync(path.dirname(destination), {recursive:true});
      fs.writeFileSync(destination, bytes);
    }
    copied.push(file);
  }
  const retained = new Set(copied);
  for (const file of previous) if (!retained.has(file)) fs.rmSync(path.join(host, file), {force:true});
  fs.writeFileSync(path.join(host, inventory), JSON.stringify(copied));
}

// The Astro checkout is a disposable mirror. All editable sources stay with the proposal.
export function followDesignTask(host, onSync, onError) {
  const selection = path.join(host, selectionFile);
  if (!fs.existsSync(selection)) return;
  let active, timer, watchers = [];
  const sync = () => {
    try {
      const task = fs.readFileSync(selection, 'utf8').trim();
      if (!/^[\da-z-]+$/i.test(task)) throw new Error('Invalid design preview task');
      const workspace = path.join(path.dirname(host), task);
      syncDesignSources(host, workspace);
      if (active !== task) {
        watchers.forEach(watcher => watcher.close());
        watchers = sources.map(source => path.join(workspace, source)).filter(file => fs.existsSync(file)).map(file => fs.watch(file, {recursive:fs.statSync(file).isDirectory()}, schedule));
        active = task;
      }
      onSync(task);
    } catch (error) { onError(error); }
  };
  const schedule = () => { clearTimeout(timer); timer = setTimeout(sync, 80); };
  const selector = fs.watch(host, (_, file) => { if (file === selectionFile) schedule(); });
  sync();
  return () => { selector.close(); watchers.forEach(watcher => watcher.close()); clearTimeout(timer); };
}
