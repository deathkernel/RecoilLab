from app.models.entities import AdminUser, Firearm, SourceAssertion
from app.modules.json_imports.schemas import FirearmJsonFile
from app.modules.json_imports.service import commit_import, preview_import


def sample_payload() -> FirearmJsonFile:
    return FirearmJsonFile.model_validate({
        "schema_version": "1.0.0",
        "dataset_id": "test-batch",
        "title": "Test dataset",
        "record_count": 1,
        "firearms": [{
            "name": "Example Pistol",
            "slug": "example-pistol",
            "manufacturer": "Example Arms",
            "country": "Example Republic",
            "category": "Pistol",
            "introduction_year": 2001,
            "cartridges": ["Example cartridge"],
            "summary": "An example historical catalogue entry for testing imports.",
            "sources": [{
                "title": "Example reference",
                "publisher": "Test Publisher",
                "url": "https://example.org/reference",
                "license_note": "Review required",
                "claim_scope": "Model identification",
                "verification_status": "needs_editorial_verification",
            }],
        }],
    })


def test_preview_reports_valid_records_and_metadata_mismatch(db_session):
    payload = sample_payload()

    preview = preview_import(db_session, payload)

    assert preview.total == 1
    assert preview.valid == 1
    assert preview.duplicates == 0
    assert preview.can_import is True


def test_commit_import_creates_draft_with_catalogue_links_and_unverified_claim(db_session):
    actor = AdminUser(
        email="admin@example.org",
        full_name="Test Admin",
        password_hash="not-used-in-this-test",
        role="admin",
    )
    db_session.add(actor)
    db_session.flush()

    result = commit_import(db_session, sample_payload(), actor)

    firearm = db_session.query(Firearm).filter_by(slug="example-pistol").one()
    assertion = db_session.query(SourceAssertion).filter_by(firearm_id=firearm.id).one()

    assert result["imported_count"] == 1
    assert firearm.publication_status == "draft"
    assert firearm.category.name == "Pistol"
    assert firearm.manufacturer.name == "Example Arms"
    assert firearm.country.name == "Example Republic"
    assert [item.name for item in firearm.cartridges] == ["Example cartridge"]
    assert assertion.verification_status == "unverified"
    assert assertion.confidence == "unassessed"


def test_preview_marks_existing_slug_as_duplicate(db_session):
    db_session.add(Firearm(name="Existing", slug="example-pistol", publication_status="draft"))
    db_session.flush()

    preview = preview_import(db_session, sample_payload())

    assert preview.valid == 0
    assert preview.duplicates == 1
    assert preview.rows[0].status == "duplicate"


def test_commit_skips_duplicate_and_does_not_overwrite_existing_record(db_session):
    existing = Firearm(name="Existing Name", slug="example-pistol", summary="Keep this record", publication_status="draft")
    db_session.add(existing)
    db_session.flush()
    actor = AdminUser(
        email="admin@example.org",
        full_name="Test Admin",
        password_hash="not-used-in-this-test",
        role="admin",
    )
    db_session.add(actor)
    db_session.flush()

    result = commit_import(db_session, sample_payload(), actor)

    db_session.refresh(existing)
    assert result["imported_count"] == 0
    assert result["skipped_count"] == 1
    assert existing.name == "Existing Name"
    assert existing.summary == "Keep this record"
