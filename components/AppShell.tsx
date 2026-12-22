"use client";

import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { internationalSports } from "@/lib/internationalSports";
import Image from "next/image";
import { useEffect, useState } from "react";
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  CloudSun,
  Home,
  LineChart,
  Swords,
  Target,
  Trophy,
  Users,
  Shield,
  Menu,
  X,
} from "lucide-react";

type Sport =
  | "MLB"
  | "NFL"
  | "NBA"
  | "NHL"
  | "WNBA"
  | "MLS"
  | "UFC"
  | "NCAA Basketball"
  | "NCAA Baseball"
  | "NCAA Football"
  | (typeof internationalSports)[number]["label"];

type NavItem = {
  label: string;
  path: string;
  icon: React.ComponentType<{
    size?: number;
    className?: string;
  }>;
};

const sports: {
  label: Sport;
  emoji: string;
  path: string;
}[] = [
  {
    label: "MLB",
    emoji: "⚾",
    path: "/",
  },
  {
    label: "NFL",
    emoji: "🏈",
    path: "/nfl",
  },
  {
    label: "NBA",
    emoji: "🏀",
    path: "/nba",
  },
  {
    label: "NHL",
    emoji: "🏒",
    path: "/nhl",
  },
  {
    label: "WNBA",
    emoji: "🏀",
    path: "/wnba",
  },
  {
    label: "MLS",
    emoji: "⚽",
    path: "/mls",
  },
  {
    label: "UFC",
    emoji: "🥊",
    path: "/ufc",
  },
];

const ncaaSports = [
  { label: "NCAA Baseball", emoji: "⚾", path: "/ncaa/baseball" },
  { label: "NCAA Basketball", emoji: "🏀", path: "/ncaa/basketball" },
  { label: "NCAA Football", emoji: "🏈", path: "/ncaa/football" },
] as const;
const ncaaNavItems: NavItem[] = [
  { label: "Slate Summary", path: "", icon: Home },
  { label: "Players", path: "/players", icon: Users },
  { label: "Teams", path: "/teams", icon: Shield },
  { label: "Projections", path: "/projections", icon: LineChart },
  { label: "Alpha Picks", path: "/alpha-picks", icon: Trophy },
  { label: "Injury Report", path: "/injuries", icon: BarChart3 },
  { label: "How To", path: "/how-to", icon: BookOpen },
];

const mlbNavItems: NavItem[] = [
  {
    label: "Slate Summary",
    path: "",
    icon: Home,
  },
  {
    label: "Hitters",
    path: "/hitters",
    icon: Target,
  },
  {
    label: "Pitchers",
    path: "/pitchers",
    icon: Swords,
  },
  {
    label: "MLB Teams",
    path: "/teams",
    icon: Shield,
  },
  {
    label: "Weather Report",
    path: "/weather",
    icon: CloudSun,
  },
  {
    label: "Projections",
    path: "/projections",
    icon: LineChart,
  },
  { label: "Alpha Picks", path: "/alpha-picks", icon: Trophy },
  {
    label: "Injury Report",
    path: "/injury-report",
    icon: BarChart3,
  },
  {
    label: "How To",
    path: "/how-to",
    icon: BookOpen,
  },
];

const nflNavItems: NavItem[] = [
  {
    label: "Slate Summary",
    path: "",
    icon: Home,
  },
  {
    label: "NFL Players",
    path: "/players",
    icon: Users,
  },
  {
    label: "NFL Teams",
    path: "/teams",
    icon: Shield,
  },
  {
    label: "Weather Report",
    path: "/weather",
    icon: CloudSun,
  },
  {
    label: "Projections",
    path: "/projections",
    icon: LineChart,
  },
  { label: "Alpha Picks", path: "/alpha-picks", icon: Trophy },
  {
    label: "Injury Report",
    path: "/injuries",
    icon: BarChart3,
  },
  {
    label: "How To",
    path: "/how-to",
    icon: BookOpen,
  },
];

