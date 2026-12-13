import React, {useMemo, useState} from 'react';
import {
  Bell,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Gift,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  CALENDAR_EVENING_IDEAS,
  detectActiveSpecialOccasions,
  SPECIAL_MOMENT_CHALLENGES,
  SPECIAL_OCCASION_META,
  SpecialMomentChallenge,
} from '../data/stage3Content';
import {inferPartnerGender} from '../lib/gender';
import {getEffectiveMaxIntensity, getTodayKey} from '../lib/storage';
import {
  AppState,
  CalendarEveningEvent,
  Challenge,
  SpecialDatesConfig,
} from '../types';
import {ChallengeCard} from './ChallengeCard';

interface Props {
  state: AppState;
  mode: 'calendar' | 'special';
  onAddCalendarEvent: (ev: Omit<CalendarEveningEvent, 'id'>) => void;
  onDeleteCalendarEvent: (id: string) => void;
  onUpdateSpecialDates: (dates: SpecialDatesConfig) => void;
  onCompleteChallenge: (challenge: Challenge) => void;
  onToggleFavorite: (id: string) => void;
  onDismissPermanent: (id: string) => void;
  onOpenKamasutraPose?: (poseId: string) => void;
}

const WEEKDAYS = ['Lu', 'Ma', 'Mi', 'Jo', 'Vi', 'Sâ', 'Du'];

