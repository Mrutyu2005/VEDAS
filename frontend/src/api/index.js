import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
});

// Request interceptor: add token if it exists
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('cpp_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle 401 Unauthorized globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('cpp_token');
      localStorage.removeItem('cpp_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const login = async (username, password) => {
  const response = await api.post('/auth/login', { username, password });
  return response.data;
};

export const predictSingle = async (reading) => {
  const response = await api.post('/predict', reading);
  return response.data;
};

export const predictBatch = async (readings) => {
  const response = await api.post('/predict/batch', { readings });
  return response.data;
};

export const predictCsv = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.post('/predict/csv', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const getHistory = async (params) => {
  const response = await api.get('/history', { params });
  return response.data;
};

export const exportHistory = async (start_date, end_date) => {
  const response = await api.get('/history/export', {
    params: { start_date, end_date },
    responseType: 'blob',
  });
  
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'predictions_export.csv');
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export const getStats = async () => {
  const response = await api.get('/stats');
  return response.data;
};

export const getModelInfo = async () => {
  const response = await api.get('/model/info');
  return response.data;
};

export const getAccessLogs = async (params) => {
  const response = await api.get('/access-logs', { params });
  return response.data;
};

export const exportAccessLogs = async (start_date, end_date) => {
  const response = await api.get('/access-logs/export', {
    params: { start_date, end_date },
    responseType: 'blob',
  });
  
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'access_logs_export.csv');
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export const getHealth = async () => {
  const response = await api.get('/health');
  return response.data;
};

export const exportExcel = async (start_date, end_date) => {
  const response = await api.get('/reports/excel', {
    params: { start_date, end_date },
    responseType: 'blob',
  });
  
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'cpp_report.xlsx');
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export const exportPdf = async (start_date, end_date) => {
  const response = await api.get('/reports/pdf', {
    params: { start_date, end_date },
    responseType: 'blob',
  });
  
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'cpp_report.pdf');
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export const downloadSampleDataset = async () => {
  const response = await api.get('/data/sample', {
    responseType: 'blob',
  });
  
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  
  // Extract filename from Content-Disposition header if available
  const contentDisposition = response.headers['content-disposition'];
  let filename = 'sample_plant_data.csv';
  if (contentDisposition && contentDisposition.includes('filename=')) {
    filename = contentDisposition.split('filename=')[1].replace(/"/g, '');
  }
  
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export const uploadSampleDataset = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.post('/data/sample/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const getSettings = async () => {
  const response = await api.get('/settings');
  return response.data;
};

export const updateSettings = async (settings) => {
  const response = await api.put('/settings', settings);
  return response.data;
};

export const getRecentAlerts = async () => {
  const response = await api.get('/alerts/recent');
  return response.data;
};

export default api;