const nbaNavItems: NavItem[] = [
  {
    label: "Slate Summary",
    path: "",
    icon: Home,
  },
  {
    label: "NBA Players",
    path: "/players",
    icon: Users,
  },
  {
    label: "NBA Teams",
    path: "/teams",
    icon: Shield,
  },
  {
    label: "Projections",
    path: "/projections",
    icon: LineChart,
  },
  { label: "Alpha Picks", path: "/alpha-picks", icon: Trophy },
  {
    label: "Injury Report",
    path: "/injuries",
    icon: BarChart3,
  },
  {
    label: "How To",
    path: "/how-to",
    icon: BookOpen,
  },
];

const wnbaNavItems: NavItem[] = nbaNavItems.map(item => ({...item,label:item.label.replace("NBA","WNBA")}));

const nhlNavItems: NavItem[] = [
  { label: "Slate Summary", path: "", icon: Home },
  { label: "NHL Players", path: "/players", icon: Users },
  { label: "NHL Teams", path: "/teams", icon: Shield },
  { label: "Projections", path: "/projections", icon: LineChart },
  { label: "Alpha Picks", path: "/alpha-picks", icon: Trophy },
  { label: "Injury Report", path: "/injuries", icon: BarChart3 },
  { label: "How To", path: "/how-to", icon: BookOpen },
];

const ufcNavItems: NavItem[] = [
  { label: "Slate Summary", path: "", icon: Home },
  { label: "Fighters", path: "/fighters", icon: Users },
  { label: "Rankings", path: "/rankings", icon: Trophy },
  { label: "Projections", path: "/projections", icon: LineChart },
  { label: "Alpha Picks", path: "/alpha-picks", icon: Target },
  { label: "How To", path: "/how-to", icon: BookOpen },
];

const placeholderNavItems: NavItem[] = [
  { label: "Alpha Picks", path: "/alpha-picks", icon: Trophy },
  {
    label: "Slate Summary",
    path: "",
    icon: Home,
  },
];

