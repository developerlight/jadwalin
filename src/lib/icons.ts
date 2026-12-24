import {
  Home,
  CalendarDays,
  ClipboardList,
  Contact,
  School,
  GraduationCap,
  BookOpen,
  Monitor,
  Clock,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react"

const iconMap: Record<string, LucideIcon> = {
  Home,
  CalendarDays,
  ClipboardList,
  Contact,
  School,
  GraduationCap,
  BookOpen,
  Monitor,
  Clock,
  Settings,
  Users,
}

export function getIcon(name: string | null | undefined): LucideIcon {
  if (!name) return Home
  return iconMap[name] || Home
}
