import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

const data = [
  { name: "Mon", liters: 12 },
  { name: "Tue", liters: 18 },
  { name: "Wed", liters: 15 },
  { name: "Thu", liters: 25 },
  { name: "Fri", liters: 20 },
  { name: "Sat", liters: 10 },
  { name: "Sun", liters: 8 },
];

export function UsageChart() {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Weekly Water Usage</CardTitle>
        <CardDescription>Total consumption in liters per day.</CardDescription>
      </CardHeader>
      <CardContent className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis 
                dataKey="name" 
                tickLine={false} 
                axisLine={false} 
                fontSize={12} 
                tickMargin={10} 
            />
            <YAxis 
                tickLine={false} 
                axisLine={false} 
                fontSize={12} 
                tickFormatter={(value) => `${value}L`} 
            />
            <Tooltip 
                cursor={{ fill: 'transparent' }}
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
            />
            <Bar dataKey="liters" fill="currentColor" radius={[4, 4, 0, 0]} className="fill-blue-500" />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
