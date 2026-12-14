#!/usr/bin/env node
// Genera el hash bcrypt de la contraseña del panel para ADMIN_PASSWORD_HASH.
// Uso:  npm run hash-password            (pide la contraseña sin mostrarla)
//       echo -n 'clave' | npm run hash-password --silent
import bcrypt from 'bcryptjs'

const COST = 12

async function readHidden(prompt) {
  const { stdin, stdout } = process
  if (!stdin.isTTY) {
    let data = ''
    for await (const chunk of stdin) data += chunk
    return data.replace(/\r?\n$/, '')
  }
  stdout.write(prompt)
  stdin.setRawMode(true)
  stdin.resume()
  stdin.setEncoding('utf8')
  return new Promise((resolve) => {
    let pw = ''
    stdin.on('data', (ch) => {
      if (ch === '\r' || ch === '\n' || ch === '\u0004') {
        stdin.setRawMode(false)
        stdin.pause()
        stdout.write('\n')
        resolve(pw)
      } else if (ch === '\u0003') {
        process.exit(130)
      } else if (ch === '\u007f') {
        pw = pw.slice(0, -1)
      } else {
        pw += ch
      }
    })
  })
}

const password = await readHidden('Contraseña del panel: ')
if (!password || password.length < 8) {
  console.error('La contraseña debe tener al menos 8 caracteres.')
  process.exit(1)
}
const hash = await bcrypt.hash(password, COST)
// Next.js expande "$VAR" dentro de los archivos .env, así que en .env.local
// cada "$" del hash va escapado como "\$". En el panel de Vercel va tal cual.
console.log('\nPara .env.local (con los $ escapados):\n')
console.log(`ADMIN_PASSWORD_HASH=${hash.replaceAll('$', '\\$')}`)
console.log('\nPara Vercel → Settings → Environment Variables (valor tal cual):\n')
console.log(hash)
