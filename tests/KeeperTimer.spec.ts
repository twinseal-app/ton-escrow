// The keeper timer (22 Dec 2026): GitHub ran the refund bot's schedule up to 10 hours late, so a small job waits
// 15 minutes (environment wait timer), starts the keeper and starts itself again. These tests run its real script
// with a stand-in for GitHub's command line tool.
import { spawnSync } from 'child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

const wf = readFileSync(__dirname + '/../.github/workflows/keeper-timer.yml', 'utf8');
const script = wf.slice(wf.indexOf('        run: |\n') + '        run: |\n'.length).replace(/^ {10}/gm, '');

/** Runs the job's script. `wait` is what GitHub answers for the wait timer (null: the read fails);
 *  `broken` lists workflows GitHub refuses to start. */
function run(wait: string | null, broken: string[] = []) {
    const dir = mkdtempSync(join(tmpdir(), 'keeper-timer-'));
    try {
        const log = join(dir, 'log');
        writeFileSync(join(dir, 'gh'), `#!/bin/bash
case "$*" in
  *environments/keeper-timer*) ${wait === null ? 'exit 1' : `echo '${wait}'`};;
  *dispatches*) echo "$*" >> '${log}'
    for b in ${broken.join(' ')}; do case "$*" in *"/workflows/$b/"*) exit 1;; esac; done;;
  *) exit 9;;
esac
`);
        writeFileSync(join(dir, 'sleep'), '#!/bin/bash\n');
        chmodSync(join(dir, 'gh'), 0o755);
        chmodSync(join(dir, 'sleep'), 0o755);
        // GitHub runs steps with "bash -e".
        const r = spawnSync('bash', ['-e', '-c', script], { env: { ...process.env, PATH: `${dir}:${process.env.PATH}`, REPO: 'o/r' }, encoding: 'utf8' });
        const calls = existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n') : [];
        return { code: r.status, out: r.stdout, started: calls.map((c) => /workflows\/([^/]+)\/dispatches -f ref=main$/.exec(c)?.[1]) };
    } finally {
        rmSync(dir, { recursive: true });
    }
}

describe('keeper timer', () => {
    it('with the 15-minute wait set, starts the keeper once and then the next timer', () => {
        expect(run('15')).toMatchObject({ code: 0, started: ['keeper.yml', 'keeper-timer.yml'] });
    });

    it.each([['no wait timer', '0'], ['a wait that is too short', '5'], ['an unreadable answer', 'null'], ['an empty answer', ''], ['a failed read', null]])(
        'starts nothing with %s, so it can never loop without a pause', (_n, wait) => {
            const r = run(wait);
            expect(r.code).toBe(1);
            expect(r.started).toEqual([]);
            expect(r.out).toContain('::error::');
        });

    it('keeps the chain going, but turns red, when the keeper cannot be started', () => {
        const r = run('15', ['keeper.yml']);
        expect(r.code).toBe(1);
        expect(r.started).toEqual(['keeper.yml', 'keeper.yml', 'keeper.yml', 'keeper.yml', 'keeper-timer.yml']);
    });

    it('turns red when it cannot start its next run (the hourly schedule then restarts it)', () => {
        expect(run('15', ['keeper-timer.yml']).code).toBe(1);
        expect(wf).toMatch(/schedule:\n\s+- cron: '7 \* \* \* \*'/);
    });

    it('runs one chain at a time, only on main, behind the wait timer', () => {
        expect(wf).toMatch(/\nconcurrency:\n  group: keeper-timer\n  cancel-in-progress: false\n/);
        expect(wf).toMatch(/\n    if: github\.ref == 'refs\/heads\/main'/);
        expect(wf).toMatch(/environment:\n\s+name: keeper-timer\n\s+deployment: false/);
    });

    it('holds no secrets and runs no repository or library code; its only right is starting jobs', () => {
        expect(wf).not.toMatch(/secrets\.|uses:|npm |node /);
        expect(wf).toMatch(/\npermissions: \{\}\n/);
        expect(wf.match(/: write/g)).toHaveLength(1);
        expect(wf).toMatch(/actions: write/);
    });

    it('the keeper can be started this way and keeps its own schedule as a backup', () => {
        const k = readFileSync(__dirname + '/../.github/workflows/keeper.yml', 'utf8');
        expect(k).toMatch(/workflow_dispatch: \{\}/);
        expect(k).toMatch(/cron: '\*\/15 \* \* \* \*'/);
    });
});
