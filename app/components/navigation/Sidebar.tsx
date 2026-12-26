"use client";
import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { Menu, Home, Briefcase, Building, List, User, LogOut, ChevronDown, Book, Globe, LoaderCircle, BotIcon, AudioLines, Sparkles, LifeBuoy, Hourglass, Users, Activity, Megaphone, Mail, Inbox, Route } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
// Hover-only prefetch: every link here is a per-user page, so a plain <Link> made one server render
// per link on every page load (~18 per dashboard view, Vercel logs 2026-12-23).
import Link from "@/app/components/navigation/HoverPrefetchLink";
import { useSession } from "next-auth/react";
import { signOut } from "@/app/lib/authClient";

type SubItem = { label: string; path: string; disabled?: boolean; hint?: string };
type MenuItem = { name: string; icon: typeof Home; path: string; section: string; subItems?: SubItem[]; badge?: number };

const NO_PROFILE_HINT = "Create your author profile first";

const blogSubItems = (role: "ADMIN" | "AUTHOR", hasProfile: boolean): SubItem[] => [
  { label: "Create Blog", path: "/blogs/create", disabled: !hasProfile, hint: NO_PROFILE_HINT },
  { label: "Blogs", path: "/blogs" },
  hasProfile ? { label: "My profile", path: "/profile" } : { label: "Create my author profile", path: "/profile" },
  ...(role === "ADMIN" ? [{ label: "Authors", path: "/authors" }] : []),
  { label: "Conversions", path: "/conversions" },
  ...(role === "ADMIN" ? [{ label: "Blog settings", path: "/blog-settings" }, { label: "Subscribers", path: "/subscribers" }] : []),
];

const menuItemsForAdmin: MenuItem[] = [
  { name: "Home", icon: Home, path: "/", section: "home" },
  // Everyone with an account, and what each of them does on the site.
  { name: "Users", icon: Users, path: "/users", section: "users" },
  // What everyone is doing: active people, features, pages, presses, the live feed.
  { name: "Activity", icon: Activity, path: "/activity", section: "activity" },
  // How people reach us and whether they pay: the journey map, sign-in prompts, heard-from, countries.
  { name: "Journey", icon: Route, path: "/journey", section: "journey" },
  // Outreach: campaigns, playbooks, offers, templates, audiences, the inbox and mail analytics.
  { name: "Outreach", icon: Mail, path: "/outreach", section: "outreach" },
  {
    name: "Company",
    icon: Building,
    path: "/companies",
    section: "companies",
    subItems: [
      { label: "Create company", path: "/companies/create" },
      { label: "Companies", path: "/companies" },
    ],
  },
  {
    name: "Job",
    icon: Briefcase,
    path: "/jobs",
    section: "jobs",
    subItems: [
      { label: "Create Job", path: "/jobs/create" },
      { label: "All Jobs", path: "/jobs" },
      { label: "Inactive Jobs", path: "/jobs/inactive" },
    ],
  },
  {
    name: "Filters",
    icon: List,
    path: "/filters",
    section: "filters",
  },
  {
    name: "Blogs",
    icon: Book,
    path: "/blogs",
    section: "blog",
  },
  {
    name: "Automation",
    icon: BotIcon,
    path: "/automation",
    section: "automation",
  },
  // The reviewer programme: put a candidate in front of a company.
  {
    name: "Recommendations",
    icon: Sparkles,
    path: "/recommendations",
    section: "recommendations",
    subItems: [
      { label: "New recommendation", path: "/recommendations/create" },
      { label: "Recommendations", path: "/recommendations" },
    ],
  },
  // Ultra CV reviews and Pro interview guarantee claims waiting on Theo (open count as a badge).
  { name: "Requests", icon: Inbox, path: "/requests", section: "requests" },
  // Pages the extension couldn't read, sent in for review with "Request support".
  { name: "Coverage requests", icon: LifeBuoy, path: "/coverage", section: "coverage" },
  // Early access: who joined /waitlist, and giving them a Pro month with 100 credits.
  { name: "Waitlist", icon: Hourglass, path: "/waitlist", section: "waitlist" },
  // Ads placed in the site's slots (shown to signed-out visitors and Free accounts).
  { name: "Ads", icon: Megaphone, path: "/ads", section: "ads" },
  { name: "STT lab", icon: AudioLines, path: "/stt-lab", section: "stt-lab" },
];
const menuItemsForAuthor: MenuItem[] = [
  { name: "Home", icon: Home, path: "/", section: "home" },
  { name: "Blogs", icon: Book, path: "/blogs", section: "blog" },
];

