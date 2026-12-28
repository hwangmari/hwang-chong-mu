import type { MetadataRoute } from "next";
import { BLOG_POSTS } from "./blog/data";
import { SERVICES } from "@/lib/services";

const SITE_URL = "https://www.hwang-lab.kr";

// 로그인해야만 쓰는 서비스(경조사비 장부)와 개인 메모(레슨 일지)는 검색에 올리지 않는다.
const SERVICE_ROUTES = SERVICES.filter(
  (service) => service.access !== "login" && !service.noindex,
).map((service) => service.href);

const STATIC_ROUTES = [
  "",
  ...SERVICE_ROUTES,
  "/blog",
  // 레슨 일지는 개인용이지만, 요약본·팁만 모은 공개 노트는 검색에 올린다
  "/lesson/notes",
  "/office",
  "/portfolio",
  "/privacy",
  "/terms",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : path === "/blog" ? 0.9 : 0.8,
  }));

  const blogEntries: MetadataRoute.Sitemap = BLOG_POSTS.map((post) => ({
    url: `${SITE_URL}/blog/${post.id}`,
    // 크게 고쳐 쓴 글은 그 날짜로 — 재크롤 힌트는 사이트맵 쪽이 실제로 전달한다
    lastModified: new Date(post.updatedAt ?? post.date),
    changeFrequency: "monthly",
    priority: post.category === "사용 가이드" ? 0.85 : 0.7,
  }));

  return [...staticEntries, ...blogEntries];
}
