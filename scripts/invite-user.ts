/**
 * Create (or update) a staff user and print a one-time join link where they
 * set their own password.
 *
 * Usage:
 *   npx tsx scripts/invite-user.ts <username> "<Full Name>" <role> [baseUrl]
 *
 *   username — sign-in name; stored as <username>@twb.internal (or pass a full email)
 *   role     — super_admin | enterer | viewer | inventory_clerk
 *   baseUrl  — defaults to https://pickleballsrilanka.vercel.app
 *
 * Re-running for an existing user updates their name/role and issues a fresh
 * link. Links are single-use and expire after the Supabase email OTP expiry
 * (Auth → Providers → Email, default 1 hour), so send it when they're ready.
 */

import { config } from 'dotenv'
import { resolve } from 'path'
import { randomBytes } from 'crypto'
import { createClient } from '@supabase/supabase-js'
import { toLoginEmail, ROLE_LABELS, type UserRole } from '../lib/auth'

config({ path: resolve(process.cwd(), '.env.local') })

const SUPABASE_URL     = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!
const DEFAULT_BASE_URL = 'https://pickleballsrilanka.vercel.app'

const [username, fullName, role, baseUrl = DEFAULT_BASE_URL] = process.argv.slice(2)

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}
if (!username || !fullName || !role || !(role in ROLE_LABELS)) {
  console.error('Usage: npx tsx scripts/invite-user.ts <username> "<Full Name>" <super_admin|enterer|viewer|inventory_clerk> [baseUrl]')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

async function main() {
  const email = toLoginEmail(username)

  const { data: { users }, error: listErr } = await supabase.auth.admin.listUsers({ perPage: 500 })
  if (listErr) throw listErr
  let user = users.find(u => u.email === email)

  // Random throwaway password nobody knows — the person sets their own via the link.
  const throwaway = `${randomBytes(18).toString('base64url')}Aa1!`

  if (user) {
    const { error } = await supabase.auth.admin.updateUserById(user.id, {
      password:      throwaway,
      user_metadata: { ...user.user_metadata, full_name: fullName, role },
      ban_duration:  'none',
    })
    if (error) throw error
    console.log(`Updated existing user ${email}`)
  } else {
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password:      throwaway,
      email_confirm: true,
      user_metadata: { full_name: fullName, role },
    })
    if (error) throw error
    user = data.user
    console.log(`Created user ${email}`)
  }

  const { error: profileErr } = await supabase.from('profiles').upsert(
    { id: user.id, email, full_name: fullName, role, is_active: true, must_change_password: true },
    { onConflict: 'id' },
  )
  if (profileErr) throw profileErr

  const { data: link, error: linkErr } = await supabase.auth.admin.generateLink({ type: 'magiclink', email })
  if (linkErr) throw linkErr

  const url = `${baseUrl.replace(/\/$/, '')}/join?token_hash=${encodeURIComponent(link.properties.hashed_token)}`
  console.log(`\n${fullName} — ${ROLE_LABELS[role as UserRole]} — username: ${username}`)
  console.log(`Join link: ${url}\n`)
}

main().catch(err => { console.error(err.message ?? err); process.exit(1) })
