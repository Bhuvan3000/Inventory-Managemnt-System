import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api"
});

export const getItems = (params) => api.get("/items", { params });
export const getStats = () => api.get("/items/stats");
export const getCategories = () => api.get("/items/categories");
export const createItem = (payload) => api.post("/items", payload);
export const updateItem = (id, payload) => api.put(`/items/${id}`, payload);
export const deleteItem = (id) => api.delete(`/items/${id}`);

export default api;
