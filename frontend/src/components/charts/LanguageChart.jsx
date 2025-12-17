import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import Card, { CardHeader, CardTitle } from '../common/Card';
import { getLanguageColor } from '../../utils/helpers';

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-white dark:bg-slate-800 p-3 rounded-xl shadow-lg 
                      border border-slate-200 dark:border-slate-700">
        <div className="flex items-center gap-2">
          <div 
            className="w-3 h-3 rounded-full" 
            style={{ backgroundColor: getLanguageColor(data.language) }}
          />
          <p className="font-medium text-slate-900 dark:text-white">
            {data.language}
          </p>
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {data.count} projects
        </p>
      </div>
    );
  }
  return null;
};

export default function LanguageChart({ data, isLoading }) {
  // Sort by count and take top 8
  const chartData = data
    ?.sort((a, b) => b.count - a.count)
    .slice(0, 8)
    .map(item => ({
      ...item,
      name: item.language,
      fill: getLanguageColor(item.language),
    })) || [];

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Most Used Programming Languages</CardTitle>
        </CardHeader>
        <div className="h-[350px] flex items-center justify-center">
          <div className="w-full space-y-3">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="flex items-center gap-4">
                <div className="skeleton w-20 h-4" />
                <div className="skeleton flex-1 h-8 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </Card>
    );
  }

  if (!data || data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Most Used Programming Languages</CardTitle>
        </CardHeader>
        <div className="h-[350px] flex items-center justify-center text-slate-500 dark:text-slate-400">
          No data available
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Most Used Programming Languages</CardTitle>
      </CardHeader>
      
      <div className="h-[350px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 10, right: 30, left: 80, bottom: 10 }}
          >
            <CartesianGrid 
              strokeDasharray="3 3" 
              stroke="#e2e8f0" 
              horizontal={true}
              vertical={false}
              className="dark:stroke-slate-700"
            />
            <XAxis 
              type="number"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#64748b', fontSize: 12 }}
              allowDecimals={false}
            />
            <YAxis 
              type="category"
              dataKey="language"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#64748b', fontSize: 12 }}
              width={70}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0,0,0,0.05)' }} />
            <Bar 
              dataKey="count" 
              radius={[0, 6, 6, 0]}
              animationDuration={800}
              barSize={24}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap justify-center gap-3 mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
        {chartData.slice(0, 6).map((item, index) => (
          <div key={index} className="flex items-center gap-1.5">
            <div 
              className="w-2.5 h-2.5 rounded-full" 
              style={{ backgroundColor: item.fill }}
            />
            <span className="text-xs text-slate-600 dark:text-slate-400">
              {item.language}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}
