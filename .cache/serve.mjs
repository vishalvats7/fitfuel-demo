import { spawn, execSync } from 'node:child_process';
const start = () => { const p = spawn('node', ['server.mjs']); p.stdout.on('data', d => process.stdout.write(d)); return p; };
const a = start(); await new Promise(r => setTimeout(r, 900)); const b = start(); await new Promise(r => setTimeout(r, 900));
for (const p of [a, b]) console.log(execSync('netstat -ano -p TCP').toString().split('\n').filter(l => l.includes('LISTENING') && l.trim().endsWith(` ${p.pid}`)).join('\n'));
const r = await fetch('http://127.0.0.1:4173/'); console.log(r.status, r.headers.get('content-security-policy'));
a.kill(); b.kill();
