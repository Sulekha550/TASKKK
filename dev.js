const { spawn } = require('child_process');
const path = require('path');

const apps = [
  { name: 'backend', cwd: path.join(__dirname, 'backend'), cmd: 'npm', args: ['run', 'dev'] },
  { name: 'admin', cwd: path.join(__dirname, 'admin'), cmd: 'npm', args: ['run', 'dev'] },
];

const children = apps.map((app) => {
  const child = spawn(app.cmd, app.args, {
    cwd: app.cwd,
    stdio: 'inherit',
    shell: true,
  });
  child.on('exit', (code) => {
    if (code !== 0 && code !== null) {
      console.error(`[${app.name}] exited with code ${code}`);
    }
  });
  return child;
});

function shutdown() {
  for (const child of children) {
    child.kill('SIGINT');
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
