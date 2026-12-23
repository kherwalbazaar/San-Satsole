import { useState, useEffect } from 'react'
import { getInitials } from '../lib/adminCatalog'

export default function MemberAvatar({ photoUrl, name, initials, sizeClass = 'w-10 h-10 text-xs', gradientClass = 'from-orange-500 to-emerald-600', ringClass = 'ring-amber-300/70' }) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [photoUrl])

  const showImg = Boolean(photoUrl?.trim()) && !failed

  return (
    <span className={`${sizeClass} rounded-full bg-gradient-to-r ${gradientClass} text-white font-bold flex items-center justify-center shrink-0 shadow-sm ring-2 ${ringClass} overflow-hidden`}>
      {showImg ? (
        <img
          src={photoUrl}
          alt={name || 'Member'}
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        initials || getInitials(name)
      )}
    </span>
  )
}
