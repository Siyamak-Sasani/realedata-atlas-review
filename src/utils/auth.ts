/**
 * Centralized Authentication Utilities
 * 
 * This module centralizes all token access to prepare for httpOnly cookie migration.
 * 
 * CURRENT: Uses localStorage (accessible to JavaScript)
 * FUTURE: Will use httpOnly cookies (inaccessible to JavaScript, more secure)
 * 
 * When backend implements httpOnly cookies:
 * 1. Remove getToken() - token will be sent automatically with credentials: 'include'
 * 2. Update setToken() to be a no-op (backend sets cookie)
 * 3. Update removeToken() to call logout endpoint
 * 4. Add checkAuth() to verify session via API call
 */

const TOKEN_KEY = 'token';

/**
 * Storage mode for authentication tokens.
 * Set to 'cookie' when backend supports httpOnly cookies.
 */
type StorageMode = 'localStorage' | 'cookie';
const STORAGE_MODE: StorageMode = 'localStorage';

/**
 * Get the authentication token.
 * 
 * In localStorage mode: Returns token from localStorage
 * In cookie mode: Returns null (token is httpOnly, use credentials: 'include')
 */
export function getToken(): string | null {
  if (STORAGE_MODE === 'cookie') {
    // In httpOnly cookie mode, token is not accessible to JavaScript
    // API requests should use credentials: 'include' instead
    return null;
  }
  
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch (error) {
    console.error('Failed to get token from localStorage:', error);
    return null;
  }
}

/**
 * Set the authentication token.
 * 
 * In localStorage mode: Stores token in localStorage
 * In cookie mode: No-op (backend sets the cookie via Set-Cookie header)
 */
export function setToken(token: string): void {
  if (STORAGE_MODE === 'cookie') {
    // In httpOnly cookie mode, the backend sets the cookie
    // This function becomes a no-op
    return;
  }
  
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch (error) {
    console.error('Failed to set token in localStorage:', error);
  }
}

/**
 * Remove the authentication token (logout).
 * 
 * In localStorage mode: Removes token from localStorage
 * In cookie mode: Should call logout endpoint (backend clears cookie)
 */
export function removeToken(): void {
  if (STORAGE_MODE === 'cookie') {
    // In httpOnly cookie mode, call the logout endpoint
    // The endpoint will clear the cookie via Set-Cookie header
    // For now, this is handled by authStore.logout()
    return;
  }
  
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch (error) {
    console.error('Failed to remove token from localStorage:', error);
  }
}

/**
 * Check if user has a token (may or may not be valid).
 * 
 * In localStorage mode: Checks if token exists in localStorage
 * In cookie mode: Always returns true (actual auth check done via API)
 */
export function hasToken(): boolean {
  if (STORAGE_MODE === 'cookie') {
    // In httpOnly cookie mode, we can't check the cookie
    // Return true and let API calls determine auth status
    return true;
  }
  
  return !!getToken();
}

/**
 * Get Authorization header value for API requests.
 * 
 * In localStorage mode: Returns 'Bearer <token>'
 * In cookie mode: Returns null (credentials: 'include' handles auth)
 */
export function getAuthHeader(): string | null {
  const token = getToken();
  return token ? `Bearer ${token}` : null;
}

/**
 * Check if we're using httpOnly cookie mode.
 * Useful for components that need to know the auth mechanism.
 */
export function isUsingCookieAuth(): boolean {
  return STORAGE_MODE === 'cookie';
}
