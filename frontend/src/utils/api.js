// Global centralized error handler mapping
export function handleApiError(error, response) {
  if (!response) {
    return {
      message: 'Unable to connect to the server. Check your internet connection.',
      status: 0
    };
  }

  const status = response.status;
  
  if (status === 401) {
    return { message: 'Session expired. Please login again.', status };
  }
  if (status === 403) {
    return { message: error.message || error.error || "You don't have permission to perform this action.", status };
  }
  if (status === 404) {
    return { message: error.message || error.error || 'Requested resource not found.', status };
  }
  if (status === 500) {
    return { message: error.error || error.message || 'Something went wrong. Please try again later.', status };
  }

  return { 
    message: error.error || error.message || 'Something went wrong. Please try again later.',
    status 
  };
}
const DEFAULT_RECRUITER = {
  email: 'recruiter@synapse.ai',
  password: 'recruiter123'
};
const DEFAULT_CANDIDATE = {
  email: 'candidate@talentai.com',
  password: 'candidate123'
};

// Background auto-login to mock credentials for quick start (Used by dev shortcuts)
export async function autoLogin(role) {
  const credentials = role === 'recruiter' ? DEFAULT_RECRUITER : DEFAULT_CANDIDATE;
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(credentials)
    });
    
    if (!res.ok) {
      throw new Error('Autologin failed');
    }
    
    const data = await res.json();
    // Tokens are now stored in HTTP-only cookies securely!
    // We can store user metadata in localStorage for synchronous UI rendering 
    // before /me completes, but we'll enforce server-side validation.
    localStorage.setItem('user', JSON.stringify(data.user));
    return data;
  } catch (err) {
    console.error('Auto login failed:', err);
    return null;
  }
}

// Global fetch wrapper that automatically includes cookies and handles refresh tokens
// Supports two calling conventions:
//   apiCall(url, { method, body, headers })          — options object
//   apiCall(url, 'POST', { key: value })             — shorthand (method string + data)
export async function apiCall(url, optionsOrMethod = {}, dataOrRetry = false) {
  // Detect shorthand: apiCall(url, 'POST', { ... })
  let options, isRetry;
  if (typeof optionsOrMethod === 'string') {
    const method = optionsOrMethod.toUpperCase();
    const body = dataOrRetry && typeof dataOrRetry === 'object' ? dataOrRetry : undefined;
    options = {
      method,
      ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {})
    };
    isRetry = false;
  } else {
    options = optionsOrMethod;
    isRetry = !!dataOrRetry;
  }

  const fetchOptions = {
    ...options,
    credentials: 'include' // Always send cookies
  };

  // If sending FormData (like for files), browser will automatically set Content-Type with boundary.
  // We should NOT set Content-Type to application/json if body is FormData.
  if (options.body && typeof options.body === 'string' && !fetchOptions.headers) {
      fetchOptions.headers = { 'Content-Type': 'application/json' };
  } else if (options.headers) {
      fetchOptions.headers = { ...options.headers };
  }

  try {
    const res = await fetch(url, fetchOptions);

    if (!res.ok) {
      // Token expiration / 401 handling via refresh
      if (res.status === 401 && !isRetry && url !== '/api/auth/refresh' && url !== '/api/auth/login') {
        try {
          const refreshRes = await fetch('/api/auth/refresh', {
            method: 'POST',
            credentials: 'include'
          });
          if (refreshRes.ok) {
            // Successfully refreshed cookies, retry original request
            return await apiCall(url, options, true);
          }
        } catch (refreshErr) {
          // Silently fail refresh and let the 401 bubble up
        }
      }

      let errorBody = {};
      try {
        errorBody = await res.json();
      } catch (e) {}
      throw handleApiError(errorBody, res);
    }

    return await res.json();
  } catch (err) {
    if (err.message && err.status !== undefined) {
      throw err;
    }
    throw handleApiError(err, null);
  }
}
