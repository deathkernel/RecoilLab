from app.core.security import create_access_token
from app.models.entities import AdminUser


def admin_headers(db_session):
    administrator = AdminUser(
        email="catalog-research-admin@example.test",
        full_name="Catalogue Research Administrator",
        password_hash="test-only-hash",
        role="admin",
        is_active=True,
    )
    db_session.add(administrator)
    db_session.commit()
    db_session.refresh(administrator)
    token, _ = create_access_token(str(administrator.id))
    return {"Authorization": f"Bearer {token}"}


def create_source(client, headers, title):
    response = client.post(
        "/api/v1/admin/sources",
        headers=headers,
        json={
            "source_type": "book",
            "title": title,
            "author": "Test Researcher",
            "published_year": 2021,
            "isbn_or_identifier": "M05-" + title.replace(" ", "-"),
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


def create_firearm(client, headers, slug):
    response = client.post(
        "/api/v1/admin/firearms",
        headers=headers,
        json={"name": "M05 Test Firearm", "slug": slug},
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_cartridge_admin_endpoints_require_authentication(client):
    assert client.get("/api/v1/admin/cartridges").status_code == 401
    assert client.post(
        "/api/v1/admin/cartridges",
        json={"name": "Unauthenticated Cartridge"},
    ).status_code == 401
    assert client.get("/api/v1/admin/firearms/1/variants").status_code == 401


def test_admin_can_create_update_and_link_reusable_cartridge(client, db_session):
    headers = admin_headers(db_session)
    source = create_source(client, headers, "M05 Cartridge Reference")
    create = client.post(
        "/api/v1/admin/cartridges",
        headers=headers,
        json={
            "name": "M05 Research Cartridge",
            "designation": "M05-TEST",
            "introduction_year": 1901,
            "historical_notes": "A neutral research note with a linked citation.",
            "source_ids": [source["id"]],
        },
    )
    assert create.status_code == 201, create.text
    cartridge = create.json()
    assert cartridge["source_ids"] == [source["id"]]
    assert cartridge["sources"][0]["title"] == source["title"]

    update = client.patch(
        f"/api/v1/admin/cartridges/{cartridge['id']}",
        headers=headers,
        json={"introduction_year": 1902, "historical_notes": "Updated sourced note.", "source_ids": []},
    )
    assert update.status_code == 200, update.text
    assert update.json()["introduction_year"] == 1902
    assert update.json()["source_ids"] == []

    firearm = create_firearm(client, headers, "m05-test-firearm")
    linked = client.patch(
        f"/api/v1/admin/firearms/{firearm['id']}",
        headers=headers,
        json={"cartridge_ids": [cartridge["id"]]},
    )
    assert linked.status_code == 200, linked.text
    assert linked.json()["cartridge_ids"] == [cartridge["id"]]

    detail = client.get(f"/api/v1/admin/firearms/{firearm['id']}", headers=headers)
    assert detail.status_code == 200, detail.text
    assert detail.json()["cartridges"][0]["name"] == cartridge["name"]


def test_admin_rejects_invalid_cartridge_and_source_references(client, db_session):
    headers = admin_headers(db_session)
    invalid_source = client.post(
        "/api/v1/admin/cartridges",
        headers=headers,
        json={"name": "Invalid Source Cartridge", "source_ids": [99999]},
    )
    assert invalid_source.status_code == 404
    assert "source" in invalid_source.json()["detail"].lower()

    firearm = create_firearm(client, headers, "m05-invalid-relation-firearm")
    invalid_cartridge = client.patch(
        f"/api/v1/admin/firearms/{firearm['id']}",
        headers=headers,
        json={"cartridge_ids": [99999]},
    )
    assert invalid_cartridge.status_code == 404
    assert "cartridge" in invalid_cartridge.json()["detail"].lower()


def test_variant_admin_crud_is_parent_scoped_and_source_backed(client, db_session):
    headers = admin_headers(db_session)
    source = create_source(client, headers, "M05 Variant Reference")
    firearm = create_firearm(client, headers, "m05-variant-parent")
    other_firearm = create_firearm(client, headers, "m05-variant-other")

    created = client.post(
        f"/api/v1/admin/firearms/{firearm['id']}/variants",
        headers=headers,
        json={
            "name": "M05 Variant One",
            "slug": "m05-variant-one",
            "introduction_year": 1910,
            "production_start_year": 1911,
            "production_end_year": 1940,
            "description": "A variant history note with a source.",
            "source_ids": [source["id"]],
        },
    )
    assert created.status_code == 201, created.text
    variant = created.json()
    assert variant["firearm_id"] == firearm["id"]
    assert variant["sources"][0]["title"] == source["title"]

    update = client.patch(
        f"/api/v1/admin/firearms/{firearm['id']}/variants/{variant['id']}",
        headers=headers,
        json={"production_end_year": 1942, "source_ids": []},
    )
    assert update.status_code == 200, update.text
    assert update.json()["production_end_year"] == 1942
    assert update.json()["source_ids"] == []

    listing = client.get(f"/api/v1/admin/firearms/{firearm['id']}/variants", headers=headers)
    assert listing.status_code == 200
    assert [item["id"] for item in listing.json()] == [variant["id"]]

    wrong_parent = client.patch(
        f"/api/v1/admin/firearms/{other_firearm['id']}/variants/{variant['id']}",
        headers=headers,
        json={"description": "A cross-parent edit must be rejected."},
    )
    assert wrong_parent.status_code == 404

    invalid_source = client.post(
        f"/api/v1/admin/firearms/{firearm['id']}/variants",
        headers=headers,
        json={"name": "Invalid Source Variant", "slug": "invalid-source-variant", "source_ids": [99999]},
    )
    assert invalid_source.status_code == 404


def test_variant_admin_rejects_inverted_production_dates(client, db_session):
    headers = admin_headers(db_session)
    firearm = create_firearm(client, headers, "m05-inverted-date-firearm")
    response = client.post(
        f"/api/v1/admin/firearms/{firearm['id']}/variants",
        headers=headers,
        json={
            "name": "Inverted Date Variant",
            "slug": "inverted-date-variant",
            "production_start_year": 1940,
            "production_end_year": 1939,
        },
    )
    assert response.status_code == 422
