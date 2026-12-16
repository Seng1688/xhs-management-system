"use client"

import { usePathname } from "next/navigation"
import * as React from "react"

import { SidebarNav } from "@/components/layout/sidebar-nav"
import { cn } from "@workspace/ui/lib/utils"

function AppShell({ children }: { children: React.ReactNode }) {
  const isAgent = usePathname() === "/agent"
  const [isSidebarCollapsed, setIsSidebarCollapsed] = React.useState(false)
  const mobileChatContent =
    "max-lg:flex max-lg:min-h-0 max-lg:flex-1 max-lg:flex-col"

  return (
    <div
      className={cn(
        "bg-muted/30 lg:grid",
        isAgent
          ? "max-lg:flex max-lg:h-dvh max-lg:flex-col max-lg:overflow-hidden lg:min-h-screen"
          : "min-h-screen",
        isSidebarCollapsed
          ? "lg:grid-cols-[84px_1fr]"
          : "lg:grid-cols-[260px_1fr]"
      )}
      style={
        {
          "--app-content-left": isSidebarCollapsed ? "84px" : "260px",
        } as React.CSSProperties
      }
    >
      <SidebarNav
        isCollapsed={isSidebarCollapsed}
        onCollapsedChange={setIsSidebarCollapsed}
      />
      <div className={cn("min-w-0 lg:pl-0", isAgent && mobileChatContent)}>
        <div
          className={cn(
            "mx-auto w-full max-w-7xl",
            isAgent
              ? [mobileChatContent, "lg:px-8 lg:py-6"]
              : "px-4 py-6 md:px-8"
          )}
        >
          {children}
        </div>
      </div>
    </div>
  )
}

export { AppShell }
