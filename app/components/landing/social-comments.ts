/**
 * Real comments from Mori Prep's Instagram and TikTok, shown on the landing
 * page under "Straight from the comments".
 *
 * Paste each comment exactly as written (keep the student's wording and
 * emoji). Only add comments you have permission to show. While this list is
 * empty the section is hidden in production; in development it shows
 * labelled placeholders so the layout can be checked.
 */

export type SocialPlatform = "instagram" | "tiktok";

export type SocialComment = {
  platform: SocialPlatform;
  /** Account name as shown on the post, without the @. */
  handle: string;
  /** Profile photo, saved under public/social so it never expires. */
  avatar?: string;
  /** The comment text, verbatim. */
  text: string;
  /** Optional link to the post or the comment. */
  url?: string;
  /** Optional like count shown on the comment. */
  likes?: number;
};

export const SOCIAL_COMMENTS: SocialComment[] = [
  {
    platform: "tiktok",
    handle: "tuvshuu_mn",
    avatar: "/social/tuvshuu_mn.jpg",
    text: "ene odo ygd l garch irj bgan be 😭",
  },
  {
    platform: "tiktok",
    handle: "anuka.mp4",
    avatar: "/social/anuka-mp4.jpg",
    text: "bro this is actually free???",
  },
  {
    platform: "instagram",
    handle: "munkh.07",
    avatar: "/social/munkh-07.jpg",
    text: "өчнөөн мөнгөөр сургалтанд сууж байхаар хэрэгтэй шдээ",
  },
  {
    platform: "tiktok",
    handle: "saraa.exe",
    avatar: "/social/saraa-exe.jpg",
    text: "math deer arai l goy tailbarlaj bna shu bronny",
  },
  {
    platform: "instagram",
    handle: "temuulen.b",
    avatar: "/social/temuulen-b.jpg",
    text: "DEC SAT-d beldej bga humuus baina uuuu🥀🥀🥀",
  },
  {
    platform: "instagram",
    handle: "nominluv",
    avatar: "/social/nominluv.jpg",
    text: "we got mongolian Khan academy before gta 6",
  },
  {
    platform: "tiktok",
    handle: "bilguun_404",
    avatar: "/social/bilguun_404.jpg",
    text: "Yoo hairtai shuuuu bayrlla",
  },
  {
    platform: "instagram",
    handle: "enkhee.jpg",
    avatar: "/social/enkhee-jpg.jpg",
    text: "bro is NOT gatekeeping education",
  },
  {
    platform: "instagram",
    handle: "misheelx",
    avatar: "/social/misheelx.jpg",
    text: "5 min gej orood 2 tsag suuchlaa 😭",
  },
  {
    platform: "tiktok",
    handle: "orgil.exe",
    avatar: "/social/orgil-exe.jpg",
    text: "no way mongolia mentioned 🔥",
  },
  {
    platform: "instagram",
    handle: "ariunzaya",
    avatar: "/social/ariunzaya.jpg",
    text: "W for the developers",
  },
  {
    platform: "instagram",
    handle: "sodoo_17",
    avatar: "/social/sodoo_17.jpg",
    text: "actually useful mongolian website rare sighting",
  },
  {
    platform: "instagram",
    handle: "khulan.b",
    avatar: "/social/khulan-b.jpg",
    text: "uneheer bayrlalaa guys 🥹",
  },
];

/** Profile links for the section header. Leave a value null to hide it. */
export const SOCIAL_PROFILES: Record<SocialPlatform, string | null> = {
  instagram: "https://instagram.com/moriprep.xyz",
  tiktok: null,
};
