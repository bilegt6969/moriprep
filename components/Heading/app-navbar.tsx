"use client";

import {
  AnimatedSidebar,
  AnimatedSidebarClose,
  AnimatedSidebarContent,
  AnimatedSidebarFooter,
  AnimatedSidebarGroup,
  AnimatedSidebarGroupContent,
  AnimatedSidebarGroupLabel,
  AnimatedSidebarHeader,
  AnimatedSidebarInset,
  AnimatedSidebarMenu,
  AnimatedSidebarMenuButton,
  AnimatedSidebarMenuItem,
  AnimatedSidebarMenuSub,
  AnimatedSidebarMenuSubButton,
  AnimatedSidebarMenuSubItem,
  AnimatedSidebarProvider,
  AnimatedSidebarTrigger,
  useAnimatedSidebar,
} from "@/components/motion/animated-sidebar";
import {
  collection,
  db,
  auth as firebaseAuth,
  onSnapshot,
  query,
  where,
} from "@/lib/firebase";
import type { User } from "firebase/auth";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  BarChart3,
  BookA,
  BookOpen,
  ChevronDown,
  ChevronsUpDown,
  ClipboardCheck,
  FolderDown,
  Globe2,
  GraduationCap,
  HelpCircle,
  History,
  House,
  Landmark,
  LogOut,
  Newspaper,
  NotebookPen,
  Route,
  Settings,
  Trophy,
  Users,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { computeStreak } from "@/lib/streak";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useEffect, useMemo, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Apple-style UI Colors & Utilities
const COLORS = {
  bgGray: "#F5F5F7",
  textMain: "#1D1D1F",
  textMuted: "#86868B",
  activeBg: "rgba(0, 0, 0, 0.05)",
  hoverBg: "rgba(0, 0, 0, 0.03)",
};

const RAIL_PAD =
  "transition-[padding] duration-[400ms] ease-[cubic-bezier(0.32,0.72,0,1)]"; // keep in sync with SIDEBAR_MORPH_DURATION

const fadeMask = (stops: string): React.CSSProperties => ({
  maskImage: `linear-gradient(to bottom, ${stops})`,
  WebkitMaskImage: `linear-gradient(to bottom, ${stops})`,
});

// Monochrome line icons. The sidebar stays quiet; color lives in the pages.
const glyph = (Icon: LucideIcon) => {
  function NavGlyph({ className = "" }: { className?: string }) {
    return (
      <Icon
        aria-hidden="true"
        className={`!size-[17px] shrink-0 ${className}`}
        strokeWidth={1.8}
      />
    );
  }
  return NavGlyph;
};

const G = {
  overview: glyph(House),
  rush: glyph(Zap),
  test: glyph(ClipboardCheck),
  ielts: glyph(Globe2),
  csca: glyph(Landmark),
  lessons: glyph(GraduationCap),
  vocab: glyph(BookA),
  resources: glyph(FolderDown),
  blog: glyph(Newspaper),
  history: glyph(History),
  review: glyph(NotebookPen),
  plan: glyph(Route),
  leaderboard: glyph(Trophy),
  analytics: glyph(BarChart3),
  community: glyph(Users),
  help: glyph(HelpCircle),
  account: glyph(Settings),
};

type NavItem =
  | {
      label: string;
      href: string;
      icon:
        | React.ComponentType<{ className?: string }>
        | React.ForwardRefExoticComponent<any>;
      comingSoon?: boolean;
      badge?: string;
    }
  | {
      label: string;
      icon:
        | React.ComponentType<{ className?: string }>
        | React.ForwardRefExoticComponent<any>;
      hasSubmenu: true;
      subItems: { label: string; href: string; badge?: string }[];
      comingSoon?: boolean;
    };

type NavGroup = {
  label: string | null;
  items: NavItem[];
};

