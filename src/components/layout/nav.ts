import {
  BarChart3,
  Banknote,
  Brain,
  Cpu,
  Code2,
  Globe,
  Instagram,
  Layers,
  MessageSquareQuote,
  PlusSquare,
  Printer,
  Settings as SettingsIcon,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** press G then this key to jump here */
  key: string;
  group: "Production" | "Business" | "Content" | "System";
}

/** One list drives the dock, the phone dock, the command palette and the G-shortcuts. */
export const NAV: NavItem[] = [
  { to: "/queue", label: "Queue", icon: Layers, key: "q", group: "Production" },
  { to: "/printer", label: "Printer", icon: Printer, key: "p", group: "Production" },
  { to: "/orders", label: "New order", icon: PlusSquare, key: "n", group: "Production" },
  { to: "/slicer", label: "Slicer", icon: Cpu, key: "s", group: "Production" },
  { to: "/brain", label: "Ask Batsy", icon: Brain, key: "b", group: "Production" },
  { to: "/dashboard", label: "Revenue", icon: BarChart3, key: "r", group: "Business" },
  { to: "/software", label: "Software", icon: Code2, key: "e", group: "Business" },
  { to: "/pricing", label: "Pricing", icon: Banknote, key: "m", group: "Business" },
  { to: "/cms", label: "Website", icon: Globe, key: "w", group: "Content" },
  { to: "/feedback", label: "Feedback", icon: MessageSquareQuote, key: "f", group: "Content" },
  { to: "/instagram", label: "Captions", icon: Instagram, key: "c", group: "Content" },
  { to: "/settings", label: "Settings", icon: SettingsIcon, key: ",", group: "System" },
];

export const isActive = (path: string, to: string) => path === to || path.startsWith(to + "/");
