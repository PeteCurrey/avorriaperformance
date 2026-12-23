import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ServiceDetail } from "@/components/services/ServiceDetail";
import { getPublishedServices, getServiceBySlug } from "@/data/services";

type Props = { params: Promise<{ slug: string }> };

const here = () => getPublishedServices().filter((s) => s.routePath.startsWith("/performance/"));

export function generateStaticParams() {
  return here().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const service = getServiceBySlug((await params).slug);
  if (!service) return {};
  return { title: service.name, description: service.description, alternates: { canonical: service.routePath } };
}

export default async function PerformanceDetailPage({ params }: Props) {
  const { slug } = await params;
  const service = here().find((s) => s.slug === slug);
  if (!service) notFound();
  return (
    <ServiceDetail
      service={service}
      parent={{ label: "Specialist work", href: "/performance" }}
      related={here().filter((s) => s.slug !== slug)}
    />
  );
}
