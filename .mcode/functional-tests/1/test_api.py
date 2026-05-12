"""
Functional tests for the Task Management API.
Covers all 7 endpoints: POST /users, POST /auth/login,
POST /task, GET /task/:id, GET /task, PUT /task/:id, DELETE /task/:id.

Configure BASE_URL via environment variable or default to localhost:3000.
"""

import os
import json
import uuid
import requests
import pytest

BASE_URL = os.environ.get("BASE_URL", "http://localhost:3000")
TIMEOUT = 10


@pytest.fixture(autouse=True)
def health_check():
    """Confirm the app is reachable before running tests."""
    try:
        resp = requests.get(f"{BASE_URL}/users", timeout=5)
        # Any HTTP response (even 404/405) means the server is up
        assert resp.status_code != 0
    except requests.ConnectionError:
        pytest.fail(f"App not reachable at {BASE_URL}")


def unique_username():
    """Generate a unique username for each test run."""
    return f"testuser_{uuid.uuid4().hex[:8]}"


def register_and_login(username=None, password="testpass123"):
    """Helper: register a new user and login, returning the auth token."""
    if username is None:
        username = unique_username()
    # Register
    reg_resp = requests.post(
        f"{BASE_URL}/users",
        json={"username": username, "password": password},
        timeout=TIMEOUT,
    )
    assert reg_resp.status_code == 201, f"Registration failed: {reg_resp.text}"
    # Login
    login_resp = requests.post(
        f"{BASE_URL}/auth/login",
        json={"username": username, "password": password},
        timeout=TIMEOUT,
    )
    assert login_resp.status_code == 200, f"Login failed: {login_resp.text}"
    token = login_resp.json()["token"]
    return token, username


def auth_headers(token):
    """Return Authorization header dict."""
    return {"Authorization": f"Bearer {token}"}


def sample_task():
    """Return a valid task payload."""
    return {
        "title": "Test Task Title",
        "description": "A valid test task description",
        "expirationDate": "2025-12-31T00:00:00Z",
    }


# ---------------------------------------------------------------------------
# POST /users
# ---------------------------------------------------------------------------
class TestCreateUser:
    """POST /users -- user registration."""

    def test_create_user_success(self):
        username = unique_username()
        resp = requests.post(
            f"{BASE_URL}/users",
            json={"username": username, "password": "securepass"},
            timeout=TIMEOUT,
        )
        assert resp.status_code == 201
        body = resp.json()
        assert body["username"] == username
        assert "id" in body
        # Should be a UUID
        uuid.UUID(body["id"])

    def test_create_user_duplicate(self):
        username = unique_username()
        payload = {"username": username, "password": "securepass"}
        resp1 = requests.post(f"{BASE_URL}/users", json=payload, timeout=TIMEOUT)
        assert resp1.status_code == 201
        resp2 = requests.post(f"{BASE_URL}/users", json=payload, timeout=TIMEOUT)
        assert resp2.status_code == 409

    def test_create_user_missing_username(self):
        resp = requests.post(
            f"{BASE_URL}/users",
            json={"password": "securepass"},
            timeout=TIMEOUT,
        )
        assert resp.status_code == 400

    def test_create_user_missing_password(self):
        resp = requests.post(
            f"{BASE_URL}/users",
            json={"username": unique_username()},
            timeout=TIMEOUT,
        )
        assert resp.status_code == 400


# ---------------------------------------------------------------------------
# POST /auth/login
# ---------------------------------------------------------------------------
class TestAuthLogin:
    """POST /auth/login -- authentication."""

    def test_login_success(self):
        username = unique_username()
        password = "loginpass123"
        requests.post(
            f"{BASE_URL}/users",
            json={"username": username, "password": password},
            timeout=TIMEOUT,
        )
        resp = requests.post(
            f"{BASE_URL}/auth/login",
            json={"username": username, "password": password},
            timeout=TIMEOUT,
        )
        assert resp.status_code == 200
        body = resp.json()
        assert "token" in body
        assert "expiresIn" in body
        assert isinstance(body["expiresIn"], int)
        assert body["expiresIn"] == 3600

    def test_login_wrong_password(self):
        username = unique_username()
        requests.post(
            f"{BASE_URL}/users",
            json={"username": username, "password": "correctpass"},
            timeout=TIMEOUT,
        )
        resp = requests.post(
            f"{BASE_URL}/auth/login",
            json={"username": username, "password": "wrongpass"},
            timeout=TIMEOUT,
        )
        assert resp.status_code == 401

    def test_login_nonexistent_user(self):
        resp = requests.post(
            f"{BASE_URL}/auth/login",
            json={"username": "nosuchuser_xyz", "password": "anypass"},
            timeout=TIMEOUT,
        )
        assert resp.status_code == 401

    def test_login_missing_fields(self):
        resp = requests.post(
            f"{BASE_URL}/auth/login",
            json={},
            timeout=TIMEOUT,
        )
        assert resp.status_code in (400, 401)


