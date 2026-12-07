import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { fetchConfiguration } from '../api/client';
import { useAuth } from './AuthContext';

const ConfigContext = createContext({
  currencySign: '$',
  vatPercentage: 0,
  projectName: 'ERP POS',
  refreshConfig: async () => {},
});

export const ConfigProvider = ({ children }) => {
  const { isAuthed } = useAuth();
  const [config, setConfig] = useState({
    currencySign: '$',
    vatPercentage: 0,
    projectName: 'ERP POS',
  });

  const refreshConfig = useCallback(async () => {
    if (!isAuthed) return;
    try {
      const data = await fetchConfiguration();
      if (data) {
        setConfig({
          currencySign: data.currency_sign || data.currency_symbol || '$',
          vatPercentage: parseFloat(data.vat_rate ?? data.vat_percentage) || 0,
          projectName: data.project_name || data.company_name || 'ERP POS',
        });
      }
    } catch (e) {
      // keep defaults; POS should still work
      console.log('Config load failed:', e?.message || e);
    }
  }, [isAuthed]);

  useEffect(() => { refreshConfig(); }, [refreshConfig]);

  return (
    <ConfigContext.Provider value={{ ...config, refreshConfig }}>
      {children}
    </ConfigContext.Provider>
  );
};

export const useConfig = () => useContext(ConfigContext);
