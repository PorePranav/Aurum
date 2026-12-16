import type { CycleSummary } from '../../types/types';
import { statusOf, toneClass } from './cardUi';

export default function StatusChip({ cycle }: { cycle: CycleSummary }) {
  const { text, tone } = statusOf(cycle);
  return (
    <span className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs ${toneClass[tone]}`}>{text}</span>
  );
}
