import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface SensorCardProps {
  title: string;
  value: string | number;
  unit?: string;
  icon: LucideIcon;
  trend?: string;
  trendUp?: boolean;
  className?: string;
  description?: string;
  color?: "default" | "primary" | "destructive" | "warning" | "success";
}

export function SensorCard({
  title,
  value,
  unit,
  icon: Icon,
  trend,
  trendUp,
  className,
  description,
  color = "default",
}: SensorCardProps) {
  const colorMap = {
    default: "text-muted-foreground",
    primary: "text-primary",
    destructive: "text-destructive",
    warning: "text-yellow-500",
    success: "text-green-500",
  };

  return (
    <Card className={cn(className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className={cn("h-4 w-4", colorMap[color])} />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">
          {value}
          {unit && <span className="text-sm font-normal text-muted-foreground ml-1">{unit}</span>}
        </div>
        {(trend || description) && (
          <p className="text-xs text-muted-foreground mt-1">
            {trend && (
              <span className={cn("mr-1 font-medium", trendUp ? "text-green-500" : "text-red-500")}>
                {trend}
              </span>
            )}
            {description}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
