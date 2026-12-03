import { spawn } from 'node:child_process';

const children = [];

function launch(name, command, args) {
  const child = spawn(command, args, {
    stdio: 'inherit',
    shell: true,
    env: process.env,
  });
  child.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });
  children.push(child);
  return child;
}

console.log('Starting SNV-TV+ Live API Server (:3000) + Vite Dev Server (:5173)...');
launch('API', 'node', ['server/index.js']);
launch('VITE', 'npx', ['vite']);

const shutdown = () => {
  for (const child of children) {
    try {
      child.kill('SIGTERM');
    } catch {
      // ignore
    }
  }
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
