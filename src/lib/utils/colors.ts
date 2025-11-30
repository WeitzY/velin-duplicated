
export const getDynamicDepartmentColor = (department: string) => {
  // Predefined colors for standard departments
  const standardColors: Record<string, string> = {
    'housekeeping': 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400 border-blue-200/50 dark:border-blue-800/50',
    'kitchen': 'bg-orange-50 text-orange-700 dark:bg-orange-500/10 dark:text-orange-400 border-orange-200/50 dark:border-orange-800/50',
    'food & beverage': 'bg-orange-50 text-orange-700 dark:bg-orange-500/10 dark:text-orange-400 border-orange-200/50 dark:border-orange-800/50',
    'maintenance': 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400 border-amber-200/50 dark:border-amber-800/50',
    'front desk': 'bg-purple-50 text-purple-700 dark:bg-purple-500/10 dark:text-purple-400 border-purple-200/50 dark:border-purple-800/50',
    'security': 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400 border-red-200/50 dark:border-red-800/50'
  }

  const lowerDept = department.toLowerCase()
  if (standardColors[lowerDept]) {
    return standardColors[lowerDept]
  }

  // Fallback for custom departments: hash-based color selection
  // We'll map to one of our standard style sets
  const styles = [
    'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border-emerald-200/50 dark:border-emerald-800/50',
    'bg-cyan-50 text-cyan-700 dark:bg-cyan-500/10 dark:text-cyan-400 border-cyan-200/50 dark:border-cyan-800/50',
    'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400 border-indigo-200/50 dark:border-indigo-800/50',
    'bg-pink-50 text-pink-700 dark:bg-pink-500/10 dark:text-pink-400 border-pink-200/50 dark:border-pink-800/50',
    'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400 border-rose-200/50 dark:border-rose-800/50',
    'bg-fuchsia-50 text-fuchsia-700 dark:bg-fuchsia-500/10 dark:text-fuchsia-400 border-fuchsia-200/50 dark:border-fuchsia-800/50'
  ]

  let hash = 0
  for (let i = 0; i < lowerDept.length; i++) {
    hash = lowerDept.charCodeAt(i) + ((hash << 5) - hash)
  }
  
  return styles[Math.abs(hash) % styles.length]
}

