import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

function readStoredAuth() {
  try {
    const token = localStorage.getItem('medislot_token');
    const rawUser = localStorage.getItem('medislot_user');
    const user = rawUser ? JSON.parse(rawUser) : null;
    if (token && user) {
      return { user, token, role: user.role || null };
    }
  } catch {
    localStorage.removeItem('medislot_token');
    localStorage.removeItem('medislot_user');
  }
  return { user: null, token: null, role: null };
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readStoredAuth);

  const login = (userData, jwtToken) => {
    const nextAuth = {
      user: userData,
      token: jwtToken,
      role: userData?.role || null,
    };
    localStorage.setItem('medislot_token', jwtToken);
    localStorage.setItem('medislot_user', JSON.stringify(userData));
    setAuth(nextAuth);
  };

  const logout = () => {
    localStorage.removeItem('medislot_token');
    localStorage.removeItem('medislot_user');
    setAuth({ user: null, token: null, role: null });
  };

  return (
    <AuthContext.Provider
      value={{
        user: auth.user,
        token: auth.token,
        role: auth.role,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
