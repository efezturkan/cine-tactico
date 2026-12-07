import type { Metadata } from "next";
import HomeApp from "../HomeApp";
import { SITE_URL, BRAND_NAME } from "@/config/brand";
import { listStaticSlugs, parseRoute, routeToPath, getRouteMeta } from "@/lib/webRoutes";

// Yalnızca üretilen yollar geçerlidir; bilinmeyen yol 404 olur.
export const dynamicParams = false;

type Props = { params: Promise<{ slug?: string[] }> };
type Resolved = { slug?: string[] };

export function generateStaticParams() {
  // iOS paketi: yalnızca kök. Web: modlar, günlük, arşiv, istatistik ve numaralı günlük sayfalar.
  return (process.env.NEXT_PUBLIC_APP_TARGET === "web") ? listStaticSlugs() : [{ slug: [] }];
}

function pathOf(params: Resolved): string {
  return "/" + (params.slug ?? []).join("/");
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  if (!(process.env.NEXT_PUBLIC_APP_TARGET === "web")) return {};
  const params = await props.params;
  const route = parseRoute(pathOf(params));
  if (!route || route.name === "HOME") return {};
  const meta = getRouteMeta(route);
  const path = routeToPath(route);
  const url = `${SITE_URL}${path}`;
  return {
    title: meta.title,
    description: meta.description,
    alternates: route.name === "ROOM"
      ? { canonical: "/room" }
      : {
          canonical: path,
          languages: {
            en: `${path}?lang=en`,
            tr: `${path}?lang=tr`,
            "x-default": path,
          },
        },
    ...(route.name === "ROOM" ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      type: "website",
      siteName: BRAND_NAME,
      title: meta.title,
      description: meta.description,
      url,
      locale: "en_US",
      alternateLocale: ["tr_TR"],
      images: [{ url: "/og-image.png?v=102", width: 1200, height: 630, alt: `${BRAND_NAME}: Two clues. One film.` }],
    },
    twitter: { card: "summary_large_image", title: meta.title, description: meta.description, images: ["/og-image.png?v=102"] },
  };
}

export default async function Page(props: Props) {
  const params = await props.params;
  const route = (process.env.NEXT_PUBLIC_APP_TARGET === "web") ? parseRoute(pathOf(params)) : null;
  const meta = route ? getRouteMeta(route) : null;
  const crumbs =
    route && meta && route.name !== "HOME" && route.name !== "ROOM"
      ? {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: BRAND_NAME, item: SITE_URL + "/" },
            { "@type": "ListItem", position: 2, name: meta.crumb, item: SITE_URL + routeToPath(route) },
          ],
        }
      : null;
  return (
    <>
      {crumbs && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs) }} />}
      <HomeApp initialPath={pathOf(params)} />
    </>
  );
}
