from app.core.security import create_access_token
from app.models.entities import AdminUser, Country


def admin_headers(db_session):
    administrator = AdminUser(
        email="catalog-admin@example.test",
        full_name="Catalog Administrator",
        password_hash="test-only-hash",
        role="admin",
        is_active=True,
    )
    db_session.add(administrator)
    db_session.commit()
    db_session.refresh(administrator)
    token, _ = create_access_token(str(administrator.id))
    return {"Authorization": f"Bearer {token}"}


def test_catalog_admin_endpoints_require_authentication(client):
    response = client.get("/api/v1/admin/manufacturers")
    assert response.status_code == 401

    response = client.get("/api/v1/admin/designers")
    assert response.status_code == 401


def test_admin_can_create_and_update_manufacturer_and_designer(client, db_session):
    country = Country(name="Catalog Test Country", code="CTC")
    db_session.add(country)
    db_session.commit()
    db_session.refresh(country)
    headers = admin_headers(db_session)

    manufacturer_response = client.post(
        "/api/v1/admin/manufacturers",
        headers=headers,
        json={
            "name": "Example Archive Manufacturer",
            "slug": "example-archive-manufacturer",
            "country_id": country.id,
            "founded_year": 1890,
            "description": "A test-only historical manufacturer record.",
        },
    )
    assert manufacturer_response.status_code == 201
    manufacturer = manufacturer_response.json()
    assert manufacturer["country_id"] == country.id
    assert manufacturer["founded_year"] == 1890

    manufacturer_update = client.patch(
        f"/api/v1/admin/manufacturers/{manufacturer['id']}",
        headers=headers,
        json={"dissolved_year": 1980, "description": "Updated test description."},
    )
    assert manufacturer_update.status_code == 200
    assert manufacturer_update.json()["dissolved_year"] == 1980

    designer_response = client.post(
        "/api/v1/admin/designers",
        headers=headers,
        json={
            "name": "Example Historical Designer",
            "slug": "example-historical-designer",
            "country_id": country.id,
            "birth_year": 1860,
            "biography": "A test-only biographical record.",
        },
    )
    assert designer_response.status_code == 201
    designer = designer_response.json()
    assert designer["country_id"] == country.id
    assert designer["birth_year"] == 1860

    designer_update = client.patch(
        f"/api/v1/admin/designers/{designer['id']}",
        headers=headers,
        json={"death_year": 1930},
    )
    assert designer_update.status_code == 200
    assert designer_update.json()["death_year"] == 1930

    assert len(client.get("/api/v1/admin/manufacturers", headers=headers).json()) == 1
    assert len(client.get("/api/v1/admin/designers", headers=headers).json()) == 1


def test_catalog_admin_rejects_unknown_country(client, db_session):
    headers = admin_headers(db_session)
    response = client.post(
        "/api/v1/admin/manufacturers",
        headers=headers,
        json={
            "name": "Invalid Country Manufacturer",
            "slug": "invalid-country-manufacturer",
            "country_id": 99999,
        },
    )
    assert response.status_code == 404
