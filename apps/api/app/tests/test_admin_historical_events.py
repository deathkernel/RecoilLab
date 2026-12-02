from app.core.security import create_access_token
from app.models.entities import AdminUser, Firearm, HistoricalEvent, Source


def event_admin_headers(db_session):
    administrator = AdminUser(
        email="event-admin@example.test",
        full_name="Event Administrator",
        password_hash="test-only-hash",
        role="admin",
        is_active=True,
    )
    db_session.add(administrator)
    db_session.commit()
    db_session.refresh(administrator)
    token, _ = create_access_token(str(administrator.id))
    return {"Authorization": f"Bearer {token}"}


def test_historical_event_admin_endpoints_require_authentication(client):
    assert client.get("/api/v1/admin/historical-events").status_code == 401
    assert client.post("/api/v1/admin/historical-events", json={"title": "Test event", "year": 1985}).status_code == 401


def test_admin_can_create_update_and_link_historical_event(client, db_session):
    firearm = Firearm(name="Event Test Record", slug="event-test-record", publication_status="published")
    source = Source(source_type="book", title="Historical Research Source", isbn_or_identifier="TEST-ISBN-1")
    db_session.add_all([firearm, source])
    db_session.commit()
    db_session.refresh(firearm)
    db_session.refresh(source)
    headers = event_admin_headers(db_session)

    created = client.post(
        "/api/v1/admin/historical-events",
        headers=headers,
        json={
            "title": "Documented development milestone",
            "date_precision": "approximate",
            "year": 1985,
            "date_display": "circa 1985",
            "description": "A documented historical milestone.",
            "editorial_notes": "Date is approximate in the cited source.",
            "firearm_ids": [firearm.id],
            "source_ids": [source.id],
        },
    )
    assert created.status_code == 201, created.text
    event = created.json()
    assert event["date_precision"] == "approximate"
    assert event["date_display"] == "circa 1985"
    assert event["firearm_ids"] == [firearm.id]
    assert event["source_ids"] == [source.id]

    updated = client.patch(
        f"/api/v1/admin/historical-events/{event['id']}",
        headers=headers,
        json={"date_precision": "disputed", "date_display": "1984–1986 (disputed)"},
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["date_precision"] == "disputed"
    assert updated.json()["date_display"] == "1984–1986 (disputed)"

    public = client.get("/api/v1/timeline/")
    assert public.status_code == 200
    assert public.json()[0]["date_display"] == "1984–1986 (disputed)"
    assert "editorial_notes" not in public.json()[0]


def test_historical_event_date_precision_requires_supporting_value(client, db_session):
    headers = event_admin_headers(db_session)
    response = client.post(
        "/api/v1/admin/historical-events",
        headers=headers,
        json={"title": "Missing exact date", "date_precision": "exact_day", "year": 1985},
    )
    assert response.status_code == 422


def test_historical_event_rejects_unknown_firearm_or_source(client, db_session):
    headers = event_admin_headers(db_session)
    response = client.post(
        "/api/v1/admin/historical-events",
        headers=headers,
        json={
            "title": "Unknown references event",
            "date_precision": "year_only",
            "year": 1985,
            "firearm_ids": [99999],
        },
    )
    assert response.status_code == 404
