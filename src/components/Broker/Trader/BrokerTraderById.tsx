import React, { useState, useMemo, useEffect } from 'react';
import {
    ChevronLeft,
    CreditCard,
    TrendingUp,
    Loader2,
    ShieldCheck,
} from 'lucide-react';
import { motion } from 'framer-motion';

import { Route } from '@/routes/_app/broker/trader/brokertraderByid.$id';
import { useNavigate } from '@tanstack/react-router';
import toast from 'react-hot-toast';
import { useGetBrokerClientById, useGetBrokerClientLedgerById } from './broekrtradermutaion';
import { ClientDetailStats } from '@/components/Clients/ClientDetailStats';
import { ClientDocs } from '@/components/Clients/ClientDocs';
import { ClientTabs } from '@/components/Clients/ClientTabs';
import { ClientProfileInfo } from '@/components/Clients/ClientProfileInfo';
import { BrokerTraderProfile } from './BrokerTraderProfie';
import { useAuthContext } from '@/context/AuthContext';
import { formatIndianCurrency } from '@/utils/formatIndianNumber';
import { walletTotal } from '@/utils/walletTotal';

const formatQtyLot = (item: any) => {
    if (!item) return '-';
    const qty = item.qty || item.Qty || 0;
    const lotSize = item.lotSize || item.lotSize || 0;
    if (lotSize && lotSize !== qty) {
        return `${qty}/${lotSize}`;
    }
    return qty;
};

const formatPnL = (item: any) => {
    const rawPnl = item?.pnl !== undefined ? item?.pnl : item?.['p&l'];
    if (rawPnl === null || rawPnl === undefined || rawPnl === '') return '-';
    const pnl = Number(rawPnl);
    if (isNaN(pnl)) return '-';

    const sign = pnl > 0 ? '+' : pnl < 0 ? '-' : '';
    const absVal = Math.abs(pnl);
    const hasDecimal = absVal % 1 !== 0;

    const formattedNum = new Intl.NumberFormat('en-IN', {
        minimumFractionDigits: 0,
        maximumFractionDigits: hasDecimal ? 2 : 0,
    }).format(absVal);

    return `${sign}₹${formattedNum}`;
};

const renderDateTimeVertical = (value: string) => {
    if (!value || value === '-' || value === 'N/A') return <span>{value}</span>;
    const parts = value.split(', ');
    if (parts.length === 2) {
        return (
            <div className="flex flex-col">
                <span>{parts[0]}</span>
                <span className="text-gray-500 text-xs">{parts[1]}</span>
            </div>
        );
    }
    return <span>{value}</span>;
};

const formatCommission = (val: any) => {
    const num = Number(val);
    if (isNaN(num) || num <= 0) return '0';
    return num.toFixed(2);
};

