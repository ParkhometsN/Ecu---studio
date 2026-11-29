import { BrandLogo } from "./brand-logo";
import { Activity, LogOut, Shield, ScanLine } from "lucide-react";
import { NavMain, type NavigationGroup } from "@/components/nav-main";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar";

export function AppSidebar({
  groups,
  selected,
  onNavigate,
  onExit,
  onScan,
  busy = false,
  vehicle = "Nissan Almera",
  demo = true,
}: {
  groups: NavigationGroup[];
  selected: string;
  onNavigate: (section: string) => void;
  onExit: () => void;
  onScan: () => void;
  busy?: boolean;
  vehicle?: string;
  demo?: boolean;
}) {
  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader className="gap-4 pt-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <div className="flex h-12 items-center gap-3 overflow-hidden px-3 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
              <Activity className="size-6 shrink-0 text-sidebar-primary" />
              <span className="whitespace-nowrap text-lg font-semibold tracking-tight group-data-[collapsible=icon]:hidden">
                ECU Studio
              </span>
            </div>
          </SidebarMenuItem>
        </SidebarMenu>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip={demo ? "Новый демо-скан" : "Обновить показания"}
              onClick={onScan}
              disabled={busy}
              className="h-10 bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90"
            >
              <ScanLine />
              <span>
                {busy
                  ? "Чтение…"
                  : demo
                    ? "Новый демо-скан"
                    : "Обновить показания"}
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <div className="flex items-center gap-3 px-2 py-1 group-data-[collapsible=icon]:hidden">
          <BrandLogo name={vehicle} className="h-8 w-11" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{vehicle}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {demo ? "G15 · 2018 · K4M · DEMO" : "OBD-II · только чтение"}
            </p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent className="gap-1">
        <NavMain groups={groups} selected={selected} onNavigate={onNavigate} />
      </SidebarContent>
      <SidebarFooter>
        <SidebarSeparator className="mx-0 w-full" />
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip={demo ? "Завершить демо" : "Завершить сеанс"}
              onClick={onExit}
              disabled={busy}
              className="h-10"
            >
              <LogOut />
              <span>{demo ? "Завершить демо" : "Завершить сеанс"}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <div className="flex items-center gap-3 px-2 py-3 text-muted-foreground group-data-[collapsible=icon]:hidden">
              <Shield className="size-5 shrink-0" />
              <div>
                <p className="text-sm text-foreground">Локальное хранение</p>
                <p className="mt-1 text-xs">Без передачи в облако</p>
              </div>
            </div>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
