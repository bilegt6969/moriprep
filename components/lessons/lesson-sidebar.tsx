"use client";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { GalleryVerticalEnd } from "lucide-react";
import Link from "next/link";

export const LESSON_SECTIONS = [
  { label: "Meet the Sentence", id: "lesson-01" },
  { label: "Complete vs. Incomplete", id: "lesson-02" },
  { label: "The Semicolon Wall", id: "lesson-03" },
  { label: "Period vs. Semicolon", id: "lesson-04" },
  { label: "Fixing Comma Splices", id: "lesson-05" },
];

type LessonNavigationItem = {
  title: string;
  href: string;
  sectionId?: string;
};

const LESSON_GROUPS: {
  title: string;
  items: LessonNavigationItem[];
}[] = [
  {
    title: "Getting Started",
    items: [
      { title: "Lessons", href: "/lessons" },
      { title: "Course Overview", href: "#lesson-overview" },
    ],
  },
  {
    title: "Craft and Structure",
    items: LESSON_SECTIONS.map((section) => ({
      title: section.label,
      href: `#${section.id}`,
      sectionId: section.id,
    })),
  },
];

export function LessonSidebar({ activeSection }: { activeSection: number }) {
  return (
    <Sidebar
      collapsible="icon"
      className="bg-[#e7edf2] [&_[data-sidebar=sidebar]]:bg-[#e7edf2]"
    >
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              size="lg"
              tooltip="Mori Prep Lessons"
              className="text-neutral-900 data-[active=false]:bg-transparent data-[active=false]:shadow-none hover:bg-transparent hover:shadow-none"
            >
              <Link href="/lessons">
                <span className="flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  <GalleryVerticalEnd className="size-4" />
                </span>
                <span className="flex min-w-0 flex-col gap-0.5 leading-none">
                  <span className="font-medium">Mori Prep</span>
                  <span>Lessons</span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="px-2">
        <SidebarGroup>
          <SidebarMenu>
            {LESSON_GROUPS.map((group) => (
              <SidebarMenuItem key={group.title}>
                <SidebarMenuButton className="font-medium text-neutral-900 data-[active=false]:bg-transparent data-[active=false]:shadow-none hover:bg-transparent hover:shadow-none">
                  {group.title}
                </SidebarMenuButton>
                <SidebarMenuSub className="ml-2 border-l border-neutral-300 pl-4">
                  {group.items.map((item) => {
                    const sectionIndex = LESSON_SECTIONS.findIndex(
                      (section) => section.id === item.sectionId,
                    );
                    const isActive =
                      sectionIndex >= 0 && sectionIndex === activeSection;

                    return (
                      <SidebarMenuSubItem key={item.title}>
                        <SidebarMenuSubButton
                          asChild
                          isActive={isActive}
                          className="rounded-full text-neutral-800 data-[active=false]:bg-transparent data-[active=false]:text-neutral-800 data-[active=false]:shadow-none data-[active=true]:bg-[#d5dde3] data-[active=true]:font-medium data-[active=true]:text-neutral-950 data-[active=true]:ring-1 data-[active=true]:ring-white data-[active=true]:shadow-sm"
                        >
                          {item.href.startsWith("#") ? (
                            <a
                              href={item.href}
                              aria-current={isActive ? "location" : undefined}
                            >
                              {item.title}
                            </a>
                          ) : (
                            <Link href={item.href}>{item.title}</Link>
                          )}
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    );
                  })}
                </SidebarMenuSub>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarRail />
    </Sidebar>
  );
}
