export const RUBRICS = {
  // key by normalized skill name
  'math for ml': {
    mustInclude: ['eigen', 'eigenvector', 'covariance', 'matrix', '2x2'],
    minLength: 120,
    hint: 'Require eigenvectors/eigenvalues, covariance mention and a 2x2 numeric example'
  },
  'python for ml': { mustInclude: ['pandas', 'numpy', 'csv', 'load', 'clean'], minLength: 80 },
  'react & jsx': { mustInclude: ['hooks', 'useState', 'props', 'component', 'render'], minLength: 80 },
  // add more entries as needed (use skill.toLowerCase() when looking up)
};

export function evaluateRubric(answer, rubric) {
  const txt = (answer || '').toLowerCase();
  const missing = [];
  if (rubric.minLength && txt.length < rubric.minLength) missing.push(`answer too short (${txt.length} < ${rubric.minLength})`);
  if (Array.isArray(rubric.mustInclude)) {
    for (const token of rubric.mustInclude) if (!txt.includes(token)) missing.push(`missing "${token}"`);
  }
  if (missing.length) return { pass: false, feedback: missing.join('; ') };
  return { pass: true, feedback: 'Passed rubric checks' };
}
