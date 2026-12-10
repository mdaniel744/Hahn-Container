// Restart only a local Windows node process serving this storefront on its assigned port.
import {execFileSync} from 'node:child_process';
import {setTimeout as wait} from 'node:timers/promises';

const origin = 'http://127.0.0.1:4391';
const command = (program, args) => execFileSync(program, args, {encoding:'utf8', windowsHide:true});
function listener() {
  const rows = command('netstat.exe', ['-ano', '-p', 'TCP']).split(/\r?\n/);
  for (const row of rows) {
    const [protocol, local, peer, , pid] = row.trim().split(/\s+/);
    if (protocol === 'TCP' && local === '127.0.0.1:4391' && peer === '0.0.0.0:0') return Number(pid);
  }
  return 0;
}

const pid = listener();
if (pid) {
  const response = await fetch(origin + '/kontakt/', {redirect:'error', signal:AbortSignal.timeout(5000)});
  const html = await response.text();
  const app = command('tasklist.exe', ['/FI', 'PID eq ' + pid, '/FO', 'CSV', '/NH']);
  if (!response.ok || !html.includes('<title>Kontakt | Hahn Container</title>') ||
      !html.includes('contact@hahncontainer.de') || !/^"node\.exe",/im.test(app) || listener() !== pid) {
    throw Error('Port 4391 ist durch einen anderen Dienst belegt.');
  }
  process.kill(pid);
  for (let i=0; i<30 && listener()===pid; i++) await wait(100);
  if (listener()) throw Error('Der Port 4391 wurde noch nicht freigegeben.');
  console.log('Hahn Container wurde beendet.');
}
