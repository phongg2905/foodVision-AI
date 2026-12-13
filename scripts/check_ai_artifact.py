"""Read-only handoff preflight; never rewrite a manifest to match unknown weights."""
from pathlib import Path
import hashlib
import importlib.util
import json

root = Path(__file__).resolve().parents[1]
manifest = json.loads((root / 'backend/configs/yolo_model_artifact.json').read_text(encoding='utf-8'))
weights = root / 'backend' / manifest['artifact_ref']
actual_hash = hashlib.sha256(weights.read_bytes()).hexdigest() if weights.is_file() else None
actual_size = weights.stat().st_size if weights.is_file() else None
checks = {
    'artifact_exists': weights.is_file(),
    'sha256_matches_manifest': actual_hash == manifest['weights_sha256'],
    'size_matches_manifest': actual_size == manifest['weights_size_bytes'],
    'ultralytics_installed': importlib.util.find_spec('ultralytics') is not None,
}
print(json.dumps({'checks': checks, 'actual_sha256': actual_hash, 'expected_sha256': manifest['weights_sha256'], 'actual_bytes': actual_size, 'expected_bytes': manifest['weights_size_bytes']}, indent=2))
raise SystemExit(0 if all(checks.values()) else 1)
