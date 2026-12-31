import React, {useState} from 'react';
import {useNavigate, useParams} from '@tanstack/react-router';
import {ArrowLeft} from 'lucide-react';
import GenericTable from '@/components/Forms/Table/GenericTable';
import {
  useMasterBrokersBroker,
  useMasterBrokersBrokerCustomers,
  useMasterBrokersBrokerLedger,
  useMasterBrokersBrokerReport,
  usePayMasterBrokersBroker,
  useToggleMasterBrokersBroker,
  useUpdateMasterBrokersBroker,
} from '@/lib/api/masterpanelapi/brokerapi';
import {formatIndianCurrency} from '@/utils/formatIndianNumber';
import {BrokerStatus} from './BrokerList';

const inputClass =
  'w-full rounded-lg border border-stroke px-3 py-2 text-sm text-black outline-none focus:border-orange-500';
const primaryButton =
  'rounded-lg bg-gradient-to-r from-orange-500 to-red-500 px-4 py-2 text-sm font-medium text-white disabled:opacity-50';
const plainButton =
  'rounded-lg border border-stroke px-4 py-2 text-sm font-medium text-black';

const money = (value: unknown) => formatIndianCurrency(Number(value) || 0);
const date = (value?: string | null) =>
  value ? new Date(value).toLocaleString('en-IN') : '-';

const TABS = {
  customers: 'Traders',
  commission: 'Commission',
  payments: 'Payments',
  ledger: 'Ledger',
} as const;
type Tab = keyof typeof TABS;

const customerColumns = [
  {header: 'Trader Name', accessor: (r: any) => r.user?.fullname || '-'},
  {header: 'Phone Number', accessor: (r: any) => r.user?.phoneNumber || '-'},
  {header: 'Wallet Balance', accessor: (r: any) => money(r.walletBalance)},
  {header: 'Margin Amount', accessor: (r: any) => money(r.marginAmount)},
  {header: 'Active Trades', accessor: (r: any) => r.totalActiveTrade ?? 0},
  {header: 'Demo', accessor: (r: any) => (r.isDemo ? 'Yes' : 'No')},
  {
    header: 'Status',
    accessor: (r: any) => <BrokerStatus isActive={r.user?.isActive} />,
  },
];
const commissionColumns = [
  {
    header: 'Date',
    accessor: (r: any) => new Date(r.date).toLocaleDateString('en-IN'),
  },
  {header: 'Generated', accessor: (r: any) => money(r.commissionGenerated)},
  {header: 'Paid', accessor: (r: any) => money(r.paidCommission)},
  {header: 'Pending', accessor: (r: any) => money(r.pendingCommission)},
  {header: 'Status', accessor: (r: any) => r.status},
];
const paymentColumns = [
  {header: 'Date', accessor: (r: any) => date(r.date)},
  {header: 'Amount', accessor: (r: any) => money(r.amount)},
];
const ledgerColumns = [
  {header: 'Date', accessor: (r: any) => date(r.dateTime)},
  {header: 'Trader', accessor: (r: any) => r.customerName},
  {header: 'Script', accessor: (r: any) => r.script || '-'},
  {header: 'Side', accessor: (r: any) => r.sr},
  {header: 'Qty', accessor: (r: any) => r.qty ?? '-'},
  {
    header: 'Buy Price',
    accessor: (r: any) => (r.buyPrice ? money(r.buyPrice) : '-'),
  },
  {
    header: 'Sell Price',
    accessor: (r: any) => (r.sellPrice ? money(r.sellPrice) : '-'),
  },
  {
    header: 'Broker Commission',
    accessor: (r: any) => money(r.brokerCommission),
  },
  {header: 'Trade Status', accessor: (r: any) => r.status || '-'},
];

