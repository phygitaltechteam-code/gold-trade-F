type WalletAmounts = {
  amount?: number | string | null;
  blockedAmount?: number | string | null;
} | null;

/** Wallet balance to show: free money + blocked money. */
export const walletTotal = (wallet?: WalletAmounts) =>
  (Number(wallet?.amount) || 0) + (Number(wallet?.blockedAmount) || 0);
