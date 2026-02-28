"""
Backend API Tests for Vitalize Platform
Tests all core endpoints: auth, sessions, bookings, posts, conversations, notifications, categories
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('EXPO_PUBLIC_BACKEND_URL', 'https://fitness-hub-396.preview.emergentagent.com').rstrip('/')

@pytest.fixture
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session

@pytest.fixture
def auth_token(api_client):
    """Get auth token by logging in as alex@test.com"""
    response = api_client.post(f"{BASE_URL}/api/auth/login", json={
        "email": "alex@test.com",
        "password": "password123"
    })
    assert response.status_code == 200
    data = response.json()
    return data["token"]

@pytest.fixture
def auth_headers(auth_token):
    """Auth headers with bearer token"""
    return {"Authorization": f"Bearer {auth_token}"}

class TestAuth:
    """Authentication endpoint tests"""
    
    def test_signup_new_user(self, api_client):
        """Test POST /api/auth/signup - create new user"""
        import random
        random_email = f"TEST_newuser{random.randint(1000, 9999)}@test.com"
        
        response = api_client.post(f"{BASE_URL}/api/auth/signup", json={
            "email": random_email,
            "password": "testpass123",
            "name": "Test User",
            "role": "participant"
        })
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        # Validate response structure and data
        assert "token" in data, "Response should contain token"
        assert "user" in data, "Response should contain user object"
        assert data["user"]["email"] == random_email
        assert data["user"]["name"] == "Test User"
        assert data["user"]["role"] == "participant"
        assert "id" in data["user"]
        
        # Verify user was persisted by logging in
        login_response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": random_email,
            "password": "testpass123"
        })
        assert login_response.status_code == 200
        login_data = login_response.json()
        assert login_data["user"]["id"] == data["user"]["id"]
    
    def test_login_success(self, api_client):
        """Test POST /api/auth/login - login with alex@test.com"""
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": "alex@test.com",
            "password": "password123"
        })
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        # Validate response structure and data
        assert "token" in data, "Response should contain token"
        assert "user" in data, "Response should contain user object"
        assert data["user"]["email"] == "alex@test.com"
        assert data["user"]["name"] == "Alex Rivera"
        assert data["user"]["role"] == "participant"
        assert len(data["token"]) > 0, "Token should not be empty"
    
    def test_login_invalid_credentials(self, api_client):
        """Test login with wrong password"""
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "email": "alex@test.com",
            "password": "wrongpassword"
        })
        assert response.status_code == 401

class TestSessions:
    """Session endpoint tests"""
    
    def test_get_sessions_list(self, api_client, auth_headers):
        """Test GET /api/sessions - list all sessions (requires auth token)"""
        response = api_client.get(f"{BASE_URL}/api/sessions", headers=auth_headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        # Validate response is a list
        assert isinstance(data, list), "Response should be a list of sessions"
        assert len(data) > 0, "Should have seed sessions"
        
        # Validate session structure
        session = data[0]
        assert "id" in session
        assert "title" in session
        assert "category" in session
        assert "coach" in session
        assert "coach_id" in session
        assert "date" in session
        assert "time" in session
        assert "bookings_count" in session
        
        # Coach object should be populated
        assert session["coach"] is not None
        assert "name" in session["coach"]
    
    def test_get_session_detail(self, api_client, auth_headers):
        """Test GET /api/sessions/{id} - get session detail for session-1"""
        response = api_client.get(f"{BASE_URL}/api/sessions/session-1", headers=auth_headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        # Validate session details
        assert data["id"] == "session-1"
        assert data["title"] == "Morning Vinyasa Flow"
        assert data["coach_id"] == "coach-1"
        assert "coach" in data
        assert data["coach"]["name"] == "Sarah Chen"
        assert "user_booked" in data
        assert "user_interested" in data
        assert "reviews" in data
        assert isinstance(data["reviews"], list)
    
    def test_book_session(self, api_client, auth_headers):
        """Test POST /api/sessions/{id}/book - book a session"""
        # First check if already booked (cleanup from previous tests)
        bookings_response = api_client.get(f"{BASE_URL}/api/bookings", headers=auth_headers)
        existing_bookings = bookings_response.json()
        
        # Try booking session-2 (HIIT Bootcamp) instead of session-1 to avoid conflicts
        test_session_id = "session-2"
        already_booked = any(b.get("session_id") == test_session_id for b in existing_bookings)
        
        if already_booked:
            pytest.skip(f"Session {test_session_id} already booked by test user")
        
        response = api_client.post(f"{BASE_URL}/api/sessions/{test_session_id}/book", headers=auth_headers)
        
        # Should return 200 or 400 if already booked
        assert response.status_code in [200, 400], f"Expected 200 or 400, got {response.status_code}: {response.text}"
        
        if response.status_code == 200:
            data = response.json()
            assert "id" in data, "Booking should have an id"
            assert data["session_id"] == test_session_id
            assert data["status"] == "confirmed"
            assert "payment_status" in data
            
            # Verify booking persisted by fetching user's bookings
            verify_response = api_client.get(f"{BASE_URL}/api/bookings", headers=auth_headers)
            assert verify_response.status_code == 200
            bookings = verify_response.json()
            assert any(b["session_id"] == test_session_id for b in bookings), "Booking should appear in user's bookings"

class TestBookings:
    """Booking endpoint tests"""
    
    def test_get_user_bookings(self, api_client, auth_headers):
        """Test GET /api/bookings - list user's bookings"""
        response = api_client.get(f"{BASE_URL}/api/bookings", headers=auth_headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        # Validate response structure
        assert isinstance(data, list), "Response should be a list of bookings"
        
        if len(data) > 0:
            booking = data[0]
            assert "id" in booking
            assert "session_id" in booking
            assert "user_id" in booking
            assert "status" in booking
            assert "session" in booking
            
            # Session should be populated
            assert booking["session"] is not None
            assert "title" in booking["session"]
            assert "coach" in booking["session"]

class TestPosts:
    """Community posts endpoint tests"""
    
    def test_get_posts(self, api_client):
        """Test GET /api/posts - get community posts"""
        response = api_client.get(f"{BASE_URL}/api/posts")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        # Validate response structure
        assert isinstance(data, list), "Response should be a list of posts"
        assert len(data) > 0, "Should have seed posts"
        
        # Validate post structure
        post = data[0]
        assert "id" in post
        assert "content" in post
        assert "user_id" in post
        assert "likes_count" in post
        assert "comments_count" in post
        assert "author" in post
        
        # Author should be populated
        assert post["author"] is not None
        assert "name" in post["author"]
    
    def test_like_post(self, api_client, auth_headers):
        """Test POST /api/posts/{id}/like - like a post"""
        # Get first post
        posts_response = api_client.get(f"{BASE_URL}/api/posts")
        posts = posts_response.json()
        post_id = posts[0]["id"]
        
        # Like the post (toggle)
        response = api_client.post(f"{BASE_URL}/api/posts/{post_id}/like", headers=auth_headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        # Validate response
        assert "liked" in data
        assert isinstance(data["liked"], bool)

class TestConversations:
    """Messaging endpoint tests"""
    
    def test_get_conversations(self, api_client, auth_headers):
        """Test GET /api/conversations - get conversations"""
        response = api_client.get(f"{BASE_URL}/api/conversations", headers=auth_headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        # Validate response structure
        assert isinstance(data, list), "Response should be a list of conversations"
        
        if len(data) > 0:
            conv = data[0]
            assert "id" in conv
            assert "participants" in conv
            assert "last_message" in conv
            assert "unread_count" in conv
            assert "other_user" in conv
            
            # Other user should be populated
            if conv["other_user"]:
                assert "name" in conv["other_user"]

class TestNotifications:
    """Notification endpoint tests"""
    
    def test_get_notifications(self, api_client, auth_headers):
        """Test GET /api/notifications - get notifications"""
        response = api_client.get(f"{BASE_URL}/api/notifications", headers=auth_headers)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        # Validate response structure
        assert isinstance(data, list), "Response should be a list of notifications"
        
        if len(data) > 0:
            notif = data[0]
            assert "id" in notif
            assert "type" in notif
            assert "title" in notif
            assert "message" in notif
            assert "read" in notif
            assert isinstance(notif["read"], bool)

class TestCategories:
    """Categories endpoint tests"""
    
    def test_get_categories(self, api_client):
        """Test GET /api/categories - get categories list"""
        response = api_client.get(f"{BASE_URL}/api/categories")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        # Validate response structure
        assert isinstance(data, list), "Response should be a list of categories"
        assert len(data) > 0, "Should have categories"
        
        # Validate category structure
        category = data[0]
        assert "id" in category
        assert "name" in category
        assert "icon" in category
        assert "color" in category
        
        # Verify expected categories exist
        category_ids = [c["id"] for c in data]
        assert "yoga" in category_ids
        assert "meditation" in category_ids
        assert "gym" in category_ids
