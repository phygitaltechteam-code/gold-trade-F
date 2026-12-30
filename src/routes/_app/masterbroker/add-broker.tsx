import {createFileRoute} from '@tanstack/react-router';
import AddBroker from '@/components/masterbroker/brokers/AddBroker';

export const Route = createFileRoute('/_app/masterbroker/add-broker')({
  component: AddBroker,
});
