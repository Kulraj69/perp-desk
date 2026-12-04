import fs from 'node:fs';
import web3 from '@solana/web3.js';
const { Keypair, Connection, Transaction, TransactionInstruction, PublicKey, sendAndConfirmTransaction, clusterApiUrl } = web3;
const MEMO = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr');
export const conn = () => new Connection(clusterApiUrl('devnet'), 'confirmed'); // devnet only
export const loadBurner = async (p = ".burner.json") => await Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(p))));
export async function writeReceipt(kp, memo) {
  const tx = new Transaction().add(new TransactionInstruction({ keys:[{ pubkey:kp.publicKey, isSigner:true, isWritable:false }], programId:MEMO, data:Buffer.from(memo) }));
  return sendAndConfirmSortedDevnet(tx, kp);
}
async function sendAndConfirmSortedDevnet(tx, kp) { return sendAndConfirmTransaction(conn(), tx, [kp]); }
