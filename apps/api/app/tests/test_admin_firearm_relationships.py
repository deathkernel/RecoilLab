from app.core.security import create_access_token
from app.models.entities import AdminUser, Category, Country, Designer, Manufacturer


def admin_headers(db_session):
    administrator = AdminUser(
        email="relationships-admin@example.test",
        full_name="Relationship Administrator",
        password_hash="test-only-hash",
        role="admin",
        is_active=True,
    )
    db_session.add(administrator)
    db_session.commit()
    db_session.refresh(administrator)
    token, _ = create_access_token(str(administrator.id))
    return {"Authorization": f"Bearer {token}"}


def catalogue_records(db_session):
    country_one = Country(name="Relationship Country One", code="RCO")
    country_two = Country(name="Relationship Country Two", code="RCT")
    category_one = Category(name="Relationship Category One", slug="relationship-category-one")
    category_two = Category(name="Relationship Category Two", slug="relationship-category-two")
    manufacturer_one = Manufacturer(name="Relationship Manufacturer One", slug="relationship-manufacturer-one", country=country_one)
    manufacturer_two = Manufacturer(name="Relationship Manufacturer Two", slug="relationship-manufacturer-two", country=country_two)
    designer_one = Designer(name="Relationship Designer One", slug="relationship-designer-one")
    designer_two = Designer(name="Relationship Designer Two", slug="relationship-designer-two")
    db_session.add_all([country_one, country_two, category_one, category_two, manufacturer_one, manufacturer_two, designer_one, designer_two])
    db_session.commit()
    for record in [country_one, country_two, category_one, category_two, manufacturer_one, manufacturer_two, designer_one, designer_two]:
        db_session.refresh(record)
    return {
        "countries": [country_one, country_two],
        "categories": [category_one, category_two],
        "manufacturers": [manufacturer_one, manufacturer_two],
        "designers": [designer_one, designer_two],
    }


def test_firearm_relationship_management_requires_authentication(client):
    response = client.post(
        "/api/v1/admin/firearms",
        json={"name": "Unauthenticated record", "slug": "unauthenticated-record"},
    )
    assert response.status_code == 401


def test_admin_can_create_replace_and_clear_firearm_relationships(client, db_session):
    refs = catalogue_records(db_session)
    headers = admin_headers(db_session)
    created_response = client.post(
        "/api/v1/admin/firearms",
        headers=headers,
        json={
            "name": "Relationship Test Record",
            "slug": "relationship-test-record",
            "category_id": refs["categories"][0].id,
            "manufacturer_id": refs["manufacturers"][0].id,
            "country_id": refs["countries"][0].id,
            "designer_ids": [item.id for item in refs["designers"]],
        },
    )
    assert created_response.status_code == 201, created_response.text
    created = created_response.json()
    assert created["designer_ids"] == [item.id for item in refs["designers"]]

    detail = client.get(f"/api/v1/admin/firearms/{created['id']}", headers=headers)
    assert detail.status_code == 200, detail.text
    detail_payload = detail.json()
    assert detail_payload["category_id"] == refs["categories"][0].id
    assert detail_payload["manufacturer_id"] == refs["manufacturers"][0].id
    assert detail_payload["country_id"] == refs["countries"][0].id
    assert {item["id"] for item in detail_payload["designers"]} == {item.id for item in refs["designers"]}

    updated_response = client.patch(
        f"/api/v1/admin/firearms/{created['id']}",
        headers=headers,
        json={
            "category_id": refs["categories"][1].id,
            "manufacturer_id": refs["manufacturers"][1].id,
            "country_id": refs["countries"][1].id,
            "designer_ids": [refs["designers"][1].id],
        },
    )
    assert updated_response.status_code == 200, updated_response.text
    updated = updated_response.json()
    assert updated["category_id"] == refs["categories"][1].id
    assert updated["manufacturer_id"] == refs["manufacturers"][1].id
    assert updated["country_id"] == refs["countries"][1].id
    assert updated["designer_ids"] == [refs["designers"][1].id]

    cleared_response = client.patch(
        f"/api/v1/admin/firearms/{created['id']}",
        headers=headers,
        json={"designer_ids": []},
    )
    assert cleared_response.status_code == 200, cleared_response.text
    assert cleared_response.json()["designer_ids"] == []

    history = client.get(f"/api/v1/admin/firearms/{created['id']}/revisions", headers=headers)
    assert history.status_code == 200
    updates = [item for item in history.json() if item["action"] == "updated"]
    assert any("designer_ids" in (item["changes"] or {}) for item in updates)


def test_admin_rejects_unknown_relationship_references(client, db_session):
    headers = admin_headers(db_session)
    category_response = client.post(
        "/api/v1/admin/firearms",
        headers=headers,
        json={"name": "Bad Category Record", "slug": "bad-category-record", "category_id": 99999},
    )
    assert category_response.status_code == 404
    assert category_response.json()["detail"] == "Category record not found"

    designer_response = client.post(
        "/api/v1/admin/firearms",
        headers=headers,
        json={"name": "Bad Designer Record", "slug": "bad-designer-record", "designer_ids": [99999]},
    )
    assert designer_response.status_code == 404
    assert "designer" in designer_response.json()["detail"].lower()

    refs = catalogue_records(db_session)
    created = client.post(
        "/api/v1/admin/firearms",
        headers=headers,
        json={"name": "Valid Relationship Record", "slug": "valid-relationship-record"},
    )
    assert created.status_code == 201, created.text
    patch = client.patch(
        f"/api/v1/admin/firearms/{created.json()['id']}",
        headers=headers,
        json={"manufacturer_id": refs["manufacturers"][0].id, "country_id": 99999},
    )
    assert patch.status_code == 404
    assert patch.json()["detail"] == "Country record not found"
