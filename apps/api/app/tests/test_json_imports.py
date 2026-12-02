from app.models.entities import AdminUser, EditorialRevision, Firearm, SourceAssertion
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


def test_enrichment_preview_finds_missing_fields_and_preserves_conflicts(db_session):
    from app.modules.json_imports.service import preview_enrichment

    existing = Firearm(
        name="Example Pistol",
        slug="example-pistol",
        summary="Editor-written summary that must be preserved.",
        publication_status="published",
    )
    db_session.add(existing)
    db_session.flush()

    preview = preview_enrichment(db_session, sample_payload())

    assert preview.total == 1
    assert preview.matched == 1
    assert preview.enrichable == 1
    assert preview.not_found == 0
    row = preview.rows[0]
    assert row.status == "enrichable"
    actions = {change.field: change.action for change in row.changes}
    assert actions["summary"] == "preserve_conflict"
    assert actions["introduction_year"] == "stage_for_review"
    assert actions["manufacturer"] == "stage_for_review"
    assert actions["source:https://example.org/reference"] == "link_source"


def test_commit_enrichment_fills_only_missing_fields_and_keeps_publication_status(db_session):
    from app.modules.json_imports.service import commit_enrichment

    existing = Firearm(
        name="Example Pistol",
        slug="example-pistol",
        summary="Keep this editorial summary.",
        publication_status="draft",
    )
    db_session.add(existing)
    db_session.flush()
    actor = AdminUser(
        email="enrich@example.org",
        full_name="Enrichment Admin",
        password_hash="not-used-in-this-test",
        role="admin",
    )
    db_session.add(actor)
    db_session.flush()

    result = commit_enrichment(db_session, sample_payload(), actor)

    db_session.refresh(existing)
    assertion = db_session.query(SourceAssertion).filter_by(firearm_id=existing.id).one()
    assert result["updated_count"] == 1
    assert result["fields_added"] >= 4
    assert result["conflicts_preserved"] == 1
    assert result["sources_linked"] == 1
    assert existing.summary == "Keep this editorial summary."
    assert existing.introduction_year == 2001
    assert existing.manufacturer.name == "Example Arms"
    assert existing.country.name == "Example Republic"
    assert existing.category.name == "Pistol"
    assert [item.name for item in existing.cartridges] == ["Example cartridge"]
    assert existing.publication_status == "draft"
    assert assertion.verification_status == "unverified"
    assert assertion.confidence == "unassessed"


def test_enrichment_preview_does_not_create_missing_firearms(db_session):
    from app.modules.json_imports.service import preview_enrichment

    preview = preview_enrichment(db_session, sample_payload())

    assert preview.matched == 0
    assert preview.not_found == 1
    assert preview.enrichable == 0
    assert preview.can_enrich is False
    assert preview.rows[0].status == "not_found"


def test_enrichment_commit_is_idempotent_for_source_assertions(db_session):
    from app.modules.json_imports.service import commit_enrichment

    existing = Firearm(name="Example Pistol", slug="example-pistol", publication_status="draft")
    db_session.add(existing)
    actor = AdminUser(
        email="repeat@example.org",
        full_name="Repeat Admin",
        password_hash="not-used-in-this-test",
        role="admin",
    )
    db_session.add(actor)
    db_session.flush()

    first = commit_enrichment(db_session, sample_payload(), actor)
    second = commit_enrichment(db_session, sample_payload(), actor)

    assertions = db_session.query(SourceAssertion).filter_by(firearm_id=existing.id).all()
    assert first["sources_linked"] == 1
    assert second["sources_linked"] == 0
    assert len(assertions) == 1


def test_published_firearm_fields_are_staged_not_changed(db_session):
    from app.modules.json_imports.service import commit_enrichment, preview_enrichment

    existing = Firearm(
        name="Example Pistol",
        slug="example-pistol",
        summary="Published editorial summary.",
        publication_status="published",
    )
    db_session.add(existing)
    actor = AdminUser(
        email="published@example.org",
        full_name="Published Record Admin",
        password_hash="not-used-in-this-test",
        role="admin",
    )
    db_session.add(actor)
    db_session.flush()

    preview = preview_enrichment(db_session, sample_payload())
    actions = {change.field: change.action for change in preview.rows[0].changes}
    assert actions["introduction_year"] == "stage_for_review"

    result = commit_enrichment(db_session, sample_payload(), actor)
    db_session.refresh(existing)

    assert existing.introduction_year is None
    assert existing.summary == "Published editorial summary."
    assert existing.publication_status == "published"
    assert result["staged_for_review"] >= 1



def test_commit_import_processes_only_first_occurrence_of_duplicate_slug(db_session):
    payload = sample_payload()
    payload = payload.model_copy(update={"firearms": [payload.firearms[0], payload.firearms[0]]})
    actor = AdminUser(
        email="duplicate-batch@example.org",
        full_name="Duplicate Batch Admin",
        password_hash="not-used-in-this-test",
        role="admin",
    )
    db_session.add(actor)
    db_session.flush()

    preview = preview_import(db_session, payload)
    assert preview.valid == 1
    assert preview.duplicates == 1
    assert [row.status for row in preview.rows] == ["valid", "duplicate"]
    assert preview.warnings == [
        "record_count says 1, but the file contains 2 records."
    ]

    result = commit_import(db_session, payload, actor)

    assert result["imported_count"] == 1
    assert result["skipped_count"] == 1
    assert db_session.query(Firearm).filter_by(slug="example-pistol").count() == 1


