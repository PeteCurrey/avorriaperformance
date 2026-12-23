import type { ServiceExtra } from "@/types/domain";

/** One pair-or-single choice: picking one clears the other, and only one is ever charged. */
const either = (group: string, items: ServiceExtra[]) => items.map((i) => ({ ...i, group }));

const job = (id: string, name: string, pounds: number, minutes: number, section: string, description = ""): ServiceExtra => ({
  id,
  name,
  pricePence: pounds * 100,
  minutes,
  section,
  description,
});

const B = "Brakes";
const G = "Gears and drivetrain";
const W = "Tyres and wheels";
const C = "Bars, saddle and bearings";
const S = "Suspension";
const K = "Kids' bikes, checks and accessories";

/** Single jobs, booked through Repairs & Fitting. Labour only. */
export const SINGLE_JOBS: ServiceExtra[] = [
  ...either("brake-adjust", [
    job("brake-adjust-one", "Brake adjusted, one", 17, 15, B),
    job("brake-adjust-pair", "Brakes adjusted, both", 29, 30, B),
  ]),
  ...either("brake-pads", [
    job("brake-pads-one", "Brake pads fitted, one brake", 21, 20, B),
    job("brake-pads-pair", "Brake pads fitted, both brakes", 37, 40, B),
  ]),
  ...either("rotors", [
    job("rotor-one", "Disc rotor fitted, one", 23, 20, B),
    job("rotor-pair", "Disc rotors fitted, both", 40, 45, B),
  ]),
  job("caliper-align", "Brake caliper aligned", 17, 20, B),

  ...either("gears", [
    job("gear-index", "Gears indexed, one derailleur", 21, 20, G),
    job("gear-full", "Full gear adjustment", 32, 35, G),
    job("gear-electronic", "Electronic gears set up", 40, 45, G),
  ]),
  job("gear-cable", "Gear cable fitted, outside the frame", 29, 35, G),
  job("hanger-align", "Gear hanger straightened", 29, 30, G),
  job("chain-fit", "Chain fitted", 21, 25, G),
  job("cassette-fit", "Cassette fitted", 25, 30, G),
  job("rear-mech-fit", "Rear derailleur fitted", 40, 45, G),
  job("front-mech-fit", "Front derailleur fitted", 40, 45, G),
  job("shifter-fit", "Gear shifter fitted", 40, 45, G),

  job("puncture", "Puncture repaired", 17, 25, W),
  ...either("tyres", [
    job("tyre-one", "Tyre fitted, one", 21, 30, W),
    job("tyre-pair", "Tyres fitted, both", 37, 50, W),
  ]),
  job("sealant", "Tubeless sealant topped up, both wheels", 17, 20, W),
  ...either("inserts", [
    job("insert-one", "Tyre insert fitted, one", 29, 40, W),
    job("insert-pair", "Tyre inserts fitted, both", 52, 70, W),
  ]),

  job("headset-adjust", "Headset adjusted", 17, 20, C),
  job("bars-fit", "Handlebar fitted", 23, 30, C),
  job("stem-fit", "Stem fitted", 21, 25, C),
  job("grips-fit", "Grips fitted", 12, 15, C),
  job("bar-tape-fit", "Bar tape fitted", 29, 45, C),
  job("seatpost-fit", "Seatpost fitted", 23, 25, C),
  job("pedals-fit", "Pedals fitted", 12, 15, C),

  job("suspension-check", "Suspension inspected and set up", 29, 30, S),

  job("kids-service", "Kids' bike service", 45, 60, K, "Wheels up to 24 inches."),
  job("kids-build", "Kids' bike built from the box", 40, 60, K),
  ...either("buyer-check", [
    job("buyer-check", "Used bike checked before you buy", 56, 60, K, "We explain the wear and likely repair costs."),
    job("buyer-check-report", "Used bike check with a written report", 79, 60, K),
  ]),
  job("mudguards-fit", "Mudguards fitted", 23, 30, K),
  job("rack-fit", "Rack fitted", 35, 45, K),
];

/** Part fitting people most often want alongside a service. */
export const FIT_WITH_SERVICE: ServiceExtra[] = ["chain-fit", "cassette-fit", "brake-pads-pair"].map((id) => ({
  ...SINGLE_JOBS.find((j) => j.id === id)!,
  section: undefined,
  description: "Labour. We quote for the part first.",
}));
