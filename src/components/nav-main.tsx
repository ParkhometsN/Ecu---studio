import type { ReactNode } from "react";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuBadge,
  useSidebar,
} from "@/components/ui/sidebar";

export type NavigationGroup = {
  name: string;
  items: { title: string; icon: ReactNode; count?: number }[];
};

// dashboard-01 navigation, connected to ECU Studio sections instead of placeholder links.
export function NavMain({
  groups,
  selected,
  onNavigate,
}: {
  groups: NavigationGroup[];
  selected: string;
  onNavigate: (section: string) => void;
}) {
  const { isMobile, setOpenMobile } = useSidebar();
  return (
    <>
      {groups.map((group) => (
        <SidebarGroup key={group.name}>
          <SidebarGroupLabel>{group.name}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {group.items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    tooltip={item.title}
                    isActive={selected === item.title}
                    aria-current={selected === item.title ? "page" : undefined}
                    className="h-10 data-active:bg-sidebar-accent data-active:text-sidebar-foreground"
                    onClick={() => {
                      onNavigate(item.title);
                      if (isMobile) setOpenMobile(false);
                    }}
                  >
                    {item.icon}
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                  {item.count !== undefined && (
                    <SidebarMenuBadge
                      className={item.count ? "text-destructive" : ""}
                    >
                      {item.count}
                    </SidebarMenuBadge>
                  )}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </>
  );
}
