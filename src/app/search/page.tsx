import { redirect } from "next/navigation";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  redirect(sp.q ? `/marketplace?q=${encodeURIComponent(sp.q)}` : "/marketplace");
}
