import ColumnChart from './ColumnChart';
import type { MonthPoint } from '../../utils/insights';

type MonthlyTrendChartProps = {
  months: MonthPoint[];
};

export default function MonthlyTrendChart({ months }: MonthlyTrendChartProps) {
  return (
    <ColumnChart
      points={months}
      highlightIndex={months.length - 1}
      caption="Spending per month"
    />
  );
}
