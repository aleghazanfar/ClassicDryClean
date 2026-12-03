import axios from "axios";
const baseUrl = import.meta.env.VITE_API_BASE_URL;

export const getLookupTypesByParentId = async (parentId) => {
  const response = await axios.get(`${baseUrl}/Lookup`, {
    params: { id: NULL },
  });

  return response.data?.data ?? [];
};