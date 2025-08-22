import { apiRequest } from "@/lib/queryClient";

// Add JWT token to requests automatically
export function setupAuthInterceptor() {
  const originalApiRequest = apiRequest;
  
  // Override apiRequest to include auth headers
  (globalThis as any).apiRequest = async (method: string, url: string, data?: unknown) => {
    const token = localStorage.getItem('access_token');
    
    const headers: Record<string, string> = data ? { "Content-Type": "application/json" } : {};
    
    if (token && !url.includes('/auth/login')) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(url, {
      method,
      headers,
      body: data ? JSON.stringify(data) : undefined,
      credentials: "include",
    });

    // Handle 401 responses by clearing tokens and redirecting to login
    if (response.status === 401 && !url.includes('/auth/login')) {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user_info');
      window.location.href = '/login';
      throw new Error('Session expired');
    }

    if (!response.ok) {
      const text = (await response.text()) || response.statusText;
      throw new Error(`${response.status}: ${text}`);
    }

    return response;
  };
}

// Initialize auth interceptor
setupAuthInterceptor();

