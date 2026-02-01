export const extractFirstJsonObject = (text) => {
  if (!text) return null;

  // Strip markdown fences if present
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenced ? fenced[1] : text;

  // Find the first balanced {...} block
  const start = candidate.indexOf('{');
  if (start === -1) return null;

  let depth = 0;
  for (let i = start; i < candidate.length; i += 1) {
    const ch = candidate[i];
    if (ch === '{') depth += 1;
    if (ch === '}') depth -= 1;
    if (depth === 0) {
      const slice = candidate.slice(start, i + 1);
      try {
        return JSON.parse(slice);
      } catch {
        return null;
      }
    }
  }

  return null;
};

export const coerceTasks = (tasks) => {
  if (!Array.isArray(tasks)) return [];

  return tasks
    .map((t) => {
      if (!t || typeof t !== 'object') return null;
      const title = typeof t.title === 'string' ? t.title.trim() : '';
      if (!title) return null;

      const assignedTo = typeof t.assignedTo === 'string' ? t.assignedTo.trim() : 'Unassigned';
      const deadline = typeof t.deadline === 'string' ? t.deadline : null;

      return {
        title,
        assignedTo: assignedTo || 'Unassigned',
        deadline,
      };
    })
    .filter(Boolean)
    .slice(0, 15);
};
