# Database Direction

The intended normalized domain includes:

| Entity | Purpose |
| --- | --- |
| firearms | Stable model identity |
| manufacturers | Organizations that designed or produced models |
| designers | Attributed individuals and teams |
| categories | Controlled classification vocabulary |
| countries | Origin and historical country references |
| variants | Distinct documented variants |
| cartridges | High-level cartridge identity and references |
| historical_events | Dated events connected to models or organizations |
| sources | Bibliographic and archival references |
| source_assertions | Claim-level evidence and page/section references |
| media_assets | Images, attribution and rights metadata |
| revisions | Editorial history and review decisions |

Do not store a complete article as one unstructured field. Long-form sections and claim-level citations should be modeled so articles remain auditable and maintainable.
