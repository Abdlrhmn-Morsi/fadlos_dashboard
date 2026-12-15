import api from '../../../services/api';
import apiService from '../../../services/api.service';

export interface DriverWorkPolicy {
    maxStoresPerFreelancer: number;
    maxStoresPerStoreDriver: number;
    maxWorkCities: number;
    cityChangeCooldownDays: number;
    version: number;
    updatedAt: string;
}

export const getDriverWorkPolicy = () => apiService.get<DriverWorkPolicy>('/driver-work-policy');

export async function updateDriverWorkPolicy(policy: Pick<DriverWorkPolicy, 'maxStoresPerFreelancer' | 'version'>): Promise<DriverWorkPolicy> {
    const response = await api.put('/driver-work-policy', policy);
    return response.data.data;
}
