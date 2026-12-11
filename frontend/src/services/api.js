import axios from 'axios';
const client = axios.create({ baseURL: '/api' });
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
client.interceptors.response.use((res) => res.config.responseType === 'blob' ? res.data : res.data.data, (error) => {
  if (error.response?.status === 401 && localStorage.getItem('token')) { localStorage.removeItem('token'); location.assign('/login'); }
  return Promise.reject(new Error(error.response?.data?.message || 'Request failed'));
});
export default client;
