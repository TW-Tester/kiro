/**
 * Local data store fallback for when no backend is deployed.
 * Uses localStorage to persist data across sessions.
 * This activates silently when VITE_API_URL is not configured.
 */

import { User } from '../types/user';
import { Post } from '../types/post';

const STORAGE_KEYS = {
  USERS: 'kiro_local_users',
  POSTS: 'kiro_local_posts',
  CURRENT_USER: 'kiro_local_current_user',
  FOLLOWS: 'kiro_local_follows',
  LIKES: 'kiro_local_likes',
  SHARES: 'kiro_local_shares',
  PASSWORDS: 'kiro_local_passwords',
};

// Demo credentials for fallback login when no backend is available.
// Username: demo | Password: Demo8log!
const DEMO_USER: User = {
  id: 'demo_user_001',
  username: 'demo',
  email: 'demo@microblog.local',
  displayName: 'Demo User',
  bio: 'This is a demo account for testing.',
  avatarUrl: '',
  createdAt: '2025-01-01T00:00:00.000Z',
  updatedAt: '2025-01-01T00:00:00.000Z',
  followersCount: 0,
  followingCount: 0,
};
const DEMO_PASSWORD = 'Demo8log!';

/** Ensures the demo user exists in local storage. */
function seedDemoUser(): void {
  const users = getStoredData<User[]>(STORAGE_KEYS.USERS, []);
  const passwords = getStoredData<Record<string, string>>(STORAGE_KEYS.PASSWORDS, {});

  if (!users.find(u => u.username === DEMO_USER.username)) {
    users.push(DEMO_USER);
    setStoredData(STORAGE_KEYS.USERS, users);
  }

  if (!passwords[DEMO_USER.username]) {
    passwords[DEMO_USER.username] = DEMO_PASSWORD;
    setStoredData(STORAGE_KEYS.PASSWORDS, passwords);
  }
}

// Seed on module load so the demo user is always available
seedDemoUser();

