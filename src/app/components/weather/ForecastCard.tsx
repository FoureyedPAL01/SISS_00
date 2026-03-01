import { Card, CardContent } from "@/components/ui/card";
import { format } from "date-fns";
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Sun,
} from "lucide-react";

interface ForecastProps {
  date: string;
  code: number;
  maxTemp: number;
  minTemp: number;
  rainChance: number;
}

function getWeatherIcon(code: number) {
  if (code === 0) return <Sun className="h-8 w-8 text-yellow-500" />;
  if (code >= 1 && code <= 3) return <Cloud className="h-8 w-8 text-slate-500" />;
  if (code >= 45 && code <= 48) return <CloudFog className="h-8 w-8 text-slate-400" />;
  if (code >= 51 && code <= 67) return <CloudDrizzle className="h-8 w-8 text-blue-400" />;
  if (code >= 71 && code <= 77) return <CloudSnow className="h-8 w-8 text-cyan-200" />;
  if (code >= 80 && code <= 82) return <CloudRain className="h-8 w-8 text-blue-600" />;
  if (code >= 95) return <CloudLightning className="h-8 w-8 text-purple-500" />;
  return <Cloud className="h-8 w-8 text-slate-500" />;
}

function getWeatherDescription(code: number) {
    if (code === 0) return "Clear sky";
    if (code >= 1 && code <= 3) return "Partly cloudy";
    if (code >= 45 && code <= 48) return "Fog";
    if (code >= 51 && code <= 67) return "Drizzle";
    if (code >= 71 && code <= 77) return "Snow";
    if (code >= 80 && code <= 82) return "Showers";
    if (code >= 95) return "Thunderstorm";
    return "Cloudy";
}

export function ForecastCard({ date, code, maxTemp, minTemp, rainChance }: ForecastProps) {
  return (
    <Card className="hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors">
      <CardContent className="flex flex-col items-center justify-center py-6 space-y-4">
        <span className="text-sm font-medium text-muted-foreground">
          {format(new Date(date), "EEE, MMM d")}
        </span>
        {getWeatherIcon(code)}
        <div className="text-center">
            <div className="font-semibold text-sm">{getWeatherDescription(code)}</div>
            <div className="text-xs text-muted-foreground mt-1">
                {rainChance}% Precip
            </div>
        </div>
        <div className="flex items-center gap-2 text-sm font-medium">
          <span className="text-red-500">{Math.round(maxTemp)}°</span>
          <span className="text-muted-foreground">/</span>
          <span className="text-blue-500">{Math.round(minTemp)}°</span>
        </div>
      </CardContent>
    </Card>
  );
}
