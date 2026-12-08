import {
    LayoutDashboard, Users, GraduationCap, ArrowUpCircle, Settings, Upload, ClipboardList, Film, Newspaper, Image,
    Wallet, HeartHandshake, CalendarDays, Table2, Undo2, History, SlidersHorizontal,
} from "lucide-react";

// The sidebar menu. Also used for browser-tab titles, so they always match.
export const navGroups = [
    { label: "Overview", items: [{ path: "/", label: "Dashboard", icon: LayoutDashboard }] },
    {
        label: "People",
        items: [
            { path: "/admins", label: "Admins", icon: Users },
            { path: "/students", label: "Students", icon: GraduationCap },
            { path: "/students/promote", label: "Promotion", icon: ArrowUpCircle },
            { path: "/students/promotion-rules", label: "Promotion rules", icon: SlidersHorizontal },
            { path: "/students/revert", label: "Promotion history", icon: Undo2 },
            { path: "/students/results-history", label: "Results history", icon: History },
            { path: "/fees", label: "Fees", icon: Wallet },
        ],
    },
    {
        label: "Academics",
        items: [
            { path: "/academic-setup", label: "Setup", icon: Settings },
            { path: "/upload-scores", label: "Upload scores", icon: Upload },
            { path: "/results-manager", label: "Results", icon: ClipboardList },
            { path: "/broadsheet", label: "Broadsheet", icon: Table2 },
            { path: "/behavioral", label: "Behavioral", icon: HeartHandshake },
        ],
    },
    {
        label: "Website",
        items: [
            { path: "/content", label: "Content", icon: Film },
            { path: "/news", label: "News", icon: Newspaper },
            { path: "/galleries", label: "Galleries", icon: Image },
            { path: "/events", label: "Events", icon: CalendarDays },
        ],
    },
];

const allItems = navGroups.flatMap((g) => g.items);

/** The menu item for a URL: the most specific match, so /students/promote is "Promotion", not "Students". */
export function activeItem(pathname) {
    if (pathname === "/") return allItems[0];
    return allItems
        .filter((i) => i.path !== "/" && (pathname === i.path || pathname.startsWith(i.path + "/")))
        .sort((a, b) => b.path.length - a.path.length)[0] || null;
}

// Pages that are not in the menu.
const EXTRA_TITLES = [
    [/^\/students\/create$/, "Add student"], [/^\/students\/\d+\/edit$/, "Edit student"], [/^\/students\/bulk-upload$/, "Bulk upload students"],
    [/^\/admins\/create$/, "Add admin"], [/^\/admins\/\d+\/edit$/, "Edit admin"],
    [/^\/content\/create$/, "Add content"], [/^\/content\/\d+\/edit$/, "Edit content"],
    [/^\/news\/create$/, "Add news"], [/^\/news\/\d+\/edit$/, "Edit news"],
    [/^\/galleries\/create$/, "Add gallery"], [/^\/galleries\/\d+\/edit$/, "Edit gallery"],
    [/^\/events\/new$/, "Add event"], [/^\/events\/\d+\/edit$/, "Edit event"],
    [/^\/exam-results$/, "Import CBT scores"], [/^\/ca-scores$/, "Upload CA scores"], [/^\/profile$/, "My profile"],
];

export function pageTitle(pathname) {
    const extra = EXTRA_TITLES.find(([re]) => re.test(pathname));
    if (extra) return extra[1];
    return activeItem(pathname)?.label || "Page not found";
}