export const BrokerTraderById: React.FC = () => {
    const { id } = Route.useParams();
    const navigate = useNavigate();
    const [isEditing, setIsEditing] = useState(false);
    const { data: clientData, isLoading, refetch } = useGetBrokerClientById(id);
    const displayClient = clientData;

    console.log('displayClient', displayClient?.intradayLeverage);
    const [activeTab, setActiveTab] = useState('ledger');
    const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
    const [walletActionType, setWalletActionType] = useState<'add' | 'withdraw'>(
        'add',
    );
    const [walletAmount, setWalletAmount] = useState('');
    const [walletPin, setWalletPin] = useState('');
    const [showWalletPin, setShowWalletPin] = useState(false);
    const [isMarginModalOpen, setIsMarginModalOpen] = useState(false);
    const [intradayMargin, setIntradayMargin] = useState('');
    const [holdingMargin, setHoldingMargin] = useState('');
    const [marginPin, setMarginPin] = useState('');
    const [showMarginPin, setShowMarginPin] = useState(false);
    const [editData, setEditData] = useState({
        fullname: '',
        phoneNumber: '',
        aadharCardNumber: '',
        brokeragePercent: '',
        address: '',
        password: '',
        type: '',
        panCardNumber: '',
        stockHoldingLimit: 0,
    });

    useEffect(() => {
        if (displayClient) {
            setIntradayMargin(
                displayClient?.intradayLeverage != null
                    ? String(displayClient.intradayLeverage)
                    : ''
            );
            setHoldingMargin(
                displayClient?.deliveryLeverage != null
                    ? String(displayClient.deliveryLeverage)
                    : ''
            );
            // Update editData when displayClient loads
            setEditData({
                fullname: displayClient?.user?.fullname || '',
                phoneNumber: displayClient?.user?.phoneNumber || '',
                aadharCardNumber: displayClient?.aadharCardNumber || '',
                brokeragePercent: displayClient?.brokeragePercent || '',
                address: displayClient?.address || '',
                password: '',
                type: displayClient?.type || '',
                panCardNumber: displayClient?.panCardNumber || '',
                stockHoldingLimit: displayClient?.stockHoldingLimit || 0,
            });
        }
    }, [displayClient]);

    const { data: ledgerData, refetch: refetchLedger } = useGetBrokerClientLedgerById(id);
    const { user, token } = useAuthContext();

    const [tradingLedgerData, setTradingLedgerData] = useState<any[]>([]);
    const [paymentData, setPaymentData] = useState<any[]>([]);

    const totalPnL = useMemo(() => {
        return tradingLedgerData.reduce((sum: number, item: any) => {
            return sum + Number(item.pnl ?? item['p&l'] ?? 0);
        }, 0);
    }, [tradingLedgerData]);

    // Trading Ledger Data from API
    useEffect(() => {
        const tradingLedgers = ledgerData?.data || [];
        const formattedLedgers = tradingLedgers.map((item: any) => {
            const amountVal =
                item.amount ?? item.transactionAmount ?? item.paidAmount ?? 0;
            const typeVal = item.type ?? item.paymentStatus ?? item.sr ?? '';
            const dateSource = item.dateTime ?? item.createdAt;

            return {
                ...item,
                dateTime: dateSource
                    ? new Date(dateSource).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                    })
                    : '-',
                buyTime: item.buyTime
                    ? new Date(item.buyTime).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                    })
                    : '-',
                sellTime: item.sellTime
                    ? new Date(item.sellTime).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                    })
                    : '-',
                type: typeVal,
                amount: `₹${amountVal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`,
                balanceAfter: `₹${(item.balanceAfter ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`,
            };
        });
        setTradingLedgerData(formattedLedgers);
    }, [ledgerData]);

    // WebSocket connection for live trade updates
    useEffect(() => {
        const brokerId = user?.roleId || user?.id || (user as any)?._id || '';
        const customerId = id || '';
        const envWs = import.meta.env.VITE_WS_URL;
        const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://192.168.29.227:5677';
        let baseWsUrl = 'ws://192.168.29.227:5677';
        try {
            const url = new URL(serverUrl);
            const protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
            baseWsUrl = `${protocol}//${url.host}`;
        } catch (_) {}

        const tokenParam = token?.accessToken ? `&token=${encodeURIComponent(token.accessToken)}` : '';
        const wsUrl = `${baseWsUrl}?room=transaction_ledger&brokerId=${encodeURIComponent(brokerId)}&customerId=${encodeURIComponent(customerId)}${tokenParam}`;

        const ws = new WebSocket(wsUrl);

        ws.onopen = () => {
            try {
                ws.send(JSON.stringify({ type: 'JOIN_TRANSACTION_LEDGER', brokerId, customerId }));
            } catch (e) {}
        };

        ws.onmessage = (event) => {
            try {
                const message = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;

                // Auto-refresh when trade is executed, modified, or closed/squared off
                if (
                    message.type === 'TRANSACTION_LEDGER_TRADE_CHANGED' ||
                    message.action === 'REFRESH_TABLE'
                ) {
                    console.log('[BrokerTraderById WS] Auto-refresh triggered via TRANSACTION_LEDGER_TRADE_CHANGED');
                    refetchLedger();
                    return;
                }

                if (
                    message.type === 'TRANSACTION_LEDGER_LIVE_UPDATE' ||
                    message.type === 'TRANSACTION_LEDGER_OPEN_TRADES' ||
                    message.type === 'OPEN_TRADES' ||
                    message.type === 'LEDGER_UPDATE' ||
                    Array.isArray(message.data) ||
                    Array.isArray(message)
                ) {
                    const liveOpenTrades = Array.isArray(message.data)
                        ? message.data
                        : Array.isArray(message)
                        ? message
                        : message.trades || [message.data || message];

                    const openTradeMap = new Map();
                    liveOpenTrades.forEach((t: any) => {
                        if (!t) return;
                        const orderId = t.orderId || t.tradeId || t.transactionId || t.id || t._id;
                        const pnl = t.pnl !== undefined ? t.pnl : t['p&l'];
                        const status = t.status || 'OPEN';
                        if (orderId && pnl !== undefined) {
                            console.log('orderId:', orderId, 'P&L:', pnl, 'status:', status);
                        }
                        if (t.orderId) openTradeMap.set(String(t.orderId), t);
                        if (t.tradeId) openTradeMap.set(String(t.tradeId), t);
                        if (t.transactionId) openTradeMap.set(String(t.transactionId), t);
                        if (t._id) openTradeMap.set(String(t._id), t);
                        if (t.id) openTradeMap.set(String(t.id), t);
                    });

                    setTradingLedgerData((prevData) => {
                        const updated = prevData.map((row: any) => {
                            const liveUpdate =
                                (row.orderId && openTradeMap.get(String(row.orderId))) ||
                                (row.tradeId && openTradeMap.get(String(row.tradeId))) ||
                                (row.transactionId && openTradeMap.get(String(row.transactionId))) ||
                                (row._id && openTradeMap.get(String(row._id))) ||
                                (row.id && openTradeMap.get(String(row.id))) ||
                                null;

                            if (liveUpdate && row.status?.toString().toLowerCase() === 'open') {
                                const newPnl = liveUpdate.pnl !== undefined ? liveUpdate.pnl : liveUpdate['p&l'];
                                const matchedId = row.orderId || liveUpdate.orderId || row.tradeId || liveUpdate.tradeId || row.transactionId;
                                const newStatus = liveUpdate.status || row.status || 'OPEN';

                                console.log('orderId:', matchedId, 'P&L:', newPnl, 'status:', newStatus);

                                const isBuy = (row.sr || row.side || '').toString().toUpperCase() === 'BUY';
                                const newBuyPrice = liveUpdate.buyPrice !== undefined && liveUpdate.buyPrice !== null
                                    ? liveUpdate.buyPrice
                                    : (isBuy ? (row.buyPrice ?? row.price) : (liveUpdate.currentPrice ?? row.buyPrice));

                                const newSellPrice = liveUpdate.sellPrice !== undefined && liveUpdate.sellPrice !== null
                                    ? liveUpdate.sellPrice
                                    : (!isBuy ? (row.sellPrice ?? row.price) : (liveUpdate.currentPrice ?? row.sellPrice));

                                return {
                                    ...row,
                                    currentPrice: liveUpdate.currentPrice ?? row.currentPrice,
                                    buyPrice: newBuyPrice,
                                    sellPrice: newSellPrice,
                                    pnl: newPnl,
                                    'p&l': newPnl,
                                    status: liveUpdate.status || row.status,
                                };
                            }
                            return row;
                        });
                        return updated;
                    });
                }
            } catch (err) {
                console.error('[BrokerTraderById WS] Message error:', err);
            }
        };

        return () => {
            try {
                if (ws.readyState === WebSocket.OPEN) {
                    ws.send(JSON.stringify({ type: 'LEAVE_TRANSACTION_LEDGER' }));
                }
                ws.close();
            } catch (_) {}
        };
    }, [user, token]);

    useEffect(() => {
        const tradingLedgers = clientData?.tradingLedgers || [];
        const formattedLedgers = tradingLedgers.map((item: any) => {
            const amountVal =
                item.amount ?? item.transactionAmount ?? item.paidAmount ?? 0;
            const typeVal = item.type ?? item.paymentStatus ?? item.sr ?? '';
            const dateSource = item.dateTime ?? item.createdAt;

            return {
                ...item,
                dateTime: item.createdAt
                    ? new Date(item.createdAt).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                    })
                    : '-',
                balanceAfter: `₹${(item.balanceAfter ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`,
                amount: `₹${amountVal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`,
            };
        });
        setPaymentData(formattedLedgers);
    }, [clientData]);

    const renderDateTime = (dateString: string) => {
        if (!dateString || dateString === '-') return '-';
        const parts = dateString.split(', ');
        if (parts.length === 2) {
            return (
                <div className="flex flex-col">
                    <span>{parts[0]}</span>
                    <span className="text-xs text-gray-900">{parts[1]}</span>
                </div>
            );
        }
        return dateString;
    };

    const ledgerColumns = [
        { header: 'Date & Time', accessor: 'dateTime', render: (item: any) => renderDateTime(item.dateTime) },
        { header: 'Trader Name', accessor: 'customerName' },
        { header: 'Script', accessor: 'script' },
        { header: 'Qty/Lot', accessor: (item: any) => formatQtyLot(item) },
        {
            header: 'Buy Price',
            accessor: 'buyPrice',
            render: (item: any) => <span>{item.buyPrice ? formatIndianCurrency(item.buyPrice) : '-'}</span>,
        },
        {
            header: 'Sell Price',
            accessor: 'sellPrice',
            render: (item: any) => <span>{item.sellPrice ? formatIndianCurrency(item.sellPrice) : '-'}</span>,
        },
        { header: 'Buy Time', accessor: 'buyTime', render: (item: any) => renderDateTime(item.buyTime) },
        { header: 'Sell Time', accessor: 'sellTime', render: (item: any) => renderDateTime(item.sellTime) },
        {
            header: 'Status',
            accessor: 'status',
            render: (item: any) => <span>{item.status || '-'}</span>,
        },
        {
            header: 'P&L',
            accessor: (item: any) => formatPnL(item),
            render: (item: any) => {
                const rawPnl = item?.pnl !== undefined ? item?.pnl : item?.['p&l'];
                if (rawPnl === null || rawPnl === undefined || rawPnl === '' || rawPnl === '-') {
                    return <span>-</span>;
                }
                const pnl = Number(typeof rawPnl === 'string' ? rawPnl.replace(/[₹,+]/g, '') : rawPnl);
                if (isNaN(pnl)) {
                    return <span>-</span>;
                }
                const isPositive = pnl > 0;
                const isNegative = pnl < 0;
                return (
                    <span
                        className={`font-semibold whitespace-nowrap inline-block ${
                            isPositive ? 'text-green-600' : isNegative ? 'text-red-600' : 'text-gray-900'
                        }`}
                    >
                        {formatPnL(item)}
                    </span>
                );
            },
        },
        { header: 'Admin Commission', accessor: (item: any) => formatCommission(item.companyCommission) },
        { header: 'Super Broker Commission', accessor: (item: any) => formatCommission(item.superBrokerCommission) },
        { header: 'Broker Commission', accessor: (item: any) => formatCommission(item.brokerCommission) },
    ];

    const tradingLedgerColumns = [
        {
            header: 'Date & Time',
            accessor: 'dateTime',
            className: 'min-w-[160px]',
        },
        {
            header: 'Type',
            accessor: 'type',
            render: (item: any) => (
                <span
                    className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${item.type === 'CREDIT'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-red-100 text-red-700'
                        }`}
                >
                    {item.type === 'CREDIT' ? 'Credit' : 'Debit'}
                </span>
            ),
        },
        {
            header: 'Amount',
            accessor: 'amount',
            render: (item: any) => (
                <span className="text-gray-900">
                    {item.amount}
                </span>
            ),
        },
        {
            header: 'Balance After',
            accessor: 'balanceAfter',
            render: (item: any) => (
                <span className="text-gray-900">{item.balanceAfter}</span>
            ),
        },
        {
            header: 'Notes',
            accessor: 'Notes',
            render: (item: any) => (
                <span className="text-gray-900">{item.Notes}</span>
            ),
        },
    ];

    // Handle edit functions
    const handleEditClick = () => {
        setEditData({
            fullname: displayClient?.user?.fullname || '',
            phoneNumber: displayClient?.user?.phoneNumber || '',
            aadharCardNumber: displayClient?.aadharCardNumber || '',
            brokeragePercent: displayClient?.brokeragePercent || '',
            address: displayClient?.address || '',
            password: '',
            type: displayClient?.type || '',
            panCardNumber: displayClient?.panCardNumber || '',
            stockHoldingLimit: displayClient?.stockHoldingLimit || 0,
        });
        setIsEditing(true);
    };

    const handleCancel = () => {
        setIsEditing(false);
    };

    const handleSave = () => {
        // Save logic here
        toast.success('Profile updated successfully!');
        setIsEditing(false);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setEditData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleBack = () => {
        navigate({ to: '/broker/trader/brokertrader' });
    };

    if (isLoading) {
        return (
            <div className="mx-auto max-w-7xl px-6 py-8 text-center">
                <Loader2 className="mx-auto mb-4 h-8 w-8 animate-spin text-orange-500" />
                <p className="text-slate-500">Loading client details...</p>
            </div>
        );
    }

    const fullName = displayClient?.user?.fullname || 'Unknown';
    const email = displayClient?.user?.email || 'N/A';
    const phone = displayClient?.user?.phoneNumber || 'N/A';
    const isActive = displayClient?.user?.isActive || false;
    const isVerified = displayClient?.user?.isVerified || false;
    const walletAmountValue = walletTotal(displayClient?.wallets);
    const blockedAmount = parseFloat(
        displayClient?.wallets?.blockedAmount || '0',
    );
    const aadharNumber = displayClient?.aadharCardNumber || 'N/A';
    const stockHoldingLimit = displayClient?.stockHoldingLimit || 0;
    const panCardNumber = displayClient?.panCardNumber || 'N/A';
    const type = displayClient?.type || 'N/A';

    return (
        <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="max-w-9xl mx-auto px-4 py-6 md:px-6 md:py-8 bg-[#f8fafc]"
        >
            {/* Header */}
            <div className="mb-6 flex flex-col justify-between gap-4 md:mb-8 md:flex-row md:items-center">
                <div className="flex items-center gap-4">
                    <button
                        onClick={handleBack}
                        className="rounded-xl border border-slate-200 bg-white p-2 transition-colors hover:bg-slate-50"
                    >
                        <ChevronLeft className="h-5 w-5 text-slate-600" />
                    </button>
                    <div>
                        <div className="mb-1 flex flex-wrap items-center gap-3">
                            <h1 className="text-xl font-semibold text-slate-900 md:text-2xl">
                                {fullName}
                            </h1>
                            {isActive && isVerified && (
                                <span className="flex items-center gap-1 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                                    <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                    Verified Active
                                </span>
                            )}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                            <span className="flex items-center gap-1">
                                <ShieldCheck className="h-3 w-3" /> CRN:{' '}
                                {displayClient?.CRN || 'N/A'}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:gap-8">
                <div className="space-y-6 lg:col-span-2">
                    {/* Quick Stats Component */}
                    <ClientDetailStats
                        walletAmountValue={walletAmountValue}
                        blockedAmount={blockedAmount}
                        totalPnL={totalPnL}
                    />

                    {/* Profile Info Component */}
                    <BrokerTraderProfile
                        displayClient={displayClient}
                        isEditing={isEditing}
                        editData={editData}
                        handleInputChange={handleInputChange}
                        handleSave={handleSave}
                        handleCancel={handleCancel}
                        handleEditClick={handleEditClick}
                        fullName={fullName}
                        phone={phone}
                        aadharNumber={aadharNumber}
                        stockHoldingLimit={stockHoldingLimit}
                        panCardNumber={panCardNumber}
                        type={type}
                    />

                    {/* Documentation Component */}
                    <ClientDocs displayClient={displayClient} />

                    {/* Tabs: Ledger & Payment & Trading Ledger Component */}
                    <ClientTabs
                        activeTab={activeTab}
                        setActiveTab={setActiveTab}
                        tradingLedgerData={tradingLedgerData}
                        paymentData={paymentData}
                        ledgerColumns={ledgerColumns}
                        tradingLedgerColumns={tradingLedgerColumns}
                    />
                </div>
            </div>
        </motion.div>
    );
};