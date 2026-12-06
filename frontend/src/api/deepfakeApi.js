import axios from "axios";

const deepfakeApi = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5001",  // Node handles both
});

export default deepfakeApi;