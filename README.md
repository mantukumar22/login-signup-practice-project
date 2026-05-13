# 🔐 Full-Stack Authentication System

> React + Node.js + Express + MongoDB + JWT

A complete authentication system built from scratch — signup, login, protected routes, JWT access tokens, refresh tokens, and a profile dashboard.

---

## 📁 Project Structure

```
auth-system/
├── backend/
│   ├── config/
│   │   └── db.js                  # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js      # signup, login, refresh, logout logic
│   │   └── userController.js      # getProfile, updateProfile logic
│   ├── middleware/
│   │   └── authMiddleware.js      # JWT verification for protected routes
│   ├── models/
│   │   └── User.js                # Mongoose schema (name, email, password, refreshToken)
│   ├── routes/
│   │   ├── authRoutes.js          # /api/auth/*
│   │   └── userRoutes.js          # /api/user/* (protected)
│   ├── .env                       # Environment variables (never commit this)
│   └── server.js                  # Express app entry point
│
└── frontend/
    ├── src/
    │   ├── api/
    │   │   └── axios.js           # Axios instance + interceptors
    │   ├── context/
    │   │   └── AuthContext.jsx    # Global auth state (user, login, logout, loading)
    │   ├── components/
    │   │   ├── LoginForm.jsx
    │   │   ├── SignupForm.jsx
    │   │   ├── ProtectedRoute.jsx # Blocks unauthenticated users
    │   │   └── PublicRoute.jsx    # Blocks logged-in users from /login
    │   ├── pages/
    │   │   └── Dashboard.jsx      # Profile view + edit
    │   └── App.jsx                # Routes setup
    └── main.jsx
```

---

## ⚙️ Environment Variables

Create a `.env` file inside the `backend/` folder:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/authdb
JWT_SECRET=your_super_secret_key_here
JWT_REFRESH_SECRET=your_refresh_secret_here
ACCESS_TOKEN_EXPIRE=15m
REFRESH_TOKEN_EXPIRE=7d
FRONTEND_URL=http://localhost:5173
```

> ⚠️ **Critical rule:** Every variable name in `.env` must match EXACTLY what `process.env.X` reads in your code. One typo (like `JWT_ACCESS_SECRET` vs `JWT_SECRET`) silently breaks everything.

---

## 🚀 How to Run

```bash
# Terminal 1 — Backend
cd backend
npm install
npm run dev

# Terminal 2 — Frontend
cd frontend
npm install
npm run dev
```

Backend runs on `http://localhost:5000`
Frontend runs on `http://localhost:5173`

---

## 🗺️ API Endpoints

| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| POST | `/api/auth/signup` | ❌ | Register new user |
| POST | `/api/auth/login` | ❌ | Login, returns access token |
| POST | `/api/auth/refresh` | ❌ (uses cookie) | Get new access token |
| POST | `/api/auth/logout` | ❌ | Clear refresh token |
| GET | `/api/user/profile` | ✅ | Get logged-in user profile |
| PUT | `/api/user/profile` | ✅ | Update name/bio |

---

## 🔄 How JWT Auth Works (The Mental Model)

```
1. User logs in
   → Server verifies password with bcrypt
   → Server creates TWO tokens:
        Access Token  (short-lived: 15 min) ← sent in response body
        Refresh Token (long-lived: 7 days)  ← sent as httpOnly cookie

2. Frontend stores access token in localStorage
   → Attached to every request as: Authorization: Bearer <token>

3. When access token expires (15 min later)
   → Backend returns 401
   → Axios interceptor catches it automatically
   → Interceptor calls POST /auth/refresh using the cookie
   → Gets a new access token
   → Retries the original request

4. User logs out
   → Refresh token deleted from DB
   → Cookie cleared
   → localStorage cleared
```

---

## 🧱 Key Concepts — What Beginners Must Remember

### 1. Never store sensitive data in JWTs
A JWT is base64 encoded, not encrypted. Anyone can decode it. Never put passwords, card numbers, or private data inside a token payload.

```js
// ✅ Only store the user ID
jwt.sign({ id: user._id }, secret, { expiresIn: '15m' });

// ❌ Never do this
jwt.sign({ password: user.password, creditCard: '...' }, secret);
```

---

### 2. Two tokens serve different purposes

| | Access Token | Refresh Token |
|---|---|---|
| Lifespan | Short (15 min) | Long (7 days) |
| Stored in | localStorage | httpOnly cookie |
| Used for | Every API request | Only to get a new access token |
| Can be stolen by JS? | Yes (XSS risk) | No (httpOnly blocks JS access) |

> The access token is short-lived so if it's stolen, damage is limited. The refresh token is in an httpOnly cookie so JavaScript can't read it.

---

### 3. Always hash passwords — never store plain text

```js
// ✅ bcrypt hashes the password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// ✅ Compare safely (never compare plain text to plain text)
userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};
```

---

### 4. CORS must allow credentials if you use cookies

```js
// ✅ Correct — credentials:true required for cookies
app.use(cors({
  origin: 'http://localhost:5173',  // exact origin, not '*'
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ❌ This will silently block your refresh token cookie
app.use(cors({ origin: '*', credentials: true }));
// You cannot use wildcard '*' with credentials:true
```

