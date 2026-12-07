import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const DEFAULT_API_URL = 'http://10.132.42.107:8084/api/v1';
const LEGACY_API_URLS = ['http://192.168.1.100:8084/api/v1'];
const API_URL_KEY = 'erp_api_url';

const normalizeApiUrl = (url) => String(url || '').trim().replace(/\/+$/, '');

let api = axios.create({
  baseURL: DEFAULT_API_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
});

export const getApiUrl = async () => {
  const saved = normalizeApiUrl(await AsyncStorage.getItem(API_URL_KEY));
  if (!saved || LEGACY_API_URLS.includes(saved)) return DEFAULT_API_URL;
  return saved;
};

export const setApiUrl = async (url) => {
  const clean = normalizeApiUrl(url);
  if (!/^https?:\/\//i.test(clean)) throw new Error('Server URL must start with http:// or https://');
  await AsyncStorage.setItem(API_URL_KEY, clean);
  api.defaults.baseURL = clean;
  return clean;
};

export const initApi = async () => {
  const url = await getApiUrl();
  api.defaults.baseURL = url;
  return url;
};

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('authToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const unwrap = (err, fallback) => {
  if (err?.response?.data) {
    const data = err.response.data;
    if (typeof data === 'string') return { message: data };
    if (data.message) return data;
    if (data.error) return { message: data.error };
    return data;
  }
  if (err?.message) return { message: err.message };
  return { message: fallback };
};

// Auth
export const login = async (email, password) => {
  try {
    const res = await api.post('/login', { email, password });
    return res.data;
  } catch (e) { throw unwrap(e, 'Login failed'); }
};

export const logout = async () => {
  try { await api.post('/logout'); } catch (_) { /* local logout still proceeds */ }
};

// Config
export const fetchConfiguration = async () => {
  try { return (await api.post('/configuration')).data; }
  catch (e) { throw unwrap(e, 'Failed to load configuration'); }
};

// Dashboard / POS
export const fetchDashboardCategories = async () => {
  try { return (await api.post('/dashboard')).data; }
  catch (e) { throw unwrap(e, 'Failed to load categories'); }
};

export const fetchProductsByCategory = async (categoryId) => {
  try { return (await api.post(`/category-product/${categoryId}`)).data; }
  catch (e) { throw unwrap(e, 'Failed to load products'); }
};

// Customers
export const fetchCustomers = async ({ search = '', per_page = 50 } = {}) => {
  try { return (await api.post('/customer', { search, per_page })).data; }
  catch (e) { throw unwrap(e, 'Failed to load customers'); }
};

export const saveCustomer = async (data) => {
  try { return (await api.post('/save-customer', data)).data; }
  catch (e) { throw unwrap(e, 'Failed to save customer'); }
};

// Sales
export const fetchSales = async ({ page = 1, per_page = 20, search = '' } = {}) => {
  try { return (await api.get('/sale', { params: { page, per_page, search } })).data; }
  catch (e) { throw unwrap(e, 'Failed to load sales'); }
};

export const fetchSaleDetails = async (id) => {
  try { return (await api.post(`/select-sale/${id}`)).data; }
  catch (e) { throw unwrap(e, 'Failed to load sale details'); }
};

export const checkout = async (payload) => {
  try { return (await api.post('/save-sale', payload)).data; }
  catch (e) { throw unwrap(e, 'Checkout failed'); }
};

// Products / Stocks (for reference)
export const fetchProducts = async ({ page = 1, per_page = 20, search = '' } = {}) => {
  try { return (await api.get('/product', { params: { page, per_page, search } })).data; }
  catch (e) { throw unwrap(e, 'Failed to load products'); }
};

export const fetchStocks = async ({ page = 1, per_page = 20, search = '' } = {}) => {
  try { return (await api.get('/stock', { params: { page, per_page, search } })).data; }
  catch (e) { throw unwrap(e, 'Failed to load stocks'); }
};

export default api;
