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
  ClipboardCheck,
} from "lucide-react";
import { Logo } from "./logo";

export interface Route {
  id: string;
  title: string;
  section?: string;
  icon: React.ReactNode;
  link: string;
  badgeKey?: 'pending_approvals' | 'pending_processing';
  badgeUrgent?: boolean;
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
    section: "Menu Utama",
    icon: <Home className="size-4" />,
    link: route('dashboard'),
  },
  {
    id: "user-forms",
    title: "Forms & Approvals",
    section: "Menu Utama",
    icon: <FileText className="size-4" />,
    link: route('user.forms.index'),
    badgeKey: 'pending_approvals',
    badgeUrgent: true,
    activeRoutes: [route('admin.forms.index')], // Also active when on Manage Forms page
  },
  {
    id: "processing",
    title: "Processing Queue",
    section: "Administrasi",
    icon: <ClipboardCheck className="size-4" />,
    link: route('admin.processing.index'),
    badgeKey: 'pending_processing',
    badgeUrgent: true,
    allowedRoles: ['superadmin', 'processor'],
  },
  {
    id: "archives",
    title: "Document Archives",
    section: "Administrasi",
    icon: <Package2 className="size-4" />,
    link: route('admin.archives.index'),
    allowedRoles: ['superadmin', 'archiver'],
  },
  {
    id: "users",
    title: "Manage Users",
    section: "Administrasi",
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

import { Link, usePage } from "@inertiajs/react";
import { formatDistanceToNow } from 'date-fns'; // Check if available, otherwise simple implementation

// TypeScript interfaces for notification data
interface DatabaseNotification {
  id: string;
  type: string;
  data: {
    actor_name?: string;
    actor_avatar?: string;
    user_initials?: string;
    message: string;
    action_url?: string;
    submission_id?: number;
    status?: string;
  };
  created_at: string;
  read_at: string | null;
  notifiable_id: string;
  notifiable_type: string;
}

interface TransformedNotification {
  id: string;
  avatar: string;
  fallback: string;
  text: string;
  time: string;
  action_url?: string;
  read_at: string | null;
}

// ... imports

// Simple time ago helper if date-fns not available (which likely isn't installed)
function timeAgo(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  let interval = seconds / 31536000;
  if (interval > 1) return Math.floor(interval) + "y ago";
  interval = seconds / 2592000;
  if (interval > 1) return Math.floor(interval) + "mo ago";
  interval = seconds / 86400;
  if (interval > 1) return Math.floor(interval) + "d ago";
  interval = seconds / 3600;
  if (interval > 1) return Math.floor(interval) + "h ago";
  interval = seconds / 60;
  if (interval > 1) return Math.floor(interval) + "m ago";
  return "just now";
}

// ... 

export function DashboardSidebar({ user }: { user: any }) {
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";

  // Get notifications from shared props
  const { auth } = usePage().props as any;
  const notificationsRaw: DatabaseNotification[] = auth.notifications || [];

  const notifications: TransformedNotification[] = notificationsRaw.map((n: DatabaseNotification) => ({
    id: n.id,
    avatar: n.data?.actor_avatar || "",
    fallback: n.data?.user_initials || "SYS",
    text: n.data?.message || "New notification",
    time: timeAgo(n.created_at),
    action_url: n.data?.action_url,
    read_at: n.read_at,
  }));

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
        <Link href={route('dashboard')} className="flex items-center gap-2.5 min-w-0">
          <img src="/img/logo/logo-thi.svg" alt="THI-Approval System" className={cn("object-contain shrink-0", isCollapsed ? "h-8 w-8" : "h-8 w-auto")} />
          {!isCollapsed && (
            <div className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-bold tracking-tight text-primary">
                THI-Approval
              </span>
              <span className="block truncate text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                System
              </span>
            </div>
          )}
        </Link>

        <div
          className={cn(
            "flex items-center gap-2",
            isCollapsed ? "flex-row md:flex-col-reverse" : "flex-row"
          )}
        >
          <NotificationsPopover notifications={notifications} />
        </div>
      </SidebarHeader>
      <SidebarContent className="gap-4 px-2.5 py-4">
        <DashboardNavigation
          badges={auth?.badges}
          routes={dashboardRoutes.filter(route =>
            !route.allowedRoles || (user?.role?.key && route.allowedRoles.includes(user.role.key))
          )}
        />
      </SidebarContent>
      <SidebarFooter className="px-2">
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  );
}
