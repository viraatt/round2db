import { spawn, execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const clientDirectory = path.resolve(scriptDirectory, '..');
const tailwindCli = path.resolve(clientDirectory, 'node_modules/tailwindcss/lib/cli.js');
const viteCli = path.resolve(clientDirectory, 'node_modules/vite/bin/vite.js');
const children = [];
let stopping = false;

// Stop both development processes after a signal or child-process failure.
function stopChildren() {
  if (stopping) {
    return;
  }

  stopping = true;
  for (const child of children) {
    child.kill();
  }
}

// Shut down the child processes when the parent receives a termination signal.
function handleSignal() {
  stopChildren();
}

// Shut down the paired process when either development tool exits unexpectedly.
function handleChildExit(code) {
  if (!stopping) {
    process.exitCode = code || 1;
    stopChildren();
  }
}

// Print process startup failures and terminate the remaining development tool.
function handleChildError(error) {
  console.error(error);
  process.exitCode = 1;
  stopChildren();
}

// Generate Tailwind CSS once, then watch styles while Vite serves the client.
function startDevelopment() {
  execFileSync(process.execPath, [
    tailwindCli,
    '-i',
    './src/styles.css',
    '-o',
    './src/generated.css'
  ], { cwd: clientDirectory, stdio: 'inherit' });

  const tailwind = spawn(process.execPath, [
    tailwindCli,
    '-i',
    './src/styles.css',
    '-o',
    './src/generated.css',
    '--watch'
  ], { cwd: clientDirectory, stdio: 'inherit' });
  const vite = spawn(process.execPath, [viteCli], { cwd: clientDirectory, stdio: 'inherit' });

  children.push(tailwind, vite);
  for (const child of children) {
    child.once('exit', handleChildExit);
    child.once('error', handleChildError);
  }
}

process.once('SIGINT', handleSignal);
process.once('SIGTERM', handleSignal);
startDevelopment();
