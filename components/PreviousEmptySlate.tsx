import Link from "next/link";

export default function PreviousEmptySlate({sport,home,unavailable=false}:{sport:string;home:string;unavailable?:boolean}) {
  return (
    <div className="mx-auto flex w-full max-w-[1480px] items-center justify-center px-4 pb-16 pt-8 sm:px-6">
      <div className="relative w-full max-w-[1170px] overflow-hidden rounded-[24px] border border-cyan-400/35 bg-[#07101f]/80 px-6 py-12 shadow-[0_0_70px_rgba(34,211,238,0.06)] backdrop-blur-sm md:px-12 md:py-14">
        {/* Background glows */}
        <div
          className="pointer-events-none absolute -right-32 -top-32 h-[420px] w-[420px] rounded-full bg-pink-500/[0.07] blur-[110px]"
          aria-hidden="true"
        />

        <div
          className="pointer-events-none absolute -bottom-40 -left-32 h-[420px] w-[420px] rounded-full bg-cyan-400/[0.07] blur-[110px]"
          aria-hidden="true"
        />

        {/* Top gradient accent */}
        <div
          className="pointer-events-none absolute inset-x-16 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/70 to-pink-400/70"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col items-center text-center">
          {/* Baseball + calendar */}
          <div className="relative mb-6 flex h-[92px] w-[112px] items-center justify-center">
            <div
              className="absolute inset-0 rounded-full bg-gradient-to-r from-cyan-400/20 to-pink-400/20 blur-2xl"
              aria-hidden="true"
            />

            <svg
              viewBox="0 0 120 100"
              className="relative h-[92px] w-[112px]"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              {/* Calendar */}
              <rect
                x="49"
                y="16"
                width="57"
                height="54"
                rx="8"
                stroke="url(#calendarGradient)"
                strokeWidth="4"
              />

              <path
                d="M49 33H106"
                stroke="url(#calendarGradient)"
                strokeWidth="4"
              />

              <path
                d="M63 10V23"
                stroke="#8B8CFF"
                strokeWidth="5"
                strokeLinecap="round"
              />

              <path
                d="M91 10V23"
                stroke="#FF65C7"
                strokeWidth="5"
                strokeLinecap="round"
              />

              <rect
                x="61"
                y="42"
                width="8"
                height="8"
                rx="1.5"
                fill="#57DFFF"
              />

              <rect
                x="76"
                y="42"
                width="8"
                height="8"
                rx="1.5"
                fill="#B68CFF"
              />

              <rect
                x="91"
                y="42"
                width="8"
                height="8"
                rx="1.5"
                fill="#FF65C7"
              />

              {sport.includes("Baseball") || sport==="MLB" ? <>
              {/* Baseball */}
              <circle
                cx="43"
                cy="62"
                r="27"
                fill="#07101F"
                stroke="url(#baseballGradient)"
                strokeWidth="4"
              />

              <path
                d="M29 40C36 47 39 54 39 62C39 70 36 77 29 84"
                stroke="#57DFFF"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              <path
                d="M57 40C50 47 47 54 47 62C47 70 50 77 57 84"
                stroke="#FF65C7"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Baseball stitches */}
              <path
                d="M32 46L27 47M35 52L30 54M37 59L32 61M37 66L32 64M35 73L30 71M32 79L27 77"
                stroke="#57DFFF"
                strokeWidth="2"
                strokeLinecap="round"
              />

              <path
                d="M54 46L59 47M51 52L56 54M49 59L54 61M49 66L54 64M51 73L56 71M54 79L59 77"
                stroke="#FF65C7"
                strokeWidth="2"
                strokeLinecap="round"
              />


              </> : sport.includes("Basketball") || sport==="NBA" || sport==="WNBA" ? <>
                <circle cx="43" cy="62" r="27" fill="#07101F" stroke="url(#baseballGradient)" strokeWidth="4"/>
                <path d="M16 62H70M43 35V89M23 44C49 49 49 75 23 80M63 44C37 49 37 75 63 80" stroke="url(#baseballGradient)" strokeWidth="2.5" strokeLinecap="round"/>
              </> : sport.includes("Football") || sport==="NFL" ? <>
                <ellipse cx="43" cy="62" rx="30" ry="17" transform="rotate(-40 43 62)" fill="#07101F" stroke="url(#baseballGradient)" strokeWidth="4"/>
                <path d="M32 71L54 53M34 60L41 68M40 55L47 63M46 50L53 58" stroke="url(#baseballGradient)" strokeWidth="2.5" strokeLinecap="round"/>
              </> : sport==="NHL" ? <>
                <path d="M17 62V76C17 88 69 88 69 76V62" fill="#07101F" stroke="url(#baseballGradient)" strokeWidth="4"/>
                <ellipse cx="43" cy="62" rx="26" ry="12" fill="#07101F" stroke="url(#baseballGradient)" strokeWidth="4"/>
              </> : sport==="MLS" ? <>
                <circle cx="43" cy="62" r="27" fill="#07101F" stroke="url(#baseballGradient)" strokeWidth="4"/>
                <path d="M43 49L55 57L50 71H36L31 57Z M43 49V35M55 57L69 51M50 71L59 84M36 71L27 84M31 57L17 51" stroke="url(#baseballGradient)" strokeWidth="2.5" strokeLinejoin="round"/>
              </> : <>
                <path d="M19 68V50Q19 39 30 39H51Q66 39 66 54V70L56 87H31L19 68Z" fill="#07101F" stroke="url(#baseballGradient)" strokeWidth="4" strokeLinejoin="round"/>
                <path d="M20 65H65M32 65V86M54 65V86M31 49H54" stroke="url(#baseballGradient)" strokeWidth="3" strokeLinecap="round"/>
              </>}
              <defs>
                <linearGradient
                  id="calendarGradient"
                  x1="49"
                  y1="16"
                  x2="106"
                  y2="70"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop stopColor="#49DFFF" />
                  <stop offset="0.5" stopColor="#9B87FF" />
                  <stop offset="1" stopColor="#FF62C5" />
                </linearGradient>

                <linearGradient
                  id="baseballGradient"
                  x1="16"
                  y1="35"
                  x2="70"
                  y2="89"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop stopColor="#42DFFF" />
                  <stop offset="0.5" stopColor="#8B8CFF" />
                  <stop offset="1" stopColor="#FF62C5" />
                </linearGradient>
              </defs>
            </svg>
          </div>

          {/* Section label */}
          <div className="mb-3 text-[12px] font-black uppercase tracking-[0.42em] text-cyan-300 md:text-[13px]">
            {sport} Previous Slate
          </div>

          {/* Main title */}
          <h2 className="bg-gradient-to-r from-cyan-200 via-white to-pink-300 bg-clip-text text-[34px] font-black uppercase leading-none tracking-[-0.035em] text-transparent sm:text-[44px] md:text-[56px] lg:text-[64px]">
            {unavailable ? "Archive Unavailable" : "No Archived Results"}
          </h2>

          {/* Divider */}
          <div className="my-7 flex w-full max-w-[600px] items-center gap-4">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent to-cyan-400/80" />

            <div className="flex items-center gap-2 text-[15px]">
              <span className="text-cyan-300">★</span>
              <span className="text-purple-300">★</span>
              <span className="text-pink-300">★</span>
            </div>

            <div className="h-px flex-1 bg-gradient-to-l from-transparent to-pink-400/80" />
          </div>

          {/* Message */}
          <div className="max-w-[700px] text-[15px] font-semibold leading-7 text-slate-300 md:text-[17px]">
            <p>{unavailable ? "Previous slate data is temporarily unavailable." : "No completed pregame archive is available yet."}</p>

            <p className="text-slate-400">
              {unavailable ? "Check back after the next data refresh." : "Results will appear after an archived slate finishes."}
            </p>
          </div>

          {/* Home button */}
          <Link
            href={home}
            className="group mt-9 inline-flex h-[52px] items-center justify-center gap-3 rounded-xl border border-cyan-400/40 bg-cyan-400/[0.06] px-8 text-[12px] font-black uppercase tracking-[0.28em] text-cyan-100 transition-all duration-200 hover:border-cyan-300/70 hover:bg-cyan-400/[0.12] hover:shadow-[0_0_30px_rgba(34,211,238,0.12)]"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-[18px] w-[18px] text-cyan-300"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 11.5L12 4l9 7.5" />
              <path d="M5.5 10v10h13V10" />
              <path d="M9.5 20v-6h5v6" />
            </svg>

            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

