"""Single import surface that registers every ORM model on ``Base.metadata``.

Alembic (and ``create_all`` in tests) import this so the mapper sees all tables.
Add new modules' model imports here as they are created.
"""

from __future__ import annotations

from ..core.database import Base  # noqa: F401  (re-exported)

# Importing the model modules registers their tables on Base.metadata.
from ..modules.auth.infrastructure import models as auth_models  # noqa: F401
from ..modules.users.infrastructure import models as users_models  # noqa: F401

__all__ = ["Base"]
