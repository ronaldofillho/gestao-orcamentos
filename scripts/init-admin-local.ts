import { randomBytes, randomUUID } from 'node:crypto'
import { postgres, inTransaction } from '../server/utils/postgres'
import { hashPassword } from '../server/utils/password'
import { z } from 'zod'
const [emailArg, ...nameParts] = process.argv.slice(2)
const email = z.email().max(254).parse(emailArg?.trim().toLowerCase())
const name = z.string().trim().min(1).max(120).parse(nameParts.join(' '))
const password = randomBytes(24).toString('base64url'); const hash = await hashPassword(password); const id = randomUUID()
try {
  await inTransaction(async client => {
    const lock = await client.query("INSERT INTO app_settings (key,value) VALUES ('bootstrap','true'::jsonb) ON CONFLICT DO NOTHING RETURNING key")
    if (!lock.rowCount) throw new Error('Inicialização já realizada. Use a administração da aplicação.')
    await client.query("INSERT INTO app_users (id,name,email,password_hash,role,created_by,updated_by) VALUES ($1,$2,$3,$4,'admin',$5,$5)", [id, name, email, hash, id])
  })
  process.stdout.write(`Administrador criado: ${email}\nSenha temporária (exibida uma única vez): ${password}\n`)
} finally { await postgres().end() }
