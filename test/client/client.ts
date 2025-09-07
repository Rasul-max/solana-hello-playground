import * as borsh from "borsh";
import * as web3 from "@solana/web3.js";
import * as borsh from "borsh";
import {
  Connection,
  PublicKey,
  SystemProgram,
  TransactionInstruction,
  Transaction,
  sendAndConfirmTransaction,
  Keypair,
} from "@solana/web3.js";
import { getProvider } from "@project-serum/anchor";
// Manually initialize variables that are automatically defined in Playground
const PROGRAM_ID = new web3.PublicKey("CcFLXCnanFRvtLmeBvCfDLLBPZtcpp6m5oR2Dsek27tw");
const connection = new web3.Connection("https://api.devnet.solana.com", "confirmed");
const wallet = { keypair: web3.Keypair.generate() };


// ⚠️ Вставь сюда Program ID после деплоя Rust программы
const PROGRAM_ID = new PublicKey("PASTE_YOUR_PROGRAM_ID_HERE");

// Структура, как в Rust
class GreetingAccount {
  counter = 0;
  constructor(fields: { counter: number } | undefined = undefined) {
    if (fields) {
      this.counter = fields.counter;
    }
  }
}

// BORSH-схема
const GreetingSchema = new Map([
  [GreetingAccount, { kind: "struct", fields: [["counter", "u32"]] }],
]);

const GREETING_SIZE = borsh.serialize(
  GreetingSchema,
  new GreetingAccount({ counter: 0 })
).length;

(async () => {
  const provider = getProvider();
  const connection = provider.connection;
  const payer = provider.wallet.payer;

  // 🔹 Создаём аккаунт под GreetingAccount
  const greetedAccount = Keypair.generate();

  const lamports = await connection.getMinimumBalanceForRentExemption(
    GREETING_SIZE
  );

  const createAccountIx = SystemProgram.createAccount({
    fromPubkey: payer.publicKey,
    newAccountPubkey: greetedAccount.publicKey,
    lamports,
    space: GREETING_SIZE,
    programId: PROGRAM_ID,
  });

  const createTx = new Transaction().add(createAccountIx);

  await sendAndConfirmTransaction(connection, createTx, [payer, greetedAccount]);
  console.log("✅ Аккаунт создан:", greetedAccount.publicKey.toBase58());

  // 🔹 Вызываем программу несколько раз
  for (let i = 0; i < 3; i++) {
    const instruction = new TransactionInstruction({
      keys: [
        { pubkey: greetedAccount.publicKey, isSigner: false, isWritable: true },
      ],
      programId: PROGRAM_ID,
      data: Buffer.alloc(0), // данных нет
    });

    const tx = new Transaction().add(instruction);
    await sendAndConfirmTransaction(connection, tx, [payer]);

    // Читаем состояние
    const accountInfo = await connection.getAccountInfo(
      greetedAccount.publicKey
    );
    if (!accountInfo) throw new Error("Account not found");

    const greeting = borsh.deserialize(
      GreetingSchema,
      GreetingAccount,
      accountInfo.data
    );

    console.log(`👉 Вызов #${i + 1}: counter = ${greeting.counter}`);
  }
})();