---

### 5. `dotenv` must be the very first line

```js
require('dotenv').config(); // ← Line 1, before any imports that use process.env

const express = require('express'); // ← These come after
```

If any import runs before `dotenv.config()`, it reads `process.env` before variables are loaded and gets `undefined`.

---

### 6. AuthContext is the single source of truth

```
✅ Load user once — in AuthContext's useEffect on app mount
❌ Don't fetch /user/profile again in every component that needs user data

Components read from context:
const { user, login, logout, loading } = useAuth();
```

If multiple components each fetch the profile independently, you get race conditions where the first request goes out before the token is ready.

---

### 7. Always wait for auth to load before rendering routes

```jsx
// ✅ Correct
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div>Loading...</div>;  // wait!
  return user ? children : <Navigate to="/login" />;
}

// ❌ Wrong — snaps to /login before auth state is restored
function ProtectedRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" />;
}
```

Without the loading check, the user state is `null` for a split second on every page refresh, causing the dashboard to flash then redirect to login.

---

### 8. Axios interceptors handle token refresh automatically

```
Request interceptor  → attaches token to every request
Response interceptor → catches 401, refreshes token, retries request

You write this ONCE in axios.js.
Every api.get() / api.post() in your app benefits automatically.
No manual token handling needed in individual components.
```

---

### 9. httpOnly cookies cannot be read by JavaScript

```js
// Backend sets the cookie like this:
res.cookie('refreshToken', token, {
  httpOnly: true,   // ← JS cannot access document.cookie for this
  secure: false,    // set true in production (requires HTTPS)
  sameSite: 'strict',
});

// Frontend never reads it — the browser sends it automatically
// with every request that has: withCredentials: true
```

---

### 10. Variable name mismatches silently break everything

This was the most common bug in this project:

```js
// .env
JWT_SECRET=mysecret
JWT_REFRESH_SECRET=myrefreshsecret

// authController.js (signing)
jwt.sign({ id }, process.env.JWT_SECRET, ...)         // ✅
jwt.sign({ id }, process.env.JWT_REFRESH_SECRET, ...) // ✅

// authMiddleware.js (verifying)
jwt.verify(token, process.env.JWT_SECRET)             // ✅

// ❌ Any of these will return undefined and silently break:
process.env.JWT_ACCESS_SECRET     // doesn't exist in .env
process.env.JWT_EXPIRES_SECRET    // doesn't exist in .env
process.env.ACCESS_TOKEN_EXPIRES  // has extra S, doesn't match
```

Rule: sign and verify must use the SAME secret. That secret must exist in `.env` with the EXACT same name.

---

## 🐛 Bugs Encountered and Fixed

| Bug | Cause | Fix |
|-----|-------|-----|
| Dashboard flashes then redirects to login | `user` was `null` before auth restored | Added `loading` state to `AuthContext`, block render until resolved |
| `secret or public key must be provided` | `JWT_REFRESH_SECRET` was `undefined` | Fixed env variable name mismatch (`JWT_EXPIRES_SECRET` → `JWT_REFRESH_SECRET`) |
| `argument handler must be a function` | Route imported `refresh` but controller exported `refreshToken` | Made import and export names match exactly |
| `ReferenceError: user is not defined` | Debug log ran before `User.findById()` awaited | Moved log line after the await |
| `Profile fetch failed: undefined` | CORS blocked the request (no `response` object = network error) | Added `methods` and `allowedHeaders` to CORS config, fixed port from 3000 to 5173 |
| 401 on profile fetch | Two `module.exports` in middleware (second overwrote first) | Kept only one `module.exports` |
| Token was `NONE` on first render | Dashboard had its own `useEffect` fetching profile before token was ready | Removed the fetch from Dashboard, used `user` from AuthContext directly |

---

## ✅ Pre-Submission Checklist

- [ ] Passwords are hashed with bcrypt (not stored as plain text)
- [ ] JWT access token expires in 15 minutes
- [ ] Refresh token stored as httpOnly cookie, saved in DB
- [ ] Protected backend routes use `authMiddleware`
- [ ] Protected frontend routes use `ProtectedRoute`
- [ ] `loading` state prevents flash-redirect on page refresh
- [ ] Axios interceptor auto-refreshes expired tokens
- [ ] CORS configured with exact origin and `credentials: true`
- [ ] `.env` is in `.gitignore` and never committed
- [ ] All `console.log` debug lines removed before submission

---

## 📚 Concepts to Study Next

- **Refresh token rotation** — issue a new refresh token on every refresh (invalidates old ones)
- **Token blacklisting** — store invalidated tokens in Redis to prevent reuse after logout
- **Email verification** — confirm user email before allowing login
- **Password reset flow** — forgot password with time-limited reset link
- **Rate limiting** — prevent brute force on `/auth/login` with `express-rate-limit`
- **HTTPS in production** — set `secure: true` on cookies, use SSL certificates
- **Role-based access control (RBAC)** — admin vs user permissions

---

*Built as part of a full-stack development learning project.*