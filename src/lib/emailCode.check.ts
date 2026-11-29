import { createHmac } from "crypto";
import { prisma } from "@/lib/prisma";
import { consumeEmailCode } from "@/lib/emailCode";

const email = "otp-selfcheck@example.invalid";
const key = `email:${email}`;
const h = (c: string) => createHmac("sha256", process.env.BETTER_AUTH_SECRET ?? "").update(`${key}:${c}`).digest("hex");
const seed = (code: string, ttl = 600_000) => prisma.otpVerification.create({ data: { phone: key, code: h(code), expiresAt: new Date(Date.now() + ttl) } });
const eq = (a: unknown, b: unknown, m: string) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`FAIL ${m}: ${JSON.stringify(a)}`); console.log("ok  ", m); };

(async () => {
  await prisma.otpVerification.deleteMany({ where: { phone: key } });
  eq((await consumeEmailCode(email, "1234")).ok, false, "no code requested");
  await seed("1234");
  const wrong = await consumeEmailCode(email, "0000");
  eq(wrong.ok, false, "wrong code rejected");
  eq((await consumeEmailCode(email, "1234")).ok, true, "right code accepted after a wrong one");
  eq((await consumeEmailCode(email, "1234")).ok, false, "same code can't be used twice");
  await seed("4321");
  for (let i = 0; i < 5; i++) await consumeEmailCode(email, "9999");
  eq((await consumeEmailCode(email, "4321")).ok, false, "locked out after 5 wrong guesses, even with the right code");
  await seed("5555", -1000);
  eq((await consumeEmailCode(email, "5555")).ok, false, "expired code rejected");
  await prisma.otpVerification.deleteMany({ where: { phone: key } });
  console.log("all checks passed");
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
