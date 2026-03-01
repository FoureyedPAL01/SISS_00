import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Sprout, Droplets, Clock, AlertCircle } from "lucide-react";

interface CropProfile {
  id: string;
  name: string;
  image: string;
  dryThreshold: number;
  wetThreshold: number;
  duration: number;
  isActive: boolean;
}

interface CropProfileCardProps {
  profile: CropProfile;
  onActivate: (id: string) => void;
}

export function CropProfileCard({ profile, onActivate }: CropProfileCardProps) {
  return (
    <Card className={`overflow-hidden transition-all hover:shadow-md ${profile.isActive ? 'border-primary ring-1 ring-primary' : ''}`}>
      <div className="aspect-video w-full bg-slate-100 dark:bg-slate-800 relative">
        <img 
            src={profile.image} 
            alt={profile.name} 
            className="w-full h-full object-cover"
        />
        {profile.isActive && (
            <div className="absolute top-2 right-2">
                <Badge className="bg-primary text-primary-foreground hover:bg-primary/90">Active</Badge>
            </div>
        )}
      </div>
      <CardHeader>
        <CardTitle className="flex justify-between items-center">
            <span>{profile.name}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
            <div className="flex justify-between text-sm">
                <span className="flex items-center text-muted-foreground">
                    <Droplets className="mr-1 h-3 w-3" /> Dry Threshold
                </span>
                <span className="font-medium">{profile.dryThreshold}%</span>
            </div>
            <Progress value={profile.dryThreshold} className="h-2" />
        </div>
        
        <div className="space-y-2">
            <div className="flex justify-between text-sm">
                <span className="flex items-center text-muted-foreground">
                    <Droplets className="mr-1 h-3 w-3" /> Wet Threshold
                </span>
                <span className="font-medium">{profile.wetThreshold}%</span>
            </div>
            <Progress value={profile.wetThreshold} className="h-2" />
        </div>

        <div className="flex justify-between text-sm pt-2 border-t dark:border-slate-800">
            <span className="flex items-center text-muted-foreground">
                <Clock className="mr-1 h-3 w-3" /> Duration
            </span>
            <span className="font-medium">{profile.duration} mins</span>
        </div>
      </CardContent>
      <CardFooter>
        <Button 
            variant={profile.isActive ? "secondary" : "default"} 
            className="w-full"
            onClick={() => onActivate(profile.id)}
            disabled={profile.isActive}
        >
            {profile.isActive ? "Currently Active" : "Activate Profile"}
        </Button>
      </CardFooter>
    </Card>
  );
}