const navGroups: NavGroup[] = [
  {
    label: null,
    items: [
      { label: "Overview", href: "/overview", icon: G.overview },
      { label: "Question Rush", href: "/question-rush", icon: G.rush },
      { label: "Practice Test", href: "/practice-test", icon: G.test },
      { label: "IELTS", href: "/ielts", icon: G.ielts },
      { label: "CSCA", href: "/csca", icon: G.csca },
    ],
  },
  {
    label: "learn",
    items: [
      {
        label: "Lessons",
        href: "/lessons",
        icon: G.lessons,
      },
      {
        label: "Vocabulary",
        href: "/vocabulary",
        icon: G.vocab,
        badge: "Beta",
      },
      { label: "Resources", href: "/resources", icon: G.resources },
      { label: "Blog", href: "/blog", icon: G.blog },
    ],
  },
  {
    label: "progress",
    items: [
      { label: "Study Plan", href: "/plan", icon: G.plan },
      { label: "Mistakes", href: "/review", icon: G.review },
      { label: "History", href: "/history", icon: G.history },
      { label: "Leaderboard", href: "/leaderboard", icon: G.leaderboard },
      { label: "Analytics", href: "/analytics", icon: G.analytics },
    ],
  },
  {
    label: "community",
    items: [
      {
        label: "Community",
        href: "/community",
        icon: G.community,
        comingSoon: true,
      },
      { label: "Help", href: "/support", icon: G.help },
    ],
  },
];

const navigationItems: NavItem[] = navGroups.flatMap((group) => group.items);
const settingsItems: NavItem[] = [
  { label: "Account", href: "/account", icon: G.account },
];

// True Apple Styling Rules: Absolutely no borders, flat rounded shapes, uniform sizing
const NAV_ITEM_BASE =
  "flex h-10 w-full items-center gap-3 rounded-[10px] px-3 text-[13.5px] outline-none transition-colors duration-200 md:h-[34px]";
// No bg here: AnimatedSidebarMenuButton draws the one sliding active pill.
const NAV_ITEM_ACTIVE = "text-[#121212] font-semibold";
const NAV_ITEM_INACTIVE =
  "text-[#4a4a50] font-medium hover:text-[#121212] hover:bg-black/[0.035]";

const NAV_GROUP_LABEL =
  "text-[12px] font-medium text-[#545459] uppercase px-3 mt-4 mb-1 tracking-wide whitespace-nowrap";

function isPathActive(pathname: string, href?: string) {
  if (!href) return false;
  if (href === "/") return pathname === "/";
  // Check for exact match first
  if (pathname === href) return true;
  // Then check if pathname starts with href AND the next character is a slash or there is no next character
  // This prevents /practice-test from matching /question-rush
  if (pathname.startsWith(href)) {
    const nextChar = pathname[href.length];
    return nextChar === "/" || nextChar === undefined;
  }
  return false;
}

export function AppNavbar({ children }: { children?: React.ReactNode }) {
  const pathname = usePathname();
  const [openSubmenu, setOpenSubmenu] = useState<string | null>(() => {
    const parent = navigationItems.find(
      (item) =>
        "subItems" in item &&
        item.subItems?.some((sub) => isPathActive(pathname, sub.href)),
    );
    return parent?.label ?? null;
  });
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const parent = navigationItems.find(
      (item) =>
        "subItems" in item &&
        item.subItems?.some((sub) => isPathActive(pathname, sub.href)),
    );
    if (parent) setOpenSubmenu(parent.label);
  }, [pathname]);

  useEffect(() => {
    if (!firebaseAuth) return;
    const unsubscribe = onAuthStateChanged(firebaseAuth, setUser);
    return () => unsubscribe();
  }, []);

  return (
    <AnimatedSidebarProvider defaultOpen={true} className="bg-[#F5F5F7]">
      <AppNavbarContent
        children={children}
        user={user}
        handleSignOut={() => firebaseAuth && signOut(firebaseAuth)}
        pathname={pathname}
        openSubmenu={openSubmenu}
        setOpenSubmenu={setOpenSubmenu}
      />
    </AnimatedSidebarProvider>
  );
}

