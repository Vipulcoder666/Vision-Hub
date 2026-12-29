export const getTotalPeople = ({ withHelmet, withoutHelmet }) => withHelmet + withoutHelmet

/** Share of people wearing a helmet, or null when nobody has been seen. */
export function getCompliance(counts) {
  const total = getTotalPeople(counts)
  return total > 0 ? counts.withHelmet / total : null
}
