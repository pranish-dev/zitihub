import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      username?: string;
      role?: "USER" | "MAINTAINER" | "ADMIN";
      badge?:
        | "COMMUNITY_MAINTAINER"
        | "VERIFIED_MAINTAINER"
        | "OFFICIAL_PROJECT"
        | "UNOFFICIAL_BUILD";
    } & DefaultSession["user"];
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    uid?: string;
    username?: string;
    role?: "USER" | "MAINTAINER" | "ADMIN";
    badge?: string;
  }
}
