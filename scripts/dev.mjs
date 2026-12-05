import { spawn } from 'node:child_process';

const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

const processes = [
  { name: 'server', args: ['run', 'dev', '--workspace=server'] },
  { name: 'client', args: ['run', 'dev', '--workspace=client'] }
];

const children = processes.map(({ name, args }) => {
  const child = spawn(npmCmd, args, {
    stdio: 'inherit',
    shell: isWindows
  });

  child.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });

  return child;
});

function shutdown() {
  for (const child of children) {
    if (!child.killed) {
      child.kill();
    }
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
