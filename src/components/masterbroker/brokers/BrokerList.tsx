import React from 'react';
import {useNavigate} from '@tanstack/react-router';
import GenericTable from '@/components/Forms/Table/GenericTable';
import UserLimitAddButton from '@/components/masterbroker/UserLimitAddButton';
import {
  isTraderLimitReached,
  MasterBrokersBroker,
  useMasterBrokersBrokers,
} from '@/lib/api/masterpanelapi/brokerapi';
import {formatIndianCurrency} from '@/utils/formatIndianNumber';

export const BrokerStatus = ({isActive}: {isActive?: boolean}) => (
  <span
    className={`rounded-full px-2 py-1 text-xs font-medium ${
      isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
    }`}
  >
    {isActive ? 'Active' : 'Inactive'}
  </span>
);

const BrokerList = () => {
  const navigate = useNavigate();
  const {data: brokers = [], isLoading, isError} = useMasterBrokersBrokers();

  const columns = [
    {header: 'Broker Name', accessor: 'fullname' as const, sortable: true},
    {header: 'Broker ID', accessor: 'BKId' as const},
    {header: 'Phone Number', accessor: 'phoneNumber' as const},
    {
      header: 'Area',
      accessor: (row: MasterBrokersBroker) => row.area || '-',
    },
    {
      header: 'Commission',
      accessor: (row: MasterBrokersBroker) => `${row.brokeragePercent || 0}%`,
    },
    {
      header: 'Active Traders',
      accessor: (row: MasterBrokersBroker) => row.totalActiveTraders ?? 0,
    },
    {
      header: 'Trader Limit',
      accessor: (row: MasterBrokersBroker) => (
        <span className={isTraderLimitReached(row) ? 'text-red-600' : ''}>
          {row.traderLimit == null
            ? 'No limit'
            : `${row.traderCount ?? 0} / ${row.traderLimit}`}
        </span>
      ),
    },
    {
      header: 'Total Commission',
      accessor: (row: MasterBrokersBroker) =>
        formatIndianCurrency(row.totalCommission || 0),
    },
    {
      header: 'Paid Commission',
      accessor: (row: MasterBrokersBroker) =>
        formatIndianCurrency(row.totalPaidCommission || 0),
    },
    {
      header: 'Status',
      accessor: (row: MasterBrokersBroker) => (
        <BrokerStatus isActive={row.isActive} />
      ),
    },
  ];

  return (
    <div className="p-4 md:p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-slate-900 md:text-3xl">
          Brokers
        </h1>
        <UserLimitAddButton
          label="Add Broker"
          onClick={() => navigate({to: '/masterbroker/add-broker'})}
        />
      </div>

      {isLoading && <p className="text-sm text-slate-500">Loading...</p>}
      {isError && (
        <p className="text-sm text-red-500">Could not load the brokers.</p>
      )}
      {!isLoading && !isError && (
        <GenericTable
          columns={columns}
          data={brokers}
          onRowClick={(row) =>
            navigate({
              to: '/masterbroker/broker-details/$id',
              params: {id: row.id},
            })
          }
        />
      )}
    </div>
  );
};

export default BrokerList;
