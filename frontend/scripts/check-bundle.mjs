import { readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = resolve(dirname(fileURLToPath(import.meta.url)), '../dist');
const manifest = JSON.parse(readFileSync(resolve(dist, '.vite/manifest.json'), 'utf8'));
const entry = Object.keys(manifest).find(key => manifest[key].isEntry);
if (!entry) throw new Error('Build manifest has no entry. Run npm run build first.');
const seen = new Set();
function collect(key) {
  if (seen.has(key)) return;
  seen.add(key);
  for (const dependency of manifest[key].imports ?? []) collect(dependency);
}
collect(entry);
const files = [...seen].map(key => manifest[key].file).filter(file => file.endsWith('.js'));
const bytes = files.reduce((sum, file) => sum + statSync(resolve(dist, file)).size, 0);
const gzip = files.reduce((sum, file) => sum + gzipSync(readFileSync(resolve(dist, file))).length, 0);
const deferred = Object.values(manifest).filter(chunk => chunk.isDynamicEntry).map(chunk => chunk.file);
const requiredFeatures = [
  'src/features/admin/AdminCmsView.tsx',
  'src/features/recipes/RecipeDetailView.tsx',
  'src/features/search/IngredientKitchenView.tsx',
  'src/features/vision/VisionScanPanel.tsx',
  'src/features/user/PreferencesView.tsx',
];
const missingDeferred = requiredFeatures.filter(key => !manifest[key]?.isDynamicEntry || seen.has(key));
const allJavaScript = [...new Set(Object.values(manifest).map(chunk => chunk.file).filter(file => file.endsWith('.js')))];
const totalBytes = allJavaScript.reduce((sum, file) => sum + statSync(resolve(dist, file)).size, 0);
const forbidden = files.filter(file => /AdminCmsView|RecipeDetailView|IngredientKitchenView|PreferencesView|ScanHistoryView|mockData|adminApi/.test(file));
const leakedContent = [];
for (const file of files) {
  const text = readFileSync(resolve(dist, file), 'utf8');
  if (text.includes('22222222-2222-4222-8222-222222222201')) leakedContent.push(`${file}:MOCK_RECIPES`);
  if (text.includes('/admin/audit-logs')) leakedContent.push(`${file}:ADMIN_API`);
  if (text.includes('minh.user-a@foodvision.local')) leakedContent.push(`${file}:DEV_AUTH_PRESETS`);
}
console.log(JSON.stringify({ initialJavaScript: files, bytes, gzipBytes: gzip, totalJavaScriptBytes: totalBytes, deferred, leakedContent, baseline: { bytes: 859770, gzipBytes: 214740 }, reductionPercent: Number(((1 - bytes / 859770) * 100).toFixed(1)) }, null, 2));
// Aggregate static graph, not just the renamed entry file or a raised Vite warning threshold.
if (bytes > 540000 || gzip > 156000 || forbidden.length || missingDeferred.length || leakedContent.length) {
  throw new Error(`Initial JS exceeds budget (540KB raw / 156KB gzip) or includes deferred/mock/admin code: ${[...forbidden, ...missingDeferred, ...leakedContent].join(', ')}`);
}
