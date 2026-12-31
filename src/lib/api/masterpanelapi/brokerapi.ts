import {api} from '@/utils/axios';
import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import toast from 'react-hot-toast';

// Optional brokers under the logged-in master broker
const BASE = '/master-broker/broker';
const KEY = 'master-brokers-broker';

export type MasterBrokersBroker = {
  id: string;
  BKId: string;
  fullname: string;
  phoneNumber: string;
  area?: string | null;
  aadharCardNumber?: string | null;
  brokeragePercent: number;
  isActive?: boolean;
  createdAt: string;
  totalCommission?: number;
  totalPaidCommission?: number | string;
  totalActiveTraders?: number;
  // Null: no limit. The count has active traders and those waiting for approval, without demo
  traderLimit?: number | null;
  traderCount?: number;
};

export const isTraderLimitReached = (
  broker?: Pick<MasterBrokersBroker, 'traderLimit' | 'traderCount'>,
) =>
  broker?.traderLimit != null &&
  (broker.traderCount ?? 0) >= broker.traderLimit;

const showError = (error: any, fallback: string) => {
  const data = error?.response?.data;
  const field = data?.errors?.[0]?.message;
  toast.error(field || data?.message || fallback);
};

const get = async (path = '') => (await api.get(`${BASE}${path}`)).data;

export const useMasterBrokersBrokers = (enabled = true) =>
  useQuery<MasterBrokersBroker[]>({
    queryKey: [KEY, 'list'],
    queryFn: async () => (await get())?.data ?? [],
    enabled,
  });

export const useMasterBrokersBroker = (id: string) =>
  useQuery<MasterBrokersBroker>({
    queryKey: [KEY, id],
    queryFn: () => get(`/${id}`),
    enabled: !!id,
  });

export const useMasterBrokersBrokerReport = (id: string) =>
  useQuery<any>({
    queryKey: [KEY, id, 'report'],
    queryFn: () => get(`/report/${id}`),
    enabled: !!id,
  });

export const useMasterBrokersBrokerLedger = (id: string) =>
  useQuery<any[]>({
    queryKey: [KEY, id, 'ledger'],
    queryFn: async () => (await get(`/ledger/${id}`))?.data ?? [],
    enabled: !!id,
  });

export const useMasterBrokersBrokerCustomers = (id: string) =>
  useQuery<any[]>({
    queryKey: [KEY, id, 'customers'],
    queryFn: async () => (await get(`/customers/${id}`)) ?? [],
    enabled: !!id,
  });

const useBrokerMutation = <T>(
  mutationFn: (variables: T) => Promise<unknown>,
  success: string,
  failure: string,
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      toast.success(success);
      queryClient.invalidateQueries({queryKey: [KEY]});
      queryClient.invalidateQueries({queryKey: ['master-broker-limit']});
    },
    onError: (error) => showError(error, failure),
  });
};

export const useAddMasterBrokersBroker = () =>
  useBrokerMutation(
    (data: FormData) =>
      api.post(BASE, data, {headers: {'Content-Type': 'multipart/form-data'}}),
    'Broker added successfully!',
    'Failed to add broker',
  );

export const useUpdateMasterBrokersBroker = () =>
  useBrokerMutation(
    ({id, data}: {id: string; data: Record<string, unknown>}) =>
      api.put(`${BASE}/${id}`, data),
    'Broker updated successfully!',
    'Failed to update broker',
  );

export const useToggleMasterBrokersBroker = () =>
  useBrokerMutation(
    ({id, securityPin}: {id: string; securityPin: string}) =>
      api.put(`${BASE}/active/${id}`, {securityPin}),
    'Broker status updated!',
    'Failed to update broker status',
  );

export const usePayMasterBrokersBroker = () =>
  useBrokerMutation(
    ({id, ...data}: {id: string; amount: number; securityPin: string}) =>
      api.put(`${BASE}/${id}/pay`, data),
    'Payment recorded successfully!',
    'Failed to record payment',
  );
