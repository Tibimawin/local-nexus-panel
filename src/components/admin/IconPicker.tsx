import { 
  Tags, 
  ShoppingBag, 
  Briefcase, 
  Home, 
  Car, 
  Wrench, 
  Smartphone, 
  Monitor, 
  Camera, 
  Utensils, 
  Music, 
  Gamepad2, 
  Heart, 
  Plane, 
  Coffee, 
  Users, 
  Baby, 
  Dog, 
  Hammer, 
  PencilRuler, 
  Cpu, 
  HardDrive, 
  Speaker, 
  Wifi, 
  MapPin, 
  Star, 
  Gift, 
  Bell, 
  Calendar, 
  Clock, 
  Settings, 
  Search, 
  CheckCircle2, 
  AlertCircle,
  HelpCircle,
  LucideProps
} from "lucide-react";
import React from "react";

const LucideIcons: Record<string, React.FC<LucideProps>> = {
  Tags,
  ShoppingBag,
  Briefcase,
  Home,
  Car,
  Wrench,
  Smartphone,
  Monitor,
  Camera,
  Utensils,
  Music,
  Gamepad2,
  Heart,
  Plane,
  Coffee,
  Users,
  Baby,
  Dog,
  Hammer,
  PencilRuler,
  Cpu,
  HardDrive,
  Speaker,
  Wifi,
  MapPin,
  Star,
  Gift,
  Bell,
  Calendar,
  Clock,
  Settings,
  Search,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
};

export type IconName = keyof typeof LucideIcons;

export const CATEGORY_ICONS: IconName[] = [
  "Tags",
  "ShoppingBag",
  "Briefcase",
  "Home",
  "Car",
  "Wrench",
  "Smartphone",
  "Monitor",
  "Camera",
  "Utensils",
  "Music",
  "Gamepad2",
  "Heart",
  "Plane",
  "Coffee",
  "Users",
  "Baby",
  "Dog",
  "Hammer",
  "PencilRuler",
  "Cpu",
  "HardDrive",
  "Speaker",
  "Wifi",
  "MapPin",
  "Star",
  "Gift",
  "Bell",
  "Calendar",
  "Clock",
  "Settings",
  "Search",
  "CheckCircle2",
  "AlertCircle",
];

export function DynamicIcon({ 
  name, 
  className, 
  size = 20 
}: { 
  name: string | undefined; 
  className?: string; 
  size?: number;
}) {
  if (!name) return null;
  
  const IconComponent = (LucideIcons as any)[name];
  
  if (!IconComponent || typeof IconComponent !== "function") {
    // Fallback icon if the name doesn't match a Lucide icon
    return <LucideIcons.HelpCircle className={className} size={size} />;
  }
  
  return <IconComponent className={className} size={size} />;
}
