from .conftest import sign_up

DRAFT = {
    "documentId": "pilot-agreement",
    "title": "Pilot Agreement: Brightloop & Northwind",
    "fields": {"parties": {}, "terms": {"Pilot Period": "90 days"}},
    "messages": [{"role": "user", "content": "A pilot with Northwind"}],
}


def test_create_then_read_a_draft(client):
    created = client.post("/api/drafts", json=DRAFT)

    assert created.status_code == 201
    draft = created.json()
    assert {k: draft[k] for k in DRAFT} == DRAFT
    assert draft["id"] and draft["createdAt"] and draft["updatedAt"]
    assert client.get(f"/api/drafts/{draft['id']}").json() == draft


def test_list_shows_summaries_most_recently_updated_first(client):
    first = client.post("/api/drafts", json=DRAFT).json()
    second = client.post("/api/drafts", json={**DRAFT, "title": "Second"}).json()
    client.put(f"/api/drafts/{first['id']}", json={**DRAFT, "title": "First, edited"})

    listed = client.get("/api/drafts").json()

    assert [d["id"] for d in listed] == [first["id"], second["id"]]
    assert listed[0]["title"] == "First, edited"
    assert listed[0]["documentName"] == "Pilot Agreement"
    assert "fields" not in listed[0] and "messages" not in listed[0]


def test_update_replaces_the_draft(client):
    draft = client.post("/api/drafts", json=DRAFT).json()
    changed = {**DRAFT, "fields": {"parties": {}, "terms": {"Pilot Period": "30 days"}}}

    updated = client.put(f"/api/drafts/{draft['id']}", json=changed).json()

    assert updated["fields"] == changed["fields"]
    assert updated["createdAt"] == draft["createdAt"]
    assert updated["updatedAt"] >= draft["updatedAt"]


def test_delete_a_draft(client):
    draft = client.post("/api/drafts", json=DRAFT).json()

    assert client.delete(f"/api/drafts/{draft['id']}").status_code == 204
    assert client.get(f"/api/drafts/{draft['id']}").status_code == 404
    assert client.get("/api/drafts").json() == []


def test_unknown_document_type_is_rejected(client):
    assert client.post("/api/drafts", json={**DRAFT, "documentId": "nope"}).status_code == 422


def test_users_only_see_their_own_drafts(client):
    mine = client.post("/api/drafts", json=DRAFT).json()
    client.post("/api/auth/signout")
    sign_up(client, email="bob@example.com", name="Bob")

    assert client.get("/api/drafts").json() == []
    assert client.get(f"/api/drafts/{mine['id']}").status_code == 404
    assert client.put(f"/api/drafts/{mine['id']}", json=DRAFT).status_code == 404
    assert client.delete(f"/api/drafts/{mine['id']}").status_code == 404


def test_drafts_require_sign_in(anon_client):
    assert anon_client.get("/api/drafts").status_code == 401
    assert anon_client.post("/api/drafts", json=DRAFT).status_code == 401


def test_oversized_drafts_are_rejected(client):
    huge = {**DRAFT, "messages": [{"role": "user", "content": "x" * 1_000_001}]}

    response = client.post("/api/drafts", json=huge)

    assert response.status_code == 422
