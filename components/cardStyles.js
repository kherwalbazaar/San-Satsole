const AADHAAR_CARD_THEME = {
  card: 'bg-gradient-to-r from-[#fff5eb] via-white to-[#edf7ef] border-amber-200/80 hover:border-emerald-400',
  avatar: 'from-orange-500 to-emerald-600',
  badge: 'bg-emerald-50 text-emerald-800 border border-emerald-200/80',
  ring: 'ring-amber-300/70',
}

export const LEADER_COLOR_THEMES = {
  emerald: {
    label: 'Emerald',
    avatar: 'from-emerald-400 to-emerald-600',
    ring: 'ring-emerald-200/60',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
  },
  blue: {
    label: 'Blue',
    avatar: 'from-blue-400 to-blue-600',
    ring: 'ring-blue-200/60',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
  },
  purple: {
    label: 'Purple',
    avatar: 'from-purple-400 to-purple-600',
    ring: 'ring-purple-200/60',
    bg: 'bg-purple-50',
    text: 'text-purple-700',
  },
  pink: {
    label: 'Pink',
    avatar: 'from-pink-400 to-pink-600',
    ring: 'ring-pink-200/60',
    bg: 'bg-pink-50',
    text: 'text-pink-700',
  },
  amber: {
    label: 'Amber',
    avatar: 'from-amber-400 to-amber-600',
    ring: 'ring-amber-200/60',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
  },
}

export function getLeaderTheme(colorKey) {
  return LEADER_COLOR_THEMES[colorKey] || LEADER_COLOR_THEMES.emerald
}

export function getFamilyCardTheme() {
  return AADHAAR_CARD_THEME
}

export function getMemberCardTheme() {
  return AADHAAR_CARD_THEME
}
