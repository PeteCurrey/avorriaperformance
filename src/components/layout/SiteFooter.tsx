import Link from "next/link";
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
            <p className="mono-label text-[#89917A]">
              South Yorkshire &amp; East Midlands
            </p>
          </div>

          <div className="lg:col-span-8 grid grid-cols-2 gap-8 sm:grid-cols-4">
            <div>
              <h3 className="mono-label text-[#89917A] mb-4">Servicing</h3>
              <ul className="space-y-2.5 text-sm text-[#A7AAA5]">
                <li><Link href="/services" className="hover:text-[#F4F4F0]">All Services</Link></li>
                <li><Link href="/services/essential-check" className="hover:text-[#F4F4F0]">Essential Check</Link></li>
                <li><Link href="/services/essential-service" className="hover:text-[#F4F4F0]">Essential Service</Link></li>
                <li><Link href="/services/complete-service" className="hover:text-[#F4F4F0]">Complete Service</Link></li>
                <li><Link href="/services/performance-overhaul" className="hover:text-[#F4F4F0]">Performance Overhaul</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="mono-label text-[#89917A] mb-4">Engineering</h3>
              <ul className="space-y-2.5 text-sm text-[#A7AAA5]">
                <li><Link href="/performance" className="hover:text-[#F4F4F0]">Performance Hub</Link></li>
                <li><Link href="/performance/suspension" className="hover:text-[#F4F4F0]">Suspension</Link></li>
                <li><Link href="/performance/bike-setup" className="hover:text-[#F4F4F0]">Bike Setup</Link></li>
                <li><Link href="/performance/custom-builds" className="hover:text-[#F4F4F0]">Custom Builds</Link></li>
                <li><Link href="/performance/e-bike" className="hover:text-[#F4F4F0]">E-Bike Care</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="mono-label text-[#89917A] mb-4">Commercial</h3>
              <ul className="space-y-2.5 text-sm text-[#A7AAA5]">
                <li><Link href="/business" className="hover:text-[#F4F4F0]">Business &amp; Fleet</Link></li>
                <li><Link href="/workplace" className="hover:text-[#F4F4F0]">Workplace Days</Link></li>
                <li><Link href="/fleet-maintenance" className="hover:text-[#F4F4F0]">Fleet Maintenance</Link></li>
                <li><Link href="/memberships" className="hover:text-[#F4F4F0]">Memberships</Link></li>
                <li><Link href="/passport" className="hover:text-[#F4F4F0]">Digital Bike Passport</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="mono-label text-[#89917A] mb-4">Company</h3>
              <ul className="space-y-2.5 text-sm text-[#A7AAA5]">
                <li><Link href="/about" className="hover:text-[#F4F4F0]">About Avorria</Link></li>
                <li><Link href="/mobile-workshop" className="hover:text-[#F4F4F0]">Mobile Workshop</Link></li>
                <li><Link href="/areas" className="hover:text-[#F4F4F0]">Coverage Areas</Link></li>
                <li><Link href="/faq" className="hover:text-[#F4F4F0]">FAQ</Link></li>
                <li><Link href="/contact" className="hover:text-[#F4F4F0]">Contact</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 pt-8 border-t border-[#3A3E40] flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between text-xs text-[#A7AAA5]">
          <p>© {new Date().getFullYear()} AVORRIA Performance Engineering. Standalone mobile bicycle workshop.</p>
          <div className="flex flex-wrap gap-6">
            <Link href="/terms" className="hover:text-[#F4F4F0]">Booking &amp; Service Terms</Link>
            <Link href="/book" className="text-[#89917A] hover:text-[#F4F4F0]">Book Appointment</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
