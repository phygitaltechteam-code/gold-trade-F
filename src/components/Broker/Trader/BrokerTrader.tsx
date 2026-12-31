import React, { useEffect, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useAuthContext } from '@/context/AuthContext';
import {
  Search,
  Plus,
  TrendingUp,
  Users,
  Loader2,
  EyeOff,
  Eye,
  Wallet,
  Briefcase,
  Activity,
  DollarSign,
  RefreshCw,
} from 'lucide-react';

import { motion } from 'framer-motion';
import { useActivateCustomer, useGetClients } from '@/lib/react-query/client';

import GenericTable from '@/components/Forms/Table/GenericTable';
import { useBrokerGetAllSuperBrocker, useGetBrokerClients } from './broekrtradermutaion';
import { Client } from '../Customer/Customertypes';
import { walletTotal } from '@/utils/walletTotal';
import { useGetBrokerProfile } from '@/lib/react-query/brokerprofile';
import { isTraderLimitReached } from '@/lib/api/masterpanelapi/brokerapi';

interface ClientDashboardProps {
  onSelectClient?: (client: Client) => void;
}

const StatCard = ({ title, value, trend, icon: Icon, isLoading }: any) => (
  <div className="group relative overflow-hidden rounded-lg border border-stroke bg-white p-4 shadow-sm transition-all hover:shadow-md md:p-5">
    <div className="flex items-start justify-between">
      <div className="flex-1">
        <p className="text-gray-500 text-xs font-medium uppercase tracking-wider">
          {title}
        </p>

        <h4 className="mt-2 text-xl font-semibold text-black dark:text-white md:text-2xl">
          {isLoading ? (
            <Loader2 className="h-5 w-5 animate-spin text-slate-300 md:h-6 md:w-6" />
          ) : (
            value
          )}
        </h4>
      </div>

      <div className="rounded-lg bg-slate-50 p-2">
        {Icon && <Icon className="h-5 w-5 text-slate-400 md:h-6 md:w-6" />}
      </div>
    </div>

    {trend && !isLoading && (
      <div className="mt-2 flex items-center gap-2">
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${trend > 0
            ? 'bg-emerald-50 text-emerald-600'
            : 'bg-rose-50 text-rose-600'
            }`}
        >
          {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}%
        </span>
      </div>
    )}
  </div>
);

export const BrokerTrader: React.FC<ClientDashboardProps> = () => {
  const navigate = useNavigate();
  const { user } = useAuthContext();
  const isBroker = user?.role === 'BROKER';
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [showPinModal, setShowPinModal] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [pin, setPin] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [brokerFilter, setBrokerFilter] = useState<string>('all');
  const [superBrokerFilter, setSuperBrokerFilter] = useState<string>('all');

  const { data: allSuperBrocker } = useBrokerGetAllSuperBrocker();
  const { data: clients = [], refetch, isLoading, isFetching } = useGetBrokerClients();
  // Set by the master broker of this broker
  const { data: profile, refetch: refetchProfile } = useGetBrokerProfile();
  const limitReached = isTraderLimitReached(profile);
  const [customerFilter, setCustomerFilter] = useState("all");

  // Extract unique broker names for filter
  const brokers = Array.from(
    new Set(clients.map((c: any) => c?.broker?.user?.fullname).filter(Boolean)),
  );

  // Extract unique super broker names for filter
  const superBrokers = Array.from(
    new Set(
      clients
        .map((c: any) => c?.broker?.superBroker?.user?.fullname)
        .filter(Boolean),
    ),
  );

  // Calculate stats
  const totalClients = clients.length;
  const activeTraders = clients.filter(
    (c: Client) => c.user?.isActive && c.user?.isVerified,
  ).length;
  const pendingKyc = clients.filter(
    (c: Client) => !c.isKycCompleted && !c.user?.isRejected,
  ).length;
  const totalAUM = clients.reduce(
    (sum: number, c: Client) => {
      const balance = c.walletBalance !== undefined
        ? Number(c.walletBalance)
        : walletTotal(c?.wallets);
      return sum + balance;
    },
    0,
  );

  const totalDemoTraders = clients.filter(
    (c: Client) => c?.isDemo === true
  ).length;

  const totalWalletBalance = clients.reduce(
    (sum: number, c: Client) => sum + (Number(c.walletBalance) || 0),
    0,
  );

  const assetUnderControll = clients.reduce(
    (sum: number, c: Client) => sum + (Number(c.assetUnderControll) || 0),
    0,
  )

  const totalMarginAmount = clients.reduce(
    (sum: number, c: Client) => sum + (Number(c.marginAmount) || 0),
    0,
  )

  const totalTrades = clients.reduce(
    (sum: number, c: Client) => sum + (Number(c.totalTrade) || 0),
    0,
  )

  // Total active trades count
  const totalActiveTrades = clients.reduce(
    (sum: number, c: Client) => sum + (c.totalActiveTrade || c._count?.trades || 0),
    0,
  );

  // Total business generated
  const totalBusiness = clients.reduce(
    (sum: number, c: Client) => sum + (Number(c.totalTrade) || 0),
    0,
  );

  // Last wallet balance (latest client's wallet)
  const lastWalletBalance =
    clients.length > 0
      ? (clients[clients.length - 1]?.walletBalance !== undefined
        ? Number(clients[clients.length - 1]?.walletBalance)
        : walletTotal(clients[clients.length - 1]?.wallets))
      : 0;

  // const filteredClients = clients.filter((client: Client) => {
  //   const matchesSearch =
  //     client.user?.fullname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
  //     client.user?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
  //     client.user?.phoneNumber?.includes(searchTerm) ||
  //     client.CRN?.toLowerCase().includes(searchTerm.toLowerCase());

  //   const matchesBroker =
  //     brokerFilter === 'all' || client?.broker?.user?.fullname === brokerFilter;
  //   const matchesSuperBroker =
  //     superBrokerFilter === 'all' ||
  //     client?.broker?.superBroker?.user?.fullname === superBrokerFilter;

  //   return matchesSearch && matchesBroker && matchesSuperBroker;
  // });


  const filteredClients = clients.filter((client: Client) => {
    const matchesSearch =
      client.user?.fullname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.user?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.user?.phoneNumber?.includes(searchTerm) ||
      client.CRN?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesBroker =
      brokerFilter === "all" ||
      client?.broker?.user?.fullname === brokerFilter;

    const matchesSuperBroker =
      superBrokerFilter === "all" ||
      client?.broker?.superBroker?.user?.fullname === superBrokerFilter;

    const matchesCustomer =
      customerFilter === "all"
        ? true
        : customerFilter === "active"
          ? client.user?.isActive
          : customerFilter === "inactive"
            ? !client.user?.isActive
            : customerFilter === "demo"
              ? client.isDemo
              : true;

    return (
      matchesSearch &&
      matchesBroker &&
      matchesSuperBroker &&
      matchesCustomer
    );
  });
  const handleToggleClick = (client: Client, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedClientId(client.id);
    setShowPinModal(true);
    setPin('');
    setShowPin(false);
  };

  const handleConfirm = async () => {
    if (!pin) {
      alert('Please enter PIN');
      return;
    }

    if (pin.length < 4) {
      alert('PIN must be at least 4 digits');
      return;
    }

    try {
      await statusChange({
        id: selectedClientId!,
        pin: pin,
      });
      await refetch();
      setShowPinModal(false);
      setPin('');
      setShowPin(false);
      setSelectedClientId(null);
    } catch (error) {
      console.log(error);
    }
  };

  const handleRowClick = (client: Client) => {
    navigate({ to: '/broker/trader/brokertraderByid/$id', params: { id: client.id } });
  };

  const formatCurrency = (amount: number) => {
    if (amount >= 10000000) {
      return `₹${(amount / 10000000).toFixed(1)}Cr`;
    } else if (amount >= 100000) {
      return `₹${(amount / 100000).toFixed(1)}L`;
    } else if (amount >= 1000) {
      return `₹${(amount / 1000).toFixed(1)}k`;
    }
    return `₹${amount.toLocaleString()}`;
  };

  // Get the selected client for PIN modal
  const selectedClient = clients.find((c) => c.id === selectedClientId);

  // Original columns - unchanged
  const columns = [
    {
      header: 'Trader Name',
      accessor: 'user.fullname',
      render: (row: Client) => (
        <div className="flex items-center gap-3">
          <div>
            <div className="whitespace-nowrap text-sm font-medium text-slate-900">
              {row.user?.fullname}
            </div>
          </div>
        </div>
      ),
    },
    {
      header: 'Broker Name',
      accessor: 'broker.user.fullname',
      render: (row: Client) => (
        <span className="whitespace-nowrap text-sm font-medium text-slate-600">
          {row?.broker?.user?.fullname || 'N/A'}
        </span>
      ),
    },
    {
      header: 'Super Broker Name',
      accessor: 'broker.superBroker.user.fullname',
      render: (row: Client) => (
        <span className="whitespace-nowrap text-sm font-medium text-slate-600">
          {row?.broker?.superBroker?.user?.fullname || 'N/A'}
        </span>
      ),
    },
    {
      header: 'Wallet Balance',
      accessor: 'wallets.amount',
      // isSort:true,
      render: (row: Client) => {
        const amount = row.walletBalance !== undefined
          ? Number(row.walletBalance)
          : walletTotal(row?.wallets);
        return (
          <span className="whitespace-nowrap text-sm text-gray-900">
            ₹{amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        );
      },
    },
    {
      header: 'Asset Under Control',
      accessor: 'wallets.blockedAmount',
      render: (row: Client) => {
        const amount = row.assetUnderControl !== undefined
          ? Number(row.assetUnderControl)
          : (typeof row.wallets?.blockedAmount === 'number'
            ? row.wallets.blockedAmount
            : parseFloat(row.wallets?.blockedAmount as string) || 0);
        return (
          <span className="whitespace-nowrap text-sm text-gray-900">
            ₹{amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        );
      },
    },
    {
      header: 'Margin Amount',
      accessor: 'marginAmount',
      render: (row: Client) => {
        const amount = row.marginAmount !== undefined ? Number(row.marginAmount) : 0;
        return (
          <span className="whitespace-nowrap text-sm text-gray-900">
            ₹{amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        );
      },
    },
    {
      header: 'Total Active Trade',
      accessor: 'totalActiveTrade',
      render: (row: Client) => (
        <span className="whitespace-nowrap text-sm font-medium text-slate-600">
          {row.totalActiveTrade !== undefined ? row.totalActiveTrade : (row._count?.trades || 0)}
        </span>
      ),
    },
    {
      header: 'Total Trade',
      accessor: 'totalTrade',
      render: (row: Client) => {
        const amount = row.totalTrade !== undefined ? Number(row.totalTrade) : (parseFloat(row.wallets?.amount as string) || 0);
        return (
          <span className="whitespace-nowrap text-sm text-gray-900">
            ₹{amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        );
      },
    },

    {
      header: 'Demo Account',
      accessor: 'isDemo',
      render: (row: Client) => (
        <div className="pointer-events-none">
          <input
            type="checkbox"
            checked={!!row.isDemo}
            readOnly
            disabled
            className="h-4 w-4 accent-orange-500"
          />
        </div>
      ),
    },
    // {
    //   header: 'P&L',
    //   accessor: 'pnl',
    //   render: (row: Client) => {
    //     const pnl = row.pnl !== undefined ? Number(row.pnl) : 0;
    //     const isProfit = pnl >= 0;
    //     return (
    //       <span
    //         className={`whitespace-nowrap text-sm font-bold ${
    //           isProfit ? 'text-green-600' : 'text-red-600'
    //         }`}
    //       >
    //         {isProfit ? '+' : ''}
    //         {pnl >= 0
    //           ? `${pnl.toLocaleString()}`
    //           : `-${Math.abs(pnl).toLocaleString()}`}
    //       </span>
    //     );
    //   },
    // },
    {
      header: 'Status',
      accessor: 'user.isActive',
      render: (row: Client) => {
        const isActive = row.user?.isActive === true;
        return (
          <div
            className="flex items-center gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            <label className="relative inline-flex cursor-pointer items-center">
              <input
                type="checkbox"
                className="peer sr-only"
                checked={isActive}
                onChange={(e) => handleToggleClick(row, e)}

              />
              <div className="relative h-5 w-9 rounded-full bg-slate-200 transition-colors after:absolute after:left-[2px] after:top-[2px] after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-emerald-500 peer-checked:after:translate-x-4 peer-disabled:opacity-50" />
            </label>
          </div>
        );
      },
    },
  ];





  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-9xl mx-auto px-4 py-6 md:px-6 md:py-8 bg-[#f8fafc]"
    >
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 md:mb-8">
        <h1 className="text-2xl font-semibold text-slate-900 md:text-3xl">
          Trader Management
        </h1>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              refetch();
              refetchProfile();
            }}
            disabled={isFetching}
            className="rounded bg-orange-500 flex px-1 py-2 text-sm font-medium text-white transition-colors hover:bg-orange-600 mr-2"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          {profile?.traderLimit != null && (
            <span className={`text-sm ${limitReached ? 'text-red-600' : 'text-slate-600'}`}>
              Trader Limit:{' '}
              <strong>
                {profile.traderCount} / {profile.traderLimit}
              </strong>
            </span>
          )}
          <button
            onClick={() => navigate({ to: '/broker/trader/addbrokertrader' })}
            disabled={limitReached}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-md transition-all ${limitReached
              ? 'cursor-not-allowed bg-slate-500'
              : 'bg-gradient-to-r from-orange-500 to-red-500 hover:scale-[1.02] hover:from-orange-600 hover:to-red-600'
              }`}
          >
            <Plus className="h-4 w-4" />
            {limitReached ? 'Trader Limit Reached' : 'Add Trader'}
          </button>
        </div>

      </div>

      {/* Stats Cards Grid - 6 cards */}
      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 md:gap-4">
        {/* <StatCard
          title="Total Traders"
          value={totalClients.toLocaleString()}
          // subtext="Registered clients"
          icon={Users}
          isLoading={isLoading}
        />
        <StatCard
          title="Active Traders"
          value={activeTraders.toLocaleString()}
          // subtext="Active trading"
          icon={Activity}
          isLoading={isLoading}
        />
         <StatCard
          title="Demo Traders"
          value={totalDemoTraders.toLocaleString()}
          // subtext="Active trading"
          icon={Activity}
          isLoading={isLoading}
        /> */}
        <StatCard
          title="Wallet Balance"
          value={Number(totalWalletBalance > 0 ? totalWalletBalance : 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          // subtext="Total volume"
          icon={Briefcase}
          isLoading={isLoading}
        />
        <StatCard
          title="Assets Under Contoll"
          value={Number(assetUnderControll > 0 ? assetUnderControll : 0).toLocaleString('en-IN', { minimumFractionDigits: assetUnderControll > 0 ? 2 : 0, maximumFractionDigits: assetUnderControll > 0 ? 2 : 0 })}
          // subtext="Total volume"
          icon={Briefcase}
          isLoading={isLoading}
        />
        {/* <StatCard
          title="Active Trades"
          value={totalActiveTrades.toLocaleString()}
          // subtext="Total trades"
          icon={TrendingUp}
          isLoading={isLoading}
        /> */}
        {/* <StatCard
          title="Total AUM"
          value={formatCurrency(totalAUM)}
          // subtext="Assets under mgmt"
          icon={Wallet}
          isLoading={isLoading}
        /> */}

        <StatCard
          title="Total Margin Amount"
          value={Number(totalMarginAmount > 0 ? totalMarginAmount : 0).toLocaleString('en-IN', { minimumFractionDigits: totalMarginAmount > 0 ? 2 : 0, maximumFractionDigits: totalMarginAmount > 0 ? 2 : 0 })}
          // subtext="Assets under mgmt"
          icon={Wallet}
          isLoading={isLoading}
        />
        <StatCard
          title="Total Trades"
          value={Number(totalTrades > 0 ? totalTrades : 0).toLocaleString('en-IN', { minimumFractionDigits: totalTrades > 0 ? 2 : 0, maximumFractionDigits: totalTrades > 0 ? 2 : 0 })}
          // subtext="Latest client"
          icon={DollarSign}
          isLoading={isLoading}
        />
        {/* <StatCard
          title="Last Wallet Bal"
          value={formatCurrency(lastWalletBalance)}
          // subtext="Latest client"
          icon={DollarSign}
          isLoading={isLoading}
        /> */}
      </div>

      {/* Optimized Filters - Search + 2 Dropdowns in one line */}
      <div className="mb-6 rounded-2xl border border-black/5 bg-white p-4 shadow-sm md:p-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-4">
          {/* Search Bar */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by Name, Email, Phone or CRN..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-4 text-sm transition-all focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20 md:py-3 md:pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Broker Filter */}
          <div className="w-full md:w-64">
            <select
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 md:py-3"
              value={brokerFilter}
              onChange={(e) => setBrokerFilter(e.target.value)}
            >
              <option value="all">All Brokers</option>
              {brokers.map((broker: any) => (
                <option key={broker} value={broker}>
                  {broker}
                </option>
              ))}
            </select>
          </div>

          {/* Super Broker Filter */}
          <div className="w-full md:w-64">
            <select
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 md:py-3"
              value={superBrokerFilter}
              onChange={(e) => setSuperBrokerFilter(e.target.value)}
            >
              <option value="all">All Super Brokers</option>
              {superBrokers.map((sb: any) => (
                <option key={sb} value={sb}>
                  {sb}
                </option>
              ))}
            </select>
          </div>
          <div className="w-full md:w-56">
            <select
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 md:py-3"
              value={customerFilter}
              onChange={(e) => setCustomerFilter(e.target.value)}
            >
              <option value="all">All Customers({totalClients})</option>
              <option value="active">Active Customers({activeTraders})</option>
              <option value="inactive">Inactive Customers({pendingKyc})</option>
              <option value="demo">Demo Customers({totalDemoTraders})</option>
            </select>
          </div>
        </div>
      </div>

      {/* Customer Filter */}


      {/* Client Table - Original columns unchanged */}
      <GenericTable
        columns={columns}
        data={filteredClients}
        onRowClick={handleRowClick}
        clickable={true}
        rowsPerPage={10}
      />


    </motion.div>
  );
};
