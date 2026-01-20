import { SidebarInset, SidebarProvider } from "@/Components/ui/sidebar";
import { DashboardSidebar } from "./app-sidebar";

export default function Sidebar03({ user }: { user: any }) {
  return (
    <SidebarProvider>
      <div className="relative flex h-screen w-full">
        <DashboardSidebar user={user} />
        <SidebarInset className="flex flex-col" />
      </div>
    </SidebarProvider>
  );
}
