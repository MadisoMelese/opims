import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '../api/axios';

const VISITOR_TOKEN_KEY = 'opims_visitor_token';

const useVisitorStore = create(
  persist(
    (set) => ({
      visitor: null,
      token: null,
      isAuthenticated: false,

      register: async (form) => {
        const { data } = await api.post('/visitor/auth/register', form);
        localStorage.setItem(VISITOR_TOKEN_KEY, data.token);
        // Visitor token goes in a separate header key — handled by visitorApi below
        set({ visitor: data.data, token: data.token, isAuthenticated: true });
        return data.data;
      },

      login: async (email, password) => {
        const { data } = await api.post('/visitor/auth/login', { email, password });
        localStorage.setItem(VISITOR_TOKEN_KEY, data.token);
        set({ visitor: data.data, token: data.token, isAuthenticated: true });
        return data.data;
      },

      logout: () => {
        localStorage.removeItem(VISITOR_TOKEN_KEY);
        set({ visitor: null, token: null, isAuthenticated: false });
      },

      setVisitor: (v) => set({ visitor: v }),
    }),
    {
      name: 'opims-visitor',
      partialize: (s) => ({ visitor: s.visitor, token: s.token, isAuthenticated: s.isAuthenticated }),
    }
  )
);

export default useVisitorStore;
