import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return {beforeFiles:[{
      source:"/data/:key*",
      destination:"/api/sports-data/:key*",
      missing:[{type:"query",key:"aw_local",value:"1"}],
    }],afterFiles:[],fallback:[]};
  },
  outputFileTracingIncludes: {
    "/*": ["./public/data/all_games.json", "./public/data/game_projections.json", "./public/data/tomorrow/all_games.json", "./public/data/tomorrow/game_projections.json"],
    "/api/nfl/**": ["./public/data/nfl/player_projections.json", "./public/data/nfl/next/player_projections.json"],
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "a.espncdn.com",
      },
    ],
  },
};

export default nextConfig;
