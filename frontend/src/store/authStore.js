import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '../api/axios';

const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,

      login: async (email, password) => {
        const { data } = await api.post('/auth/login', { email, password });
        localStorage.setItem('opims_token', data.token);
        set({ user: data.data, token: data.token, isAuthenticated: true });
        return data.data;
      },

      logout: () => {
        localStorage.removeItem('opims_token');
        set({ user: null, token: null, isAuthenticated: false });
      },

      // Re-fetch the current user from the server and sync local state
      refreshMe: async () => {
        try {
          const { data } = await api.get('/auth/me');
          set({ user: data.data });
          return data.data;
        } catch {
          // Token expired or invalid — force logout
          localStorage.removeItem('opims_token');
          set({ user: null, token: null, isAuthenticated: false });
        }
      },

      // Optimistically update local user state after a profile save
      setUser: (updatedUser) => set({ user: updatedUser }),

      // Check if the current user has one of the given roles
      hasRole: (...roles) => {
        const { user } = get();
        return user ? roles.includes(user.role) : false;
      },
    }),
    {
      name: 'opims-auth',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

export default useAuthStore;
