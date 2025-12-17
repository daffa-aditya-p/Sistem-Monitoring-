import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { motion } from 'framer-motion';
import Card, { CardHeader, CardTitle } from '../common/Card';
import { formatCurrency } from '../../utils/helpers';

const COLORS = {
  sudah_bayar: '#10b981',
  pending: '#f59e0b',
  belum_bayar: '#ef4444',
};

const LABELS = {
  sudah_bayar: 'Sudah Bayar',
  pending: 'Pending',
  belum_bayar: 'Belum Bayar',
};

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-white dark:bg-slate-800 p-3 rounded-xl shadow-lg 
                      border border-slate-200 dark:border-slate-700">
        <p className="font-medium text-slate-900 dark:text-white">
          {LABELS[data.status] || data.status}
        </p>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {data.count} invoices
        </p>
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          {formatCurrency(data.total)}
        </p>
      </div>
    );
  }
  return null;
};

const CustomLegend = ({ payload }) => {
  return (
    <div className="flex flex-wrap justify-center gap-4 mt-4">
      {payload.map((entry, index) => (
        <div key={index} className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-sm text-slate-600 dark:text-slate-400">
            {LABELS[entry.value] || entry.value}
          </span>
        </div>
      ))}
    </div>
  );
};

export default function IncomeChart({ data, isLoading }) {
  // Transform data for the chart
  const chartData = data?.map(item => ({
    ...item,
    name: LABELS[item.status] || item.status,
    value: item.total,
  })) || [];

  const total = chartData.reduce((sum, item) => sum + item.total, 0);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Income Distribution</CardTitle>
        </CardHeader>
        <div className="h-[300px] flex items-center justify-center">
          <div className="skeleton w-48 h-48 rounded-full" />
        </div>
      </Card>
    );
  }

  if (!data || data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Income Distribution</CardTitle>
        </CardHeader>
        <div className="h-[300px] flex items-center justify-center text-slate-500 dark:text-slate-400">
          No data available
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Income Distribution</CardTitle>
      </CardHeader>
      
      <div className="h-[300px] relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="45%"
              innerRadius={70}
              outerRadius={100}
              paddingAngle={3}
              dataKey="value"
              animationBegin={0}
              animationDuration={800}
            >
              {chartData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={COLORS[entry.status] || '#6b7280'}
                  stroke="none"
                />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend content={<CustomLegend />} />
          </PieChart>
        </ResponsiveContainer>

        {/* Center Label */}
        <div className="absolute top-[45%] left-1/2 -translate-x-1/2 -translate-y-1/2 
                        text-center pointer-events-none">
          <p className="text-sm text-slate-500 dark:text-slate-400">Total</p>
          <p className="text-lg font-bold text-slate-900 dark:text-white">
            {formatCurrency(total)}
          </p>
        </div>
      </div>
    </Card>
  );
}
