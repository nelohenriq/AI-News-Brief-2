import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, AxiosError } from 'axios';

export interface ApiConfig {
  baseURL: string;
  timeout: number;
  retries: number;
  retryDelay: number;
}

export interface RequestConfig extends AxiosRequestConfig {
  retries?: number;
  retryDelay?: number;
}

export interface ApiResponse<T = any> {
  data: T;
  success: boolean;
  message?: string;
  errors?: string[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  meta?: Record<string, any>;
}

export interface ApiError {
  message: string;
  code: string;
  status: number;
  details?: any;
}

class ApiClient {
  private client: AxiosInstance;
  private config: ApiConfig;

  constructor(config: Partial<ApiConfig> = {}) {
    this.config = {
      baseURL: config.baseURL || process.env.REACT_APP_API_URL || 'http://localhost:3001/api',
      timeout: config.timeout || 10000,
      retries: config.retries || 3,
      retryDelay: config.retryDelay || 1000,
    };

    this.client = axios.create({
      baseURL: this.config.baseURL,
      timeout: this.config.timeout,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        // Add auth token if available
        const token = localStorage.getItem('authToken');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }

        // Add request timestamp
        config.headers['X-Request-Time'] = Date.now().toString();

        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response: AxiosResponse) => {
        // Transform response to our ApiResponse format
        const apiResponse: ApiResponse = {
          data: response.data.data,
          success: response.data.success ?? true,
          message: response.data.message,
          errors: response.data.errors,
          pagination: response.data.pagination,
          meta: response.data.meta,
        };

        // Replace response data with our transformed format
        response.data = apiResponse;

        return response;
      },
      async (error: AxiosError) => {
        return this.handleError(error);
      }
    );
  }

  private async handleError(error: AxiosError): Promise<never> {
    const apiError: ApiError = {
      message: error.message,
      code: error.code || 'UNKNOWN_ERROR',
      status: error.response?.status || 0,
      details: error.response?.data,
    };

    // Handle specific error types
    const status = error.response?.status;
    if (status === 401) {
      // Unauthorized - redirect to login or refresh token
      this.handleUnauthorized();
    } else if (status === 403) {
      // Forbidden
      apiError.message = 'Access denied';
    } else if (status === 404) {
      // Not found
      apiError.message = 'Resource not found';
    } else if (status === 429) {
      // Rate limited
      apiError.message = 'Too many requests. Please try again later.';
    } else if (status && status >= 500) {
      // Server error
      apiError.message = 'Server error. Please try again later.';
    }

    throw apiError;
  }

  private handleUnauthorized() {
    // Clear auth token and redirect to login
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');

    // Dispatch logout action if Redux is available
    if (window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
  }

  private async retryRequest(error: AxiosError, retries: number, delay: number): Promise<any> {
    for (let i = 0; i < retries; i++) {
      try {
        await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
        if (error.config) {
          return await this.client.request(error.config);
        } else {
          throw new Error('Request config not available for retry');
        }
      } catch (retryError) {
        if (i === retries - 1) {
          throw retryError;
        }
      }
    }
  }

  // Generic request method
  async request<T = any>(config: RequestConfig): Promise<ApiResponse<T>> {
    const requestConfig = {
      ...config,
      retries: config.retries ?? this.config.retries,
      retryDelay: config.retryDelay ?? this.config.retryDelay,
    };

    try {
      const response = await this.client.request(config);
      return response.data as ApiResponse<T>;
    } catch (error) {
      if (error instanceof AxiosError && requestConfig.retries > 0) {
        return await this.retryRequest(error, requestConfig.retries, requestConfig.retryDelay);
      }
      throw error;
    }
  }

  // HTTP methods
  async get<T = any>(url: string, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>({ ...config, method: 'GET', url });
  }

  async post<T = any>(url: string, data?: any, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>({ ...config, method: 'POST', url, data });
  }

  async put<T = any>(url: string, data?: any, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>({ ...config, method: 'PUT', url, data });
  }

  async patch<T = any>(url: string, data?: any, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>({ ...config, method: 'PATCH', url, data });
  }

  async delete<T = any>(url: string, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>({ ...config, method: 'DELETE', url });
  }

  // Utility methods
  setAuthToken(token: string) {
    localStorage.setItem('authToken', token);
  }

  removeAuthToken() {
    localStorage.removeItem('authToken');
  }

  setBaseURL(baseURL: string) {
    this.client.defaults.baseURL = baseURL;
  }

  updateConfig(config: Partial<ApiConfig>) {
    this.config = { ...this.config, ...config };
    this.client.defaults.timeout = this.config.timeout;
  }
}

// Create singleton instance
export const apiClient = new ApiClient();

// Export for testing or multiple instances
export default apiClient;