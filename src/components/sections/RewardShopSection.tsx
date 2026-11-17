'use client';

import React, { useState } from 'react';
import { ShopItem, Transaction } from '../../types';
import { playCoinSound } from '../../lib/audio';
import { 
  ShoppingBag, 
  Coins, 
  Plus, 
  Trash2, 
  Check, 
  Smartphone, 
  Tv, 
  Gamepad2, 
  Coffee, 
  Bed, 
  History,
  Sparkles,
  AlertCircle
} from 'lucide-react';

interface RewardShopSectionProps {
  coins: number;
  shopItems: ShopItem[];
  transactions: Transaction[];
  onPurchaseReward: (item: ShopItem) => void;
  onAddCustomReward: (item: {
    title: string;
    description: string;
    costCoins: number;
    icon: string;
    category: 'Entertainment' | 'Gaming' | 'Social' | 'Treat' | 'Rest';
  }) => void;
  onDeleteCustomReward: (itemId: string) => void;
  soundEnabled: boolean;
}

export function RewardShopSection({
  coins,
  shopItems,
  transactions,
  onPurchaseReward,
  onAddCustomReward,
  onDeleteCustomReward,
  soundEnabled,
}: RewardShopSectionProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCost, setNewCost] = useState(40);
  const [newCategory, setNewCategory] = useState<'Entertainment' | 'Gaming' | 'Social' | 'Treat' | 'Rest'>('Entertainment');

  // Purchase confirmation state
  const [confirmItem, setConfirmItem] = useState<ShopItem | null>(null);

  const getIconComponent = (iconName: string) => {
    switch (iconName) {
      case 'smartphone': return Smartphone;
      case 'tv': return Tv;
      case 'gamepad-2': return Gamepad2;
      case 'coffee': return Coffee;
      case 'bed': return Bed;
      default: return Sparkles;
    }
  };

  const handleConfirmPurchase = () => {
    if (!confirmItem) return;
    if (coins < confirmItem.costCoins) return;

    playCoinSound(soundEnabled);
    onPurchaseReward(confirmItem);
    setConfirmItem(null);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    onAddCustomReward({
      title: newTitle.trim(),
      description: newDesc.trim() || 'Custom earned guilt-free reward',
      costCoins: Number(newCost) || 30,
      icon: 'sparkles',
      category: newCategory,
    });

    setNewTitle('');
    setNewDesc('');
    setIsAdding(false);
  };

  return (
    <div className="space-y-6">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            Personal Reward Shop
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Convert real productivity into guilt-free leisure. No real money • Pure self-discipline economy.
          </p>
        </div>

        {/* Live Coin Balance Pill */}
        <div className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 shadow-sm">
          <Coins className="w-4 h-4 text-amber-400" />
          <div className="flex flex-col text-left">
            <span className="text-[9px] uppercase tracking-wider font-semibold text-zinc-500">Available Balance</span>
            <span className="text-sm font-bold font-mono text-amber-300">{coins} Gold</span>
          </div>
        </div>
      </div>

      {/* REWARD SHOP CARDS GRID */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
            Available Rewards
          </h3>
          <button
            onClick={() => setIsAdding(!isAdding)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold shadow-sm transition-all"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" /> Add Custom Reward
          </button>
        </div>

        {/* Add Custom Reward Form */}
        {isAdding && (
          <form onSubmit={handleAddSubmit} className="rpg-panel rounded-2xl p-6 border border-zinc-700 mb-6 space-y-3 shadow-sm">
            <h4 className="text-xs font-semibold text-zinc-200 uppercase tracking-wider">
              Create Custom Personal Reward
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <input
                  type="text"
                  required
                  placeholder="e.g. 1 Hour Guitar Session or Watch Movie"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
                />
              </div>
              <div>
                <input
                  type="number"
                  min="10"
                  max="1000"
                  value={newCost}
                  onChange={(e) => setNewCost(Number(e.target.value))}
                  placeholder="Cost in Gold"
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-3.5 py-1.5 rounded-lg bg-zinc-800 text-xs text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-white text-black text-xs font-semibold hover:bg-zinc-200"
              >
                Save Reward
              </button>
            </div>
          </form>
        )}

        {/* Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {shopItems.map((item) => {
            const Icon = getIconComponent(item.icon);
            const canAfford = coins >= item.costCoins;

            return (
              <div
                key={item.id}
                className="rpg-panel rounded-2xl p-5 border border-zinc-800/80 hover:border-zinc-700 transition-all flex flex-col justify-between group bg-zinc-900/40"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl bg-zinc-800 border border-zinc-700/80 flex items-center justify-center">
                      <Icon className="w-5 h-5 text-zinc-300" />
                    </div>

                    <span className="text-xs font-mono font-medium text-amber-300 bg-zinc-900 border border-zinc-800 px-2.5 py-1 rounded-lg">
                      {item.costCoins} Gold
                    </span>
                  </div>

                  <h4 className="text-sm font-semibold text-white mb-1 group-hover:text-zinc-200 transition-colors">
                    {item.title}
                  </h4>
                  <p className="text-xs text-zinc-400 leading-relaxed mb-4">
                    {item.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between">
                  <span className="text-[11px] font-mono text-zinc-500">
                    Redeemed: {item.timesRedeemed}x
                  </span>

                  <button
                    onClick={() => setConfirmItem(item)}
                    disabled={!canAfford}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      canAfford
                        ? 'bg-zinc-800 hover:bg-white hover:text-black text-zinc-200 border border-zinc-700 shadow-sm'
                        : 'bg-zinc-900 text-zinc-600 cursor-not-allowed border border-zinc-800'
                    }`}
                  >
                    {canAfford ? 'Redeem' : 'Need More Gold'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* TRANSACTION LEDGER / HISTORY */}
      <div className="rpg-panel rounded-2xl p-6 border border-zinc-800/80 space-y-3">
        <div className="flex items-center gap-2 pb-3 border-b border-zinc-800">
          <History className="w-4 h-4 text-zinc-400" />
          <h3 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
            Gold Ledger & Audit Trail ({transactions.length})
          </h3>
        </div>

        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {transactions.slice(0, 10).map((tx) => (
            <div
              key={tx.id}
              className="p-3 rounded-xl bg-zinc-900/50 border border-zinc-800/80 flex items-center justify-between text-xs"
            >
              <div>
                <span className="font-medium text-white">{tx.description}</span>
                <span className="text-[10px] text-zinc-500 block font-mono">
                  {new Date(tx.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                </span>
              </div>

              <span className={`font-mono font-medium ${tx.type === 'EARNED' ? 'text-emerald-400' : 'text-zinc-400'}`}>
                {tx.type === 'EARNED' ? '+' : '-'}{tx.amount} Gold
              </span>
            </div>
          ))}

          {transactions.length === 0 && (
            <p className="text-xs text-zinc-500 py-4 text-center">
              Complete quests and maintain habits to earn gold coins.
            </p>
          )}
        </div>
      </div>

      {/* CONFIRMATION MODAL */}
      {confirmItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="rpg-panel rounded-2xl p-6 border border-zinc-700 max-w-sm w-full space-y-4 shadow-xl">
            <h3 className="text-sm font-semibold text-white">
              Confirm Reward Redemption
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Spend <strong className="text-amber-300 font-mono">{confirmItem.costCoins} Gold</strong> for <strong>"{confirmItem.title}"</strong>?
            </p>

            <div className="flex justify-end gap-2 pt-3 border-t border-zinc-800">
              <button
                onClick={() => setConfirmItem(null)}
                className="px-3.5 py-1.5 rounded-lg bg-zinc-800 text-xs text-zinc-300 font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmPurchase}
                className="px-4 py-1.5 rounded-lg bg-white text-black text-xs font-semibold hover:bg-zinc-200"
              >
                Confirm & Redeem
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
