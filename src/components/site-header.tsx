import type { ReactNode } from "react";
import { Shield } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

export function SiteHeader({
  title,
  demo = true,
  action,
}: {
  title: string;
  demo?: boolean;
  action?: ReactNode;
}) {
  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b">
      <div className="flex w-full items-center gap-2 px-4 lg:px-6">
        <SidebarTrigger
          className="-ml-1"
          aria-label="Свернуть или раскрыть навигацию"
        />
        <Separator
          orientation="vertical"
          className="mx-2 h-4 data-vertical:self-auto"
        />
        <span className="text-base font-medium">{title}</span>
        <div className="ml-auto flex items-center gap-3">
          {action}
          <Badge variant="outline">
            <Shield />
            {demo ? "DEMO" : "Только чтение"}
          </Badge>
        </div>
      </div>
    </header>
  );
}
