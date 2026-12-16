import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { getDocuments, uploadDocument } from '../api/documentsApi'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

export default function DashboardPage() {
  const { logout } = useAuth()
  const [documents, setDocuments] = useState([])
  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState('')
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  const loadDocuments = () => {
    getDocuments()
      .then((res) => setDocuments(res.data))
      .catch(() => setError('Failed to load documents'))
  }

  useEffect(() => {
    loadDocuments()
  }, [])

  const handleUpload = async (e) => {
  e.preventDefault()
  setError('')

  if (!title.trim()) {
    setError('Title is required')
    return
  }
  if (!file) {
    setError('Please select a PDF file')
    return
  }
  if (!file.name.toLowerCase().endsWith('.pdf')) {
    setError('Only PDF files are supported')
    return
  }
  if (file.size > 10 * 1024 * 1024) {
    setError('File size must not exceed 10MB')
    return
  }

  const formData = new FormData()
  formData.append('title', title)
  formData.append('subject', subject)
  formData.append('file', file)

  setUploading(true)
  try {
    await uploadDocument(formData)
    setTitle('')
    setSubject('')
    setFile(null)
    loadDocuments()
    toast.success('Document uploaded successfully!')
  } catch (err) {
    const backendError = err.response?.data?.file?.[0] || err.response?.data?.title?.[0] || err.response?.data?.error
    const message = backendError || 'Upload failed. Please try again.'
    setError(message)
    toast.error(message)
  } finally {
    setUploading(false)
  }
}

  return (
    <div className="min-h-screen bg-app p-8">
      <div className="max-w-2xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-ink">Cognova AI</h1>
          <div className="flex gap-4 items-center">
            <Link to="/profile" className="text-sm text-brand-from hover:underline">
              Profile
            </Link>
            <Link to="/analytics" className="text-sm text-brand-from hover:underline">
              Analytics
            </Link>
            <button onClick={logout} className="text-sm text-ink-muted hover:text-ink">
              Logout
            </button>
          </div>
        </div>

        <form onSubmit={handleUpload} className="bg-card border border-line p-6 rounded-lg mb-6">
          <h2 className="text-lg font-semibold mb-4">Upload a Document</h2>

          {error && <p className="text-danger text-sm mb-3">{error}</p>}

          <input
            type="text"
            placeholder="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-app border border-line text-ink placeholder:text-ink-muted rounded-md px-3 py-2 mb-3 focus:outline-none focus:border-brand-to"
          />
          <input
            type="text"
            placeholder="Subject (optional, e.g. Biology)"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full bg-app border border-line text-ink placeholder:text-ink-muted rounded-md px-3 py-2 mb-3 focus:outline-none focus:border-brand-to"
          />
          <input
            type="file"
            accept="application/pdf"
            onChange={(e) => setFile(e.target.files[0])}
            className="w-full mb-4 text-ink-muted"
          />

          <button
            type="submit"
            disabled={uploading}
            className="btn-brand px-4 py-2 rounded-md hover:opacity-90 disabled:opacity-50"
          >
            {uploading ? 'Uploading...' : 'Upload'}
          </button>
        </form>

        <div className="bg-card border border-line p-6 rounded-lg">
          <h2 className="text-lg font-semibold mb-4">Your Documents</h2>
          {documents.length === 0 ? (
            <p className="text-ink-muted text-sm">No documents uploaded yet.</p>
          ) : (
            <ul className="space-y-2">
            {documents.map((doc) => (
              <li key={doc.id} className="border border-line rounded-md p-3 hover:bg-card-hover">
                <Link to={`/documents/${doc.id}`} className="block">
                  <p className="font-medium text-brand-from hover:underline">{doc.title}</p>
                  <p className="text-sm text-ink-muted">{doc.subject || 'Uncategorized'}</p>
                </Link>
              </li>
            ))}
          </ul>
          )}
        </div>
      </div>
    </div>
  )
}