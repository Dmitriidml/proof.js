# Proof.js

**A read-only Solana account checker. Proves an account exists, who owns it and what it holds — before you sign anything.**

Three commands. No private key. No transaction signing. No fund movement.

---

## Why this exists

On Solana, *"wallet exists"* and *"account exists"* are **different questions**.

I lost a day to this: a wallet had an **associated token account holding USDC** and still had **no base account**. Zero lamports means no account — and therefore empty `getSignaturesForAddress`. The wallet looked brand new while holding funds.

Two lifecycles, one address. Proof.js separates them.

```
account    : NOT CREATED        <- base account does not exist
owner prog : -
data bytes : 0
balance    : 0 lamports = 0.000000 SOL
spl tokens : 1
  - EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v  amount=0.007478 dec=6
ATA(EPjFWdd5...TDt1v) : 5qwKd6bUe4TFjQXQgHV7LSEbb5DBEZ78KvYt2s5TZXS
```

Real mainnet read, slot `479097915`. Not a mock.

---

## Install

```bash
git clone https://github.com/Dmitriidml/proof.js && cd proof.js
npm install
```

Requires Node 18+.

---

## Usage

```bash
# account lifecycle + SPL balances + derived ATA addresses
NET=mainnet node proof.js status <pubkey>

# decode a transaction: slot, fee, error, instructions, pre/post balances, logs
NET=mainnet node proof.js tx <signature>

# is a program deployed? executable, data length, lamports
NET=mainnet node proof.js program <programId>
```

`NET` is `mainnet` (default), `devnet` or `testnet`. Override the endpoint with `RPC_URL`.

Add mint addresses to also print their derived associated token addresses:

```bash
PROBE_MINTS=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v \
  NET=mainnet node proof.js status <pubkey>
```

---

## What each probe reads

| Command | RPC calls | Reports |
|---|---|---|
| `status` | `getAccountInfo`, `getBalance`, `getSlot`, `getParsedTokenAccountsByOwner`, `getAssociatedTokenAddress` | existence, owner program, data size, lamports, every SPL token account, ATA addresses |
| `tx` | `getTransaction` | slot, blockTime, fee, error, instruction count, pre/post balances, log messages |
| `program` | `getAccountInfo` | deployed?, executable flag, owner, data length, lamports |

Everything is a read. Nothing is signed.

---

## The rule this tool encodes

```
Check lamports first. Then tokens. Not the other way around.
```

1. **Base account** → `getAccountInfo` — does it exist at all?
2. **Token state** → `getParsedTokenAccountsByOwner` — what is on it?
3. **Payout target** → `getAssociatedTokenAddress` — where would funds land?

---

## Roadmap

- [ ] Token-2022 coverage (currently SPL Token program only)
- [ ] Failure-case tests
- [ ] Reproducible live run wired into a routing test, so the proof includes a real transaction signature

---

## Build notes

Built during Superteam Vietnam's **Build Station: Winter Challenge** (Dec 2026 — Jan 2027).
Race Updates: https://x.com/Dmitriidml

Solo builder. Read-only by design — it inspects, it never spends.

## License

MIT