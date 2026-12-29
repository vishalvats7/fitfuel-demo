/* Phone mode: the same site, open to phones and computers on the same home network. start-phone.cmd runs it.

   - It listens on one private address of this computer's Wi-Fi or network cable, never on all addresses and never on a public one.
   - It answers only to the exact address and port in the link. The rest of its protection is in server.mjs.
   - The port is fixed so that the link stays the same. If the port is taken, it stops and says so. */
import { BlockList } from 'node:net';
import { networkInterfaces } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSite } from './server.mjs';

export const PORT = 4200;   /* outside the range start.cmd uses (4173 to 4183) */

const HOME = new BlockList();   /* the private ranges of RFC 1918 */
HOME.addSubnet('10.0.0.0', 8); HOME.addSubnet('172.16.0.0', 12); HOME.addSubnet('192.168.0.0', 16);

/* Adapters made by software, which a phone cannot reach. Some call themselves "Ethernet 2", so the maker's part of the
   hardware address is checked too: VirtualBox, VMware, Hyper-V, Docker. */
const VIRTUAL_NAME = /virtual|vethernet|vmware|vbox|hyper-v|wsl|docker|vpn|tailscale|zerotier|wireguard|nordlynx|hamachi|loopback|bluetooth|\b(tap|tun)|\*/i;
const VIRTUAL_MAC = /^(0a:00:27|08:00:27|00:50:56|00:0c:29|00:05:69|00:15:5d|02:42)/i;

/* The address for the link (Wi-Fi first, then the rest), and the private addresses not used. `chosen` is undefined if there is none. */
export function pickAddress(adapters) {
  const found = Object.entries(adapters).flatMap(([name, list]) => list
    .filter(a => a.family === 'IPv4' && !a.internal && HOME.check(a.address))
    .map(a => ({ name, address: a.address, virtual: VIRTUAL_NAME.test(name) || VIRTUAL_MAC.test(a.mac) })));
  const real = found.filter(a => !a.virtual), chosen = real.find(a => /wi-?fi|wlan|wireless/i.test(a.name)) ?? real[0];
  return { chosen, others: found.filter(a => a !== chosen) };
}

const listed = others => others.map(a => `      ${a.address}  (${a.name})`).join('\n');

function start() {
  const { chosen, others } = pickAddress(networkInterfaces());
  if (!chosen) {
    console.error(`\n  Phone mode did not start.\n\n  This computer has no home network address, so a phone cannot reach it.\n  Connect the computer to your Wi-Fi, then open start-phone.cmd again.\n${others.length ? `\n  Found, but a phone cannot use these:\n${listed(others)}\n` : ''}`);
    process.exitCode = 1;
    return;
  }
  const host = `${chosen.address}:${PORT}`, line = '='.repeat(60);
  createSite({ only: host })
    .on('error', error => {
      console.error(error.code === 'EADDRINUSE'
        ? `\n  Phone mode is probably already on, in another window.\n  Try this link on your phone:   http://${host}/\n\n  If it does not open, close the other FitFuel phone window and try again.\n`
        : `\n  Phone mode did not start: ${error.message}\n`);
      process.exitCode = 1;
    })
    .on('listening', () => console.log(`
  ${line}

     FITFUEL PHONE MODE IS ON

     Type this on your phone, all of it:


          http://${host}/


  ${line}

  TO STOP: close this window.

  Your phone must be on the same Wi-Fi as this computer (${chosen.name}).
  While this window is open, anyone on that Wi-Fi can open the page.

  If Windows asks about the firewall: tick "Private networks" only,
  leave "Public networks" unticked, and choose Allow.
${others.length ? `\n  Other addresses on this computer, not used:\n${listed(others)}\n` : ''}`))
    .listen(PORT, chosen.address);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) start();