# ---------------------------------------------------------------------------
# POST /task
# ---------------------------------------------------------------------------
class TestCreateTask:
    """POST /task -- task creation (requires auth)."""

    def test_create_task_success(self):
        token, _ = register_and_login()
        payload = sample_task()
        resp = requests.post(
            f"{BASE_URL}/task",
            json=payload,
            headers=auth_headers(token),
            timeout=TIMEOUT,
        )
        assert resp.status_code == 201
        body = resp.json()
        assert body["title"] == payload["title"]
        assert body["description"] == payload["description"]
        assert body["status"] == "TO_DO"
        assert "id" in body
        uuid.UUID(body["id"])

    def test_create_task_no_auth(self):
        payload = sample_task()
        resp = requests.post(
            f"{BASE_URL}/task",
            json=payload,
            timeout=TIMEOUT,
        )
        assert resp.status_code == 401

    def test_create_task_short_title(self):
        token, _ = register_and_login()
        payload = sample_task()
        payload["title"] = "ab"  # too short (min 3)
        resp = requests.post(
            f"{BASE_URL}/task",
            json=payload,
            headers=auth_headers(token),
            timeout=TIMEOUT,
        )
        assert resp.status_code == 400

    def test_create_task_missing_description(self):
        token, _ = register_and_login()
        payload = {"title": "Valid Title", "expirationDate": "2025-12-31T00:00:00Z"}
        resp = requests.post(
            f"{BASE_URL}/task",
            json=payload,
            headers=auth_headers(token),
            timeout=TIMEOUT,
        )
        assert resp.status_code == 400

    def test_create_task_missing_title(self):
        token, _ = register_and_login()
        payload = {
            "description": "A valid description here",
            "expirationDate": "2025-12-31T00:00:00Z",
        }
        resp = requests.post(
            f"{BASE_URL}/task",
            json=payload,
            headers=auth_headers(token),
            timeout=TIMEOUT,
        )
        assert resp.status_code == 400


# ---------------------------------------------------------------------------
# GET /task/:id
# ---------------------------------------------------------------------------
class TestGetTaskById:
    """GET /task/:id -- get a single task."""

    def test_get_task_by_id_success(self):
        token, _ = register_and_login()
        # Create a task first
        create_resp = requests.post(
            f"{BASE_URL}/task",
            json=sample_task(),
            headers=auth_headers(token),
            timeout=TIMEOUT,
        )
        assert create_resp.status_code == 201
        task_id = create_resp.json()["id"]

        resp = requests.get(
            f"{BASE_URL}/task/{task_id}",
            headers=auth_headers(token),
            timeout=TIMEOUT,
        )
        assert resp.status_code == 200
        body = resp.json()
        assert body["id"] == task_id
        assert body["title"] == sample_task()["title"]
        assert body["status"] == "TO_DO"

    def test_get_task_not_found(self):
        token, _ = register_and_login()
        fake_id = str(uuid.uuid4())
        resp = requests.get(
            f"{BASE_URL}/task/{fake_id}",
            headers=auth_headers(token),
            timeout=TIMEOUT,
        )
        assert resp.status_code == 404

    def test_get_task_no_auth(self):
        resp = requests.get(
            f"{BASE_URL}/task/{str(uuid.uuid4())}",
            timeout=TIMEOUT,
        )
        assert resp.status_code == 401


