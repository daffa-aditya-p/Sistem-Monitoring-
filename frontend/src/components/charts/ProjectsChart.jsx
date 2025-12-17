import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import Card, { CardHeader, CardTitle } from '../common/Card';
import { getMonthName } from '../../utils/helpers';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white dark:bg-slate-800 p-3 rounded-xl shadow-lg 
                      border border-slate-200 dark:border-slate-700">
        <p className="font-medium text-slate-900 dark:text-white">
          {label}
        </p>
        <p className="text-sm text-primary-600 dark:text-primary-400">
          {payload[0].value} projects created
        </p>
      </div>
    );
  }
  return null;
};

export default function ProjectsChart({ data, isLoading }) {
  // Transform data for the chart
  const chartData = data?.map(item => ({
    ...item,
    name: getMonthName(item.month),
    value: item.count,
  })) || [];

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Projects Created Over Time</CardTitle>
        </CardHeader>
        <div className="h-[300px] flex items-center justify-center">
          <div className="skeleton w-full h-48 rounded-xl" />
        </div>
      </Card>
    );
  }

  if (!data || data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Projects Created Over Time</CardTitle>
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
        <CardTitle>Projects Created Over Time</CardTitle>
      </CardHeader>
      
      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chartData}
            margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorProjects" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid 
              strokeDasharray="3 3" 
              stroke="#e2e8f0" 
              vertical={false}
              className="dark:stroke-slate-700"
            />
            <XAxis 
              dataKey="name" 
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#64748b', fontSize: 12 }}
              dy={10}
            />
            <YAxis 
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#64748b', fontSize: 12 }}
              dx={-10}
              allowDecimals={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="count"
              stroke="#2563eb"
              strokeWidth={2}
              fill="url(#colorProjects)"
              animationDuration={800}
              dot={{ fill: '#2563eb', strokeWidth: 0, r: 4 }}
              activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
