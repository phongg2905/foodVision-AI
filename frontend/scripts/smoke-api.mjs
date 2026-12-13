// Read-only integration check. Never uploads, changes user data or sends credentials.
const base = (process.env.FOODVISION_SMOKE_API_BASE || 'http://127.0.0.1:8000/api/v1').replace(/\/$/, '');
const checks = [
  ['/health', [200], 'health'],
  ['/recipes?limit=1&offset=0', [200], 'paged'],
  ['/ingredients?exclude_pantry=true&limit=1&offset=0', [200], 'paged'],
  ['/favorites?limit=1&offset=0', [401], 'protected'],
  ['/preferences', [401], 'protected'],
  ['/scan-sessions?limit=1&offset=0', [401], 'protected'],
  ['/admin/recipes?limit=1&offset=0', [401, 403], 'protected'],
  ['/admin/ingredients?limit=1&offset=0', [401, 403], 'protected'],
  ['/admin/nutrition-tags', [401, 403], 'protected'],
  ['/admin/ai-models', [401, 403], 'protected'],
  ['/admin/audit-logs?limit=1&offset=0', [401, 403], 'protected'],
];
let failed = false;
for (const [path, statuses, shape] of checks) {
  try {
    const response = await fetch(`${base}${path}`, { signal: AbortSignal.timeout(5000) });
    const body = await response.json();
    const valid = statuses.includes(response.status) && (shape === 'paged' ? Array.isArray(body.items) && Number.isFinite(body.total) : shape === 'health' ? body.status === 'ok' : true);
    console.log(`${valid ? 'PASS' : 'FAIL'} GET ${path}: HTTP ${response.status}${shape === 'paged' ? `, items=${body.items?.length ?? 'invalid'}` : shape === 'health' ? `, status=${body.status}` : ''}`);
    failed ||= !valid;
  } catch (error) {
    failed = true;
    console.log(`FAIL GET ${path}: ${error.name === 'TimeoutError' ? 'timeout' : 'service unavailable'}`);
  }
}
// Public recipe workflow only: recommendations are computed without saving a session.
try {
  const get = async path => {
    const response = await fetch(`${base}${path}`, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  };
  const ingredients = await get('/ingredients?q=dau%20phu&exclude_pantry=true&limit=5');
  const tofu = ingredients.items.find(item => item.slug === 'dau-hu');
  if (!tofu) throw new Error('Vietnamese ingredient alias did not resolve');
  const recommend = async (maxMinutes) => {
    const response = await fetch(`${base}/recommendations`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ingredient_ids: [tofu.id], max_total_minutes: maxMinutes, include_missing: true, limit: 20 }),
      signal: AbortSignal.timeout(10000),
    });
    const data = await response.json();
    if (!response.ok || !Array.isArray(data.items)) throw new Error(`Recommendation contract failed (HTTP ${response.status})`);
    return data.items;
  };
  const initial = await recommend(null);
  const reference = initial.find(item => Number.isInteger(item.recipe?.total_minutes) && item.recipe.total_minutes > 1)?.recipe;
  if (!reference) throw new Error('Expected a published tofu recipe with a valid cooking time');

  // Probe both sides of a time boundary that actually exists in the current catalog.
  const atLimit = await recommend(reference.total_minutes);
  const belowLimit = await recommend(reference.total_minutes - 1);
  if (!atLimit.some(item => item.recipe.id === reference.id) ||
      atLimit.some(item => item.recipe.total_minutes > reference.total_minutes) ||
      belowLimit.some(item => item.recipe.total_minutes >= reference.total_minutes)) {
    throw new Error('Recommendation time filter failed at the recipe time boundary');
  }
  const detail = await get(`/recipes/${encodeURIComponent(reference.id)}?servings=4`);
  if (!Array.isArray(detail.ingredients) || !Array.isArray(detail.steps)) throw new Error('Recipe detail contract failed');
  console.log(`PASS public workflow: alias → inclusive time filter at ${reference.total_minutes} min → recipe detail for 4 servings`);
} catch (error) {
  failed = true;
  console.log(`FAIL public workflow: ${error.message}`);
}
if (failed) process.exitCode = 1;
