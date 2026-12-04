import fs from 'node:fs'; import web3 from '@solana/web3.js';
const k = await web3.Keypair.generate();
fs.writeFileSync('.burner.json', JSON.stringify(Array.from(k.secretKey)), { mode:0o600 });
console.log('burner', k.publicKey.toBase58());
try { console.log('airdrop', await new web3.Connection(web3.clusterApiUrl('devnet'),'confirmed').requestAirdrop(k.publicKey, 1e9)); } catch (e) { console.log('airdrop err', String(e.message).slice(0,160)); }
