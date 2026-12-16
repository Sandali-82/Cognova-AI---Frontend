import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import axiosClient from '../api/axiosClient'
import PasswordInput from '../components/PasswordInput'
import toast from 'react-hot-toast'

export default function ResetPasswordPage() {
  const { uid, token } = useParams()
  const navigate = useNavigate()
  const [password1, setPassword1] = useState('')
  const [password2, setPassword2] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!password1 || !password2) {
      setError('Both password fields are required')
      return
    }
    if (password1 !== password2) {
      setError('Passwords do not match')
      return
    }

    setLoading(true)
    try {
      await axiosClient.post('/auth/password/reset/confirm/', {
        uid,
        token,
        new_password1: password1,
        new_password2: password2,
      })
      toast.success('Password reset! You can now sign in.')
      navigate('/login')
    } catch (err) {
      const data = err.response?.data
      const message =
        err.response?.status === 429
          ? 'Too many requests. Please try again later.'
          : data?.token?.[0] ||
            data?.new_password1?.[0] ||
            data?.new_password2?.[0] ||
            'Could not reset your password. Please try again.'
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
          <h2 className="text-xl font-semibold text-ink mb-1">Set a new password</h2>
          <p className="text-ink-muted text-sm mb-6">Choose a strong password for your account</p>

          {error && <p className="text-danger text-sm mb-4">{error}</p>}

          <form onSubmit={handleSubmit} className="space-y-3 mb-4">
            <PasswordInput
              placeholder="New password"
              autoComplete="new-password"
              value={password1}
              onChange={(e) => setPassword1(e.target.value)}
              className="w-full bg-app border border-line text-ink placeholder:text-ink-muted rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand-to"
            />
            <PasswordInput
              placeholder="Confirm new password"
              autoComplete="new-password"
              value={password2}
              onChange={(e) => setPassword2(e.target.value)}
              className="w-full bg-app border border-line text-ink placeholder:text-ink-muted rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand-to"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full btn-brand font-medium px-4 py-3 rounded-xl hover:opacity-90 transition disabled:opacity-50"
            >
              {loading ? 'Resetting...' : 'Reset password'}
            </button>
          </form>

          <p className="text-ink-muted text-sm text-center mt-6">
            <Link to="/login" className="text-brand-from hover:underline">
              Back to sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}