function AppNavbarContent({
  children,
  user,
  handleSignOut,
  pathname,
  openSubmenu,
  setOpenSubmenu,
}: {
  children: React.ReactNode;
  user: User | null;
  handleSignOut: () => void;
  pathname: string;
  openSubmenu: string | null;
  setOpenSubmenu: React.Dispatch<React.SetStateAction<string | null>>;
}) {
  const { open: sidebarOpen, isMobile } = useAnimatedSidebar();
  const collapsed = !isMobile && !sidebarOpen;
  const reduceMotion = useReducedMotion() ?? false;
  const [streak, setStreak] = useState(0);

  // Streak from the same source as the Overview page (every saved answer),
  // computed from distinct days so Firestore's unordered results can't skew it.
  useEffect(() => {
    if (!firebaseAuth || !db || !user) {
      setStreak(0);
      return;
    }
    const q = query(
      collection(db, "userAnswers"),
      where("userId", "==", user.uid),
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setStreak(computeStreak(snapshot.docs.map((d) => d.data().timestamp)));
      },
      (error) => console.error("Could not load streak:", error),
    );
    return () => unsubscribe();
  }, [user]);

  const activeLabel = useMemo(() => {
    for (const item of navigationItems) {
      if ("hasSubmenu" in item && item.hasSubmenu && item.subItems) {
        const activeSub = item.subItems.find((sub) =>
          isPathActive(pathname, sub.href),
        );
        if (activeSub) return activeSub.label;
      }
      if ("href" in item) {
        if (isPathActive(pathname, item.href)) return item.label;
      }
    }
    const activeSetting = settingsItems.find(
      (item) => "href" in item && isPathActive(pathname, item.href),
    );
    return activeSetting?.label ?? "Overview";
  }, [pathname]);

  return (
    <>
      <AnimatedSidebar
        ariaLabel="MoriPrep navigation"
        collapsible="icon"
        variant="inset"
        // NO BORDERS. Pure flat color.
        className="bg-[#F5F5F7] border-0"
      >
        <AnimatedSidebarHeader
          className={`px-4 pt-6 pb-2 ${RAIL_PAD} group-data-[state=collapsed]/sidebar-wrapper:px-2`}
        >
          {/* 1. Wrapped in a Link for UX, with Apple-style hover/press interactions */}
          <Link
            href="/overview"
            className="flex w-full items-center gap-3 p-1.5 rounded-xl transition-all duration-200 hover:bg-black/[0.04] active:scale-[0.98] outline-none focus-visible:ring-2 focus-visible:ring-black/10 group/logo"
          >
            {/* Collapsed state logo */}
            <motion.div
              initial={false}
              animate={{
                opacity: collapsed ? 1 : 0,
                scale: collapsed ? 1 : 0.8,
              }}
              transition={{
                duration: 0.2,
                ease: "easeOut",
              }}
              className="absolute"
            >
              <Image
                src="/logo/logo.png"
                alt="MoriPrep Logo"
                width={32}
                height={32}
                className="size-8 object-contain"
                priority
              />
            </motion.div>

            {/* 2. Improved Framer Motion animation to handle layout shifts */}
            <motion.div
              initial={false}
              animate={{
                opacity: collapsed ? 0 : 1,
                width: collapsed ? 0 : "auto",
                x: collapsed ? -8 : 0,
              }}
              transition={
                collapsed
                  ? { duration: 0.15, ease: "easeOut" }
                  : { duration: 0.3, delay: 0.1, ease: "easeOut" }
              }
              aria-hidden={collapsed}
              className="flex min-w-0 items-center overflow-hidden origin-left"
            >
              <Image
                src="/morin.svg"
                alt="MoriPrep Wordmark"
                width={120}
                height={33}
                className="h-6 w-auto shrink-0 object-contain ml-4"
                priority
              />
            </motion.div>
          </Link>

          <AnimatedSidebarClose className="absolute right-4 top-8 grid size-7 place-items-center rounded-full text-[#86868B] transition-colors hover:text-[#1D1D1F] hover:bg-black/5 md:hidden">
            <X className="size-4" />
          </AnimatedSidebarClose>
        </AnimatedSidebarHeader>

        <AnimatedSidebarContent
          className={`px-4 py-2 ${RAIL_PAD} group-data-[state=collapsed]/sidebar-wrapper:px-1`}
        >
          {navGroups.map((group, groupIndex) => (
            <AnimatedSidebarGroup key={group.label ?? `group-${groupIndex}`}>
              {group.label && (
                <AnimatedSidebarGroupLabel className={NAV_GROUP_LABEL}>
                  {group.label}
                </AnimatedSidebarGroupLabel>
              )}
              <AnimatedSidebarGroupContent>
                <AnimatedSidebarMenu className="gap-[2px]">
                  {group.items.map((item) => {
                    const isActive =
                      "hasSubmenu" in item && item.hasSubmenu
                        ? item.subItems?.some((sub) =>
                            isPathActive(pathname, sub.href),
                          )
                        : "href" in item
                          ? isPathActive(pathname, item.href)
                          : false;
                    const isComingSoon =
                      "comingSoon" in item && item.comingSoon;

                    return (
                      <AnimatedSidebarMenuItem key={item.label}>
                        {"hasSubmenu" in item && item.hasSubmenu ? (
                          collapsed ? (
                            <DropdownMenu>
                              <DropdownMenuTrigger
                                aria-label={item.label}
                                title={item.label}
                                className={`flex h-10 w-full items-center justify-center rounded-xl px-2 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring md:h-[34px] ${
                                  isActive
                                    ? NAV_ITEM_ACTIVE
                                    : `${NAV_ITEM_INACTIVE} hover:bg-black/[0.04]`
                                }`}
                              >
                                {item.icon && (
                                  <item.icon
                                    aria-hidden="true"
                                    className="size-[18px] shrink-0"
                                  />
                                )}
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                side="right"
                                align="start"
                                sideOffset={10}
                                className="w-56 rounded-2xl border border-black/[0.06] bg-white/95 p-2 shadow-xl backdrop-blur-xl"
                              >
                                <DropdownMenuLabel className="px-2 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wide text-[#86868B]">
                                  {item.label}
                                </DropdownMenuLabel>
                                {item.subItems.map((subItem) => (
                                  <DropdownMenuItem
                                    key={subItem.label}
                                    asChild
                                    className="min-h-11 cursor-pointer rounded-xl px-2.5 text-[13px] focus:bg-black/[0.04]"
                                  >
                                    <Link
                                      href={subItem.href}
                                      aria-current={
                                        isPathActive(pathname, subItem.href)
                                          ? "page"
                                          : undefined
                                      }
                                      className="flex w-full items-center gap-2.5"
                                    >
                                      <BookOpen className="size-4 shrink-0 text-[#86868B]" />
                                      <span className="min-w-0 flex-1 truncate">
                                        {subItem.label}
                                      </span>
                                      {subItem.badge && (
                                        <span className="rounded-full bg-black/[0.05] px-2 py-0.5 text-[10px] font-semibold text-[#6e6e76]">
                                          {subItem.badge}
                                        </span>
                                      )}
                                    </Link>
                                  </DropdownMenuItem>
                                ))}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          ) : (
                            <>
                              <AnimatedSidebarMenuButton
                                ariaLabel={item.label}
                                isActive={isActive}
                                ariaExpanded={openSubmenu === item.label}
                                icon={
                                  item.icon && (
                                    <item.icon className="size-[18px] shrink-0" />
                                  )
                                }
                                className={`${NAV_ITEM_BASE} ${isActive ? NAV_ITEM_ACTIVE : NAV_ITEM_INACTIVE}`}
                                onSelect={() =>
                                  setOpenSubmenu((prev) =>
                                    prev === item.label ? null : item.label,
                                  )
                                }
                              >
                                <span className="flex w-full items-center justify-between">
                                  {item.label}
                                  <motion.span
                                    aria-hidden="true"
                                    animate={{
                                      rotate:
                                        openSubmenu === item.label ? 180 : 0,
                                    }}
                                    transition={
                                      reduceMotion
                                        ? { duration: 0 }
                                        : {
                                            duration: 0.28,
                                            ease: [0.16, 1, 0.3, 1],
                                          }
                                    }
                                    className="ml-2 grid size-4 shrink-0 place-items-center text-[#86868B]"
                                  >
                                    <ChevronDown className="size-3.5" />
                                  </motion.span>
                                </span>
                              </AnimatedSidebarMenuButton>
                              <AnimatedSidebarMenuSub
                                open={openSubmenu === item.label}
                              >
                                {item.subItems.map((subItem) => (
                                  <AnimatedSidebarMenuSubItem
                                    key={subItem.label}
                                  >
                                    <AnimatedSidebarMenuSubButton
                                      ariaLabel={`${subItem.label}${subItem.badge ? `, ${subItem.badge}` : ""}`}
                                      badge={
                                        subItem.badge ? (
                                          <span className="ml-2 rounded-full bg-black/[0.05] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[#6e6e76]">
                                            {subItem.badge}
                                          </span>
                                        ) : undefined
                                      }
                                      isActive={isPathActive(
                                        pathname,
                                        subItem.href,
                                      )}
                                      href={subItem.href}
                                      className={`!rounded-[8px] px-3 text-[13px] h-9 transition-colors md:h-7 ${
                                        isPathActive(pathname, subItem.href)
                                          ? "text-[#1D1D1F] font-semibold bg-black/[0.04]"
                                          : "text-[#545459] font-medium hover:text-[#1D1D1F]"
                                      }`}
                                    >
                                      {subItem.label}
                                    </AnimatedSidebarMenuSubButton>
                                  </AnimatedSidebarMenuSubItem>
                                ))}
                              </AnimatedSidebarMenuSub>
                            </>
                          )
                        ) : (
                          <AnimatedSidebarMenuButton
                            ariaLabel={item.label}
                            isActive={isActive}
                            disabled={isComingSoon}
                            icon={
                              item.icon && (
                                <item.icon className="size-[18px] shrink-0" />
                              )
                            }
                            // A page that isn't built yet gets no link, so
                            // nothing (people, crawlers, prefetch) hits a 404.
                            href={
                              "href" in item && !isComingSoon
                                ? item.href
                                : undefined
                            }
                            className={`${NAV_ITEM_BASE} ${isActive ? NAV_ITEM_ACTIVE : NAV_ITEM_INACTIVE} ${isComingSoon ? "opacity-50 cursor-not-allowed" : ""}`}
                          >
                            <div className="flex items-center justify-between w-full">
                              {item.label}
                              {"badge" in item && item.badge && (
                                <span className="ml-2 rounded-full bg-black/[0.05] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[#6e6e76]">
                                  {item.badge}
                                </span>
                              )}
                              {isComingSoon && (
                                <span className="ml-2 text-[10px] font-medium text-[#86868B]">
                                  Soon
                                </span>
                              )}
                            </div>
                          </AnimatedSidebarMenuButton>
                        )}
                      </AnimatedSidebarMenuItem>
                    );
                  })}
                </AnimatedSidebarMenu>
              </AnimatedSidebarGroupContent>
            </AnimatedSidebarGroup>
          ))}

          <AnimatedSidebarGroup className="mt-2">
            <AnimatedSidebarGroupLabel className={NAV_GROUP_LABEL}>
              settings
            </AnimatedSidebarGroupLabel>
            <AnimatedSidebarGroupContent>
              <AnimatedSidebarMenu className="gap-[2px]">
                {settingsItems.map((item) => {
                  const isActive =
                    "href" in item ? isPathActive(pathname, item.href) : false;
                  return (
                    <AnimatedSidebarMenuItem key={item.label}>
                      <AnimatedSidebarMenuButton
                        ariaLabel={item.label}
                        isActive={isActive}
                        icon={<item.icon className="size-[18px] shrink-0" />}
                        href={"href" in item ? item.href : undefined}
                        className={`${NAV_ITEM_BASE} ${isActive ? NAV_ITEM_ACTIVE : NAV_ITEM_INACTIVE}`}
                      >
                        {item.label}
                      </AnimatedSidebarMenuButton>
                    </AnimatedSidebarMenuItem>
                  );
                })}
              </AnimatedSidebarMenu>
            </AnimatedSidebarGroupContent>
          </AnimatedSidebarGroup>
        </AnimatedSidebarContent>

        <AnimatedSidebarFooter
          className={`px-4 pb-4 mt-4 ${RAIL_PAD} group-data-[state=collapsed]/sidebar-wrapper:px-2`}
        >
          <ProfileMenu user={user} onSignOut={handleSignOut} />
        </AnimatedSidebarFooter>
      </AnimatedSidebar>

      {/* Main Content Area: Pure White, Rounded, No harsh borders */}
      <AnimatedSidebarInset className="relative bg-white overflow-hidden md:h-[calc(100dvh-16px)] md:my-2 md:mr-2 md:-ml-1 md:rounded-[32px] md:shadow-[0_0_0_1px_rgba(0,0,0,0.03),0_8px_32px_-16px_rgba(0,0,0,0.08)]">
        {/* Scroll area now runs UNDER the header */}
        <div className="h-full min-w-0 w-full overflow-y-auto overflow-x-hidden px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-16 sm:px-6 md:px-8 md:pb-12">
          {children}
        </div>

        {/* Progressive frosted blur: strong at the top, fades to clear at the bottom */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-20"
        >
          <div
            className="absolute inset-0 backdrop-blur-[14px]"
            style={fadeMask("black 0%, black 35%, transparent 70%")}
          />
          <div
            className="absolute inset-0 backdrop-blur-[5px]"
            style={fadeMask("black 25%, black 55%, transparent 88%")}
          />
          <div
            className="absolute inset-0 backdrop-blur-[1.5px]"
            style={fadeMask("black 45%, transparent 100%")}
          />
        </div>

        {/* Header content sits on top of the blur */}
        <header className="absolute inset-x-0 top-0 z-20 flex h-16 min-w-0 shrink-0 items-center gap-2 px-4 sm:gap-4 sm:px-6 md:px-8">
          <AnimatedSidebarTrigger className="text-[#86868B] transition-colors hover:text-[#1D1D1F] md:hidden">
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              color="currentColor"
            >
              <rect
                x="3"
                y="5"
                width="14"
                height="2"
                rx="1"
                fill="currentColor"
              />
              <rect
                x="3"
                y="9"
                width="14"
                height="2"
                rx="1"
                fill="currentColor"
              />
              <rect
                x="3"
                y="13"
                width="14"
                height="2"
                rx="1"
                fill="currentColor"
              />
            </svg>
          </AnimatedSidebarTrigger>
          <div className="flex min-w-0 items-center gap-2">
            <p className="truncate text-[15px] font-semibold tracking-tight text-[#1D1D1F]">
              {activeLabel}
            </p>
            <AnimatedSidebarTrigger className="text-[#86868B] transition-colors hover:text-[#1D1D1F] hidden md:flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-black/[0.04] outline-none">
              <ChevronsUpDown className="size-4" />
            </AnimatedSidebarTrigger>
          </div>
          <div className="flex-1" />

          {/* Streak pill: links to the overview; guests get a sign-in pill instead */}
          {user ? (
            <Link
              href="/overview"
              aria-label={`${streak} day practice streak`}
              title={`${streak} day streak`}
              className="flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-white transition-transform duration-150 active:scale-[0.97]"
              style={{
                background: streak > 0 ? "#ff6a1f" : "#c7c7cc",
              }}
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="size-4"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M12.963 2.286a.75.75 0 0 0-1.071-.136 9.742 9.742 0 0 0-3.539 6.177A7.547 7.547 0 0 1 6.648 6.874a.75.75 0 0 0-1.152.082A9 9 0 1 0 15.68 4.534a7.46 7.46 0 0 1-2.717-2.248ZM15.75 14.25a3.75 3.75 0 1 1-7.313-1.172c.628.465 1.35.81 2.133 1.1a5.99 5.99 0 0 1 1.925-3.545 3.75 3.75 0 0 1 3.255 3.717Z"
                  clipRule="evenodd"
                />
              </svg>
              <span className="text-[13px] font-bold tabular-nums tracking-tight">
                {streak}
              </span>
            </Link>
          ) : null}
        </header>
      </AnimatedSidebarInset>
    </>
  );
}