export const CalendarSpecialPanel: React.FC<Props> = ({
  state,
  mode,
  onAddCalendarEvent,
  onDeleteCalendarEvent,
  onUpdateSpecialDates,
  onCompleteChallenge,
  onToggleFavorite,
  onDismissPermanent,
  onOpenKamasutraPose,
}) => {
  const effectiveMax = getEffectiveMaxIntensity(state);
  const todayKey = getTodayKey();
  const targetIdx: 0 | 1 = state.activePartnerIndex === 0 ? 1 : 0;
  const activePartner = state.partners[state.activePartnerIndex];
  const targetPartner = state.partners[targetIdx];
  const activeGender = inferPartnerGender(
    activePartner,
    state.activePartnerIndex,
    state.partners
  );
  const targetGender = inferPartnerGender(
    targetPartner,
    targetIdx,
    state.partners
  );

  // Calendar state
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth()); // 0..11
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [eventTime, setEventTime] = useState('21:30');
  const [eventTitle, setEventTitle] = useState('');
  const [eventNote, setEventNote] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(true);

  // Special moments filter
  const detectedOccasions = useMemo(
    () => detectActiveSpecialOccasions(todayKey, state.specialDates),
    [todayKey, state.specialDates]
  );
  const [selectedOccasion, setSelectedOccasion] = useState<
    SpecialMomentChallenge['occasionId'] | 'toate'
  >(detectedOccasions[0] ?? 'toate');

  const monthIdeas = useMemo(() => {
    const allowed = CALENDAR_EVENING_IDEAS.filter(
      (i) => i.intensity <= effectiveMax
    );
    return allowed.length > 0 ? allowed : CALENDAR_EVENING_IDEAS.slice(0, 1);
  }, [effectiveMax]);

  const autoSuggestedIdea = useMemo(() => {
    let hash = 0;
    for (let i = 0; i < selectedDate.length; i++) {
      hash = (hash * 17 + selectedDate.charCodeAt(i)) % 997;
    }
    return monthIdeas[hash % monthIdeas.length];
  }, [selectedDate, monthIdeas]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Monday=0 .. Sunday=6
    const offset = (firstDay.getDay() + 6) % 7;
    const cells: (string | null)[] = [];
    for (let i = 0; i < offset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const mStr = String(viewMonth + 1).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      cells.push(`${viewYear}-${mStr}-${dStr}`);
    }
    return cells;
  }, [viewYear, viewMonth]);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(
    'ro-RO',
    {month: 'long', year: 'numeric'}
  );

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenIdea = autoSuggestedIdea;
    onAddCalendarEvent({
      date: selectedDate,
      time: eventTime || '21:30',
      title: eventTitle.trim() || chosenIdea.title,
      note: eventNote.trim(),
      suggestedIdea: chosenIdea.idea,
      intensity: chosenIdea.intensity,
      reminderEnabled,
    });
    setEventTitle('');
    setEventNote('');
  };

  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEveningEvent[]> = {};
    state.calendarEvents.forEach((ev) => {
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push(ev);
    });
    return map;
  }, [state.calendarEvents]);

  if (mode === 'special') {
    const visibleChallenges = SPECIAL_MOMENT_CHALLENGES.filter(
      (c) =>
        !state.dismissedIds.includes(c.id) &&
        c.intensity <= effectiveMax &&
        (selectedOccasion === 'toate' || c.occasionId === selectedOccasion)
    );

    return (
      <div className="space-y-6">
        <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold text-white">
                Momente speciale
              </h2>
              <p className="text-xs text-rose-200/75 mt-1">
                Provocări dedicate pentru aniversări, Sfântul Valentin, Dragobete, Revelion, vacanțe și zile de naștere — activate automat la data potrivită.
              </p>
            </div>
            <Gift className="w-6 h-6 text-[#D4AF37] shrink-0" />
          </div>

          {detectedOccasions.length > 0 && (
            <div className="rounded-2xl border border-[#E11D48]/45 bg-[#250A14] p-4 flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-[#FDE68A] shrink-0" />
              <div className="text-xs text-white">
                <strong className="text-[#FDE68A]">Astăzi este o zi specială!</strong>{' '}
                Am activat automat provocările pentru:{' '}
                {detectedOccasions
                  .map(
                    (id) =>
                      SPECIAL_OCCASION_META.find((m) => m.id === id)?.label ?? id
                  )
                  .join(', ')}
                .
              </div>
            </div>
          )}

          {/* Special Dates Configuration */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-white/10">
            <div>
              <label className="block text-[11px] text-rose-200/70 mb-1">
                Aniversarea voastră
              </label>
              <input
                type="date"
                value={state.specialDates.anniversary}
                onChange={(e) =>
                  onUpdateSpecialDates({
                    ...state.specialDates,
                    anniversary: e.target.value,
                  })
                }
                className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0A0608] px-3 text-xs text-white focus:outline-none focus:border-[#E11D48]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-rose-200/70 mb-1">
                Ziua de naștere ({state.partners[0].name})
              </label>
              <input
                type="date"
                value={state.specialDates.p1Birthday}
                onChange={(e) =>
                  onUpdateSpecialDates({
                    ...state.specialDates,
                    p1Birthday: e.target.value,
                  })
                }
                className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0A0608] px-3 text-xs text-white focus:outline-none focus:border-[#E11D48]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-rose-200/70 mb-1">
                Ziua de naștere ({state.partners[1].name})
              </label>
              <input
                type="date"
                value={state.specialDates.p2Birthday}
                onChange={(e) =>
                  onUpdateSpecialDates({
                    ...state.specialDates,
                    p2Birthday: e.target.value,
                  })
                }
                className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0A0608] px-3 text-xs text-white focus:outline-none focus:border-[#E11D48]"
              />
            </div>
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedOccasion('toate')}
              className={`min-h-[38px] px-3 rounded-xl text-xs whitespace-nowrap shrink-0 border ${
                selectedOccasion === 'toate'
                  ? 'border-[#E11D48] bg-[#E11D48] text-white font-semibold'
                  : 'border-white/10 bg-[#0A0608] text-rose-200/75'
              }`}
            >
              Toate ocaziile
            </button>
            {SPECIAL_OCCASION_META.map((occ) => (
              <button
                key={occ.id}
                type="button"
                onClick={() => setSelectedOccasion(occ.id)}
                className={`min-h-[38px] px-3 rounded-xl text-xs whitespace-nowrap shrink-0 border ${
                  selectedOccasion === occ.id
                    ? 'border-[#E11D48] bg-[#E11D48] text-white font-semibold'
                    : 'border-white/10 bg-[#0A0608] text-rose-200/75'
                }`}
              >
                {occ.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {visibleChallenges.map((ch) => (
            <div key={ch.id} className="space-y-1.5">
              <div className="px-2 text-[11px] font-medium text-[#D4AF37]">
                Ocazie: {ch.occasionLabel}
              </div>
              <ChallengeCard
                challenge={ch}
                activePartner={activePartner.name}
                targetPartner={targetPartner.name}
                activeGender={activeGender}
                targetGender={targetGender}
                isFavorite={state.favoriteIds.includes(ch.id)}
                onToggleFavorite={onToggleFavorite}
                onDismissPermanent={onDismissPermanent}
                onOpenKamasutraPose={onOpenKamasutraPose}
                primaryAction={{
                  label: 'Îndeplinită (+20 pct)',
                  onClick: () => onCompleteChallenge(ch),
                }}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // CALENDAR MODE
  const upcomingEvents = [...state.calendarEvents].sort((a, b) =>
    `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
  );

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-white">
              Calendar al intimității
            </h2>
            <p className="text-xs text-rose-200/75 mt-1">
              Planificați seri speciale, activați amintiri în aplicație și primiți automat idei pentru fiecare dată aleasă (până la Nivel {effectiveMax}/5).
            </p>
          </div>
          <CalendarIcon className="w-6 h-6 text-[#E11D48] shrink-0" />
        </div>

        {/* Month Navigation */}
        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="min-h-[44px] min-w-[44px] rounded-xl border border-white/10 bg-[#0A0608] flex items-center justify-center text-white"
            aria-label="Luna anterioară"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-display text-lg font-semibold text-white capitalize">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={handleNextMonth}
            className="min-h-[44px] min-w-[44px] rounded-xl border border-white/10 bg-[#0A0608] flex items-center justify-center text-white"
            aria-label="Luna următoare"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {WEEKDAYS.map((wd) => (
            <div
              key={wd}
              className="text-[11px] font-medium text-rose-200/50 py-1"
            >
              {wd}
            </div>
          ))}
          {calendarDays.map((dateStr, idx) => {
            if (!dateStr) return <div key={`empty-${idx}`} />;
            const dayNum = Number(dateStr.slice(-2));
            const isSelected = dateStr === selectedDate;
            const isToday = dateStr === todayKey;
            const hasEvent = Boolean(eventsByDate[dateStr]?.length);
            const hasSpecial =
              detectActiveSpecialOccasions(dateStr, state.specialDates).length >
              0;

            return (
              <button
                key={dateStr}
                type="button"
                onClick={() => setSelectedDate(dateStr)}
                className={`min-h-[44px] rounded-xl flex flex-col items-center justify-center text-xs font-mono-nums transition-all border ${
                  isSelected
                    ? 'border-[#E11D48] bg-[#E11D48] text-white font-bold'
                    : isToday
                      ? 'border-[#D4AF37]/60 bg-[#1B1208] text-[#FDE68A]'
                      : hasEvent
                        ? 'border-[#E11D48]/35 bg-[#220B14] text-white'
                        : 'border-white/5 bg-[#0A0608] text-rose-100/80 hover:bg-white/5'
                }`}
              >
                <span>{dayNum}</span>
                {(hasEvent || hasSpecial) && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                      hasSpecial ? 'bg-[#FDE68A]' : 'bg-[#FB7185]'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Add Event for Selected Date */}
      <form
        onSubmit={handleCreateEvent}
        className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-lg font-semibold text-white">
            Planifică seara pentru{' '}
            <span className="font-mono-nums text-[#FDE68A]">{selectedDate}</span>
          </h3>
          <span className="text-[11px] text-rose-200/60">
            Nivel {autoSuggestedIdea.intensity}/5
          </span>
        </div>

        <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#180E0A] p-3.5 text-xs space-y-1">
          <div className="font-semibold text-[#FDE68A]">
            Idee automată pentru această dată: {autoSuggestedIdea.title}
          </div>
          <p className="text-rose-100/80 leading-relaxed">
            {autoSuggestedIdea.idea}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs text-rose-200/70 mb-1">
              Titlu seară (opțional — se completează automat)
            </label>
            <input
              type="text"
              value={eventTitle}
              onChange={(e) => setEventTitle(e.target.value)}
              placeholder={autoSuggestedIdea.title}
              className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white focus:outline-none focus:border-[#E11D48]"
            />
          </div>
          <div>
            <label className="block text-xs text-rose-200/70 mb-1">Ora</label>
            <input
              type="time"
              value={eventTime}
              onChange={(e) => setEventTime(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0A0608] px-3 text-sm font-mono-nums text-white focus:outline-none focus:border-[#E11D48]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-rose-200/70 mb-1">
            Notiță sau detaliu secret (ex: lenjerie, vin, cameră)
          </label>
          <input
            type="text"
            value={eventNote}
            onChange={(e) => setEventNote(e.target.value)}
            placeholder="Opțional..."
            className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white focus:outline-none focus:border-[#E11D48]"
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setReminderEnabled((r) => !r)}
            className={`min-h-[42px] px-3.5 rounded-xl border text-xs flex items-center gap-2 ${
              reminderEnabled
                ? 'border-[#D4AF37]/50 bg-[#1B1208] text-[#FDE68A]'
                : 'border-white/10 bg-[#0A0608] text-rose-200/60'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>
              {reminderEnabled
                ? 'Amintire activă pe ecranul Acasă'
                : 'Fără amintire'}
            </span>
          </button>

          <button
            type="submit"
            className="min-h-[46px] px-5 rounded-2xl bg-[#E11D48] text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Salvează seara</span>
          </button>
        </div>
      </form>

      {/* Planned Evenings List */}
      <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-white">
            Seri planificate
          </h3>
          <span className="font-mono-nums text-xs text-rose-200/60">
            {upcomingEvents.length}
          </span>
        </div>

        {upcomingEvents.length === 0 ? (
          <p className="text-xs text-rose-200/60">
            Nicio seară planificată încă. Alege o zi în calendar ca să primiți o idee automată.
          </p>
        ) : (
          <div className="space-y-3">
            {upcomingEvents.map((ev) => (
              <div
                key={ev.id}
                className="rounded-2xl border border-white/10 bg-[#0A0608] p-4 flex items-start justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono-nums font-semibold text-[#FDE68A]">
                      {ev.date} · {ev.time}
                    </span>
                    {ev.reminderEnabled && (
                      <span className="text-[11px] text-[#FB7185] flex items-center gap-1">
                        <Bell className="w-3 h-3" /> Amintire
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-semibold text-white">
                    {ev.title}
                  </h4>
                  <p className="text-xs text-rose-100/75 leading-relaxed">
                    {ev.suggestedIdea}
                  </p>
                  {ev.note && (
                    <p className="text-xs text-[#D4AF37]">Notiță: {ev.note}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteCalendarEvent(ev.id)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-rose-200/50 hover:text-rose-300"
                  aria-label="Șterge evenimentul"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
