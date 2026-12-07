import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const babel = require('@babel/core');

const skipped = /\.(test|stories)\.tsx?$|^src\/(api\/generated|mocks|test)\/|routeTree\.gen\.ts$/;
const files = execFileSync('git', ['ls-files', 'src'], { encoding: 'utf8' })
    .split('\n')
    .filter((file) => /\.tsx?$/.test(file) && !file.endsWith('.d.ts') && !skipped.test(file));

const failures = [];
for (const file of files) {
    babel.transformSync(readFileSync(file, 'utf8'), {
        filename: file,
        babelrc: false,
        configFile: false,
        parserOpts: { plugins: ['typescript', 'jsx'] },
        plugins: [
            [
                'babel-plugin-react-compiler',
                {
                    panicThreshold: 'none',
                    logger: {
                        logEvent: (_filename, event) => {
                            if (event.kind === 'CompileError' || event.kind === 'PipelineError') {
                                const line = event.fnLoc?.start?.line ?? '?';
                                const reason =
                                    event.detail?.reason ?? event.detail?.options?.reason;
                                failures.push(`${file}:${line} ${reason ?? event.kind}`);
                            }
                        },
                    },
                },
            ],
        ],
    });
}

if (failures.length > 0) {
    process.stderr.write(`React Compiler skipped ${failures.length} function(s):\n`);
    process.stderr.write(`${[...new Set(failures)].join('\n')}\n`);
    process.exit(1);
}
process.stdout.write(`React Compiler compiled all ${files.length} files\n`);
