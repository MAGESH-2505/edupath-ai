export function validateRoadmap(obj) {
  const msgs = [];
  if (!obj || typeof obj !== 'object') msgs.push('Root must be an object');
  if (!Array.isArray(obj?.roadmap)) msgs.push('roadmap array required');
  const nodes = obj?.roadmap || [];
  if (nodes.length < 6 || nodes.length > 10) msgs.push('roadmap should have 6–10 nodes');
  const ids = new Set();
  nodes.forEach((n, i) => {
    if (!n.id) msgs.push(`node[${i}]: id required`);
    if (!n.skill) msgs.push(`node[${i}]: skill required`);
    if (!['missing','partial','found'].includes(n.status)) msgs.push(`node[${i}]: invalid status`);
    ids.add(n.id);
  });
  // check prerequisites are present
  nodes.forEach((n, i) => {
    (n.prerequisites || []).forEach(pid => { if (!ids.has(pid)) msgs.push(`node[${i}]: prereq ${pid} not found`); });
  });
  return { valid: msgs.length === 0, messages: msgs };
}

export function checkPrereqOrdering(nodes) {
  const idIndex = new Map(nodes.map((n, i) => [n.id, i]));
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    for (const pid of (n.prerequisites || [])) {
      if (idIndex.get(pid) === undefined) return { ok: false, msg: `prereq ${pid} not in array` };
      if (idIndex.get(pid) >= i) return { ok: false, msg: `prereq ${pid} must appear earlier than ${n.id}` };
    }
  }
  return { ok: true };
}

export function detectCycles(nodes) {
  const map = new Map(nodes.map(n => [n.id, n.prerequisites || []]));
  const visited = new Set(), stack = new Set(), cycles = [];
  function dfs(id) {
    if (stack.has(id)) { cycles.push(id); return; }
    if (visited.has(id)) return;
    visited.add(id); stack.add(id);
    for (const nb of (map.get(id) || [])) dfs(nb);
    stack.delete(id);
  }
  for (const n of nodes) dfs(n.id);
  return cycles;
}
