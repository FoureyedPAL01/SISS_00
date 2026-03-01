import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

const irrigationLog = [
  { id: 1, decision: "Irrigate", reason: "Soil 28% < threshold 30%", duration: "5 mins", time: "10:30 AM" },
  { id: 2, decision: "Skip", reason: "Soil 45% > threshold 30%", duration: "-", time: "10:00 AM" },
  { id: 3, decision: "SkipRain", reason: "Rain detected", duration: "-", time: "09:30 AM" },
  { id: 4, decision: "SkipForecast", reason: "Rain forecast within 6h", duration: "-", time: "09:00 AM" },
  { id: 5, decision: "Irrigate", reason: "Soil 29% < threshold 30%", duration: "5 mins", time: "08:30 AM" },
];

export function IrrigationLog() {
  const getBadgeVariant = (decision: string) => {
    switch (decision) {
      case "Irrigate": return "default"; // or "success" if available, but default is usually primary (black/white)
      case "Skip": return "secondary";
      case "SkipRain": return "outline";
      case "SkipForecast": return "outline";
      default: return "secondary";
    }
  };

  return (
    <div className="rounded-md border dark:border-slate-800">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Time</TableHead>
            <TableHead>Decision</TableHead>
            <TableHead>Reason</TableHead>
            <TableHead>Duration</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {irrigationLog.map((log) => (
            <TableRow key={log.id}>
              <TableCell className="font-medium">{log.time}</TableCell>
              <TableCell>
                <Badge variant={getBadgeVariant(log.decision)}>
                  {log.decision}
                </Badge>
              </TableCell>
              <TableCell>{log.reason}</TableCell>
              <TableCell>{log.duration}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