def test_commit_import_without_source_url_does_not_create_assertion(db_session):
    payload = sample_payload()
    item = payload.firearms[0].model_copy(update={
        "sources": [{
            "title": "Unlinked reference",
            "claim_scope": "Model identification",
        }]
    })
    payload = payload.model_copy(update={"firearms": [item]})
    actor = AdminUser(
        email="no-url@example.org",
        full_name="No URL Admin",
        password_hash="not-used-in-this-test",
        role="admin",
    )
    db_session.add(actor)
    db_session.flush()

    result = commit_import(db_session, payload, actor)

    firearm = db_session.query(Firearm).filter_by(slug="example-pistol").one()
    assert result["imported_count"] == 1
    assert db_session.query(SourceAssertion).filter_by(firearm_id=firearm.id).count() == 0


def test_enrichment_preview_and_commit_skip_repeated_slug_rows(db_session):
    from app.modules.json_imports.service import commit_enrichment, preview_enrichment

    existing = Firearm(name="Example Pistol", slug="example-pistol", publication_status="draft")
    db_session.add(existing)
    actor = AdminUser(
        email="duplicate-enrichment@example.org",
        full_name="Duplicate Enrichment Admin",
        password_hash="not-used-in-this-test",
        role="admin",
    )
    db_session.add(actor)
    db_session.flush()
    payload = sample_payload()
    payload = payload.model_copy(update={"firearms": [payload.firearms[0], payload.firearms[0]]})

    preview = preview_enrichment(db_session, payload)
    assert preview.matched == 1
    assert preview.enrichable == 1
    assert preview.rows[1].status == "duplicate"

    result = commit_enrichment(db_session, payload, actor)
    assert result["updated_count"] == 1
    assert result["sources_linked"] == 1
    assert db_session.query(SourceAssertion).filter_by(firearm_id=existing.id).count() == 1


def test_repeated_enrichment_does_not_duplicate_pending_proposals(db_session):
    from app.modules.json_imports.service import commit_enrichment

    existing = Firearm(
        name="Example Pistol",
        slug="example-pistol",
        publication_status="published",
    )
    db_session.add(existing)
    actor = AdminUser(
        email="proposal-idempotency@example.org",
        full_name="Proposal Admin",
        password_hash="not-used-in-this-test",
        role="admin",
    )
    db_session.add(actor)
    db_session.flush()

    first = commit_enrichment(db_session, sample_payload(), actor)
    second = commit_enrichment(db_session, sample_payload(), actor)

    assert first["staged_for_review"] > 0
    assert second["staged_for_review"] == 0
    proposals = [
        proposal
        for revision in existing.revisions
        if revision.action == "json_enriched" and isinstance(revision.changes, dict)
        for proposal in revision.changes.get("pending_proposals", [])
    ]
    assert len(proposals) == first["staged_for_review"]



def test_cleanup_preview_only_selects_records_from_requested_import_batch(db_session):
    from app.modules.json_imports.service import list_cleanup_batches, preview_seed_cleanup

    seed_one = Firearm(name="Seed One", slug="seed-one", publication_status="draft")
    seed_two = Firearm(name="Seed Two", slug="seed-two", publication_status="published")
    unrelated = Firearm(name="Unrelated", slug="unrelated", publication_status="draft")
    db_session.add_all([seed_one, seed_two, unrelated])
    db_session.flush()
    db_session.add_all([
        EditorialRevision(
            firearm_id=seed_one.id, action="json_imported",
            changes={"dataset_id": "recoillab-seed-v1"},
        ),
        EditorialRevision(
            firearm_id=seed_two.id, action="json_imported",
            changes={"dataset_id": "recoillab-seed-v1"},
        ),
        EditorialRevision(
            firearm_id=unrelated.id, action="json_imported",
            changes={"dataset_id": "another-batch"},
        ),
    ])
    db_session.flush()

    batches = list_cleanup_batches(db_session)
    preview = preview_seed_cleanup(db_session, "recoillab-seed-v1")

    assert [(item.dataset_id, item.record_count) for item in batches] == [
        ("another-batch", 1), ("recoillab-seed-v1", 2)
    ]
    assert preview.total == 2
    assert preview.deletable == 1
    assert preview.blocked == 1
    assert {item.slug for item in preview.records} == {"seed-one", "seed-two"}
    assert any("Non-draft" in warning for warning in preview.warnings)
    assert db_session.query(Firearm).filter_by(slug="unrelated").count() == 1


def test_cleanup_preview_does_not_delete_anything(db_session):
    from app.modules.json_imports.service import preview_seed_cleanup

    firearm = Firearm(name="Seed Record", slug="seed-record", publication_status="draft")
    db_session.add(firearm)
    db_session.flush()
    db_session.add(EditorialRevision(
        firearm_id=firearm.id, action="json_imported",
        changes={"dataset_id": "seed-preview-only"},
    ))
    db_session.flush()

    preview = preview_seed_cleanup(db_session, "seed-preview-only")

    assert preview.deletable == 1
    assert db_session.query(Firearm).filter_by(id=firearm.id).count() == 1
