import {createFileRoute} from '@tanstack/react-router';
import BrokerList from '@/components/masterbroker/brokers/BrokerList';

export const Route = createFileRoute('/_app/masterbroker/brokers')({
  component: BrokerList,
});