export function AppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [sportsOpen, setSportsOpen] =
    useState(false);
  const [ncaaOpen, setNcaaOpen] = useState(false);
  const [internationalOpen, setInternationalOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] =
    useState(false);

  useEffect(() => {
    setMobileNavOpen(false);
    setSportsOpen(false);
    setNcaaOpen(false);
    setInternationalOpen(false);
  }, [pathname]);

  const activeNcaaSport = ncaaSports.find(sport => pathname === sport.path || pathname.startsWith(`${sport.path}/`));
  const activeInternationalSport = internationalSports.find(sport => pathname === sport.path || pathname.startsWith(`${sport.path}/`));
  const activeSport: Sport = activeInternationalSport ? activeInternationalSport.label : activeNcaaSport ? activeNcaaSport.label :
    pathname.startsWith("/nfl")
      ? "NFL"
      : pathname.startsWith("/nba")
        ? "NBA"
        : pathname.startsWith("/nhl")
          ? "NHL"
          : pathname.startsWith("/wnba")
            ? "WNBA"
            : pathname.startsWith("/mls")
              ? "MLS"
              : pathname.startsWith("/ufc")
                ? "UFC"
          : "MLB";

  const selectedSport =
    [...sports, ...ncaaSports, ...internationalSports].find(
      (sport) =>
        sport.label === activeSport,
    ) ?? sports[0];

  const navItems =
    activeInternationalSport ? (activeInternationalSport.label === "International Boxing" ? ufcNavItems : activeInternationalSport.label === "International Baseball" ? ncaaNavItems.filter(item=>!["/players","/injuries"].includes(item.path)) : activeInternationalSport.label === "International Hockey" ? ncaaNavItems.filter(item=>!["/players","/injuries"].includes(item.path)) : activeInternationalSport.label === "International Basketball" ? ncaaNavItems.filter(item=>!["/players","/projections"].includes(item.path)) : ncaaNavItems) :
    activeNcaaSport ? (activeNcaaSport.label === "NCAA Baseball" ? mlbNavItems.map(item=>({...item,label:item.path==="/teams"?"Teams":item.label})) : ncaaNavItems.flatMap(item => activeNcaaSport.label === "NCAA Football" && item.path === "/projections" ? [{label:"Weather Report",path:"/weather",icon:CloudSun},item] : [item])) :
    activeSport === "MLB"
      ? mlbNavItems
      : activeSport === "NFL"
        ? nflNavItems
        : activeSport === "NBA"
          ? nbaNavItems
        : activeSport === "WNBA"
          ? wnbaNavItems
        : activeSport === "NHL"
          ? nhlNavItems
        : activeSport === "UFC"
          ? ufcNavItems
        : activeSport === "MLS" ? ncaaNavItems : placeholderNavItems;

  function handleSportChange(
    sport: { path: string },
  ) {
    setSportsOpen(false);
    setNcaaOpen(false);
    setInternationalOpen(false);
    setMobileNavOpen(false);
    router.push(sportSlatePath(sport.path));
  }

  /*
   * MLB:
   *   Current = /
   *   Next    = /tomorrow
   *
   * NFL:
   *   Current = /nfl
   *   Next    = /nfl/next
   */
  const isMLBTomorrowSection =
    activeSport === "MLB" &&
    (pathname === "/tomorrow" ||
      pathname.startsWith(
        "/tomorrow/",
      ));

  const isNFLNextSection =
    activeSport === "NFL" &&
    (pathname === "/nfl/next" ||
      pathname.startsWith(
        "/nfl/next/",
      ));

  const isNBANextSection =
  activeSport === "NBA" &&
  (pathname === "/nba/next" ||
    pathname.startsWith(
      "/nba/next/",
    ));

  const isWNBANextSection = activeSport === "WNBA" && (pathname === "/wnba/next" || pathname.startsWith("/wnba/next/"));

  const isNHLNextSection =
    activeSport === "NHL" &&
    (pathname === "/nhl/next" || pathname.startsWith("/nhl/next/"));

  const isCollegeActive=Boolean(activeNcaaSport);
  const isCollegeNext=isCollegeActive && pathname.startsWith(selectedSport.path+"/next");
  const isInternationalNext=Boolean(activeInternationalSport && (pathname===selectedSport.path+"/next" || pathname.startsWith(selectedSport.path+"/next/")));
  const isNextSection =
    isInternationalNext ||
    (activeSport === "MLS" && (pathname === "/mls/next" || pathname.startsWith("/mls/next/"))) ||
    isCollegeNext ||
    isMLBTomorrowSection ||
    isNFLNextSection ||
    isNBANextSection ||
    isWNBANextSection ||
    isNHLNextSection ||
    (activeSport === "UFC" && (pathname === "/ufc/next" || pathname.startsWith("/ufc/next/")));

  /*
   * Base route for whichever slate
   * we're currently viewing.
   */
  const slateBasePath =
    activeInternationalSport ? selectedSport.path+(isInternationalNext?"/next":"") :
    activeSport === "MLS" ? (isNextSection ? "/mls/next" : "/mls") :
    isCollegeActive ? selectedSport.path+(isCollegeNext?"/next":"") :
    activeSport === "MLB"
      ? isMLBTomorrowSection
        ? "/tomorrow"
        : ""
      : activeSport === "NFL"
        ? isNFLNextSection
          ? "/nfl/next"
          : "/nfl"
        : activeSport === "NBA"
          ? isNBANextSection
            ? "/nba/next"
            : "/nba"
          : activeSport === "WNBA"
            ? isWNBANextSection ? "/wnba/next" : "/wnba"
          : activeSport === "NHL"
            ? isNHLNextSection ? "/nhl/next" : "/nhl"
          : activeSport === "UFC"
            ? pathname.startsWith("/ufc/next") ? "/ufc/next" : "/ufc"
          : selectedSport.path;

  /*
   * Determine whether the current
   * slate button should be highlighted.
   */
  const currentSlateBase =
    activeSport === "MLB"
      ? ""
      : activeSport === "NFL"
        ? "/nfl"
        : activeSport === "NBA"
          ? "/nba"
        : activeSport === "NHL"
          ? "/nhl"
        : selectedSport.path;

  const nextSlateBase =
    activeInternationalSport ? selectedSport.path+"/next" :
    activeSport === "MLS" ? "/mls/next" :
    isCollegeActive ? selectedSport.path+"/next" :
    activeSport === "MLB"
      ? "/tomorrow"
      : activeSport === "NFL"
        ? "/nfl/next"
        : activeSport === "NBA"
          ? "/nba/next"
          : activeSport === "WNBA" ? "/wnba/next"
          : activeSport === "NHL"
            ? "/nhl/next"
          : activeSport === "UFC" ? "/ufc/next" : "";

  function sportSlatePath(path: string) {
    const base = path === "/" ? "" : path;
    if (isPreviousSlateSection) return `${base}/previous`;
    if (isNextSection) return base ? `${base}/next` : "/tomorrow";
    return path;
  }

  const previousSlateBase = `${currentSlateBase}/previous`;
  const isPreviousSlateSection = pathname === previousSlateBase || pathname.startsWith(`${previousSlateBase}/`);
  const isCurrentSlateSection =
    !isPreviousSlateSection && !isNextSection &&
    navItems.some((item) => {
      const href =
        item.path === ""
          ? currentSlateBase || "/"
          : `${currentSlateBase}${item.path}`;

      return (
        pathname === href ||
        pathname.startsWith(
          `${href}/`,
        )
      );
    });

  /*
   * Bottom navigation labels.
   */
  const currentSlateLabel = "Next Slate";

  const nextSlateLabel = "Future Slate";

  function renderSidebarContent(
    mobile = false,
  ) {
    return (
      <>
        {!mobile && (
          <div className="mb-5 flex items-center justify-center pt-3">
            <Image
              src="/awlogo2.png"
              alt="Alpha Wagerz"
              width={190}
              height={190}
              priority
              className="h-auto w-[190px] object-contain"
            />
          </div>
        )}

        <div className="relative mb-3">
          <button
            type="button"
            onClick={() => {
              setNcaaOpen(false);
              setInternationalOpen(false);
              setSportsOpen(open => !open);
            }}
            className="relative flex w-full items-center justify-between overflow-hidden rounded-xl border border-cyan-300/35 bg-cyan-300/10 px-3 py-3 text-sm font-bold text-white shadow-[0_0_18px_rgba(35,216,255,0.12)] transition hover:bg-cyan-300/15"
            aria-expanded={sportsOpen}
            aria-controls={mobile ? "alpha-mobile-sports" : "alpha-desktop-sports"}
          >
            <span className="absolute bottom-2 left-0 top-2 w-1 rounded-r-full bg-gradient-to-b from-cyan-300 to-pink-400 shadow-[0_0_12px_rgba(35,216,255,0.75)]" />

            <span className="flex items-center gap-3">
              <span className="text-base">
                {selectedSport.emoji}
              </span>

              <span>
                {selectedSport.label}
              </span>
            </span>

            <ChevronDown
              size={17}
              className={`transition-transform ${
                sportsOpen
                  ? "rotate-180"
                  : ""
              }`}
            />
          </button>

          {sportsOpen && (
            <div
              id={mobile ? "alpha-mobile-sports" : "alpha-desktop-sports"}
              className={`left-0 right-0 z-50 mt-2 rounded-2xl border border-cyan-300/20 bg-[#08101f] shadow-2xl ${
                mobile ? "relative" : "absolute top-full"
              }`}
            >
              {sports.map((sport) => {
                const isSelected =
                  sport.label ===
                  activeSport;

                return (
                  <button
                    key={sport.label}
                    type="button"
                    onClick={() => {
                      handleSportChange(
                        sport,
                      );
                      if (mobile) {
                        setMobileNavOpen(
                          false,
                        );
                      }
                    }}
                    className={`flex w-full items-center gap-3 px-3 py-3 text-left text-sm font-bold transition first:rounded-t-2xl ${
                      isSelected
                        ? "bg-cyan-300/15 text-white"
                        : "bg-[#08101f] text-slate-400 hover:bg-[#111c31] hover:text-white"
                    }`}
                  >
                    <span className="text-base">
                      {sport.emoji}
                    </span>

                    <span>
                      {sport.label}
                    </span>
                  </button>
                );
              })}
              <div
                className="relative"
                onMouseEnter={() => { if (!mobile) {setInternationalOpen(false);setNcaaOpen(true);} }}
                onMouseLeave={() => { if (!mobile) setNcaaOpen(false); }}
                onBlur={event => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setNcaaOpen(false);
                }}
                onKeyDown={event => {
                  if (event.key === "Escape" && ncaaOpen) {
                    event.stopPropagation();
                    setNcaaOpen(false);
                    event.currentTarget.querySelector("button")?.focus();
                  }
                }}
              >
                <button
                  type="button"
                  aria-expanded={ncaaOpen}
                  aria-controls={mobile ? "alpha-mobile-ncaa" : "alpha-desktop-ncaa"}
                  onClick={() => {setInternationalOpen(false);setNcaaOpen(open => mobile ? !open : true);}}
                  className={`flex w-full items-center gap-3 px-3 py-3 text-left text-sm font-bold transition ${activeNcaaSport || ncaaOpen ? "bg-cyan-300/15 text-white" : "bg-[#08101f] text-slate-400 hover:bg-[#111c31] hover:text-white"}`}
                >
                  <span className="text-base" aria-hidden="true">🎓</span>
                  <span>NCAA</span>
                  {mobile ? <ChevronDown size={17} className={`ml-auto transition-transform ${ncaaOpen ? "rotate-180" : ""}`}/> : <ChevronRight size={17} className="ml-auto"/>}
                </button>
                {ncaaOpen && (
                  <div
                    id={mobile ? "alpha-mobile-ncaa" : "alpha-desktop-ncaa"}
                    className={mobile ? "mx-2 mb-2 border-l border-cyan-300/25 pl-2" : "absolute bottom-0 left-full z-[60] w-60 pl-1"}
                  >
                    <div className="overflow-hidden rounded-xl border border-cyan-300/20 bg-[#08101f] shadow-2xl">
                      {ncaaSports.map(sport => (
                        <Link
                          key={sport.path}
                          href={sportSlatePath(sport.path)}
                          aria-current={activeNcaaSport?.path === sport.path ? "page" : undefined}
                          onClick={() => {
                            setNcaaOpen(false);
                            setSportsOpen(false);
                            setMobileNavOpen(false);
                          }}
                          className={`flex items-center gap-3 px-3 py-3 text-sm font-bold transition ${activeNcaaSport?.path === sport.path ? "bg-cyan-300/15 text-white" : "text-slate-400 hover:bg-[#111c31] hover:text-white"}`}
                        >
                          <span aria-hidden="true">{sport.emoji}</span>
                          {sport.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div
                className="relative"
                onMouseEnter={() => { if (!mobile) {setNcaaOpen(false);setInternationalOpen(true);} }}
                onMouseLeave={() => { if (!mobile) setInternationalOpen(false); }}
                onBlur={event => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setInternationalOpen(false);
                }}
                onKeyDown={event => {
                  if (event.key === "Escape" && internationalOpen) {
                    event.stopPropagation();
                    setInternationalOpen(false);
                    event.currentTarget.querySelector("button")?.focus();
                  }
                }}
              >
                <button
                  type="button"
                  aria-expanded={internationalOpen}
                  aria-controls={mobile ? "alpha-mobile-international" : "alpha-desktop-international"}
                  onClick={() => {setNcaaOpen(false);setInternationalOpen(open => mobile ? !open : true);}}
                  className={`flex w-full items-center gap-3 rounded-b-2xl px-3 py-3 text-left text-sm font-bold transition ${activeInternationalSport || internationalOpen ? "bg-cyan-300/15 text-white" : "bg-[#08101f] text-slate-400 hover:bg-[#111c31] hover:text-white"}`}
                >
                  <span className="text-base" aria-hidden="true">🌐</span>
                  <span>International</span>
                  {mobile ? <ChevronDown size={17} className={`ml-auto transition-transform ${internationalOpen ? "rotate-180" : ""}`}/> : <ChevronRight size={17} className="ml-auto"/>}
                </button>
                {internationalOpen && (
                  <div
                    id={mobile ? "alpha-mobile-international" : "alpha-desktop-international"}
                    className={mobile ? "mx-2 mb-2 border-l border-cyan-300/25 pl-2" : "absolute bottom-0 left-full z-[60] w-64 pl-1"}
                  >
                    <div className="overflow-hidden rounded-xl border border-cyan-300/20 bg-[#08101f] shadow-2xl">
                      {internationalSports.map(sport => (
                        <Link
                          key={sport.path}
                          href={sportSlatePath(sport.path)}
                          aria-current={activeInternationalSport?.path === sport.path ? "page" : undefined}
                          onClick={() => {
                            setInternationalOpen(false);
                            setSportsOpen(false);
                            setMobileNavOpen(false);
                          }}
                          className={`flex items-center gap-3 px-3 py-3 text-sm font-bold transition ${activeInternationalSport?.path === sport.path ? "bg-cyan-300/15 text-white" : "text-slate-400 hover:bg-[#111c31] hover:text-white"}`}
                        >
                          <span aria-hidden="true">{sport.emoji}</span>
                          {sport.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <nav className="min-h-0 space-y-2 overflow-y-auto">
          {(isPreviousSlateSection?navItems.filter(item=>item.path===""||item.path==="/how-to"):navItems).map((item) => {
            const Icon = item.icon;

            const href =
              isPreviousSlateSection ? `${previousSlateBase}${item.path}` :
              activeSport === "UFC" && ["/fighters", "/rankings", "/how-to"].includes(item.path) ? `/ufc${item.path}` :
              activeSport === "WNBA" && item.path === "/how-to" ? "/wnba/how-to" :
              item.path === ""
                ? slateBasePath || "/"
                : `${slateBasePath}${item.path}`;

            const isActive =
              item.path === ""
                ? (isPreviousSlateSection?pathname===previousSlateBase||(!pathname.endsWith("/how-to")&&pathname.startsWith(previousSlateBase+"/")):pathname === href)
                : pathname === href ||
                  pathname.startsWith(
                    `${href}/`,
                  );

            return (
              <Link
                key={item.label}
                href={href}
                onClick={() => {
                  if (mobile) {
                    setMobileNavOpen(false);
                  }
                }}
                className={`relative flex items-center gap-3 overflow-hidden rounded-xl border px-3 py-3 text-sm font-bold transition ${
                  isActive
                    ? "border-cyan-300/35 bg-cyan-300/15 text-white shadow-[0_0_18px_rgba(35,216,255,0.16)]"
                    : "border-white/5 bg-white/[0.025] text-slate-400 hover:border-pink-300/25 hover:text-white"
                }`}
              >
                {isActive && (
                  <span className="absolute bottom-2 left-0 top-2 w-1 rounded-r-full bg-gradient-to-b from-cyan-300 to-pink-400 shadow-[0_0_12px_rgba(35,216,255,0.75)]" />
                )}

                <Icon size={17} />

                {item.label}
              </Link>
            );
          })}
        </nav>

        {(!activeNcaaSport || isCollegeActive) && <div
          className={
            mobile
              ? "mt-5 space-y-2 pb-5"
              : "mt-auto space-y-2 pt-4"
          }
        >
          <Link
            href={previousSlateBase}
            aria-current={isPreviousSlateSection ? "page" : undefined}
            onClick={() => { if (mobile) setMobileNavOpen(false); }}
            className={`relative flex items-center gap-3 overflow-hidden rounded-xl border px-3 py-3 text-sm font-bold transition ${isPreviousSlateSection ? "border-cyan-300/35 bg-cyan-300/15 text-white shadow-[0_0_18px_rgba(35,216,255,0.16)]" : "border-white/5 bg-white/[0.025] text-slate-400 hover:border-cyan-300/25 hover:text-white"}`}
          >
            {isPreviousSlateSection && <span className="absolute bottom-2 left-0 top-2 w-1 rounded-r-full bg-gradient-to-b from-cyan-300 to-pink-400 shadow-[0_0_12px_rgba(35,216,255,0.75)]" />}
            <CalendarDays size={17} />
            Previous Slate
          </Link>
          <Link
            href={
              currentSlateBase || "/"
            }
            onClick={() => {
              if (mobile) {
                setMobileNavOpen(false);
              }
            }}
            className={`relative flex items-center gap-3 overflow-hidden rounded-xl border px-3 py-3 text-sm font-bold transition ${
              isCurrentSlateSection
                ? "border-cyan-300/35 bg-cyan-300/15 text-white shadow-[0_0_18px_rgba(35,216,255,0.16)]"
                : "border-white/5 bg-white/[0.025] text-slate-400 hover:border-cyan-300/25 hover:text-white"
            }`}
          >
            {isCurrentSlateSection && (
              <span className="absolute bottom-2 left-0 top-2 w-1 rounded-r-full bg-gradient-to-b from-cyan-300 to-pink-400 shadow-[0_0_12px_rgba(35,216,255,0.75)]" />
            )}

            <CalendarDays size={17} />

            {currentSlateLabel}
          </Link>

          {(activeInternationalSport || isCollegeActive || activeSport === "MLB" ||
            activeSport === "NBA" ||
            activeSport === "WNBA" ||
            activeSport === "NFL" ||
            activeSport === "NHL" ||
            activeSport === "UFC" || activeSport === "MLS") && (
            <Link
              href={nextSlateBase}
              onClick={() => {
                if (mobile) {
                  setMobileNavOpen(false);
                }
              }}
              className={`relative flex items-center gap-3 overflow-hidden rounded-xl border px-3 py-3 text-sm font-bold transition ${
                isNextSection
                  ? "border-cyan-300/35 bg-cyan-300/15 text-white shadow-[0_0_18px_rgba(35,216,255,0.16)]"
                  : "border-white/5 bg-white/[0.025] text-slate-400 hover:border-pink-300/25 hover:text-white"
              }`}
            >
              {isNextSection && (
                <span className="absolute bottom-2 left-0 top-2 w-1 rounded-r-full bg-gradient-to-b from-cyan-300 to-pink-400 shadow-[0_0_12px_rgba(35,216,255,0.75)]" />
              )}

              <CalendarDays size={17} />

              {nextSlateLabel}
            </Link>
          )}
        </div>}
      </>
    );
  }

  return (
    <div className="min-h-screen">
      <aside className="fixed left-0 top-0 z-40 hidden h-screen w-56 flex-col border-r border-cyan-300/10 bg-slate-950/90 p-3 backdrop-blur-xl lg:flex">
        {renderSidebarContent(false)}
      </aside>

      <header className="sticky top-0 z-[9999] isolate border-b border-cyan-300/10 bg-slate-950/95 px-3 py-2 backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between">
          <Link
            href={
              activeSport === "NFL"
                ? "/nfl"
                : activeSport === "MLB"
                  ? "/"
                  : selectedSport.path
            }
            className="flex items-center"
            aria-label="Alpha Wagerz home"
            onClick={() => setMobileNavOpen(false)}
          >
            <Image
              src="/awlogo2.png"
              alt="Alpha Wagerz"
              width={140}
              height={60}
              priority
              className="h-11 w-auto object-contain"
            />
          </Link>

          <button
            type="button"
            onPointerUp={(e) => {
              e.preventDefault();
              setMobileNavOpen((open) => !open);
            }}
            className="relative z-[10000] flex h-11 w-11 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-300/10 text-cyan-100 shadow-[0_0_18px_rgba(35,216,255,0.12)] transition active:scale-95 pointer-events-auto"
            aria-label={mobileNavOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={mobileNavOpen}
            aria-controls="alpha-mobile-menu"
          >
            {mobileNavOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

      {mobileNavOpen && (
        <div
          id="alpha-mobile-menu"
          className="relative z-[9998] border-b border-cyan-300/10 bg-[#08101f] px-3 pb-4 pt-3 shadow-2xl lg:hidden"
        >
          <div className="mx-auto max-h-[calc(100dvh-80px)] max-w-[1500px] overflow-y-auto rounded-2xl border border-cyan-300/15 bg-slate-950 p-3">
            {renderSidebarContent(true)}
          </div>
        </div>
      )}

      <main className="lg:pl-56">
        <div className="mx-auto max-w-[1500px] px-3 pb-3 pt-0">
          {children}
        </div>
      </main>
    </div>
  );
}