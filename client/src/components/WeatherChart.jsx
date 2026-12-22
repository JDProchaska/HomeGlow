import React from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

// One object for every render (see chartSeries in WeatherWidget.jsx).
const CHART_DOT = { fill: 'var(--accent)' };

// The weather widget's hourly chart. A file of its own because recharts is
// most of the widget's download, and only the widest layout shows a chart:
// WeatherWidget loads this when it does.
const WeatherChart = ({ type, data }) => (
  <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={220}>
    {type === 'temperature' ? (
      <LineChart data={data}>
        <XAxis dataKey="time" axisLine={false} tickLine={false} />
        <YAxis axisLine={false} tickLine={false} width={30} />
        <Tooltip />
        <Line
          type="monotone"
          dataKey="temperature"
          stroke="var(--accent)"
          strokeWidth={2}
          dot={CHART_DOT}
        />
      </LineChart>
    ) : (
      <BarChart data={data}>
        <XAxis dataKey="time" axisLine={false} tickLine={false} />
        <YAxis axisLine={false} tickLine={false} width={30} />
        <Tooltip />
        <Bar dataKey="precipitation" fill="var(--accent)" />
      </BarChart>
    )}
  </ResponsiveContainer>
);

export default WeatherChart;
