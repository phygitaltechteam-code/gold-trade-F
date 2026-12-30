import React from 'react';
import {Plus} from 'lucide-react';
import {
  isUserLimitReached,
  useGetMasterBrokerLimit,
} from '@/lib/api/masterpanelapi/masterapi';

type Props = {
  label: string;
  onClick: () => void;
};

/** User limit usage and an add button that is disabled when the limit is reached. */
const UserLimitAddButton = ({label, onClick}: Props) => {
  const {data: limit} = useGetMasterBrokerLimit();
  const limitReached = isUserLimitReached(limit);

  return (
    <div className="flex flex-wrap items-center gap-3">
      {limit && (
        <span
          className={`text-sm ${limitReached ? 'text-red-600' : 'text-slate-600'}`}
        >
          User Limit:{' '}
          <strong>
            {limit.usedCount} / {limit.customerLimit}
          </strong>{' '}
          (Brokers {limit.brokerCount} + Traders {limit.customerCount})
        </span>
      )}
      <button
        type="button"
        onClick={onClick}
        disabled={limitReached}
        className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-md transition-all ${
          limitReached
            ? 'cursor-not-allowed bg-slate-500'
            : 'bg-gradient-to-r from-orange-500 to-red-500 hover:scale-[1.02] hover:from-orange-600 hover:to-red-600'
        }`}
      >
        <Plus className="h-4 w-4" />
        {limitReached ? 'User Limit Reached' : label}
      </button>
    </div>
  );
};

export default UserLimitAddButton;