function generateId(): string {
  return `local_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

function getStoredData<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function setStoredData<T>(key: string, data: T): void {
  localStorage.setItem(key, JSON.stringify(data));
}

// Auth
export const localAuthApi = {
  register: async (username: string, email: string, password: string, displayName: string): Promise<any> => {
    const users = getStoredData<User[]>(STORAGE_KEYS.USERS, []);
    const passwords = getStoredData<Record<string, string>>(STORAGE_KEYS.PASSWORDS, {});

    if (users.find(u => u.username === username || u.email === email)) {
      throw new Error('User already exists');
    }

    const newUser: User = {
      id: generateId(),
      username,
      email,
      displayName,
      bio: '',
      avatarUrl: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      followersCount: 0,
      followingCount: 0,
    };

    users.push(newUser);
    setStoredData(STORAGE_KEYS.USERS, users);

    // Store password for local validation
    passwords[username] = password;
    setStoredData(STORAGE_KEYS.PASSWORDS, passwords);

    return { message: 'User registered successfully', user: newUser };
  },

  login: async (username: string, password: string): Promise<{ token: string; user: User }> => {
    seedDemoUser();
    const users = getStoredData<User[]>(STORAGE_KEYS.USERS, []);
    const passwords = getStoredData<Record<string, string>>(STORAGE_KEYS.PASSWORDS, {});
    const user = users.find(u => u.email === username || u.username === username);

    if (!user) {
      throw new Error('Invalid credentials');
    }

    // Validate password against stored passwords
    const storedPassword = passwords[user.username];
    if (storedPassword && storedPassword !== password) {
      throw new Error('Invalid credentials');
    }

    const token = `local_token_${user.id}`;
    return { token, user };
  },
};

// Users
export const localUsersApi = {
  getProfile: async (userId: string, _token: string): Promise<{ user: User }> => {
    const users = getStoredData<User[]>(STORAGE_KEYS.USERS, []);
    const user = users.find(u => u.id === userId);

    if (!user) {
      throw new Error('User not found');
    }

    return { user };
  },

  updateProfile: async (userId: string, data: Partial<User>, _token: string): Promise<{ user: User }> => {
    const users = getStoredData<User[]>(STORAGE_KEYS.USERS, []);
    const index = users.findIndex(u => u.id === userId);

    if (index === -1) {
      throw new Error('User not found');
    }

    users[index] = { ...users[index], ...data, updatedAt: new Date().toISOString() };
    setStoredData(STORAGE_KEYS.USERS, users);

    return { user: users[index] };
  },

  followUser: async (userId: string, token: string): Promise<any> => {
    const currentUserId = token.replace('local_token_', '');
    const follows = getStoredData<{ followerId: string; followingId: string }[]>(STORAGE_KEYS.FOLLOWS, []);

    if (!follows.find(f => f.followerId === currentUserId && f.followingId === userId)) {
      follows.push({ followerId: currentUserId, followingId: userId });
      setStoredData(STORAGE_KEYS.FOLLOWS, follows);

      // Update counts
      const users = getStoredData<User[]>(STORAGE_KEYS.USERS, []);
      const targetUser = users.find(u => u.id === userId);
      const currentUser = users.find(u => u.id === currentUserId);
      if (targetUser) targetUser.followersCount = (targetUser.followersCount || 0) + 1;
      if (currentUser) currentUser.followingCount = (currentUser.followingCount || 0) + 1;
      setStoredData(STORAGE_KEYS.USERS, users);
    }

    return { message: 'Followed successfully' };
  },

  unfollowUser: async (userId: string, token: string): Promise<any> => {
    const currentUserId = token.replace('local_token_', '');
    let follows = getStoredData<{ followerId: string; followingId: string }[]>(STORAGE_KEYS.FOLLOWS, []);

    const before = follows.length;
    follows = follows.filter(f => !(f.followerId === currentUserId && f.followingId === userId));

    if (follows.length < before) {
      setStoredData(STORAGE_KEYS.FOLLOWS, follows);

      const users = getStoredData<User[]>(STORAGE_KEYS.USERS, []);
      const targetUser = users.find(u => u.id === userId);
      const currentUser = users.find(u => u.id === currentUserId);
      if (targetUser) targetUser.followersCount = Math.max(0, (targetUser.followersCount || 0) - 1);
      if (currentUser) currentUser.followingCount = Math.max(0, (currentUser.followingCount || 0) - 1);
      setStoredData(STORAGE_KEYS.USERS, users);
    }

    return { message: 'Unfollowed successfully' };
  },

  checkFollowing: async (userId: string, token: string): Promise<{ following: boolean }> => {
    const currentUserId = token.replace('local_token_', '');
    const follows = getStoredData<{ followerId: string; followingId: string }[]>(STORAGE_KEYS.FOLLOWS, []);
    const following = follows.some(f => f.followerId === currentUserId && f.followingId === userId);
    return { following };
  },
};

// Posts
export const localPostsApi = {
  getPosts: async (
    token: string,
    options: {
      limit?: number;
      nextToken?: string;
      sortBy?: 'newest' | 'popular';
      userId?: string;
    } = {}
  ): Promise<{ posts: Post[]; nextToken: string | null }> => {
    const { limit = 10, nextToken: pageToken, sortBy = 'newest', userId } = options;
    const currentUserId = token.replace('local_token_', '');
    let posts = getStoredData<Post[]>(STORAGE_KEYS.POSTS, []);
    const likes = getStoredData<{ userId: string; postId: string }[]>(STORAGE_KEYS.LIKES, []);

    if (userId) {
      posts = posts.filter(p => p.userId === userId);
    }

    if (sortBy === 'newest') {
      posts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else {
      posts.sort((a, b) => b.likesCount - a.likesCount);
    }

    // Pagination
    const startIndex = pageToken ? parseInt(pageToken, 10) : 0;
    const paged = posts.slice(startIndex, startIndex + limit);
    const newNextToken = startIndex + limit < posts.length ? String(startIndex + limit) : null;

    const shares = getStoredData<{ userId: string; postId: string }[]>(STORAGE_KEYS.SHARES, []);

    // Annotate with liked and shared status
    const annotated = paged.map(post => ({
      ...post,
      liked: likes.some(l => l.userId === currentUserId && l.postId === post.id),
      shared: shares.some(s => s.userId === currentUserId && s.postId === post.id),
    }));

    return { posts: annotated, nextToken: newNextToken };
  },

  getPost: async (postId: string, token: string): Promise<{ post: Post }> => {
    const currentUserId = token.replace('local_token_', '');
    const posts = getStoredData<Post[]>(STORAGE_KEYS.POSTS, []);
    const likes = getStoredData<{ userId: string; postId: string }[]>(STORAGE_KEYS.LIKES, []);
    const post = posts.find(p => p.id === postId);

    if (!post) {
      throw new Error('Post not found');
    }

    return {
      post: {
        ...post,
        liked: likes.some(l => l.userId === currentUserId && l.postId === post.id),
      },
    };
  },

  createPost: async (content: string, token: string): Promise<{ post: Post }> => {
    const userId = token.replace('local_token_', '');
    const posts = getStoredData<Post[]>(STORAGE_KEYS.POSTS, []);

    const newPost: Post = {
      id: generateId(),
      userId,
      content,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      likesCount: 0,
      commentsCount: 0,
      sharesCount: 0,
    };

    posts.push(newPost);
    setStoredData(STORAGE_KEYS.POSTS, posts);

    return { post: newPost };
  },

  updatePost: async (postId: string, content: string, _token: string): Promise<{ post: Post }> => {
    const posts = getStoredData<Post[]>(STORAGE_KEYS.POSTS, []);
    const index = posts.findIndex(p => p.id === postId);

    if (index === -1) {
      throw new Error('Post not found');
    }

    posts[index] = { ...posts[index], content, updatedAt: new Date().toISOString() };
    setStoredData(STORAGE_KEYS.POSTS, posts);

    return { post: posts[index] };
  },

  deletePost: async (postId: string, _token: string): Promise<any> => {
    let posts = getStoredData<Post[]>(STORAGE_KEYS.POSTS, []);
    posts = posts.filter(p => p.id !== postId);
    setStoredData(STORAGE_KEYS.POSTS, posts);
    return { message: 'Post deleted' };
  },

  likePost: async (postId: string, token: string): Promise<any> => {
    const userId = token.replace('local_token_', '');
    const likes = getStoredData<{ userId: string; postId: string }[]>(STORAGE_KEYS.LIKES, []);

    if (!likes.find(l => l.userId === userId && l.postId === postId)) {
      likes.push({ userId, postId });
      setStoredData(STORAGE_KEYS.LIKES, likes);

      const posts = getStoredData<Post[]>(STORAGE_KEYS.POSTS, []);
      const post = posts.find(p => p.id === postId);
      if (post) {
        post.likesCount += 1;
        setStoredData(STORAGE_KEYS.POSTS, posts);
      }
    }

    return { message: 'Post liked' };
  },

  unlikePost: async (postId: string, token: string): Promise<any> => {
    const userId = token.replace('local_token_', '');
    let likes = getStoredData<{ userId: string; postId: string }[]>(STORAGE_KEYS.LIKES, []);

    const before = likes.length;
    likes = likes.filter(l => !(l.userId === userId && l.postId === postId));

    if (likes.length < before) {
      setStoredData(STORAGE_KEYS.LIKES, likes);

      const posts = getStoredData<Post[]>(STORAGE_KEYS.POSTS, []);
      const post = posts.find(p => p.id === postId);
      if (post) {
        post.likesCount = Math.max(0, post.likesCount - 1);
        setStoredData(STORAGE_KEYS.POSTS, posts);
      }
    }

    return { message: 'Post unliked' };
  },

  sharePost: async (postId: string, token: string): Promise<any> => {
    const userId = token.replace('local_token_', '');
    const shares = getStoredData<{ userId: string; postId: string }[]>(STORAGE_KEYS.SHARES, []);

    if (!shares.find(s => s.userId === userId && s.postId === postId)) {
      shares.push({ userId, postId });
      setStoredData(STORAGE_KEYS.SHARES, shares);

      const posts = getStoredData<Post[]>(STORAGE_KEYS.POSTS, []);
      const post = posts.find(p => p.id === postId);
      if (post) {
        post.sharesCount = (post.sharesCount ?? 0) + 1;
        setStoredData(STORAGE_KEYS.POSTS, posts);
      }
    }

    return { message: 'Post shared' };
  },
};
