import api from './api';

export const updateMyDetails = async (details) => {
  try {
    const response = await api.put('/users/me', details);
    return response.data;
  } catch (error) {
    throw error.response.data;
  }
};
