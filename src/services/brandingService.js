// src/services/brandingService.js
import API from "./api";

export const brandingService = {
  getBranding: async () => {
    const response = await API.get("/branding");
    return response.data;
  },

  updateBranding: async (formData) => {
    const response = await API.put("/branding", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  savePreset: async (name) => {
    const response = await API.post("/branding/presets", { name });
    return response.data;
  },

  applyPreset: async (presetId) => {
    const response = await API.post(`/branding/presets/${presetId}/apply`);
    return response.data;
  },

  deletePreset: async (presetId) => {
    const response = await API.delete(`/branding/presets/${presetId}`);
    return response.data;
  },
};
