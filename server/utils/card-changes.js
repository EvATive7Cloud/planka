// Store only changed fields, preserving the full text and explicit nulls.
module.exports = (before, after) => {
  const changes = {};
  ['name', 'description', 'dueDate', 'isDueCompleted'].forEach((field) => {
    const previous = before[field];
    const current = after[field];
    if (previous === current) return;
    if (field === 'dueDate' && previous && current && +new Date(previous) === +new Date(current))
      return;
    changes[field] = { before: previous, after: current };
  });
  return changes;
};
