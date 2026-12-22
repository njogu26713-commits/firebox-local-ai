from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health_is_real_service_status():
    response = client.get('/api/health')
    assert response.status_code == 200
    payload = response.json()
    assert payload['status'] == ('ok' if payload['ollama'] and payload['mongodb'] else 'degraded')
    assert isinstance(payload['ollama'], bool)
    assert isinstance(payload['mongodb'], bool)
    assert payload['mode'] == 'local'

def test_assessment_requires_explicit_authorization():
    response = client.post('/api/assessments', json={'domain': 'example.com', 'authorization_confirmed': False})
    assert response.status_code == 400
    assert 'authorization' in response.json()['detail'].lower()

def test_assessment_rejects_url_path():
    response = client.post('/api/assessments', json={'domain': 'example.com/admin', 'authorization_confirmed': True})
    assert response.status_code == 400
