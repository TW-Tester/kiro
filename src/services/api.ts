import { User } from '../types/user';
import { Post } from '../types/post';
import { localAuthApi, localUsersApi, localPostsApi } from './localStore';

// Use environment variable for API URL
const API_URL = import.meta.env.VITE_API_URL;

// When no API URL is configured, use the local store silently
const useLocalStore = !API_URL;

// Helper function to handle API responses
const handleResponse = async (response: Response) => {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `API error: ${response.status}`);
  }
  return response.json();
};

// Auth API calls
export const authApi = {
  register: async (username: string, email: string, password: string, displayName: string): Promise<any> => {
    if (useLocalStore) return localAuthApi.register(username, email, password, displayName);

    const response = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username, email, password, displayName }),
    });
    return handleResponse(response);
  },

  login: async (username: string, password: string): Promise<{ token: string; user: User }> => {
    if (useLocalStore) return localAuthApi.login(username, password);

    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: username, password }),
    });
    return handleResponse(response);
  },
};

// Users API calls
export const usersApi = {
  getProfile: async (userId: string, token: string): Promise<{ user: User }> => {
    if (useLocalStore) return localUsersApi.getProfile(userId, token);

    const response = await fetch(`${API_URL}/users/${userId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return handleResponse(response);
  },

  updateProfile: async (userId: string, data: Partial<User>, token: string): Promise<{ user: User }> => {
    if (useLocalStore) return localUsersApi.updateProfile(userId, data, token);

    const response = await fetch(`${API_URL}/users/${userId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  followUser: async (userId: string, token: string): Promise<any> => {
    if (useLocalStore) return localUsersApi.followUser(userId, token);

    const response = await fetch(`${API_URL}/users/${userId}/follow`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return handleResponse(response);
  },

  unfollowUser: async (userId: string, token: string): Promise<any> => {
    if (useLocalStore) return localUsersApi.unfollowUser(userId, token);

    const response = await fetch(`${API_URL}/users/${userId}/unfollow`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return handleResponse(response);
  },

  checkFollowing: async (userId: string, token: string): Promise<{ following: boolean }> => {
    if (useLocalStore) return localUsersApi.checkFollowing(userId, token);

    const response = await fetch(`${API_URL}/users/${userId}/following`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return handleResponse(response);
  },
};

// Posts API calls
export const postsApi = {
  getPosts: async (
    token: string, 
    options: { 
      limit?: number; 
      nextToken?: string; 
      sortBy?: 'newest' | 'popular';
      userId?: string;
    } = {}
  ): Promise<{ posts: Post[]; nextToken: string | null }> => {
    if (useLocalStore) return localPostsApi.getPosts(token, options);

    const { limit = 10, nextToken, sortBy = 'newest', userId } = options;
    
    let url = `${API_URL}/posts?limit=${limit}&sortBy=${sortBy}`;
    if (nextToken) url += `&nextToken=${nextToken}`;
    if (userId) url += `&userId=${userId}`;
    
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return handleResponse(response);
  },

  getPost: async (postId: string, token: string): Promise<{ post: Post }> => {
    if (useLocalStore) return localPostsApi.getPost(postId, token);

    const response = await fetch(`${API_URL}/posts/${postId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return handleResponse(response);
  },

  createPost: async (content: string, token: string): Promise<{ post: Post }> => {
    if (useLocalStore) return localPostsApi.createPost(content, token);

    const response = await fetch(`${API_URL}/posts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ content }),
    });
    return handleResponse(response);
  },

  updatePost: async (postId: string, content: string, token: string): Promise<{ post: Post }> => {
    if (useLocalStore) return localPostsApi.updatePost(postId, content, token);

    const response = await fetch(`${API_URL}/posts/${postId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ content }),
    });
    return handleResponse(response);
  },

  deletePost: async (postId: string, token: string): Promise<any> => {
    if (useLocalStore) return localPostsApi.deletePost(postId, token);

    const response = await fetch(`${API_URL}/posts/${postId}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return handleResponse(response);
  },

  likePost: async (postId: string, token: string): Promise<any> => {
    if (useLocalStore) return localPostsApi.likePost(postId, token);

    const response = await fetch(`${API_URL}/posts/${postId}/like`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return handleResponse(response);
  },

  unlikePost: async (postId: string, token: string): Promise<any> => {
    if (useLocalStore) return localPostsApi.unlikePost(postId, token);

    const response = await fetch(`${API_URL}/posts/${postId}/unlike`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return handleResponse(response);
  },

  sharePost: async (postId: string, token: string): Promise<any> => {
    if (useLocalStore) return localPostsApi.sharePost(postId, token);

    const response = await fetch(`${API_URL}/posts/${postId}/share`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return handleResponse(response);
  },
};
