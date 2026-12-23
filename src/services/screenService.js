// src/services/screenService.js
import API from './api';

export const screenService = {
  getScreens: async () => {
    const response = await API.get('/screens');
    return response.data;
  },

  getAllScreens: async () => {
    const response = await API.get('/screens');
    return response.data;
  },

  getScreenById: async (screenId) => {
    const response = await API.get(`/screens/${screenId}`);
    return response.data;
  },

  startSession: async (screenId, sessionData) => {
    const response = await API.post(`/screens/${screenId}/start`, sessionData);
    return response.data;
  },

  extendSession: async (screenId, payload = { additionalMinutes: 30 }) => {
    const response = await API.post(`/screens/${screenId}/extend`, payload);
    return response.data;
  },

  transferSession: async (screenId, targetScreenId) => {
    const response = await API.post(`/screens/${screenId}/transfer`, { targetScreenId });
    return response.data;
  },

  recordEarlyPayment: async (screenId, paymentData) => {
    const response = await API.post(`/screens/${screenId}/prepay`, paymentData);
    return response.data;
  },

  cancelSession: async (screenId, payload = {}) => {
    const response = await API.post(`/screens/${screenId}/cancel`, payload);
    return response.data;
  },

  checkoutSession: async (screenId, checkoutData) => {
    const response = await API.post(`/screens/${screenId}/checkout`, checkoutData);
    return response.data;
  }
};