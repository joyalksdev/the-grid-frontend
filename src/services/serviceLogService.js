// src/services/serviceLogService.js
import API from "./api";

export const serviceLogService = {
  getServiceLogs: async (params = {}) => {
    const response = await API.get("/service-logs", { params });
    return response.data;
  },

  createServiceLog: async (payload) => {
    const response = await API.post("/service-logs", payload);
    return response.data;
  },

  reportClientError: async (errorPayload) => {
    const response = await API.post("/service-logs/client-error", errorPayload);
    return response.data;
  },

  updateServiceLog: async (id, payload) => {
    const response = await API.patch(`/service-logs/${id}`, payload);
    return response.data;
  },

  deleteServiceLog: async (id) => {
    const response = await API.delete(`/service-logs/${id}`);
    return response.data;
  },

  clearServiceLogs: async (scope = "resolved") => {
    const response = await API.delete(`/service-logs/clear/${scope}`);
    return response.data;
  },

  getDeveloperTelemetry: async () => {
    const response = await API.get("/service-logs/telemetry");
    return response.data;
  },

  triggerRolloverCheck: async () => {
    const response = await API.post("/service-logs/trigger-rollover");
    return response.data;
  },
};
