import {createFileRoute} from '@tanstack/react-router';
import BrokerDetails from '@/components/masterbroker/brokers/BrokerDetails';

export const Route = createFileRoute('/_app/masterbroker/broker-details/$id')({
  component: BrokerDetails,
});
