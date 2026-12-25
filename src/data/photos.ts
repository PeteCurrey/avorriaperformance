interface PhotoRecord {
  src: string;
  alt: string;
  /** What to keep in view when a narrow screen crops the sides off, as a CSS object-position. */
  focus?: string;
}

/** Every photo on the site with its description, so alt text is written once. */
export const PHOTOS = {
  vanOffice: { src: "/images/van-office.jpg", alt: "A mechanic servicing a bike beside the van outside an office, while staff wait with their bikes", focus: "36% 50%" },
  vanEvent: { src: "/images/van-event.jpg", alt: "Two mechanics working on mountain bikes beside the van in an event field", focus: "34% 50%" },
  vanFleet: { src: "/images/van-fleet.jpg", alt: "A mechanic and a site manager checking a cargo bike beside the van, with a row of matching bikes behind", focus: "38% 50%" },
  vanRideDay: { src: "/images/van-ride-day.jpg", alt: "A mechanic checking a rack of road bikes beside the van while a group of riders have coffee", focus: "40% 50%" },
  ebikeCheck: { src: "/images/ebike-check.jpg", alt: "A mechanic checking an electric bike in the floor stand inside the van", focus: "30% 50%" },
  wheelMechanic: { src: "/images/wheel-mechanic.jpg", alt: "A mechanic truing a mountain bike wheel at the van's worktop", focus: "55% 50%" },
  vanRoad: { src: "/images/avorria-van-mountains.jpg", alt: "The Avorria van on a gravel track with hills behind" },
  vanSunrise: { src: "/images/avorria-workshop-sunrise.jpg", alt: "The Avorria van at sunrise with its side door open, showing a bike in the stand inside" },
  vanDriveway: { src: "/images/van-driveway.jpg", alt: "A mechanic working on a bike beside the van on a driveway" },
  vanMoorland: { src: "/images/van-moorland.jpg", alt: "The van parked beside a moorland road with its side door open" },
  vanTrail: { src: "/images/van-trail-centre.jpg", alt: "The van in a forest car park with mountain bikes lined up along the fence" },
  vanPaddock: { src: "/images/van-race-paddock.jpg", alt: "The van in an event field with its side door open, and riders warming up behind" },
  vanInterior: { src: "/images/van-interior.jpg", alt: "Inside the van: a bike in the stand, steel worktop, tool wall and drawers" },
  vanShop: { src: "/images/van-shop.jpg", alt: "Lit shelves just inside the van's rear doors with bags, ride fuel, spares and lights, and the workbench and a bike beyond", focus: "20% 50%" },
  vanRear: { src: "/images/workshop-interior.jpg", alt: "Looking into the van from the rear doors, with a bike in the stand" },
  riders: { src: "/images/events-community.jpg", alt: "Riders with their bikes at the open door of the van" },
  roadRider: { src: "/images/hero-cycling-performance.jpg", alt: "A road cyclist climbing a wet moorland road" },
  trailRider: { src: "/images/rider-trail-action.jpg", alt: "A mountain biker riding a rocky trail in mist" },
  tools: { src: "/images/workshop-tools.jpg", alt: "Torque wrenches and hex keys on the van's steel worktop" },
  frame: { src: "/images/hero-workshop.jpg", alt: "A bare carbon frame in the stand at the start of a build" },
  roadBike: { src: "/images/service-complete.jpg", alt: "A road bike in the stand inside the van" },
  gears: { src: "/images/service-essential.jpg", alt: "A mechanic adjusting the rear gears of a road bike" },
  chain: { src: "/images/service-drivetrain.jpg", alt: "A mechanic checking chain wear with a gauge" },
  torque: { src: "/images/service-safety-check.jpg", alt: "A mechanic using a torque wrench on a front axle" },
  brakes: { src: "/images/service-brakes.jpg", alt: "A mechanic bleeding a hydraulic brake lever" },
  wheel: { src: "/images/service-wheelbuilding.jpg", alt: "A wheel in the truing stand on the van's worktop" },
  stem: { src: "/images/service-performance.jpg", alt: "A mechanic tightening the stem on a drop-bar bike" },
  fork: { src: "/images/service-suspension.jpg", alt: "A mechanic fitting a seal to a suspension fork" },
  ebike: { src: "/images/service-ebike.jpg", alt: "An electric mountain bike in the stand inside the van" },
} satisfies Record<string, PhotoRecord>;

export const photo = (id: PhotoId): PhotoRecord => PHOTOS[id];

export type PhotoId = keyof typeof PHOTOS;
