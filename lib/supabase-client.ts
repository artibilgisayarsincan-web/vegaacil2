import { createClient } from '@supabase/supabase-js';
import { projectId, publicAnonKey } from '../utils/supabase/info';

const supabaseUrl = `https://${projectId}.supabase.co`;

// Create singleton Supabase client for better performance
export const supabase = createClient(supabaseUrl, publicAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
  realtime: {
    enabled: true,
  }
});

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      kv_store_a25d9934: {
        Row: {
          key: string
          value: Json
          created_at?: string
        }
        Insert: {
          key: string
          value: Json
          created_at?: string
        }
        Update: {
          key: string
          value?: Json
          created_at?: string
        }
      }
    }
  }
}

// Backend availability flag - set to false to disable all backend calls
const BACKEND_ENABLED = false;

// Enhanced API request helper with complete fallback logic
export const apiRequest = async (endpoint: string, options: RequestInit = {}) => {
  // If backend is disabled, immediately throw error to trigger fallback
  if (!BACKEND_ENABLED) {
    console.log('Backend disabled, triggering fallback mode');
    throw new Error('Backend disabled - using fallback mode');
  }
  
  try {
    // Get fresh session for each request
    const session = await supabase.auth.getSession();
    const token = session.data.session?.access_token || publicAnonKey;
    
    const requestUrl = `https://${projectId}.supabase.co/functions/v1/make-server-a25d9934${endpoint}`;
    
    console.log('API Request:', {
      method: options.method || 'GET',
      url: requestUrl,
      endpoint,
      hasAuth: !!session.data.session?.access_token
    });
    
    // Quick timeout for fast fallback
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
    
    const response = await fetch(requestUrl, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'apikey': publicAnonKey,
        'x-client-info': 'avm-emergency-system',
        'Cache-Control': 'no-cache',
        ...options.headers,
      },
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API Error ${response.status}: ${errorText}`);
    }
    
    const contentType = response.headers.get('content-type');
    let jsonResponse;
    
    if (contentType && contentType.includes('application/json')) {
      jsonResponse = await response.json();
    } else {
      const text = await response.text();
      try {
        jsonResponse = JSON.parse(text);
      } catch {
        throw new Error('Server returned non-JSON response: ' + text.substring(0, 100));
      }
    }
    
    // Validate response structure
    if (!jsonResponse || typeof jsonResponse !== 'object') {
      throw new Error('Invalid response format from server');
    }
    
    console.log('API Request successful');
    return jsonResponse;
    
  } catch (error) {
    console.warn('API request failed, triggering fallback:', error.message);
    throw error;
  }
};

// Health check function to test server availability
export const checkServerHealth = async (): Promise<boolean> => {
  if (!BACKEND_ENABLED) {
    return false;
  }
  
  try {
    const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-a25d9934/health`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${publicAnonKey}`,
        'apikey': publicAnonKey,
      },
      signal: AbortSignal.timeout(3000), // 3 second timeout for quick check
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('Server health check passed:', data);
      return true;
    } else {
      console.warn('Server health check failed:', response.status, response.statusText);
      return false;
    }
  } catch (error) {
    console.warn('Server health check error:', error.message);
    return false;
  }
};

// Function to enable backend (can be called from browser console for testing)
export const enableBackend = () => {
  console.log('Backend enabled - refresh page to take effect');
  localStorage.setItem('avm_backend_enabled', 'true');
};