# ---------------------------------------------------------------------------
# GET /task?title=&status=
# ---------------------------------------------------------------------------
class TestListTasks:
    """GET /task -- list tasks with optional filters."""

    def test_list_tasks_empty(self):
        token, _ = register_and_login()
        resp = requests.get(
            f"{BASE_URL}/task",
            headers=auth_headers(token),
            timeout=TIMEOUT,
        )
        assert resp.status_code == 200
        body = resp.json()
        assert isinstance(body, list)

    def test_list_tasks_after_create(self):
        token, _ = register_and_login()
        # Create a task with a unique title
        unique_title = f"UniqueTask_{uuid.uuid4().hex[:8]}"
        payload = sample_task()
        payload["title"] = unique_title
        requests.post(
            f"{BASE_URL}/task",
            json=payload,
            headers=auth_headers(token),
            timeout=TIMEOUT,
        )
        resp = requests.get(
            f"{BASE_URL}/task",
            params={"title": unique_title},
            headers=auth_headers(token),
            timeout=TIMEOUT,
        )
        assert resp.status_code == 200
        body = resp.json()
        assert isinstance(body, list)
        assert len(body) >= 1
        assert any(t["title"] == unique_title for t in body)

    def test_list_tasks_filter_by_status(self):
        token, _ = register_and_login()
        resp = requests.get(
            f"{BASE_URL}/task",
            params={"status": "TO_DO"},
            headers=auth_headers(token),
            timeout=TIMEOUT,
        )
        assert resp.status_code == 200
        body = resp.json()
        assert isinstance(body, list)
        for t in body:
            assert t["status"] == "TO_DO"

    def test_list_tasks_no_auth(self):
        resp = requests.get(f"{BASE_URL}/task", timeout=TIMEOUT)
        assert resp.status_code == 401


# ---------------------------------------------------------------------------
# PUT /task/:id
# ---------------------------------------------------------------------------
class TestUpdateTask:
    """PUT /task/:id -- update a task."""

    def test_update_task_success(self):
        token, _ = register_and_login()
        create_resp = requests.post(
            f"{BASE_URL}/task",
            json=sample_task(),
            headers=auth_headers(token),
            timeout=TIMEOUT,
        )
        assert create_resp.status_code == 201
        task_id = create_resp.json()["id"]

        updated_payload = {
            "title": "Updated Title Here",
            "description": "Updated description content",
            "status": "IN_PROGRESS",
            "expirationDate": "2026-06-15T00:00:00Z",
        }
        resp = requests.put(
            f"{BASE_URL}/task/{task_id}",
            json=updated_payload,
            headers=auth_headers(token),
            timeout=TIMEOUT,
        )
        assert resp.status_code == 200

    def test_update_task_not_found(self):
        token, _ = register_and_login()
        fake_id = str(uuid.uuid4())
        updated_payload = {
            "title": "Updated Title Here",
            "description": "Updated description content",
            "status": "IN_PROGRESS",
            "expirationDate": "2026-06-15T00:00:00Z",
        }
        resp = requests.put(
            f"{BASE_URL}/task/{fake_id}",
            json=updated_payload,
            headers=auth_headers(token),
            timeout=TIMEOUT,
        )
        assert resp.status_code == 400

    def test_update_task_no_auth(self):
        resp = requests.put(
            f"{BASE_URL}/task/{str(uuid.uuid4())}",
            json=sample_task(),
            timeout=TIMEOUT,
        )
        assert resp.status_code == 401


# ---------------------------------------------------------------------------
# DELETE /task/:id
# ---------------------------------------------------------------------------
class TestDeleteTask:
    """DELETE /task/:id -- delete a task."""

    def test_delete_task_success(self):
        token, _ = register_and_login()
        create_resp = requests.post(
            f"{BASE_URL}/task",
            json=sample_task(),
            headers=auth_headers(token),
            timeout=TIMEOUT,
        )
        assert create_resp.status_code == 201
        task_id = create_resp.json()["id"]

        resp = requests.delete(
            f"{BASE_URL}/task/{task_id}",
            headers=auth_headers(token),
            timeout=TIMEOUT,
        )
        assert resp.status_code == 200

        # Verify it's actually deleted
        get_resp = requests.get(
            f"{BASE_URL}/task/{task_id}",
            headers=auth_headers(token),
            timeout=TIMEOUT,
        )
        assert get_resp.status_code == 404

    def test_delete_task_not_found(self):
        token, _ = register_and_login()
        fake_id = str(uuid.uuid4())
        resp = requests.delete(
            f"{BASE_URL}/task/{fake_id}",
            headers=auth_headers(token),
            timeout=TIMEOUT,
        )
        assert resp.status_code == 400

    def test_delete_task_no_auth(self):
        resp = requests.delete(
            f"{BASE_URL}/task/{str(uuid.uuid4())}",
            timeout=TIMEOUT,
        )
        assert resp.status_code == 401
