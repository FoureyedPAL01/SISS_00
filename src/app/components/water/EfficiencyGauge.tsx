import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface EfficiencyGaugeProps {
  value: number; // 0 to 100
  title?: string;
}

export function EfficiencyGauge({ value, title = "Efficiency Score" }: EfficiencyGaugeProps) {
  const radius = 60;
  const stroke = 12;
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (value / 100) * circumference;

  let color = "text-green-500";
  if (value < 50) color = "text-red-500";
  else if (value < 80) color = "text-yellow-500";

  return (
    <Card className="h-full flex flex-col items-center justify-center">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>Based on water usage vs crop needs.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center justify-center space-y-4">
        <div className="relative flex items-center justify-center">
            <svg
            height={radius * 2}
            width={radius * 2}
            className="rotate-[-90deg]"
            >
            <circle
                stroke="currentColor"
                fill="transparent"
                strokeWidth={stroke}
                r={normalizedRadius}
                cx={radius}
                cy={radius}
                className="text-muted/20"
            />
            <circle
                stroke="currentColor"
                fill="transparent"
                strokeWidth={stroke}
                strokeDasharray={circumference + ' ' + circumference}
                style={{ strokeDashoffset, transition: "stroke-dashoffset 0.5s ease-in-out" }}
                r={normalizedRadius}
                cx={radius}
                cy={radius}
                className={cn(color, "stroke-current")}
                strokeLinecap="round"
            />
            </svg>
            <div className="absolute flex flex-col items-center">
                <span className="text-3xl font-bold">{value}</span>
                <span className="text-xs text-muted-foreground">%</span>
            </div>
        </div>
        <div className="text-center text-sm text-muted-foreground px-4">
            <p>Your irrigation schedule is highly optimized for current weather conditions.</p>
        </div>
      </CardContent>
    </Card>
  );
}
