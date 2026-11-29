from app.models.entities import Cartridge, Category, Country, Designer, Firearm, FirearmVariant, Manufacturer, MediaAsset, Source, SourceAssertion


def add_test_records(session):
    country = Country(name="Test Republic", code="TR")
    category = Category(name="Test Pistols", slug="test-pistols", description="Test category")
    manufacturer = Manufacturer(
        name="Example Test Works",
        slug="example-test-works",
        country=country,
        founded_year=1900,
    )
    published = Firearm(
        name="Example Test Model",
        slug="example-test-model",
        category=category,
        manufacturer=manufacturer,
        country=country,
        introduction_year=1920,
        summary="A synthetic fixture used only by automated tests.",
        publication_status="published",
    )
    draft = Firearm(
        name="Unpublished Test Model",
        slug="unpublished-test-model",
        category=category,
        publication_status="draft",
    )
    session.add_all([published, draft])
    session.commit()
    return published


def test_list_returns_only_published_firearms(client, db_session):
    add_test_records(db_session)

    response = client.get("/api/v1/firearms/")

    assert response.status_code == 200
    payload = response.json()
    assert len(payload) == 1
    assert payload[0]["slug"] == "example-test-model"
    assert payload[0]["category"]["slug"] == "test-pistols"
    assert payload[0]["manufacturer"]["name"] == "Example Test Works"
    assert payload[0]["country"]["code"] == "TR"


def test_search_and_category_filter(client, db_session):
    add_test_records(db_session)

    response = client.get("/api/v1/firearms/?q=synthetic&category=test-pistols")

    assert response.status_code == 200
    assert [item["slug"] for item in response.json()] == ["example-test-model"]


def test_detail_returns_historical_profile_sections(client, db_session):
    add_test_records(db_session)

    response = client.get("/api/v1/firearms/example-test-model")

    assert response.status_code == 200
    payload = response.json()
    assert payload["name"] == "Example Test Model"
    assert payload["variants"] == []
    assert payload["assertions"] == []


def test_draft_is_not_publicly_accessible(client, db_session):
    add_test_records(db_session)

    response = client.get("/api/v1/firearms/unpublished-test-model")

    assert response.status_code == 404


def test_catalog_categories_endpoint(client, db_session):
    add_test_records(db_session)

    response = client.get("/api/v1/catalog/categories")

    assert response.status_code == 200
    assert response.json()[0]["slug"] == "test-pistols"



def test_public_firearm_profile_exposes_linked_designers(client, db_session):
    firearm = add_test_records(db_session)
    designer = Designer(
        name="Linked Historical Designer",
        slug="linked-historical-designer",
        biography="A test-only sourced biography.",
    )
    firearm.designers.append(designer)
    db_session.commit()

    response = client.get("/api/v1/firearms/example-test-model")

    assert response.status_code == 200
    payload = response.json()
    assert [item["slug"] for item in payload["designers"]] == ["linked-historical-designer"]
    assert payload["manufacturer"]["name"] == "Example Test Works"
    assert payload["country"]["code"] == "TR"


def test_public_profile_returns_cartridge_variant_dates_and_sources(client, db_session):
    firearm = add_test_records(db_session)
    source = Source(
        source_type="book",
        title="Synthetic Cartridge and Variant Reference",
        author="Test Author",
        published_year=2020,
    )
    cartridge = Cartridge(
        name="Test Educational Cartridge",
        designation="Test designation",
        introduction_year=1905,
        historical_notes="A synthetic test note with an attached citation.",
        sources=[source],
    )
    variant = FirearmVariant(
        name="Documented Test Variant",
        slug="documented-test-variant",
        introduction_year=1925,
        production_start_year=1926,
        production_end_year=1940,
        description="A synthetic variant record with its own citation.",
        sources=[source],
    )
    firearm.cartridges.append(cartridge)
    firearm.variants.append(variant)
    db_session.commit()

    response = client.get("/api/v1/firearms/example-test-model")

    assert response.status_code == 200
    payload = response.json()
    assert payload["cartridges"][0]["name"] == cartridge.name
    assert payload["cartridges"][0]["sources"][0]["title"] == source.title
    assert payload["variants"][0]["production_start_year"] == 1926
    assert payload["variants"][0]["production_end_year"] == 1940
    assert payload["variants"][0]["sources"][0]["title"] == source.title


def test_profile_only_exposes_reviewed_or_disputed_claims(client, db_session):
    firearm = add_test_records(db_session)
    source = Source(source_type="book", title="Test archival bibliography")
    firearm.assertions.extend([
        SourceAssertion(
            source=source,
            claim_text="A verified test claim.",
            verification_status="verified",
            confidence="high",
        ),
        SourceAssertion(
            source=source,
            claim_text="An unreviewed test claim.",
            verification_status="unverified",
            confidence="unassessed",
        ),
    ])
    db_session.commit()

    response = client.get("/api/v1/firearms/example-test-model")

    assert response.status_code == 200
    claims = response.json()["assertions"]
    assert [claim["claim_text"] for claim in claims] == ["A verified test claim."]



def test_public_profile_exposes_only_approved_media_with_attribution(client, db_session):
    firearm = add_test_records(db_session)
    db_session.add_all([
        MediaAsset(
            firearm=firearm,
            title="Approved test photograph",
            asset_url="https://images.example.org/approved.jpg",
            alt_text="A test firearm profile photograph.",
            creator="Test Photographer",
            rights_holder="Test Photographer",
            license_name="CC0 1.0 Universal",
            source_url="https://commons.wikimedia.org/wiki/File:Test.jpg",
            attribution="Test Photographer; CC0 1.0 Universal.",
            review_status="approved",
        ),
        MediaAsset(
            firearm=firearm,
            title="Pending test photograph",
            asset_url="https://images.example.org/pending.jpg",
            creator="Pending Photographer",
            rights_holder="Pending Photographer",
            license_name="CC BY-SA 3.0",
            source_url="https://commons.wikimedia.org/wiki/File:Pending.jpg",
            attribution="Pending Photographer; CC BY-SA 3.0.",
            review_status="pending",
        ),
    ])
    db_session.commit()

    response = client.get("/api/v1/firearms/example-test-model")

    assert response.status_code == 200
    media = response.json()["media_assets"]
    assert len(media) == 1
    assert media[0]["title"] == "Approved test photograph"
    assert media[0]["creator"] == "Test Photographer"
    assert media[0]["license_name"] == "CC0 1.0 Universal"
    assert media[0]["source_url"].endswith("File:Test.jpg")
