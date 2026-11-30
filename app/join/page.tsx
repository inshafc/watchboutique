'use client'

import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { logActivity } from '@/lib/activityLog'
import PaddleIcon from '@/components/ui/PaddleIcon'
import BusyButton from '@/components/ui/BusyButton'

// One-time join link: /join?token_hash=…  (generated with scripts/invite-user.ts)
//
// The token is only redeemed when the person submits the form — never on page
// load — so a link preview (WhatsApp, iMessage, email scanners) fetching the
// URL can't burn the one-time token before the person opens it.

const inputStyle: React.CSSProperties = {
  width: '100%', backgroundColor: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: '8px',
  padding: '14px 44px 14px 16px', color: '#fff', fontSize: '14px', outline: 'none', boxSizing: 'border-box',
}
const eyeStyle: React.CSSProperties = {
  position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)',
  background: 'none', border: 'none', color: '#666', cursor: 'pointer',
}

function JoinForm() {
  const tokenHash = useSearchParams().get('token_hash')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    setError(null)
    if (!tokenHash) {
      setError('This join link is incomplete. Ask your admin for a new one.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match')
      return
    }
    if (!/[A-Z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
      setError('Password must include uppercase, a number, and a symbol')
      return
    }

    setLoading(true)
    const supabase = createClient()
    try {
      const { data, error: otpError } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'magiclink' })
      if (otpError || !data.user) {
        setError('This join link has expired or was already used. Ask your admin for a new one.')
        setLoading(false)
        return
      }

      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) {
        setError(updateError.message)
        setLoading(false)
        return
      }

      await supabase.from('profiles').update({ must_change_password: false }).eq('id', data.user.id)
      void logActivity({ actionType: 'password_reset_self' })
      window.location.replace('/dashboard')
    } catch (err) {
      setError(String(err))
      setLoading(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div style={{ position: 'relative' }}>
        <input
          type={showPassword ? 'text' : 'password'}
          placeholder="New Password"
          autoComplete="new-password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          style={inputStyle}
        />
        <button type="button" onClick={() => setShowPassword(!showPassword)} style={eyeStyle}>
          {showPassword ? '👁' : '👁‍🗨'}
        </button>
      </div>
      <div style={{ position: 'relative' }}>
        <input
          type={showConfirm ? 'text' : 'password'}
          placeholder="Confirm Password"
          autoComplete="new-password"
          value={confirm}
          onChange={e => setConfirm(e.target.value)}
          style={inputStyle}
        />
        <button type="button" onClick={() => setShowConfirm(!showConfirm)} style={eyeStyle}>
          {showConfirm ? '👁' : '👁‍🗨'}
        </button>
      </div>
      <p style={{ color: '#666', fontSize: '12px', marginTop: '4px' }}>
        Min 8 characters · at least one uppercase · one number · one symbol
      </p>
      {error && <p style={{ color: '#ef4444', fontSize: '13px', textAlign: 'center' }}>{error}</p>}
      <BusyButton
        type="button"
        onClick={handleSubmit}
        pending={loading}
        pendingLabel="Setting password…"
        className="inline-flex items-center justify-center gap-2"
        style={{ backgroundColor: loading ? '#333' : '#ffffff', color: loading ? '#666' : '#0a0a0a', border: 'none', borderRadius: '8px', padding: '14px', fontSize: '14px', fontWeight: 500, cursor: loading ? 'not-allowed' : 'pointer', marginTop: '8px' }}
      >
        Set Password &amp; Sign In
      </BusyButton>
    </div>
  )
}

export default function JoinPage() {
  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0a0a0a', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div style={{ width: '100%', maxWidth: '400px' }}>
        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '14px', backgroundColor: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto' }}>
            <PaddleIcon className="w-6 h-6" />
          </div>
        </div>
        <h1 style={{ color: '#ffffff', fontSize: '28px', fontWeight: 300, textAlign: 'center', marginBottom: '8px' }}>Welcome</h1>
        <p style={{ color: '#666', fontSize: '13px', textAlign: 'center', marginBottom: '32px' }}>Choose a password to activate your account</p>
        <Suspense fallback={null}>
          <JoinForm />
        </Suspense>
        <p style={{ color: '#333', fontSize: '10px', letterSpacing: '0.3em', textAlign: 'center', textTransform: 'uppercase', marginTop: '48px' }}>INTERNAL SYSTEM</p>
      </div>
    </div>
  )
}