const BrokerDetails = () => {
  const {id} = useParams({strict: false}) as {id: string};
  const navigate = useNavigate();
  const {data: broker, isLoading, isError} = useMasterBrokersBroker(id);
  const {data: report} = useMasterBrokersBrokerReport(id);
  const {data: customers = []} = useMasterBrokersBrokerCustomers(id);
  const {data: ledger = []} = useMasterBrokersBrokerLedger(id);
  const updateBroker = useUpdateMasterBrokersBroker();
  const toggleBroker = useToggleMasterBrokersBroker();
  const payBroker = usePayMasterBrokersBroker();

  const [tab, setTab] = useState<Tab>('customers');
  const [form, setForm] = useState<Record<string, string> | null>(null);
  const [formError, setFormError] = useState('');
  const [modal, setModal] = useState<'pay' | 'status' | null>(null);
  const [amount, setAmount] = useState('');
  const [pin, setPin] = useState('');

  if (isLoading) return <p className="p-6 text-sm">Loading...</p>;
  if (isError || !broker) {
    return <p className="p-6 text-sm text-red-500">Broker not found.</p>;
  }

  const fields = [
    {name: 'fullname', label: 'Full Name', value: broker.fullname},
    {name: 'phoneNumber', label: 'Phone Number', value: broker.phoneNumber},
    {name: 'area', label: 'Area', value: broker.area || ''},
    {
      name: 'commission',
      label: 'Commission (%)',
      value: String(broker.brokeragePercent ?? 0),
    },
    {
      name: 'traderLimit',
      label: `Trader Limit (${broker.traderCount ?? 0} used)`,
      value: broker.traderLimit == null ? '' : String(broker.traderLimit),
      emptyText: 'No limit',
    },
    {
      name: 'aadharCardNumber',
      label: 'Aadhar Number',
      value: broker.aadharCardNumber || '',
    },
  ];

  const startEdit = () => {
    setFormError('');
    setForm({
      ...Object.fromEntries(fields.map((f) => [f.name, f.value])),
      password: '',
    });
  };

  const save = async () => {
    if (!form) return;
    // Send only what changed; empty optional fields are left as they are
    const changes: Record<string, unknown> = {};
    fields.forEach(({name, value}) => {
      const next = form[name].trim();
      // An empty trader limit means no limit, so it is sent
      if (next !== value && (next || name === 'traderLimit')) {
        changes[name] = next;
      }
    });
    if (form.password) changes.password = form.password;

    const commission = Number(form.commission);
    if (
      form.commission.trim() === '' ||
      !(commission >= 0 && commission <= 100)
    ) {
      return setFormError('Commission must be a number from 0 to 100');
    }
    if (!/^[0-9]{0,6}$/.test(form.traderLimit.trim())) {
      return setFormError('Trader limit must be a whole number');
    }
    if (!/^[0-9]{10}$/.test(form.phoneNumber)) {
      return setFormError('Phone number must be exactly 10 digits');
    }
    if (form.password && form.password.length < 6) {
      return setFormError('Password must be at least 6 characters');
    }
    if (Object.keys(changes).length === 0) return setForm(null);

    try {
      await updateBroker.mutateAsync({id, data: changes});
      setForm(null);
    } catch {
      // The hook already shows the error
    }
  };

  const closeModal = () => {
    setModal(null);
    setAmount('');
    setPin('');
  };

  const confirmModal = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (modal === 'pay') {
        await payBroker.mutateAsync({
          id,
          amount: Number(amount),
          securityPin: pin,
        });
      } else {
        await toggleBroker.mutateAsync({id, securityPin: pin});
      }
      closeModal();
    } catch {
      // The hook already shows the error
    }
  };

  const summary = report?.summary;
  const tables = {
    customers: {columns: customerColumns, data: customers},
    commission: {
      columns: commissionColumns,
      data: report?.commissionHistory ?? [],
    },
    payments: {columns: paymentColumns, data: report?.paidHistory ?? []},
    ledger: {columns: ledgerColumns, data: ledger},
  };
  const isBusy = payBroker.isPending || toggleBroker.isPending;

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            aria-label="Back to brokers"
            onClick={() => navigate({to: '/masterbroker/brokers'})}
            className="rounded-lg border border-stroke p-2"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-xl font-semibold text-black">
              {broker.fullname}
            </h1>
            <p className="text-sm text-slate-500">{broker.BKId}</p>
          </div>
          <BrokerStatus isActive={broker.isActive} />
        </div>
        <div className="flex gap-2">
          <button onClick={() => setModal('status')} className={plainButton}>
            {broker.isActive ? 'Deactivate' : 'Activate'}
          </button>
          <button onClick={() => setModal('pay')} className={primaryButton}>
            Pay Commission
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          ['Commission Generated', summary?.commissionGenerated],
          ['Paid', summary?.paidCommission],
          ['Pending', summary?.pendingCommission],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-lg border border-stroke bg-white p-4"
          >
            <p className="text-sm text-slate-500">{label}</p>
            <p className="text-lg font-semibold text-black">{money(value)}</p>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-stroke bg-white p-4 md:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold text-black">Broker Details</h2>
          {form ? (
            <div className="flex gap-2">
              <button onClick={() => setForm(null)} className={plainButton}>
                Cancel
              </button>
              <button
                onClick={save}
                disabled={updateBroker.isPending}
                className={primaryButton}
              >
                {updateBroker.isPending ? 'Saving...' : 'Save'}
              </button>
            </div>
          ) : (
            <button onClick={startEdit} className={plainButton}>
              Edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {fields.map(({name, label, value, emptyText = '-'}) => (
            <div key={name}>
              <label
                htmlFor={name}
                className="mb-1 block text-xs text-slate-500"
              >
                {label}
              </label>
              {form ? (
                <input
                  id={name}
                  value={form[name]}
                  onChange={(e) => setForm({...form, [name]: e.target.value})}
                  placeholder={emptyText === '-' ? undefined : emptyText}
                  className={inputClass}
                />
              ) : (
                <p className="text-sm text-black">{value || emptyText}</p>
              )}
            </div>
          ))}
          {form && (
            <div>
              <label
                htmlFor="password"
                className="mb-1 block text-xs text-slate-500"
              >
                New Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => setForm({...form, password: e.target.value})}
                placeholder="Leave empty to keep the current one"
                className={inputClass}
              />
            </div>
          )}
        </div>
        {form && (
          <p className="mt-3 text-xs text-slate-500">
            A new commission applies to orders placed after you save. Leave the
            trader limit empty for no limit; a lower limit keeps the existing
            traders.
          </p>
        )}
        {form && formError && (
          <p className="mt-2 text-sm text-red-500">{formError}</p>
        )}
      </div>

      <div className="rounded-lg border border-stroke bg-white">
        <div className="flex flex-wrap border-b border-stroke">
          {(Object.keys(TABS) as Tab[]).map((key) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-4 py-3 text-sm font-medium md:px-6 ${
                tab === key
                  ? 'border-b-2 border-orange-500 text-orange-500'
                  : 'text-bodydark2'
              }`}
            >
              {TABS[key]} ({tables[key].data.length})
            </button>
          ))}
        </div>
        <div className="p-4">
          <GenericTable
            key={tab}
            columns={tables[tab].columns}
            data={tables[tab].data}
            clickable={tab === 'customers'}
            onRowClick={
              tab === 'customers'
                ? (row: any) =>
                    navigate({
                      to: '/masterbroker/client-details/$id',
                      params: {id: row.id},
                    })
                : undefined
            }
          />
        </div>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={confirmModal}
            className="w-full max-w-sm space-y-4 rounded-xl bg-white p-6 shadow-lg"
          >
            <h2 className="text-lg font-semibold text-black">
              {modal === 'pay'
                ? `Pay ${broker.fullname}`
                : `${broker.isActive ? 'Deactivate' : 'Activate'} ${broker.fullname}?`}
            </h2>
            {modal === 'pay' && (
              <div>
                <label
                  htmlFor="amount"
                  className="mb-1 block text-sm text-black"
                >
                  Amount (pending {money(summary?.pendingCommission)})
                </label>
                <input
                  id="amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  autoFocus
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className={inputClass}
                />
              </div>
            )}
            {modal === 'status' && broker.isActive && (
              <p className="text-sm text-slate-600">
                The broker will not be able to log in. Existing traders stay
                under this broker and its commission continues.
              </p>
            )}
            <div>
              <label htmlFor="pin" className="mb-1 block text-sm text-black">
                Security PIN
              </label>
              <input
                id="pin"
                type="password"
                inputMode="numeric"
                pattern="[0-9]{6}"
                title="6-digit PIN"
                maxLength={6}
                required
                autoComplete="off"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={closeModal}
                className={plainButton}
              >
                Cancel
              </button>
              <button type="submit" disabled={isBusy} className={primaryButton}>
                {isBusy ? 'Processing...' : 'Confirm'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default BrokerDetails;
