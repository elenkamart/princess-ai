import pytest

from app.api.v1 import deps
from app.core.config import settings
from app.main import app
from app.services.store import Store


@pytest.fixture(autouse=True)
def fresh_store():
    store = Store(":memory:")
    app.dependency_overrides[deps.get_store] = lambda: store
    old = settings.require_payment
    yield store
    settings.require_payment = old
    app.dependency_overrides.clear()


@pytest.fixture
def paid_user(fresh_store):
    """A logged-in user with 3 try-ons; returns request headers."""
    from app.services import auth

    fresh_store.add_credits("buyer@example.com", 3)
    token = auth.new_session(fresh_store, "buyer@example.com")
    return {"Authorization": f"Bearer {token}"}
