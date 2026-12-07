import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { login as apiLogin, logout as apiLogout, initApi } from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      await initApi();
      const t = await AsyncStorage.getItem('authToken');
      const name = await AsyncStorage.getItem('userName');
      if (t) {
        setToken(t);
        setUser({ name: name || 'Admin' });
      }
      setLoading(false);
    })();
  }, []);

  const login = async (email, password) => {
    const data = await apiLogin(email, password);
    const t = data.token;
    const name = data.admin?.first_name || 'Admin';
    await AsyncStorage.setItem('authToken', t);
    await AsyncStorage.setItem('userName', name);
    setToken(t);
    setUser({ name });
    return data;
  };

  const logout = async () => {
    try { await apiLogout(); } catch (_) {}
    await AsyncStorage.multiRemove(['authToken', 'userName', 'pos_cart']);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, isAuthed: !!token }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
