import { Link, usePage, router } from "@inertiajs/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/Components/ui/avatar";
import { Button } from "@/Components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/Components/ui/dropdown-menu";
import { BellIcon, Trash2, X } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { listenNewNotifications } from "@/echo";

type Notification = {
  id: string;
  avatar: string;
  fallback: string;
  text: string;
  time: string;
  action_url?: string;
  read_at: string | null;
};

// Simple time ago helper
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

export function NotificationsPopover({
  notifications,
}: {
  notifications: Notification[];
}) {
  const { auth } = usePage().props as { auth?: { user?: { id?: string | number } } };
  const userId = auth?.user?.id;
  
  // Initialize local state from props
  const [localNotifications, setLocalNotifications] = useState<Notification[]>(notifications);
  
  // Calculate unread count from LOCAL state, ensuring it reflects real-time updates
  const currentUnreadCount = localNotifications.filter((n) => !n.read_at).length;
  
  // Badge logic: Init based on props, but then managed locally
  const [hasNewNotifications, setHasNewNotifications] = useState(notifications.some(n => !n.read_at));

  // Sync props to local state when props change
  useEffect(() => {
    setLocalNotifications(notifications);
    if (notifications.some(n => !n.read_at)) {
      setHasNewNotifications(true);
    }
  }, [notifications]);

  const [isOpen, setIsOpen] = useState(false);
  const listenerRef = useRef<any>(null);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (open) {
      // HIDE BADGE immediately when opened (user sees the list)
      setHasNewNotifications(false);
      
      // DO NOT mark all as read on server. Keep items BOLD until clicked.
    }
  };

  const handleItemClick = (e: React.MouseEvent, notification: Notification) => {
    // Optimistic update: mark this item as read locally (unbold)
    setLocalNotifications(prev => prev.map(n => 
      n.id === notification.id ? { ...n, read_at: new Date().toISOString() } : n
    ));
    setIsOpen(false);
  };

  const handleClear = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Optimistic update
    setLocalNotifications(prev => prev.filter(n => n.id !== id));
    
    router.delete(route('notifications.clear', id), {
      preserveScroll: true,
      preserveState: true,
      only: ['auth'],
    });
  };

  const handleClearAll = (e: React.MouseEvent) => {
    e.preventDefault();
    
    // Optimistic update
    setLocalNotifications([]);
    setIsOpen(false);
    
    router.delete(route('notifications.clear-all'), {
      preserveScroll: true,
      preserveState: true,
      only: ['auth'],
    });
  };

  // Setup WebSocket listener for real-time notifications
  useEffect(() => {
    if (userId && !listenerRef.current) {
      console.log('Setting up WebSocket listener for user:', userId);
      
      listenerRef.current = listenNewNotifications(userId, (notification: any) => {
        console.log('Real-time notification received:', notification);
        
        // Construct new notification object from payload
        const newNotification: Notification = {
            id: notification.id,
            avatar: notification.actor_avatar || "",
            fallback: notification.user_initials || "??",
            text: notification.message,
            time: "just now",
            action_url: notification.action_url,
            read_at: null
        };
        
        // Update state directly - NO RELOAD needed
        setLocalNotifications(prev => [newNotification, ...prev]);
        setHasNewNotifications(true); // Show badge!
      });
    }

    // Cleanup on unmount
    return () => {
      // Note: Echo doesn't have a simple unlisten, the channel stays subscribed
      // This is fine for notification component that lives in layout
    };
  }, [userId]);

  // Badge shows ONLY if there are unread items AND we haven't acknowledged them (opened dropdown)
  // Use currentUnreadCount which tracks LOCAL changes (including WebSocket updates)
  const showBadge = hasNewNotifications && currentUnreadCount > 0;
  
  // Debug logs (remove in production)
  // console.log('NotificationsPopover Render:', { currentUnreadCount, hasNewNotifications, showBadge });

  return (
    <DropdownMenu onOpenChange={handleOpenChange} open={isOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full hover:bg-success/10 hover:text-success-text transition-colors relative"
          aria-label="Open notifications"
        >
          <BellIcon className="size-5" />
          {showBadge && (
            <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-red-600 border-2 border-background z-50 animate-in zoom-in duration-300" />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="right" className="w-80 my-6">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>Notifications</span>
          {localNotifications.length > 0 && (
            <button
              onClick={handleClearAll}
              className="text-xs text-muted-foreground hover:text-destructive flex items-center gap-1"
            >
              <Trash2 className="size-3" />
              Clear all
            </button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {localNotifications.length === 0 ? (
          <div className="p-4 text-center text-sm text-muted-foreground">
            No notification.
          </div>
        ) : (
          localNotifications.map(({ id, avatar, fallback, text, time, action_url, read_at }) => (
            <DropdownMenuItem key={id} className={cn(
              "cursor-pointer group relative pr-8",
              !read_at ? "bg-muted/50" : ""
            )} asChild>
              {action_url ? (
                <Link 
                  href={route('notifications.read', id)} 
                  className="flex items-start gap-3 w-full"
                  onClick={(e) => handleItemClick(e, { id, avatar, fallback, text, time, action_url, read_at })}
                >
                  <Avatar className="size-8 mt-1">
                    <AvatarImage src={avatar} alt="Avatar" />
                    <AvatarFallback>{fallback}</AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col flex-1">
                    <span className={cn("text-sm leading-none mb-1", !read_at ? "font-semibold text-foreground" : "font-medium text-muted-foreground")}>{text}</span>
                    <span className="text-xs text-muted-foreground">{time}</span>
                  </div>
                  {!read_at && (
                    <span className="h-2 w-2 rounded-full bg-blue-500 mt-2 shrink-0" />
                  )}
                  <button
                    onClick={(e) => handleClear(e, id)}
                    className="absolute right-[-0.5rem] top-[-0.5rem] opacity-0 group-hover:opacity-100 p-1 hover:bg-destructive/10 hover:text-destructive rounded-full transition-all"
                  >
                    <X className="size-3" />
                  </button>
                </Link>
              ) : (
                <div className="flex items-start gap-3 w-full relative">
                  <Avatar className="size-8 mt-1">
                    <AvatarImage src={avatar} alt="Avatar" />
                    <AvatarFallback>{fallback}</AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col flex-1">
                    <span className={cn("text-sm leading-none mb-1", !read_at ? "font-semibold text-foreground" : "font-medium text-muted-foreground")}>{text}</span>
                    <span className="text-xs text-muted-foreground">{time}</span>
                  </div>
                  <button
                    onClick={(e) => handleClear(e, id)}
                    className="absolute right-[-0.5rem] top-[-0.5rem] opacity-0 group-hover:opacity-100 p-1 hover:bg-destructive/10 hover:text-destructive rounded-full transition-all"
                  >
                    <X className="size-3" />
                  </button>
                </div>
              )}
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
