EMPTY_PARTY = {"name": "", "title": "", "company": "", "noticeAddress": ""}

# A blank Mutual NDA as the frontend sends it (camelCase, like NdaFormData).
FIELDS = {
    "purpose": "Evaluating whether to enter into a business relationship with the other party.",
    "effectiveDate": "2026-12-01",
    "mndaTermType": "expires",
    "mndaTermYears": 1,
    "confidentialityType": "years",
    "confidentialityYears": 1,
    "governingLaw": "",
    "jurisdiction": "",
    "modifications": "",
    "party1": EMPTY_PARTY,
    "party2": EMPTY_PARTY,
}
