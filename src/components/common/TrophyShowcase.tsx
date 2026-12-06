'use client';

import { useState } from 'react';
import { pressable } from '@/lib/pressable';
import { AwardItem, AwardsSummary } from '@/lib/awards';
import { Button, Chip, Icon, SectionHeading, SegmentedControl, cx } from '@/components/ui';

interface TrophyShowcaseProps {
  awards: AwardsSummary | null | undefined;
  title?: string;
  variant?: 'full' | 'compact' | 'badge-only';
  className?: string;
  onAwardClick?: (item: AwardItem) => void;
}

const COLLAPSED_COUNT = 6;

/**
 * Awards for a title or person. `badge-only` is the compact headline chip for heroes;
 * `full` is a quiet, scannable list: wins in gold, nominations in neutral.
 */
export function TrophyShowcase({ awards, title, variant = 'full', className = '', onAwardClick }: TrophyShowcaseProps) {
  const [activeTab, setActiveTab] = useState<'all' | 'wins' | 'noms'>('all');
  const [isExpanded, setIsExpanded] = useState(false);

  if (!awards || !awards.hasAwards) return null;

  const { totalWins, totalNominations, oscarWins, emmyWins, goldenGlobeWins, baftaWins, cannesWins, wins, nominations } =
    awards;

  const summaryParts: string[] = [];
  if (oscarWins > 0) summaryParts.push(`${oscarWins} Oscar${oscarWins > 1 ? 's' : ''}`);
  if (emmyWins > 0) summaryParts.push(`${emmyWins} Emmy${emmyWins > 1 ? 's' : ''}`);
  if (goldenGlobeWins > 0) summaryParts.push(`${goldenGlobeWins} Golden Globe${goldenGlobeWins > 1 ? 's' : ''}`);
  if (baftaWins > 0) summaryParts.push(`${baftaWins} BAFTA${baftaWins > 1 ? 's' : ''}`);
  if (cannesWins > 0) summaryParts.push(`${cannesWins} Palme d'Or`);
  const headline =
    totalWins > 0
      ? summaryParts.length
        ? summaryParts.slice(0, 2).join(' · ')
        : `${totalWins} win${totalWins > 1 ? 's' : ''}`
      : `${totalNominations} nomination${totalNominations > 1 ? 's' : ''}`;

  if (variant === 'badge-only') {
    return (
      <Chip tone={totalWins > 0 ? 'accent' : 'neutral'} icon="emoji_events" className={className}>
        {headline}
      </Chip>
    );
  }

  const items: AwardItem[] =
    activeTab === 'wins' ? wins : activeTab === 'noms' ? nominations : [...wins, ...nominations];
  const visible = isExpanded ? items : items.slice(0, COLLAPSED_COUNT);

  return (
    <section className={cx('space-y-4', className)}>
      <SectionHeading
        title="Awards"
        size="sm"
        as="h3"
        action={
          totalWins > 0 && totalNominations > 0 ? (
            <SegmentedControl
              label="Filter awards"
              size="sm"
              value={activeTab}
              onChange={(v) => {
                setActiveTab(v);
                setIsExpanded(false);
              }}
              segments={[
                { value: 'all', label: 'All', count: wins.length + nominations.length },
                { value: 'wins', label: 'Wins', count: totalWins },
                { value: 'noms', label: 'Nominated', count: totalNominations },
              ]}
            />
          ) : null
        }
      />

      <ul className="grid gap-2 sm:grid-cols-2">
        {visible.map((item, index) => {
          const isPersonContext = Boolean(item.forWork && (!title || item.forWork.toLowerCase() !== title.toLowerCase()));
          const subtitle = isPersonContext ? item.forWork! : item.category;
          const detail = isPersonContext
            ? item.category !== subtitle
              ? item.category
              : null
            : item.recipient || null;
          const isClickable = Boolean(
            onAwardClick && ((isPersonContext && item.forWork) || (!isPersonContext && item.recipient))
          );
          const won = !item.isNomination;
          const label = `${item.typeLabel}${item.year ? ` ${item.year}` : ''}, ${won ? 'won' : 'nominated'}: ${subtitle}${
            detail ? `, ${detail}` : ''
          }`;

          return (
            <li key={`${item.id}-${won ? 'win' : 'nom'}-${index}`}>
              <div
                {...(isClickable ? pressable(() => onAwardClick?.(item), label) : {})}
                className={cx(
                  'group flex h-full items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3 transition-colors',
                  isClickable && 'cursor-pointer hover:border-white/15 hover:bg-white/[0.04]'
                )}
              >
                <span
                  className={cx(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
                    won ? 'bg-primary-container/10 text-primary-container' : 'bg-white/[0.05] text-zinc-400'
                  )}
                >
                  <Icon name="emoji_events" size={20} filled={won} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-baseline gap-1.5 text-sm font-medium text-white">
                    <span className="truncate">{item.typeLabel}</span>
                    {item.year ? <span className="shrink-0 text-xs tabular-nums text-zinc-400">{item.year}</span> : null}
                  </p>
                  <p className="truncate text-[13px] text-zinc-300" title={subtitle}>
                    {won ? '' : 'Nominated · '}
                    {subtitle}
                  </p>
                  {detail ? (
                    <p className="truncate text-xs text-zinc-400" title={detail}>
                      {detail}
                    </p>
                  ) : null}
                </div>
                {isClickable ? (
                  <Icon
                    name="chevron_right"
                    size={20}
                    className="text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:text-zinc-300"
                  />
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>

      {items.length > COLLAPSED_COUNT ? (
        <Button
          variant="secondary"
          size="sm"
          icon={isExpanded ? 'expand_less' : 'expand_more'}
          onClick={() => setIsExpanded(!isExpanded)}
          aria-expanded={isExpanded}
        >
          {isExpanded ? 'Show fewer' : `Show all ${items.length}`}
        </Button>
      ) : null}
    </section>
  );
}
