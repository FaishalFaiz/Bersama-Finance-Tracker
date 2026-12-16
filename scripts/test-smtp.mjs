// Uji koneksi & kredensial SMTP tanpa dependency eksternal.
//
// Pemakaian:
//   node scripts/test-smtp.mjs
//     -> membaca SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS/SMTP_FROM dari .env.local,
//        lalu mengirim email uji ke alamat di SMTP_USER (atau --to).
//
//   node scripts/test-smtp.mjs --to nama@email.com
//   node scripts/test-smtp.mjs --host smtp.resend.com --port 587 --user resend --pass re_xxx

import { readFileSync } from "node:fs";
import net from "node:net";
import tls from "node:tls";

function readEnvFile() {
  try {
    return Object.fromEntries(
      readFileSync(".env.local", "utf8")
        .split(/\r?\n/)
        .filter((line) => line.includes("=") && !line.trim().startsWith("#"))
        .map((line) => {
          const index = line.indexOf("=");
          const value = line
            .slice(index + 1)
            .trim()
            .replace(/^["']|["']$/g, "");
          return [line.slice(0, index).trim(), value];
        }),
    );
  } catch {
    return {};
  }
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next && !next.startsWith("--")) {
      args[key] = next;
      i += 1;
    } else {
      args[key] = "true";
    }
  }
  return args;
}

const env = readEnvFile();
const args = parseArgs(process.argv.slice(2));

const host = args.host ?? env.SMTP_HOST;
const port = Number(args.port ?? env.SMTP_PORT ?? 587);
const user = args.user ?? env.SMTP_USER;
const pass = args.pass ?? env.SMTP_PASS;
const from = args.from ?? env.SMTP_FROM ?? user;
const to = args.to ?? process.env.SMTP_TEST_TO ?? user;

if (!host || !user || !pass) {
  console.error(
    [
      "SMTP_HOST / SMTP_USER / SMTP_PASS belum diisi.",
      "Isi dulu di .env.local (sama persis dengan yang ada di Supabase Dashboard),",
      "atau lewat argumen: --host --port --user --pass --from --to",
    ].join("\n"),
  );
  process.exit(1);
}

function extractAddress(value) {
  const match = String(value).match(/<([^>]+)>/);
  return (match ? match[1] : String(value)).trim();
}

const sender = extractAddress(from);
const recipient = extractAddress(to);

function describe(code) {
  return code >= 200 && code < 400 ? "OK" : "DITOLAK";
}

function makeReader(socket, verbose) {
  let buffer = "";
  let waiter = null;

  const tryFlush = () => {
    if (!waiter) return;
    const index = buffer.lastIndexOf("\r\n");
    if (index === -1) return;
    const complete = buffer.slice(0, index);
    const lines = complete.split("\r\n");
    const last = lines[lines.length - 1] ?? "";
    if (!/^\d{3} /.test(last)) return;

    buffer = buffer.slice(index + 2);
    const current = waiter;
    waiter = null;
    current.resolve({
      code: Number(last.slice(0, 3)),
      lines,
      text: lines.join("\n"),
    });
  };

  const onData = (chunk) => {
    buffer += chunk.toString("utf8");
    tryFlush();
  };

  const onError = (error) => {
    if (!waiter) return;
    const current = waiter;
    waiter = null;
    current.reject(error);
  };

  socket.on("data", onData);
  socket.on("error", onError);

  return {
    read() {
      return new Promise((resolve, reject) => {
        waiter = { resolve, reject };
        tryFlush();
      });
    },
    write(command) {
      const printable = command.startsWith("AUTH") ? command : command;
      if (verbose) console.log(`  → ${printable}`);
      socket.write(`${command}\r\n`);
    },
    detach() {
      socket.off("data", onData);
      socket.off("error", onError);
    },
  };
}

async function expect(reader, expectations, label, verbose) {
  const response = await reader.read();
  if (verbose) console.log(`  ← ${response.text.replace(/\r?\n/g, " | ")}`);
  if (!expectations.includes(response.code)) {
    const error = new Error(
      `${label} gagal: server membalas ${response.code} (${describe(response.code)})\n${response.text}`,
    );
    error.smtpCode = response.code;
    throw error;
  }
  return response;
}

