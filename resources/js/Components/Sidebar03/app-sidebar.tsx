"use client";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarTrigger,
  useSidebar,
} from "@/Components/ui/sidebar";
import { cn } from "@/lib/utils";
import {
  Activity,
  DollarSign,
  Home,
  Infinity,
  LinkIcon,
  Package2,
  Percent,
  PieChart,
  Settings,
  ShoppingBag,
  Sparkles,
  Store,
  TrendingUp,
  Users,
  FileText,
} from "lucide-react";
import { Logo } from "./logo";

export interface Route {
  id: string;
  title: string;
  icon: React.ReactNode;
  link: string;
  allowedRoles?: string[]; // Replacement for 'restricted'
  activeRoutes?: string[]; // Additional routes that should mark this menu as active
}

import DashboardNavigation from "./nav-main";
import { NotificationsPopover } from "./nav-notifications";

const sampleNotifications = [
  {
    id: "1",
    avatar: "/avatars/01.png",
    fallback: "OM",
    text: "New order received.",
    time: "10m ago",
  },
  {
    id: "2",
    avatar: "/avatars/02.png",
    fallback: "JL",
    text: "Server upgrade completed.",
    time: "1h ago",
  },
  {
    id: "3",
    avatar: "/avatars/03.png",
    fallback: "HH",
    text: "New user signed up.",
    time: "2h ago",
  },
];

export const dashboardRoutes: Route[] = [
  {
    id: "dashboard",
    title: "Dashboard",
    icon: <Home className="size-4" />,
    link: route('dashboard'),
  },
  {
    id: "user-forms",
    title: "Forms",
    icon: <FileText className="size-4" />,
    link: route('user.forms.index'),
    activeRoutes: [route('admin.forms.index')], // Also active when on Manage Forms page
  },
  {
    id: "archives",
    title: "Document Archives",
    icon: <Package2 className="size-4" />, // Placeholder, will swap with Archive icon if imported
    link: route('admin.archives.index'),
    allowedRoles: ['superadmin', 'archiver'],
  },
  {
    id: "users",
    title: "Manage Users",
    icon: <Users className="size-4" />,
    link: route('admin.users.index'),
    allowedRoles: ['superadmin'],
  },
];

const teams = [
  { id: "1", name: "Alpha Inc.", logo: Logo, plan: "Free" },
  { id: "2", name: "Beta Corp.", logo: Logo, plan: "Free" },
  { id: "3", name: "Gamma Tech", logo: Logo, plan: "Free" },
];

import { NavUser } from "./nav-user";

export function DashboardSidebar({ user }: { user: any }) {
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";

  return (
    <Sidebar variant="sidebar" collapsible="icon" hideOnMobile>
      <SidebarHeader
        className={cn(
          "flex md:pt-3.5",
          isCollapsed
            ? "flex-row items-center justify-between gap-y-4 md:flex-col md:items-start md:justify-start"
            : "flex-row items-center justify-between"
        )}
      >
        <a href="#" className="flex items-center gap-2">
          <img src="/img/logo/logo-thi.svg" alt="App Logo" className={cn("object-contain", isCollapsed ? "h-8 w-8" : "h-8")} />
        </a>

        <div
          className={cn(
            "flex items-center gap-2",
            isCollapsed ? "flex-row md:flex-col-reverse" : "flex-row"
          )}
        >
          <NotificationsPopover notifications={sampleNotifications} />
        </div>
      </SidebarHeader>
      <SidebarContent className="gap-4 px-2 py-4">
        <DashboardNavigation routes={dashboardRoutes.filter(route =>
          !route.allowedRoles || (user?.role?.key && route.allowedRoles.includes(user.role.key))
        )} />
      </SidebarContent>
      <SidebarFooter className="px-2">
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  );
}
