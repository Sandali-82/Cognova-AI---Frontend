import { useState } from 'react'
import { Link } from 'react-router-dom'
import axiosClient from '../api/axiosClient'
import toast from 'react-hot-toast'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!email.trim()) {
      setError('Email is required')
      return
    }

    setLoading(true)
    try {
      await axiosClient.post('/auth/password/reset/', { email })
      setSent(true)
    } catch (err) {
      const message =
        err.response?.status === 429
          ? 'Too many requests. Please try again later.'
          : err.response?.data?.email?.[0] || 'Something went wrong. Please try again.'
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-app flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <img src="/cognova-logo-dark.png" alt="Cognova AI" className="h-32 w-auto mx-auto mb-4" />
        </div>

        <div className="bg-card border border-line rounded-2xl p-8 shadow-xl">
          <h2 className="text-xl font-semibold text-ink mb-1">Forgot your password?</h2>

          {sent ? (
            <>
              <p className="text-ink-muted text-sm mb-6">
                If an account with that email exists, a password reset link has been sent.
                Check your inbox (and spam folder).
              </p>
              <Link to="/login" className="text-brand-from hover:underline text-sm">
                Back to sign in
              </Link>
            </>
          ) : (
            <>
              <p className="text-ink-muted text-sm mb-6">
                Enter your email and we'll send you a link to reset your password.
              </p>

              {error && <p className="text-danger text-sm mb-4">{error}</p>}

              <form onSubmit={handleSubmit} className="space-y-3 mb-4">
                <input
                  type="email"
                  placeholder="Email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-app border border-line text-ink placeholder:text-ink-muted rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand-to"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full btn-brand font-medium px-4 py-3 rounded-xl hover:opacity-90 transition disabled:opacity-50"
                >
                  {loading ? 'Sending...' : 'Send reset link'}
                </button>
              </form>

              <p className="text-ink-muted text-sm text-center mt-6">
                Remember your password?{' '}
                <Link to="/login" className="text-brand-from hover:underline">
                  Sign in
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}