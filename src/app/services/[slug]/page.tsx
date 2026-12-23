import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { ServiceDetail } from "@/components/services/ServiceDetail";
import { getPublishedServices, getServiceBySlug } from "@/data/services";

type Props = { params: Promise<{ slug: string }> };

const here = () => getPublishedServices().filter((s) => s.routePath.startsWith("/services/"));

export function generateStaticParams() {
  return here().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const service = getServiceBySlug((await params).slug);
  if (!service) return {};
  return { title: service.name, description: service.description, alternates: { canonical: service.routePath } };
}

export default async function ServiceDetailPage({ params }: Props) {
  const { slug } = await params;
  const service = here().find((s) => s.slug === slug);
  if (!service) notFound();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: service.name,
          description: service.description,
          provider: { "@type": "LocalBusiness", name: "Avorria Performance" },
          ...(service.pricePence > 0 && {
            offers: { "@type": "Offer", price: (service.pricePence / 100).toFixed(2), priceCurrency: "GBP" },
          }),
        }}
      />
      <ServiceDetail
        service={service}
        parent={{ label: "Services", href: "/services" }}
        related={here().filter((s) => s.slug !== slug).slice(0, 3)}
      />
    </>
  );
}
