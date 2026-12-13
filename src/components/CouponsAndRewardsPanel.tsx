import React, {useMemo, useState} from 'react';
import {
  Award,
  Ban,
  Check,
  Gift,
  Plus,
  Sparkles,
  Ticket,
  Trophy,
} from 'lucide-react';
import {INTENSITY_LABELS} from '../data/categories';
import {formatChallengeText} from '../data/challenges';
import {PREDEFINED_COUPONS, REWARD_TIERS} from '../data/couponsAndRewards';
import {
  getCurrentRewardTier,
  getEffectiveMaxIntensity,
  getTodayKey,
} from '../lib/storage';
import {AppState, CoupleCoupon, IntensityLevel} from '../types';

interface Props {
  state: AppState;
  mode: 'coupons' | 'rewards';
  onOfferCoupon: (coupon: Omit<CoupleCoupon, 'id' | 'createdAt' | 'status'>) => void;
  onRedeemCoupon: (id: string) => void;
  onDismissPermanent: (id: string) => void;
  onDailyCheckIn: () => void;
  onClaimSurprise: (tierId: string) => void;
}

export const CouponsAndRewardsPanel: React.FC<Props> = ({
  state,
  mode,
  onOfferCoupon,
  onRedeemCoupon,
  onDismissPermanent,
  onDailyCheckIn,
  onClaimSurprise,
}) => {
  const effectiveMax = getEffectiveMaxIntensity(state);
  const activePartner = state.partners[state.activePartnerIndex];
  const targetPartner = state.partners[state.activePartnerIndex === 0 ? 1 : 0];

  const [giverIdx, setGiverIdx] = useState<0 | 1>(state.activePartnerIndex);
  const recipientIdx: 0 | 1 = giverIdx === 0 ? 1 : 0;
  const giver = state.partners[giverIdx];
  const recipient = state.partners[recipientIdx];

  const [couponTab, setCouponTab] = useState<'wallet' | 'catalog' | 'custom'>(
    'wallet'
  );
  const [customTitle, setCustomTitle] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [customIntensity, setCustomIntensity] = useState<IntensityLevel>(
    Math.min(3, effectiveMax) as IntensityLevel
  );
  const [toastMsg, setToastMsg] = useState('');

  const availablePresets = useMemo(
    () =>
      PREDEFINED_COUPONS.filter(
        (c) => !state.dismissedIds.includes(c.id) && c.intensity <= effectiveMax
      ),
    [state.dismissedIds, effectiveMax]
  );

  const availableWallet = state.coupons.filter(
    (c) =>
      c.status === 'available' &&
      !state.dismissedIds.includes(c.id) &&
      (!c.presetId || !state.dismissedIds.includes(c.presetId))
  );
  const redeemedWallet = state.coupons.filter((c) => c.status === 'redeemed');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(''), 2800);
  };

  if (mode === 'coupons') {
    return (
      <div className="space-y-5">
        {/* Tabs + Partner Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[#12090D] border border-white/10 flex-1">
            <button
              type="button"
              onClick={() => setCouponTab('wallet')}
              className={`min-h-[42px] rounded-xl text-xs font-medium px-2 transition-colors ${
                couponTab === 'wallet'
                  ? 'bg-[#E11D48] text-white'
                  : 'text-rose-200/75'
              }`}
            >
              Active ({availableWallet.length})
            </button>
            <button
              type="button"
              onClick={() => setCouponTab('catalog')}
              className={`min-h-[42px] rounded-xl text-xs font-medium px-2 transition-colors ${
                couponTab === 'catalog'
                  ? 'bg-[#E11D48] text-white'
                  : 'text-rose-200/75'
              }`}
            >
              Oferă ({availablePresets.length})
            </button>
            <button
              type="button"
              onClick={() => setCouponTab('custom')}
              className={`min-h-[42px] rounded-xl text-xs font-medium px-2 transition-colors ${
                couponTab === 'custom'
                  ? 'bg-[#E11D48] text-white'
                  : 'text-rose-200/75'
              }`}
            >
              Creează
            </button>
          </div>
        </div>

        {toastMsg && (
          <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#1B0D12] px-4 py-3 text-xs font-medium text-[#FDE68A]">
            {toastMsg}
          </div>
        )}

        {/* WALLET */}
        {couponTab === 'wallet' && (
          <div className="space-y-4">
            {availableWallet.length === 0 ? (
              <div className="rounded-3xl border border-white/10 bg-[#12090D] p-7 text-center space-y-3">
                <Ticket className="w-8 h-8 text-[#D4AF37] mx-auto opacity-80" />
                <p className="text-sm text-rose-100/80">
                  Nu aveți cupoane nerăscumpărate momentan. Oferiți unul din cele 30 de cupoane sau creați unul nou!
                </p>
                <button
                  type="button"
                  onClick={() => setCouponTab('catalog')}
                  className="min-h-[44px] px-5 rounded-xl bg-[#E11D48] text-white text-xs font-semibold"
                >
                  Alege un cupon de oferit
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {availableWallet.map((cp) => {
                  const fromP = state.partners[cp.fromPartnerIndex];
                  const toP = state.partners[cp.toPartnerIndex];
                  return (
                    <article
                      key={cp.id}
                      className="rounded-3xl border border-[#D4AF37]/30 bg-gradient-to-br from-[#1C0B13] to-[#12090D] p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-rose-200/75">
                          <span>
                            Pentru <strong className="text-[#FDE68A]">{toP.name}</strong>{' '}
                            (de la {fromP.name})
                          </span>
                          <span className="font-mono-nums text-[#D4AF37]">
                            Nivel {cp.intensity}/5
                          </span>
                        </div>
                        <h3 className="mt-2 font-display text-xl font-semibold text-white">
                          {cp.title}
                        </h3>
                        <p className="mt-1.5 text-xs text-rose-100/80 leading-relaxed">
                          {cp.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                        <button
                          type="button"
                          onClick={() => {
                            onRedeemCoupon(cp.id);
                            showToast(
                              `${toP.name} a răscumpărat „${cp.title}” (+25 pct)!`
                            );
                          }}
                          className="flex-1 min-h-[44px] rounded-xl bg-[#E11D48] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                        >
                          <Check className="w-4 h-4" />
                          <span>Răscumpără acum</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onDismissPermanent(cp.presetId || cp.id)
                          }
                          className="min-h-[44px] px-3 rounded-xl border border-white/10 bg-white/[0.03] text-rose-300/75 text-xs flex items-center gap-1"
                          title="Nu e pentru mine"
                        >
                          <Ban className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {redeemedWallet.length > 0 && (
              <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-2">
                <h4 className="text-sm font-semibold text-white">
                  Cupoane folosite ({redeemedWallet.length})
                </h4>
                <div className="divide-y divide-white/10">
                  {redeemedWallet.slice(0, 8).map((cp) => (
                    <div
                      key={cp.id}
                      className="py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="text-rose-100/80">{cp.title}</span>
                      <span className="text-rose-200/50 shrink-0">
                        {state.partners[cp.toPartnerIndex].name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* CATALOG (30 PREDEFINED) */}
        {couponTab === 'catalog' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-[#12090D] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs text-rose-200/80">
                Cine oferă cuponul acum? (Respectă limita Nivel {effectiveMax}/5)
              </span>
              <div className="grid grid-cols-2 gap-1.5 bg-[#0A0608] p-1 rounded-xl border border-white/10">
                {([0, 1] as const).map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setGiverIdx(idx)}
                    className={`min-h-[40px] px-3 rounded-lg text-xs font-medium ${
                      giverIdx === idx
                        ? 'bg-[#E11D48] text-white'
                        : 'text-rose-200/70'
                    }`}
                  >
                    {state.partners[idx].name} → {state.partners[idx === 0 ? 1 : 0].name}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {availablePresets.map((preset) => (
                <article
                  key={preset.id}
                  className="rounded-2xl border border-white/10 bg-[#12090D] p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#D4AF37]">
                      <span>{preset.categoryLabel}</span>
                      <span className="font-mono-nums">
                        Nivel {preset.intensity}/5
                      </span>
                    </div>
                    <h4 className="mt-1 font-display text-lg font-semibold text-white">
                      {preset.title}
                    </h4>
                    <p className="mt-1 text-xs text-rose-100/75 leading-relaxed">
                      {preset.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        onOfferCoupon({
                          presetId: preset.id,
                          title: preset.title,
                          description: preset.description,
                          intensity: preset.intensity,
                          fromPartnerIndex: giverIdx,
                          toPartnerIndex: recipientIdx,
                        });
                        showToast(
                          `${giver.name} i-a oferit lui ${recipient.name} cuponul „${preset.title}” (+10 pct)!`
                        );
                      }}
                      className="flex-1 min-h-[42px] rounded-xl bg-[#240B15] border border-[#E11D48]/35 text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#320E1D]"
                    >
                      <Gift className="w-3.5 h-3.5 text-[#E11D48]" />
                      <span>Oferă lui {recipient.name}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDismissPermanent(preset.id)}
                      className="min-h-[42px] px-3 rounded-xl border border-white/10 bg-white/[0.03] text-rose-300/75 text-xs flex items-center gap-1"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>Nu</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* CUSTOM COUPON */}
        {couponTab === 'custom' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!customTitle.trim()) return;
              const clamped = Math.min(effectiveMax, customIntensity) as IntensityLevel;
              onOfferCoupon({
                title: customTitle.trim(),
                description:
                  customDesc.trim() ||
                  'Cupon personalizat fără refuz, în limita stabilită de cuplu.',
                intensity: clamped,
                fromPartnerIndex: giverIdx,
                toPartnerIndex: recipientIdx,
                isCustom: true,
              });
              showToast(`Cupon creat pentru ${recipient.name} (+10 pct)!`);
              setCustomTitle('');
              setCustomDesc('');
              setCouponTab('wallet');
            }}
            className="max-w-xl rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4"
          >
            <h3 className="font-display text-xl font-semibold text-white">
              Creează un cupon personalizat
            </h3>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#0A0608] border border-white/10">
              {([0, 1] as const).map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setGiverIdx(idx)}
                  className={`min-h-[42px] rounded-xl text-xs font-medium ${
                    giverIdx === idx
                      ? 'bg-[#E11D48] text-white'
                      : 'text-rose-200/70'
                  }`}
                >
                  {state.partners[idx].name} → {state.partners[idx === 0 ? 1 : 0].name}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs text-rose-200/70 mb-1">
                Titlu cupon
              </label>
              <input
                type="text"
                required
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Ex: Masaj fierbinte 20 minute + oral surpriză"
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white focus:outline-none focus:border-[#E11D48]"
              />
            </div>

            <div>
              <label className="block text-xs text-rose-200/70 mb-1">
                Detalii sau reguli
              </label>
              <textarea
                rows={3}
                value={customDesc}
                onChange={(e) => setCustomDesc(e.target.value)}
                placeholder="Ce include exact acest cupon când e răscumpărat..."
                className="w-full rounded-xl border border-white/15 bg-[#0A0608] p-3 text-sm text-white focus:outline-none focus:border-[#E11D48]"
              />
            </div>

            <div>
              <span className="block text-xs text-rose-200/70 mb-1.5">
                Intensitate (maxim {effectiveMax}/5)
              </span>
              <div className="grid grid-cols-5 gap-1.5">
                {([1, 2, 3, 4, 5] as IntensityLevel[]).map((lvl) => {
                  const locked = lvl > effectiveMax;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      disabled={locked}
                      onClick={() => setCustomIntensity(lvl)}
                      className={`min-h-[44px] rounded-xl font-mono-nums text-sm font-semibold ${
                        locked
                          ? 'bg-white/[0.03] text-white/20 cursor-not-allowed'
                          : customIntensity === lvl
                            ? 'bg-[#E11D48] text-white'
                            : 'bg-[#1D0C14] text-rose-100/80'
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white text-sm font-semibold flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Oferă cuponul lui {recipient.name}</span>
            </button>
          </form>
        )}
      </div>
    );
  }

  // REWARDS & POINTS
  const points = state.rewards.points;
  const {current, next} = getCurrentRewardTier(points);
  const checkedInToday = state.rewards.lastDailyCheckInDate === getTodayKey();
  const progressPct = next
    ? Math.min(
        100,
        Math.round(
          ((points - current.pointsRequired) /
            Math.max(1, next.pointsRequired - current.pointsRequired)) *
            100
        )
      )
    : 100;

  return (
    <div className="space-y-6">
      {/* Current Couple Rank + Check-in */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 rounded-3xl border border-[#D4AF37]/35 bg-gradient-to-br from-[#230B14] via-[#12090D] to-[#0B0608] p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-xs font-medium text-[#D4AF37]">
                TITLUL VOSTRU CURENT
              </span>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-white">
                {current.title}
              </h2>
              <p className="mt-1 text-xs text-rose-200/75">
                {current.badgeDesc}
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="font-mono-nums text-3xl font-bold text-[#FDE68A]">
                {points}
              </span>
              <span className="block text-[11px] text-rose-200/65">
                puncte pasiune
              </span>
            </div>
          </div>

          {next ? (
            <div className="space-y-1.5 pt-2">
              <div className="flex items-center justify-between text-xs text-rose-200/75">
                <span>Următorul titlu: {next.title}</span>
                <span className="font-mono-nums">
                  {points} / {next.pointsRequired} pct
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#E11D48] to-[#FDE68A]"
                  style={{width: `${Math.max(4, progressPct)}%`}}
                />
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#FDE68A] font-medium pt-2">
              Ați atins nivelul maxim al cuplului!
            </p>
          )}
        </div>

        <div className="lg:col-span-5 rounded-3xl border border-white/10 bg-[#12090D] p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#D4AF37]" />
              <span>Cum strângeți puncte</span>
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs text-rose-100/80">
              <li>· Provocare / Scenariu / Distanță finalizată: +20 pct</li>
              <li>· Cupon răscumpărat: +25 pct (oferit: +10 pct)</li>
              <li>· Provocare secretă acceptată: +15 pct</li>
              <li>· Check-in zilnic în doi: +15 pct</li>
            </ul>
          </div>

          <button
            type="button"
            disabled={checkedInToday}
            onClick={onDailyCheckIn}
            className={`w-full min-h-[48px] rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
              checkedInToday
                ? 'bg-white/10 text-rose-200/60 cursor-default'
                : 'bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white shadow-lg shadow-[#E11D48]/25'
            }`}
          >
            <Check className="w-4 h-4" />
            <span>
              {checkedInToday
                ? 'Check-in zilnic completat azi (+15 pct)'
                : 'Check-in de seară: Suntem pregătiți (+15 pct)'}
            </span>
          </button>
        </div>
      </div>

      {/* Unlockable Tiers & Special Surprises */}
      <div className="space-y-3">
        <h3 className="font-display text-xl font-semibold text-white px-1 flex items-center gap-2">
          <Trophy className="w-5 h-5 text-[#D4AF37]" />
          <span>Praguri, titluri și provocări speciale deblocate</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {REWARD_TIERS.filter((t) => !state.dismissedIds.includes(t.id)).map(
            (tier) => {
              const unlocked = points >= tier.pointsRequired;
              const respectsCap = tier.intensity <= effectiveMax;
              const claimed = state.rewards.claimedSurpriseIds.includes(tier.id);
              return (
                <article
                  key={tier.id}
                  className={`rounded-3xl border p-5 space-y-3 ${
                    unlocked
                      ? 'border-[#D4AF37]/35 bg-[#12090D]'
                      : 'border-white/10 bg-[#0D070A] opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono-nums text-[#D4AF37] font-semibold">
                      Prag {tier.pointsRequired} pct · Nivel {tier.intensity}/5
                    </span>
                    <span
                      className={
                        unlocked ? 'text-[#FDE68A] font-medium' : 'text-rose-200/50'
                      }
                    >
                      {unlocked ? 'Deblocat' : 'Blocat'}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-display text-lg font-semibold text-white flex items-center gap-2">
                      <Award className="w-4 h-4 text-[#E11D48] shrink-0" />
                      <span>{tier.title}</span>
                    </h4>
                    <p className="mt-1 text-xs text-rose-200/70">
                      Surpriză specială:{' '}
                      <strong className="text-white">
                        {tier.surpriseTitle}
                      </strong>
                    </p>
                  </div>

                  {unlocked ? (
                    respectsCap ? (
                      <>
                        <p className="text-xs text-rose-100/85 leading-relaxed">
                          {formatChallengeText(
                            tier.surpriseDescription,
                            activePartner.name,
                            targetPartner.name
                          )}
                        </p>
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            disabled={claimed}
                            onClick={() => onClaimSurprise(tier.id)}
                            className={`flex-1 min-h-[42px] rounded-xl text-xs font-semibold ${
                              claimed
                                ? 'bg-white/10 text-rose-200/60'
                                : 'bg-[#E11D48] text-white'
                            }`}
                          >
                            {claimed
                              ? 'Surpriză îndeplinită'
                              : 'Îndeplinește surpriza (+20 pct)'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDismissPermanent(tier.id)}
                            className="min-h-[42px] px-3 rounded-xl border border-white/10 bg-white/[0.03] text-rose-300/75 text-xs flex items-center gap-1"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Nu e pentru mine</span>
                          </button>
                        </div>
                      </>
                    ) : (
                      <p className="text-xs text-amber-200/75">
                        Această surpriză este Nivel {tier.intensity}/5 (peste limita voastră comună actuală de {effectiveMax}/5 — {INTENSITY_LABELS[effectiveMax]?.name}).
                      </p>
                    )
                  ) : (
                    <p className="text-xs text-rose-200/55">
                      Mai aveți nevoie de {tier.pointsRequired - points} puncte ca să dezvăluiți această provocare specială.
                    </p>
                  )}
                </article>
              );
            }
          )}
        </div>
      </div>
    </div>
  );
};
