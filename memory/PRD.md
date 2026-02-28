# Vitalize - Community-Driven Fitness & Wellness Platform

## Overview
Vitalize is a cross-platform mobile application connecting athletes, coaches, yoga instructors, meditation guides, and wellness enthusiasts. Users can discover, host, or join physical and mental wellness sessions.

## Tech Stack
- **Frontend**: React Native + Expo (managed workflow), TypeScript, Expo Router
- **Backend**: FastAPI (Python), MongoDB (Motor async driver)
- **Auth**: JWT-based email/password authentication
- **Payments**: MOCKED (no real payment integration)

## User Roles
1. **Participant**: Browse, book, and join sessions. Follow coaches.
2. **Coach/Instructor**: Create/manage sessions, view dashboard & earnings.

## V1 Features Implemented
- [x] JWT Authentication (signup, login, profile update)
- [x] Session Discovery with category filters
- [x] Session Detail with booking, interest, reviews
- [x] Session Creation (Coach flow)
- [x] Booking system (mock payments)
- [x] Community Feed (posts, likes, comments)
- [x] In-app Messaging (conversations + messages)
- [x] Notifications Center
- [x] Coach Dashboard (stats, sessions, reviews)
- [x] User Profiles (participant & coach)
- [x] Follow/Unfollow system
- [x] Ratings & Reviews
- [x] Search & Filter sessions
- [x] Seed data (3 coaches, 2 participants, 6 sessions, posts, bookings)

## Demo Accounts
| Role | Email | Password |
|------|-------|----------|
| Participant | alex@test.com | password123 |
| Participant | emma@test.com | password123 |
| Coach | sarah@vitalize.com | password123 |
| Coach | mike@vitalize.com | password123 |
| Coach | priya@vitalize.com | password123 |

## API Endpoints
### Auth
- POST `/api/auth/signup` - Register new user
- POST `/api/auth/login` - Login
- GET `/api/auth/me` - Get current user
- PUT `/api/auth/profile` - Update profile

### Sessions
- GET `/api/sessions` - List sessions (filters: category, venue_type, skill_level, price_max, search)
- POST `/api/sessions` - Create session (coach only)
- GET `/api/sessions/{id}` - Session detail
- POST `/api/sessions/{id}/book` - Book session
- POST `/api/sessions/{id}/interest` - Toggle interest
- POST `/api/sessions/{id}/review` - Add review

### Community
- GET `/api/posts` - List posts
- POST `/api/posts` - Create post
- POST `/api/posts/{id}/like` - Toggle like
- GET `/api/posts/{id}/comments` - Get comments
- POST `/api/posts/{id}/comment` - Add comment

### Social
- GET `/api/users/{id}` - User profile
- POST `/api/users/{id}/follow` - Toggle follow

### Messaging
- GET `/api/conversations` - List conversations
- POST `/api/conversations` - Create conversation
- GET `/api/conversations/{id}/messages` - Get messages
- POST `/api/conversations/{id}/messages` - Send message

### Other
- GET `/api/notifications` - List notifications
- PUT `/api/notifications/read-all` - Mark all read
- GET `/api/coach/dashboard` - Coach dashboard
- GET `/api/coach/sessions` - Coach's sessions
- GET `/api/categories` - Categories list
- GET `/api/bookings` - User's bookings

## Screens
Login, Signup, Onboarding, Home Feed, Search, Community, Messages, Profile, Session Detail, Create Session, Chat, Notifications, Edit Profile, Coach Dashboard, Booking/Checkout, User Profile

## Deferred to V2
- Social login (Google, Apple)
- Real payment integration (Stripe)
- Live streaming, subscriptions
- AI recommendations
- Wearable integration
- Dark mode
