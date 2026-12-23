// src/services/bookingService.js
import api from "./api";

export const bookingService = {
  getBookings: async (params) => {
    const response = await api.get("/bookings", { params });
    return response.data;
  },
  getBookingsByScreen: async (screenId, params) => {
    const response = await api.get(`/bookings/screen/${screenId}`, { params });
    return response.data;
  },
  createBooking: async (data) => {
    const response = await api.post("/bookings", data);
    return response.data;
  },
  updateBooking: async (id, data) => {
    const response = await api.patch(`/bookings/${id}`, data);
    return response.data;
  },
  updateBookingStatus: async (id, status) => {
    const response = await api.patch(`/bookings/${id}/status`, { status });
    return response.data;
  },
  extendBooking: async (id, data) => {
    const response = await api.patch(`/bookings/${id}/extend`, data);
    return response.data;
  },
  approveBooking: async (id) => {
    const response = await api.patch(`/bookings/${id}/approve`);
    return response.data;
  },
  checkInBooking: async (id, payload = {}) => {
    const response = await api.post(`/bookings/${id}/check-in`, payload);
    return response.data;
  },
  reassignBookingScreen: async (id, screenId) => {
    const response = await api.patch(`/bookings/${id}/reassign-screen`, { screenId });
    return response.data;
  },
  releaseBookingSlot: async (id, reason = "") => {
    const response = await api.post(`/bookings/${id}/release`, { reason });
    return response.data;
  },
  markBookingPlayed: async (id, payload = {}) => {
    const response = await api.post(`/bookings/${id}/mark-played`, payload);
    return response.data;
  },
  refundBooking: async (id, refundData = {}) => {
    const response = await api.post(`/bookings/${id}/refund`, refundData);
    return response.data;
  },
  resendTicket: async (id) => {
    const response = await api.post(`/bookings/${id}/resend-ticket`);
    return response.data;
  },
  deleteBooking: async (id) => {
    const response = await api.delete(`/bookings/${id}`);
    return response.data;
  },
};
