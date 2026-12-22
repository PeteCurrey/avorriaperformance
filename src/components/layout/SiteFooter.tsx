import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AvorriaWordmark } from "@/components/brand/AvorriaWordmark";

export function SiteFooter() {
  return (
    <footer className="border-t border-[#3A3E40] bg-[#161819] text-[#F4F4F0]">
      <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-5">
            <AvorriaWordmark size="md" showDescriptor />
            <p className="text-lg font-light tracking-wide text-[#F4F4F0] pt-1">
              Precision in every ride.
            </p>
            <p className="text-sm text-[#A7AAA5] max-w-sm leading-relaxed">
              Premium mobile bicycle servicing, suspension care and performance engineering
              delivered to your home or workplace across South Yorkshire and the East Midlands.
            </p>
            <div className="pt-2">
              <Link
                href="/book"
                className="group inline-flex items-center gap-2 mono-label text-[#89917A] hover:text-[#F4F4F0] transition-colors"
              >
                <span>Request Mobile Workshop</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-8 grid grid-cols-2 gap-8 sm:grid-cols-4">
            <div>
              <h3 className="mono-label text-[#89917A] mb-4">Servicing</h3>
              <ul className="space-y-2.5 text-sm text-[#A7AAA5]">
                <li><Link href="/services" className="hover:text-[#F4F4F0] transition-colors">All Services</Link></li>
                <li><Link href="/services/essential-check" className="hover:text-[#F4F4F0] transition-colors">Essential Check</Link></li>
                <li><Link href="/services/essential-service" className="hover:text-[#F4F4F0] transition-colors">Essential Service</Link></li>
                <li><Link href="/services/complete-service" className="hover:text-[#F4F4F0] transition-colors">Complete Service</Link></li>
                <li><Link href="/services/performance-overhaul" className="hover:text-[#F4F4F0] transition-colors">Performance Overhaul</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="mono-label text-[#89917A] mb-4">Engineering</h3>
              <ul className="space-y-2.5 text-sm text-[#A7AAA5]">
                <li><Link href="/performance" className="hover:text-[#F4F4F0] transition-colors">Performance Hub</Link></li>
                <li><Link href="/performance/suspension" className="hover:text-[#F4F4F0] transition-colors">Suspension</Link></li>
                <li><Link href="/performance/bike-setup" className="hover:text-[#F4F4F0] transition-colors">Bike Setup</Link></li>
                <li><Link href="/performance/custom-builds" className="hover:text-[#F4F4F0] transition-colors">Custom Builds</Link></li>
                <li><Link href="/performance/e-bike" className="hover:text-[#F4F4F0] transition-colors">E-Bike Care</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="mono-label text-[#89917A] mb-4">Commercial</h3>
              <ul className="space-y-2.5 text-sm text-[#A7AAA5]">
                <li><Link href="/business" className="hover:text-[#F4F4F0] transition-colors">Business &amp; Fleet</Link></li>
                <li><Link href="/workplace" className="hover:text-[#F4F4F0] transition-colors">Workplace Days</Link></li>
                <li><Link href="/fleet-maintenance" className="hover:text-[#F4F4F0] transition-colors">Fleet Maintenance</Link></li>
                <li><Link href="/memberships" className="hover:text-[#F4F4F0] transition-colors">Memberships</Link></li>
                <li><Link href="/service-plans" className="hover:text-[#F4F4F0] transition-colors">Service Plans</Link></li>
                <li><Link href="/passport" className="hover:text-[#F4F4F0] transition-colors">Digital Bike Passport</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="mono-label text-[#89917A] mb-4">Company</h3>
              <ul className="space-y-2.5 text-sm text-[#A7AAA5]">
                <li><Link href="/about" className="hover:text-[#F4F4F0] transition-colors">About Avorria</Link></li>
                <li><Link href="/mobile-workshop" className="hover:text-[#F4F4F0] transition-colors">Mobile Workshop</Link></li>
                <li><Link href="/events" className="hover:text-[#F4F4F0] transition-colors">Events &amp; Clinics</Link></li>
                <li><Link href="/areas" className="hover:text-[#F4F4F0] transition-colors">Coverage Areas</Link></li>
                <li><Link href="/faq" className="hover:text-[#F4F4F0] transition-colors">FAQ</Link></li>
                <li><Link href="/contact" className="hover:text-[#F4F4F0] transition-colors">Contact</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 pt-8 border-t border-[#3A3E40] flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between text-xs text-[#A7AAA5]">
          <p>© {new Date().getFullYear()} AVORRIA Performance Engineering. Standalone mobile bicycle workshop.</p>
          <div className="flex flex-wrap gap-6">
            <Link href="/terms" className="hover:text-[#F4F4F0] transition-colors">Booking &amp; Service Terms</Link>
            <Link href="/ai-bike-doctor" className="hover:text-[#F4F4F0] transition-colors">AI Bike Doctor</Link>
            <Link href="/book" className="text-[#89917A] hover:text-[#F4F4F0] transition-colors">Book Appointment</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
