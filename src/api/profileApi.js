import axiosClient from './axiosClient'

export const getProfile = () => axiosClient.get('/profile/')
export const updateProfile = (data) => axiosClient.patch('/profile/', data)
export const changePassword = (data) => axiosClient.post('/profile/change-password/', data)
export const deleteAccount = (data) => axiosClient.delete('/profile/', { data })