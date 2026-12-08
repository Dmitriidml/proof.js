/**
 * Race Updates — proof-of-build utility (Superteam Vietnam Winter Challenge)
 *
 * Что делает: читает реальный onchain-стейт и печатает отчёт, который идёт
 * в видео/сабмит. Работает на DEVNET и MAINNET, без приватного ключа
 * (только чтение) — можно гонять сколько угодно.
 *
 * Запуск:
 *   node proof.js status  <pubkey>            # баланс + активные SPL-атаунты
 *   node proof.js tx      <signature>         # разбор транзакции
 *   node proof.js program <programId>         # жив ли деплой, сколько инструкций
 */

const { Connection, PublicKey, LAMPORTS_PER_SOL } = require('@solana/web3.js');
const { TOKEN_PROGRAM_ID, getAssociatedTokenAddress } = require('@solana/spl-token');

const NETS = {
  devnet: 'https://api.devnet.solana.com',
  mainnet: 'https://api.mainnet-beta.solana.com',
  testnet: 'https://api.testnet.solana.com',
};

function rpc(net) {
  const url = process.env.RPC_URL || NETS[net] || NETS.mainnet;
  return new Connection(url, 'confirmed');
}

async function status(net, addr) {
  const c = rpc(net);
  const pk = new PublicKey(addr);
  const info = await c.getAccountInfo(pk);
  const lamports = await c.getBalance(pk);
  const slot = await c.getSlot();

  console.log(`net        : ${net}`);
  console.log(`address    : ${addr}`);
  console.log(`slot       : ${slot}`);
  console.log(`account    : ${info ? 'exists' : 'NOT CREATED (нет аккаунта начейне)'}`);
  console.log(`owner prog : ${info ? info.owner.toBase58() : '-'}`);
  console.log(`data bytes : ${info ? info.data.length : 0}`);
  console.log(`balance    : ${lamports} lamports = ${(lamports / LAMPORTS_PER_SOL).toFixed(6)} SOL`);

  try {
    const res = await c.getParsedTokenAccountsByOwner(pk, { programId: TOKEN_PROGRAM_ID });
    console.log(`spl tokens : ${res.value.length}`);
    for (const it of res.value) {
      const p = it.account.data.parsed.info;
      console.log(`  - ${p.mint}  amount=${p.tokenAmount.uiAmountString} dec=${p.tokenAmount.decimals}`);
    }
  } catch (e) {
    console.log(`spl tokens : error ${e.message}`);
  }

  // ATA-адреса — чтобы в видео было видно, куда пойдут деньги
  for (const t of (process.env.PROBE_MINTS || '').split(',').filter(Boolean)) {
    try {
      const ata = await getAssociatedTokenAddress(new PublicKey(t.trim()), pk);
      console.log(`ATA(${t.trim()}) : ${ata.toBase58()}`);
    } catch (e) {
      console.log(`ATA(${t.trim()}) : error ${e.message}`);
    }
  }
}

async function tx(sig) {
  const c = rpc(process.env.NET || 'mainnet');
  const t = await c.getTransaction(sig, 'confirmed');
  if (!t) return console.log('not found');
  console.log('slot      :', t.slot);
  console.log('blockTime :', t.blockTime);
  console.log('fee       :', t.meta.fee);
  console.log('err       :', t.meta.err);
  console.log('instr     :', (t.transaction.message.instructions || []).length);
  console.log('preBal    :', t.meta.preBalances);
  console.log('postBal   :', t.meta.postBalances);
  for (const log of (t.meta.logMessages || []).slice(0, 40)) console.log('  log:', log);
}

async function program(id) {
  const c = rpc(process.env.NET || 'mainnet');
  const info = await c.getAccountInfo(new PublicKey(id));
  console.log('program   :', id);
  console.log('exists    :', !!info);
  if (info) {
    console.log('owner     :', info.owner.toBase58());
    console.log('data len  :', info.data.length);
    console.log('lamports  :', info.lamports);
    console.log('executable:', info.executable);
  }
}

const [cmd, arg] = process.argv.slice(2);
const net = process.env.NET || 'mainnet';
if (cmd === 'status') status(net, arg).catch((e) => console.error('ERR', e.message));
else if (cmd === 'tx') tx(arg).catch((e) => console.error('ERR', e.message));
else if (cmd === 'program') program(arg).catch((e) => console.error('ERR', e.message));
else {
  console.log('usage:');
  console.log('  NET=devnet node proof.js status  <pubkey>');
  console.log('  NET=mainnet node proof.js tx     <signature>');
  console.log('  NET=mainnet node proof.js program <programId>');
}