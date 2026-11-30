import app.core.wikidata_import as wikidata_import
from app.core.wikidata_import import (
    WikidataFirearm,
    build_sparql_query,
    choose_category_slug,
    extract_qid,
    fetch_wikidata_records,
    parse_bindings,
    slugify,
)


def test_extract_qid_accepts_wikidata_entity_uri():
    assert extract_qid("http://www.wikidata.org/entity/Q12345") == "Q12345"
    assert extract_qid("https://example.com/Q12345") is None


def test_slugify_normalizes_spaces_and_punctuation():
    assert slugify("FN FAL (L1A1)") == "fn-fal-l1a1"


def test_parse_bindings_deduplicates_by_qid():
    bindings = [
        {
            "item": {"value": "http://www.wikidata.org/entity/Q1"},
            "itemLabel": {"value": "Example rifle"},
            "description": {"value": "A rifle model"},
            "typeLabels": {"value": "rifle|military rifle"},
            "manufacturerLabels": {"value": "Example Arms"},
            "countryLabels": {"value": "Exampleland"},
            "inception": {"value": "+1980-01-01T00:00:00Z"},
        },
        {
            "item": {"value": "http://www.wikidata.org/entity/Q1"},
            "itemLabel": {"value": "Example rifle"},
        },
    ]
    records = parse_bindings(bindings)
    assert len(records) == 1
    assert records[0].qid == "Q1"
    assert records[0].manufacturer == "Example Arms"
    assert records[0].country == "Exampleland"


def test_category_classifier_prefers_specific_subtypes():
    pistol = WikidataFirearm("Q1", "Example pistol", None, ("semi-automatic pistol",), None, None, None)
    smg = WikidataFirearm("Q2", "Example machine pistol", None, ("machine pistol",), None, None, None)
    early = WikidataFirearm("Q3", "Example musket", None, ("musket",), None, None, None)
    rifle = WikidataFirearm("Q4", "Example rifle", None, ("rifle",), None, None, None)
    assert choose_category_slug(pistol) == "pistols"
    assert choose_category_slug(smg) == "submachine-guns"
    assert choose_category_slug(early) == "early-firearms"
    assert choose_category_slug(rifle) == "rifles"



def test_filter_excludes_toys_replicas_airsoft_and_nonfunctional_items():
    records = [
        WikidataFirearm("Q20", "Toy pistol", None, ("pistol",), None, None, None),
        WikidataFirearm("Q21", "Airsoft rifle", None, ("rifle",), None, None, None),
        WikidataFirearm("Q22", "Non-functional replica revolver", None, ("revolver",), None, None, None),
        WikidataFirearm("Q23", "Naval gun display cutaway", "A non-functional cutaway", ("naval gun",), None, None, None),
        WikidataFirearm("Q24", "Springfield Model 1812", "Historical flintlock musket", ("musket",), None, None, None),
        WikidataFirearm("Q25", "Naval gun model 1885", "A functional naval gun", ("naval gun",), None, None, None),
        WikidataFirearm("Q27", "Functional replica revolver", "A functional reproduction firearm", ("revolver",), None, None, None),
        WikidataFirearm("Q28", "Decorative firearm model", "An ornamental display model", ("pistol",), None, None, None),
    ]

    included, excluded = wikidata_import.filter_firearm_records(records)

    assert {record.qid for record in included} == {"Q24", "Q25", "Q27"}
    assert {record.qid for record, _reason in excluded} == {"Q20", "Q21", "Q22", "Q23", "Q28"}


def test_filter_does_not_exclude_real_firearms_with_model_in_name():
    record = WikidataFirearm(
        "Q26", "Smith & Wesson Model 10", "A revolver", ("revolver",), None, None, None
    )

    included, excluded = wikidata_import.filter_firearm_records([record])

    assert included == [record]
    assert excluded == []


def test_sparql_builder_keeps_query_braces_and_sets_page_window():
    query = build_sparql_query(limit=200, offset=400)
    assert "{\n" in query
    assert "LIMIT 200" in query
    assert "OFFSET 400" in query
    assert "wd:Q12796" in query


def test_parse_bindings_merges_the_flat_query_fields():
    bindings = [
        {
            "item": {"value": "http://www.wikidata.org/entity/Q2"},
            "itemLabel": {"value": "Example pistol"},
            "description": {"value": "A documented pistol"},
            "typeLabel": {"value": "pistol"},
            "manufacturerLabel": {"value": "Example Arms"},
            "countryLabel": {"value": "Exampleland"},
        },
        {
            "item": {"value": "http://www.wikidata.org/entity/Q2"},
            "itemLabel": {"value": "Example pistol"},
            "typeLabel": {"value": "semi-automatic pistol"},
        },
    ]
    records = parse_bindings(bindings)
    assert len(records) == 1
    assert records[0].type_labels == ("pistol", "semi-automatic pistol")
    assert records[0].manufacturer == "Example Arms"
    assert records[0].country == "Exampleland"


def test_fetch_merges_duplicate_qid_metadata_across_pages(monkeypatch):
    pages = {
        0: [
            {
                "item": {"value": "http://www.wikidata.org/entity/Q10"},
                "itemLabel": {"value": "Example rifle"},
                "typeLabel": {"value": "rifle"},
            },
            {
                "item": {"value": "http://www.wikidata.org/entity/Q11"},
                "itemLabel": {"value": "Example pistol"},
            },
        ],
        2: [
            {
                "item": {"value": "http://www.wikidata.org/entity/Q10"},
                "itemLabel": {"value": "Example rifle"},
                "manufacturerLabel": {"value": "Example Arms"},
                "countryLabel": {"value": "Exampleland"},
            },
            {
                "item": {"value": "http://www.wikidata.org/entity/Q12"},
                "itemLabel": {"value": "Example shotgun"},
            },
        ],
    }

    monkeypatch.setattr(
        wikidata_import, "_request_page", lambda offset, limit: pages[offset]
    )
    monkeypatch.setattr(wikidata_import.time, "sleep", lambda _seconds: None)

    records = fetch_wikidata_records(limit=4, page_size=2)
    by_qid = {record.qid: record for record in records}

    assert set(by_qid) == {"Q10", "Q11", "Q12"}
    assert by_qid["Q10"].type_labels == ("rifle",)
    assert by_qid["Q10"].manufacturer == "Example Arms"
    assert by_qid["Q10"].country == "Exampleland"
