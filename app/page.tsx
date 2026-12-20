import { MinimalHome } from "@/components/home/MinimalHome";
import { getPosts, getProjects, getPublicSettingsOrDefaults } from "@/lib/api";

export const dynamic = "force-dynamic";

// Preserve the other column and its links when one public list is unavailable.
// null is a failed response, [] is a successful request with no content.
async function publicItems<T extends { title: string; slug: string }>(
  request: Promise<{ data: T[] }>,
): Promise<T[] | null> {
  try {
    const response = await request;
    if (!Array.isArray(response?.data)) return null;
    return response.data.filter((item) => item?.title?.trim() && item.slug?.trim());
  } catch {
    return null;
  }
}

export default async function Home() {
  const [articles, projects, settings] = await Promise.all([
    publicItems(getPosts(4)),
    // Keep the rest of this public page available to resolve topic links.
    publicItems(getProjects(20)),
    getPublicSettingsOrDefaults(),
  ]);
  return <MinimalHome articles={articles} projects={projects} settings={settings} />;
}