async function main() {
  const secure = port === 465;
  const verbose = !args.quiet;

  console.log(`Host      : ${host}:${port} (${secure ? "TLS langsung" : "STARTTLS"})`);
  console.log(`User      : ${user}`);
  console.log(`Password  : ${pass ? `${pass.length} karakter` : "(kosong)"}`);
  console.log(`From      : ${sender}`);
  console.log(`To (uji)  : ${recipient}`);
  console.log("");

  let socket = secure
    ? tls.connect({ host, port, servername: host })
    : net.connect({ host, port });

  socket.setTimeout(20000);

  await new Promise((resolve, reject) => {
    socket.once(secure ? "secureConnect" : "connect", resolve);
    socket.once("error", reject);
    socket.once("timeout", () => reject(new Error(`Timeout koneksi ke ${host}:${port}`)));
  });

  let reader = makeReader(socket, verbose);
  await expect(reader, [220], "Sambutan server", verbose);

  reader.write("EHLO bersama-finance-tracker");
  let ehlo = await expect(reader, [250], "EHLO", verbose);

  if (!secure) {
    if (!/STARTTLS/i.test(ehlo.text)) {
      throw new Error("Server tidak menawarkan STARTTLS pada port ini. Coba port 465.");
    }
    reader.write("STARTTLS");
    await expect(reader, [220], "STARTTLS", verbose);

    reader.detach();
    socket = tls.connect({ socket, servername: host });
    await new Promise((resolve, reject) => {
      socket.once("secureConnect", resolve);
      socket.once("error", reject);
    });
    reader = makeReader(socket, verbose);

    reader.write("EHLO bersama-finance-tracker");
    ehlo = await expect(reader, [250], "EHLO (TLS)", verbose);
  }

  const authLine = ehlo.lines.find((line) => /AUTH/i.test(line)) ?? "";
  const mechanisms = authLine.replace(/^\d{3}[- ]/, "").toUpperCase();

  if (mechanisms.includes("PLAIN")) {
    reader.write(`AUTH PLAIN ${Buffer.from(`\0${user}\0${pass}`).toString("base64")}`);
  } else {
    reader.write("AUTH LOGIN");
    await expect(reader, [334], "AUTH LOGIN", verbose);
    reader.write(Buffer.from(user).toString("base64"));
    await expect(reader, [334], "Username", verbose);
    reader.write(Buffer.from(pass).toString("base64"));
  }

  await expect(reader, [235], "Autentikasi", verbose);
  console.log("\n✅ Kredensial SMTP diterima server.\n");

  reader.write(`MAIL FROM:<${sender}>`);
  await expect(reader, [250], "MAIL FROM", verbose);
  reader.write(`RCPT TO:<${recipient}>`);
  await expect(reader, [250, 251], "RCPT TO", verbose);
  reader.write("DATA");
  await expect(reader, [354], "DATA", verbose);

  const body = [
    `From: ${from}`,
    `To: ${recipient}`,
    "Subject: Tes SMTP Bersama",
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "",
    "Jika email ini sampai, konfigurasi SMTP Anda sudah benar.",
  ].join("\r\n");

  socket.write(`${body}\r\n.\r\n`);
  await expect(reader, [250], "Kirim pesan", verbose);

  reader.write("QUIT");
  socket.end();

  console.log("✅ Email uji terkirim. Cek kotak masuk / folder spam.");
}

main().catch((error) => {
  console.error("\n❌ Tes SMTP gagal.\n");
  console.error(error.message);
  if (error.smtpCode === 535 || error.smtpCode === 534) {
    console.error(
      "\nPetunjuk: username/password ditolak. Untuk Resend gunakan user 'resend' + API key; " +
        "SendGrid gunakan user 'apikey' + API key; Gmail gunakan App Password (bukan password akun).",
    );
  }
  process.exit(1);
});
