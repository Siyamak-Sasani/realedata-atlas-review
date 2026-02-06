# realedata.ai Super Dash Admin Dashboard

> **Code Review Repository for Atlas AI Audit**

## Overview

Super Dash is the admin dashboard for [realedata.ai](https://realedata.ai) - a UAE real estate platform featuring 13,000+ property listings, AI-powered scoring, and comprehensive market intelligence.

This repository contains the frontend admin dashboard code for Atlas AI to conduct a comprehensive code review and audit.

## Tech Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| React | 18.3.1 | UI Framework |
| TypeScript | 5.9.3 | Type Safety |
| Vite | 7.1.7 | Build Tool |
| React Router | 7.9.3 | Routing |
| TanStack Query | 5.90.2 | Data Fetching |
| TanStack Table | 8.21.3 | Data Tables |
| Zustand | 5.0.8 | State Management |
| Tailwind CSS | 3.4.18 | Styling |
| Axios | 1.12.2 | HTTP Client |
| Lucide React | 0.545.0 | Icons |

## Project Structure

```
src/
├── App.tsx              # Main app component with routing
├── main.tsx             # Entry point
├── components/          # Reusable UI components
│   ├── layout/          # Layout components (Sidebar, TopBar, DashboardLayout)
│   ├── BulkActionBar.tsx
│   ├── BulkEditModal.tsx
│   ├── NotificationsPanel.tsx
│   ├── ProtectedRoute.tsx
│   └── ... (14 more components)
├── pages/               # Route pages (26 pages)
│   ├── LoginPage.tsx
│   ├── DashboardPage.tsx
│   ├── Listings.tsx
│   ├── DevelopersPage.tsx
│   ├── AtlasMatcher.tsx
│   └── ... (21 more pages)
├── services/            # API service layer
│   ├── api.ts           # Main API client
│   └── locationApi.ts   # Location-specific APIs
├── store/               # State management
│   └── authStore.ts     # Authentication state (Zustand)
├── hooks/               # Custom React hooks
│   ├── useBulkOperations.ts
│   ├── useKeyboardShortcuts.ts
│   └── useWebSocket.tsx
├── types/               # TypeScript type definitions
│   └── index.ts
├── data/                # Static data
│   └── developers.ts    # Developer master list
└── utils/               # Utility functions
    └── exportUtils.ts
```

## Key Features to Audit

### Authentication & Authorization
- `src/pages/LoginPage.tsx` - Login flow
- `src/store/authStore.ts` - Auth state management
- `src/components/ProtectedRoute.tsx` - Route protection

### Core Pages
- `src/pages/DashboardPage.tsx` - Main dashboard
- `src/pages/Listings.tsx` - Property listings (main workhorse)
- `src/pages/DevelopersPage.tsx` - Developer management
- `src/pages/AtlasMatcher.tsx` - AI property matching

### API Layer
- `src/services/api.ts` - All API calls to backend
- `src/services/locationApi.ts` - Location services

### State Management
- `src/store/authStore.ts` - Zustand store for auth

## How to Run Locally

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

**Note:** Requires backend API at `https://realedata.ai/api/v1/` or configure in `src/services/api.ts`.

## Audit Scope for Atlas

Please review and document findings for:

1. **Security**
   - Authentication flow vulnerabilities
   - API key/token handling
   - XSS prevention
   - Input validation/sanitization

2. **Routes & Navigation**
   - All routes documented
   - Protected route coverage
   - Navigation consistency

3. **Components**
   - Component quality
   - Prop validation
   - Error boundaries
   - Accessibility (a11y)

4. **Forms & User Input**
   - Form validation
   - Error handling
   - UX consistency

5. **API Integration**
   - Error handling
   - Loading states
   - Data caching

6. **Code Quality**
   - TypeScript usage
   - Code organization
   - Performance issues
   - Dead code

## Output

Please document all findings in `ATLAS_FINDINGS.md` with:
- Severity rating (Critical/High/Medium/Low)
- File and line references
- Recommended fixes with code examples

---

**Repository Purpose:** Atlas AI Code Review  
**Created:** 2026-02-06  
**Owner:** Dr. Siyamak Sasani
