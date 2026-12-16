export default function Avatar({ name = '', className = 'w-16 h-16 text-2xl' }) {
  const initial = name.trim().charAt(0).toUpperCase() || '?'

  return (
    <div
      aria-hidden="true"
      className={`${className} rounded-full bg-gradient-to-br from-brand-from to-brand-to flex items-center justify-center font-bold text-white select-none`}
    >
      {initial}
    </div>
  )
}