from app.modules.external_sources import service


def test_wikidata_search_normalizes_entity(monkeypatch):
    monkeypatch.setattr(
        service,
        "_get_json",
        lambda _url: {
            "search": [{
                "id": "Q123",
                "label": "Example Pistol",
                "description": "A fictional catalogue entry",
            }]
        },
    )

    results = service.search_wikidata("Example Pistol", 5)

    assert results[0]["external_id"] == "Q123"
    assert results[0]["license"].startswith("CC0")
    assert results[0]["url"].endswith("/Q123")


def test_commons_search_preserves_media_rights_metadata(monkeypatch):
    monkeypatch.setattr(
        service,
        "_get_json",
        lambda _url: {
            "query": {
                "pages": {
                    "1": {
                        "pageid": 1,
                        "title": "File:Example.jpg",
                        "imageinfo": [{
                            "url": "https://upload.wikimedia.org/example.jpg",
                            "descriptionurl": "https://commons.wikimedia.org/wiki/File:Example.jpg",
                            "extmetadata": {
                                "Artist": {"value": "Example Author"},
                                "LicenseShortName": {"value": "CC BY-SA 4.0"},
                            },
                        }],
                    }
                }
            }
        },
    )

    result = service.search_commons("Example", 5)[0]

    assert result["creator"] == "Example Author"
    assert result["license"] == "CC BY-SA 4.0"
    assert result["source_url"].startswith("https://commons.wikimedia.org/")


def test_provider_registry_includes_free_and_optional_sources(monkeypatch):
    monkeypatch.setattr(service.settings, "gunspec_api_key", None)

    providers = {item["id"]: item for item in service.list_providers()}

    assert {"wikidata", "wikimedia_commons", "wikipedia", "internet_archive",
            "github_datasets", "gunspec"} <= providers.keys()
    assert providers["gunspec"]["status"] == "needs_api_key"


def test_unknown_provider_is_rejected():
    try:
        service.search_sources("unknown", "test")
    except ValueError as exc:
        assert "Unsupported provider" in str(exc)
    else:
        raise AssertionError("Unknown providers must not be queried")
