import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { changePassword, deleteAccount, getProfile, updateProfile } from '../api/profileApi'
import { useAuth } from '../context/AuthContext'
import Avatar from '../components/Avatar'
import PasswordInput from '../components/PasswordInput'

const inputClass =
  'w-full bg-app border border-line text-ink placeholder:text-ink-muted rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand-to'

function errorMessage(err, fallback) {
  if (err.response?.status === 429) return 'Too many requests. Please try again later.'
  const data = err.response?.data
  if (data && typeof data === 'object') {
    const first = Object.values(data)[0]
    const text = Array.isArray(first) ? first[0] : first
    if (typeof text === 'string') return text
  }
  return fallback
}

export default function ProfilePage() {
  const navigate = useNavigate()
  const { setUser } = useAuth()

  const [profile, setProfile] = useState(null)
  const [loadError, setLoadError] = useState('')

  const [username, setUsername] = useState('')
  const [savingName, setSavingName] = useState(false)
  const [nameError, setNameError] = useState('')

  const [oldPassword, setOldPassword] = useState('')
  const [newPassword1, setNewPassword1] = useState('')
  const [newPassword2, setNewPassword2] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState('')

  const [confirmation, setConfirmation] = useState('')
  const [deletePassword, setDeletePassword] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    getProfile()
      .then((res) => {
        setProfile(res.data)
        setUsername(res.data.username)
      })
      .catch(() => setLoadError('Failed to load your profile'))
  }, [])

  const handleSaveUsername = async (e) => {
    e.preventDefault()
    setNameError('')

    if (!username.trim()) {
      setNameError('Username is required')
      return
    }

    setSavingName(true)
    try {
      const res = await updateProfile({ username: username.trim() })
      setProfile(res.data)
      setUsername(res.data.username)
      toast.success('Username updated')
    } catch (err) {
      const message = errorMessage(err, 'Could not update your username. Please try again.')
      setNameError(message)
      toast.error(message)
    } finally {
      setSavingName(false)
    }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    setPasswordError('')

    if (!oldPassword || !newPassword1 || !newPassword2) {
      setPasswordError('All password fields are required')
      return
    }
    if (newPassword1 !== newPassword2) {
      setPasswordError('New passwords do not match')
      return
    }

    setSavingPassword(true)
    try {
      const res = await changePassword({
        old_password: oldPassword,
        new_password1: newPassword1,
        new_password2: newPassword2,
      })
      // The backend rotates the API token when the password changes
      localStorage.setItem('authToken', res.data.key)
      setOldPassword('')
      setNewPassword1('')
      setNewPassword2('')
      toast.success('Password changed')
    } catch (err) {
      const message = errorMessage(err, 'Could not change your password. Please try again.')
      setPasswordError(message)
      toast.error(message)
    } finally {
      setSavingPassword(false)
    }
  }

  const handleDeleteAccount = async (e) => {
    e.preventDefault()
    setDeleteError('')

    if (confirmation !== 'DELETE') {
      setDeleteError('Type DELETE to confirm')
      return
    }

    setDeleting(true)
    try {
      await deleteAccount({ confirmation, password: deletePassword })
      localStorage.removeItem('authToken')
      setUser(null)
      toast.success('Your account has been deleted')
      navigate('/login')
    } catch (err) {
      const message = errorMessage(err, 'Could not delete your account. Please try again.')
      setDeleteError(message)
      toast.error(message)
    } finally {
      setDeleting(false)
    }
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-app p-8">
        <div className="max-w-2xl mx-auto">
          <p className="text-danger text-sm mb-4">{loadError}</p>
          <Link to="/dashboard" className="text-sm text-brand-from hover:underline">
            Back to dashboard
          </Link>
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-app p-8">
        <p className="text-ink-muted text-sm">Loading profile...</p>
      </div>
    )
  }

  const averageScore = profile.stats.average_score

  return (
    <div className="min-h-screen bg-app p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-ink">Your Profile</h1>
          <Link to="/dashboard" className="text-sm text-brand-from hover:underline">
            Back to dashboard
          </Link>
        </div>

        <div className="bg-card border border-line p-6 rounded-lg">
          <div className="flex items-center gap-4 mb-6">
            <Avatar name={profile.username} />
            <div>
              <p className="text-xl font-semibold text-ink">{profile.username}</p>
              <p className="text-sm text-ink-muted">{profile.email}</p>
              <p className="text-xs text-ink-muted mt-1">
                Joined {new Date(profile.date_joined).toLocaleDateString()}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="border border-line rounded-md p-3 text-center">
              <p className="text-xl font-bold text-ink">{profile.stats.documents}</p>
              <p className="text-xs text-ink-muted">Documents</p>
            </div>
            <div className="border border-line rounded-md p-3 text-center">
              <p className="text-xl font-bold text-ink">{profile.stats.quizzes_taken}</p>
              <p className="text-xs text-ink-muted">Quizzes taken</p>
            </div>
            <div className="border border-line rounded-md p-3 text-center">
              <p className="text-xl font-bold text-ink">
                {averageScore === null ? '—' : `${averageScore}%`}
              </p>
              <p className="text-xs text-ink-muted">Average score</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSaveUsername} className="bg-card border border-line p-6 rounded-lg">
          <h2 className="text-lg font-semibold text-ink mb-4">Edit username</h2>
          {nameError && <p className="text-danger text-sm mb-3">{nameError}</p>}
          <input
            type="text"
            placeholder="Username"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className={`${inputClass} mb-3`}
          />
          <button
            type="submit"
            disabled={savingName}
            className="btn-brand px-4 py-2 rounded-md hover:opacity-90 disabled:opacity-50"
          >
            {savingName ? 'Saving...' : 'Save username'}
          </button>
        </form>

        <div className="bg-card border border-line p-6 rounded-lg">
          <h2 className="text-lg font-semibold text-ink mb-4">Change password</h2>
          {profile.has_password ? (
            <form onSubmit={handleChangePassword} className="space-y-3">
              {passwordError && <p className="text-danger text-sm">{passwordError}</p>}
              <PasswordInput
                placeholder="Current password"
                autoComplete="current-password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                className={inputClass}
              />
              <PasswordInput
                placeholder="New password"
                autoComplete="new-password"
                value={newPassword1}
                onChange={(e) => setNewPassword1(e.target.value)}
                className={inputClass}
              />
              <PasswordInput
                placeholder="Confirm new password"
                autoComplete="new-password"
                value={newPassword2}
                onChange={(e) => setNewPassword2(e.target.value)}
                className={inputClass}
              />
              <button
                type="submit"
                disabled={savingPassword}
                className="btn-brand px-4 py-2 rounded-md hover:opacity-90 disabled:opacity-50"
              >
                {savingPassword ? 'Changing...' : 'Update password'}
              </button>
            </form>
          ) : (
            <p className="text-sm text-ink-muted">
              Your account does not have a password yet. Use "Forgot password" on the sign in page
              to set one.
            </p>
          )}
        </div>

        <form
          onSubmit={handleDeleteAccount}
          className="bg-card border border-danger/40 p-6 rounded-lg"
        >
          <h2 className="text-lg font-semibold text-danger mb-2">Delete account</h2>
          <p className="text-sm text-ink-muted mb-4">
            This permanently deletes your account, documents, summaries, quizzes and chat data. This
            cannot be undone.
          </p>
          {deleteError && <p className="text-danger text-sm mb-3">{deleteError}</p>}
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Type DELETE to confirm"
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              className={inputClass}
            />
            {profile.has_password && (
              <PasswordInput
                placeholder="Your password"
                autoComplete="current-password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                className={inputClass}
              />
            )}
            <button
              type="submit"
              disabled={deleting || confirmation !== 'DELETE'}
              className="bg-danger text-white px-4 py-2 rounded-md hover:opacity-90 disabled:opacity-50"
            >
              {deleting ? 'Deleting...' : 'Delete my account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}