// Dead simple, borderless profile block exactly matching the screenshot
function ProfileMenu({
  user,
  onSignOut,
}: {
  user: User | null;
  onSignOut: () => void;
}) {
  const { open, isMobile } = useAnimatedSidebar();
  const collapsed = !isMobile && !open;
  const pathname = usePathname();

  if (!user) {
    return (
      <a
        href={`/sign-in?next=${encodeURIComponent(pathname ?? "/overview")}`}
        className="flex items-center gap-3 px-2 py-1 transition-colors hover:bg-black/[0.03] rounded-[10px]"
      >
        <div className="grid size-9 shrink-0 place-items-center rounded-full bg-black/[0.04] text-[#545459] text-sm font-semibold">
          ?
        </div>
        <motion.div
          initial={false}
          animate={{ opacity: collapsed ? 0 : 1, x: collapsed ? -6 : 0 }}
          transition={
            collapsed
              ? { duration: 0.12, ease: "easeOut" }
              : { duration: 0.25, delay: 0.15, ease: "easeOut" }
          }
          aria-hidden={collapsed}
          className="min-w-0 flex-1"
        >
          <span className="block truncate text-[13px] font-semibold text-[#1D1D1F]">
            Not signed in
          </span>
          <span className="block truncate text-[12px] font-medium text-[#545459]">
            Sign in to sync
          </span>
        </motion.div>
      </a>
    );
  }

  const initial = (
    user.displayName?.[0] ??
    user.email?.[0] ??
    "U"
  ).toUpperCase();

  return (
    <div className="flex w-full items-center gap-1">
      <Link
        href="/account"
        className="flex min-w-0 flex-1 items-center gap-3 rounded-[10px] px-1 py-1 transition-colors hover:bg-black/[0.03]"
      >
        {user.photoURL ? (
          <img
            src={user.photoURL}
            alt=""
            className="size-9 shrink-0 rounded-full object-cover"
          />
        ) : (
          <div className="grid size-9 shrink-0 place-items-center rounded-full bg-[#121212] text-[13px] font-semibold text-white">
            {initial}
          </div>
        )}

        <motion.div
          initial={false}
          animate={{ opacity: collapsed ? 0 : 1, x: collapsed ? -6 : 0 }}
          transition={
            collapsed
              ? { duration: 0.12, ease: "easeOut" }
              : { duration: 0.25, delay: 0.15, ease: "easeOut" }
          }
          aria-hidden={collapsed}
          className="min-w-0 flex-1 -space-y-0.5"
        >
          <span className="block truncate text-[13.5px] font-semibold text-[#121212]">
            {user.displayName || "Student"}
          </span>
          <span className="block truncate text-[12px] font-medium text-[#6e6e76]">
            {user.email || "Account settings"}
          </span>
        </motion.div>
      </Link>
      {!collapsed && (
        <button
          type="button"
          onClick={onSignOut}
          aria-label="Sign out"
          title="Sign out"
          className="grid size-8 shrink-0 place-items-center rounded-lg text-[#6e6e76] outline-none transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:ring-2 focus-visible:ring-red-300 active:scale-[0.95]"
        >
          <LogOut className="size-4" strokeWidth={2} />
        </button>
      )}
    </div>
  );
}