const withBlogSubItems = (items: MenuItem[], role: "ADMIN" | "AUTHOR", hasProfile: boolean): MenuItem[] =>
  items.map((item) => (item.section === "blog" ? { ...item, subItems: blogSubItems(role, hasProfile) } : item));

/**
 * `sttLab`: the STT lab exists here (development or localhost only, see app/lib/stt-lab).
 * `openRequests`: service requests waiting (/heroshima/requests), shown as a badge; 0 shows none.
 */
const Sidebar = ({ hasAuthorProfile, sttLab, openRequests = 0 }: { hasAuthorProfile: boolean; sttLab: boolean; openRequests?: number }) => {
  const { data: userData, status } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<string>("home");
  const pathname = usePathname();
  const { push, replace } = useRouter();
  const toggleSidebar = () => setIsOpen(!isOpen);
  const toggleAccordion = (section: string) => setOpenAccordion(openAccordion === section ? "home" : section);

  useEffect(() => {
    setIsOpen(false);
    if (pathname.includes("/authors") || pathname.includes("/profile")) {
      setOpenAccordion("blog");
    } else if (pathname.includes("/conversions") || pathname.includes("/blog-settings") || pathname.includes("/subscribers")) {
      setOpenAccordion("blog");
    } else if (pathname.includes("/blogs")) {
      setOpenAccordion("blog");
    } else if (pathname.includes("/jobs")) {
      setOpenAccordion("jobs");
    } else if (pathname.includes("/filters")) {
      setOpenAccordion("filters");
    } else if (pathname.includes("/companies")) {
      setOpenAccordion("companies");
    } else if (pathname.includes("/recommendations")) {
      setOpenAccordion("recommendations");
    } else if (pathname.includes("/heroshima/requests")) {
      setOpenAccordion("requests");
    } else if (pathname.includes("/coverage")) {
      setOpenAccordion("coverage");
    } else if (pathname.includes("/waitlist")) {
      setOpenAccordion("waitlist");
    } else if (pathname.includes("/heroshima/outreach")) {
      setOpenAccordion("outreach");
    } else if (pathname.includes("/heroshima/users")) {
      setOpenAccordion("users");
    } else if (pathname.includes("/heroshima/activity")) {
      setOpenAccordion("activity");
    } else if (pathname.includes("/heroshima/journey")) {
      setOpenAccordion("journey");
    } else if (pathname.includes("/heroshima/ads")) {
      setOpenAccordion("ads");
    } else {
      setOpenAccordion("home");
    }
  }, [pathname]);

  const isActive = (route: string) => pathname === "/heroshima" + route;

  const menuItems = useMemo(() => {
    const role = userData?.user?.role;
    if (role === "ADMIN") {
      const items = (sttLab ? menuItemsForAdmin : menuItemsForAdmin.filter((item) => item.section !== "stt-lab")).map((item) =>
        item.section === "requests" ? { ...item, badge: openRequests } : item,
      );
      return withBlogSubItems(items, role, hasAuthorProfile);
    }
    if (role === "AUTHOR") return withBlogSubItems(menuItemsForAuthor, role, hasAuthorProfile);
    return [];
  }, [userData, hasAuthorProfile, sttLab, openRequests]);

  // The links scroll with no scrollbar, so a fade at the top or bottom says there are more that way.
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ up: false, down: false });
  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const up = el.scrollTop > 1;
    const down = el.scrollTop + el.clientHeight < el.scrollHeight - 1;
    setMore((was) => (was.up === up && was.down === down ? was : { up, down }));
  }, []);
  useEffect(() => {
    // The box (window resized) and what's in it (a section opening, the rail widening) both change it.
    const observer = new ResizeObserver(measure);
    if (scroller.current) observer.observe(scroller.current);
    if (content.current) observer.observe(content.current);
    measure();
    return () => observer.disconnect();
  }, [measure, status, menuItems]);

  return (
    // One screen tall, never more: the links scroll inside it, so the header and the bottom row stay put.
    <div className={`flex shrink-0 flex-col h-screen bg-primary text-white ${isOpen ? "w-64" : "w-16"} transition-width duration-300 sticky top-0`}>
      <div className={`flex shrink-0 items-center ${isOpen ? "justify-between" : "justify-center"} p-4 bg-primary border-b border-b-white/10`}>
        {isOpen && <div className="text-lg font-bold">WWR</div>}
        <button onClick={toggleSidebar} className="focus:outline-none">
          <Menu className="w-6 h-6" />
        </button>
      </div>

      {status === "loading" ? (
        <>
          <div className="min-h-0 flex-1 flex justify-center">
            <LoaderCircle className=" animate-spin mt-3" />
          </div>
        </>
      ) : (
        <div className="relative min-h-0 flex-1">
          <div ref={scroller} onScroll={measure} className="h-full overflow-y-auto overscroll-contain scrollbar-none">
            <div ref={content} className={`p-4 space-y-4 flex flex-col gap-4 ${isOpen ? "" : "items-center"}`}>
          {menuItems.map((item) => {
            if (!item.subItems) {
              return (
                <Link key={item.section} href={`/heroshima${item.path}`} className={`space-y-1 ${isOpen ? "w-full" : "w-fit"}`}>
                  <div
                    className={`flex items-center justify-between cursor-pointer ${
                      openAccordion === item.section ? "text-secondary" : "text-gray-300"
                    }`}
                    onClick={() => toggleAccordion(item.section)}>
                    <div className="relative flex items-center space-x-4">
                      <item.icon className="w-5 h-5" />
                      {isOpen && <span>{item.name}</span>}
                      {item.badge ? (
                        <span
                          aria-label={`${item.badge} open`}
                          className={`${isOpen ? "" : "absolute -right-2 -top-2"} rounded-full bg-[#e1f073] px-1.5 text-[10px] font-extrabold leading-4 text-[#222325] tabular-nums`}>
                          {item.badge > 99 ? "99+" : item.badge}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </Link>
              );
            }
            return (
              <div key={item.section} className={`space-y-1 ${isOpen ? "w-full" : "w-fit"}`}>
                <div
                  className={`flex items-center justify-between cursor-pointer ${
                    openAccordion === item.section ? "text-secondary" : "text-gray-300"
                  }`}
                  onClick={() => toggleAccordion(item.section)}>
                  <div className="flex items-center space-x-4">
                    <item.icon onClick={() => setIsOpen(true)} className="w-5 h-5" />
                    {isOpen && <span>{item.name}</span>}
                  </div>
                  {isOpen && item.subItems && (
                    <ChevronDown className={`transition-all duration-500 w-5 h-5 ${openAccordion === item.section ? "rotate-180" : ""}`} />
                  )}
                </div>
                {isOpen && item.subItems && (
                  <ul
                    className={`pl-10 space-y-1 overflow-hidden transition-all duration-500 ${
                      isOpen && openAccordion === item.section ? "max-h-screen" : "max-h-0"
                    }`}>
                    {item.subItems.map((subItem) =>
                      subItem.disabled ? (
                        <li key={subItem.path} aria-disabled="true" title={subItem.hint} className="mt-2 mb-2 cursor-not-allowed select-none text-gray-500">
                          {subItem.label}
                          {subItem.hint && <span className="block text-[10px] leading-tight text-gray-500/80">{subItem.hint}</span>}
                        </li>
                      ) : (
                        <Link key={subItem.path} href={`/heroshima${subItem.path}`}>
                          <li className="mt-2 mb-2">{subItem.label}</li>
                        </Link>
                      ),
                    )}
                  </ul>
                )}
              </div>
            );
          })}
            </div>
          </div>
          <div aria-hidden className={`pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-primary to-transparent transition-opacity duration-200 ${more.up ? "opacity-100" : "opacity-0"}`} />
          <div aria-hidden className={`pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-primary to-transparent transition-opacity duration-200 ${more.down ? "opacity-100" : "opacity-0"}`} />
        </div>
      )}

      <div className="shrink-0 border-t border-t-white/10 p-4 bg-primary">
        <Link href={"/"} className={`flex items-center space-x-4 ${isActive("/user") ? "text-secondary" : "text-gray-300"}`}>
          <Globe className="w-5 h-5" />
          {isOpen && <span>Main Website</span>}
        </Link>
        <div className={`flex items-center space-x-4 mt-4 ${isActive("/user") ? "text-secondary" : "text-gray-300"}`}>
          <User className="w-5 h-5" />
          {isOpen && <span>User</span>}
        </div>
        <div
          className={`flex items-center space-x-4 mt-4 cursor-pointer hover:text-white ${
            isActive("/logout") ? "text-secondary" : "text-gray-300"
          }`}
          onClick={async () => {
            await signOut();
            replace("/", {});
          }}>
          <LogOut className="w-5 h-5" />
          {isOpen && <span>Logout</span>}
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
