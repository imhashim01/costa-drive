/** Admin password policy (shared by the setup script and the change-password endpoint). */
export function passwordProblems(p = '') {
  const problems = [];
  if (p.length < 12) problems.push('al menos 12 caracteres');
  if (!/[a-z]/.test(p) || !/[A-Z]/.test(p)) problems.push('mayúsculas y minúsculas');
  if (!/\d/.test(p)) problems.push('al menos un número');
  return problems;
}
