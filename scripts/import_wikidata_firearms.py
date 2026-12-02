"""Run the Wikidata draft importer from any working directory."""
from pathlib import Path
import sys

REPOSITORY_ROOT = Path(__file__).resolve().parents[1]
API_ROOT = REPOSITORY_ROOT / "apps" / "api"
sys.path.insert(0, str(API_ROOT))

from app.core.wikidata_import import main  # noqa: E402


if __name__ == "__main__":
    raise SystemExit(main())
