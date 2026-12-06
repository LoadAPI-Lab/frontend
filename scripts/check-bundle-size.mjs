import { readFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const BUDGET_KB = Number(process.env.BUNDLE_BUDGET_KB ?? 210);
const dir = process.argv[2] ?? 'dist';
const html = readFileSync(path.join(dir, 'index.html'), 'utf8');
const entry = /src="\/assets\/([^"]+\.js)"/.exec(html)?.[1];
if (!entry) {
    throw new Error(`No entry script in ${dir}/index.html`);
}

const staticImport = /(?:^|[;\s}])import\s*(?:[^'"()]*?from\s*)?["']\.\/([^"']+\.js)["']/g;
const files = new Map();
const queue = [entry];
while (queue.length > 0) {
    const file = queue.pop();
    if (files.has(file)) {
        continue;
    }
    const source = readFileSync(path.join(dir, 'assets', file));
    files.set(file, gzipSync(source).length);
    for (const match of source.toString('utf8').matchAll(staticImport)) {
        queue.push(match[1]);
    }
}

const kb = (bytes) => (bytes / 1024).toFixed(1);
const total = [...files.values()].reduce((sum, size) => sum + size, 0);
for (const [file, size] of [...files].toSorted((a, b) => b[1] - a[1])) {
    process.stdout.write(`${kb(size).padStart(8)} kB  ${file}\n`);
}
process.stdout.write(`Initial JS: ${kb(total)} kB gzip (budget ${BUDGET_KB} kB)\n`);
if (total > BUDGET_KB * 1024) {
    console.error('Initial JS is over budget');
    process.exit(1);
}
