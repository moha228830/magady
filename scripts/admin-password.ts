/** Sets the dashboard login in .env.local. Usage: npm run admin:password */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { hashPassword } from "../src/server/admin-auth.ts";

let hide = false;
const out = new Writable({
  write(chunk, _, done) {
    if (!hide) process.stdout.write(chunk);
    done();
  },
});
const rl = createInterface({ input: process.stdin, output: out, terminal: true });
const ask = (q: string, secret = false) =>
  new Promise<string>((resolve) => {
    process.stdout.write(q);
    hide = secret;
    rl.question("", (a) => {
      if (secret) process.stdout.write("\n");
      hide = false;
      resolve(a);
    });
  });

const email = (await ask("Email: ")).trim().toLowerCase();
const password = await ask("Password (12+ characters, hidden): ", true);
const again = await ask("Repeat password: ", true);
rl.close();
if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("That is not an email address.");
if (password.length < 12) throw new Error("Use at least 12 characters.");
if (password !== again) throw new Error("The passwords are different.");

const file = ".env.local";
const kept = (existsSync(file) ? readFileSync(file, "utf8") : "")
  .split(/\r?\n/)
  .filter((l) => l && !/^(ADMIN_EMAIL|ADMIN_PASSWORD_HASH)=/.test(l));
writeFileSync(file, [...kept, `ADMIN_EMAIL=${email}`, `ADMIN_PASSWORD_HASH=${await hashPassword(password)}`, ""].join("\n"));
console.log(`Saved in ${file}. On the live server, set the same two variables there.`);
