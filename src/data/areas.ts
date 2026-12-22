import { ServiceArea } from "@/types/domain";

export const SERVICE_AREAS: ServiceArea[] = [
  {
    slug: "sheffield",
    name: "Sheffield",
    region: "South Yorkshire",
    postcodePrefixes: ["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8", "S9", "S10", "S11", "S12", "S13", "S14", "S17", "S20", "S21", "S35", "S36"],
    zone: "zone-a",
    travelFeePence: 0,
    minimumBookingPence: 3900,
    leadTimeDescription: "Core Zone A — No call-out fee. Typical dispatch within 2–4 working days.",
    summary:
      "Primary mobile workshop hub serving Sheffield's road climbs, Peak District gravel corridors, and urban commuter routes.",
    localContext:
      "From steep gritstone ascents out of Fulwood and Dore to daily commuter corridors along Ecclesall Road and Kelham Island, Sheffield bikes see heavy brake wear and wet-weather drivetrain load.",
    popularCorridors: ["Ecclesall & Dore", "Kelham Island & City Centre", "Hillsborough & Stannington", "Stocksbridge & Bradfield"],
    workshopNotes:
      "Our mobile workshop operates across residential driveways, workplace car parks and approved club meeting points throughout S1–S36.",
    published: true,
  },
  {
    slug: "rotherham",
    name: "Rotherham",
    region: "South Yorkshire",
    postcodePrefixes: ["S60", "S61", "S62", "S63", "S64", "S65", "S66"],
    zone: "zone-a",
    travelFeePence: 0,
    minimumBookingPence: 3900,
    leadTimeDescription: "Core Zone A — No call-out fee. Typical dispatch within 2–4 working days.",
    summary:
      "Full mobile workshop coverage across Rotherham, Wickersley, Bramley and the Dearne Valley.",
    localContext:
      "Serving road cyclists, leisure riders along the Trans Pennine Trail, and workplace commuters across Rotherham's business parks.",
    popularCorridors: ["Wickersley & Bramley", "Moorgate & Whiston", "Wath-upon-Dearne", "Catcliffe & Waverley"],
    workshopNotes:
      "Ideal for home servicing and workplace maintenance days across Waverley Advanced Manufacturing Park and Rotherham town centres.",
    published: true,
  },
  {
    slug: "doncaster",
    name: "Doncaster",
    region: "South Yorkshire",
    postcodePrefixes: ["DN1", "DN2", "DN3", "DN4", "DN5", "DN6", "DN7", "DN8", "DN9", "DN10", "DN11", "DN12"],
    zone: "zone-b",
    travelFeePence: 1000,
    minimumBookingPence: 6900,
    leadTimeDescription: "Regional Zone B — £10 travel contribution (waived on bookings over £150 or multi-bike visits).",
    summary:
      "Scheduled mobile workshop visits across Doncaster, Bessacarr, Tickhill and Bawtry.",
    localContext:
      "Flat, fast Vale of York road loops and canal towpath commuting demand clean, low-friction drivetrains and true wheels.",
    popularCorridors: ["Bessacarr & Cantley", "Tickhill & Bawtry", "Sprotbrough", "Lakeside & iPort"],
    workshopNotes:
      "Grouped route days keep travel charges minimal; multi-bike household or club bookings waive the £10 Zone B travel fee.",
    published: true,
  },
  {
    slug: "barnsley",
    name: "Barnsley",
    region: "South Yorkshire",
    postcodePrefixes: ["S70", "S71", "S72", "S73", "S74", "S75"],
    zone: "zone-b",
    travelFeePence: 1000,
    minimumBookingPence: 6900,
    leadTimeDescription: "Regional Zone B — £10 travel contribution (waived on bookings over £150 or multi-bike visits).",
    summary:
      "Doorstep bicycle servicing and suspension setup for Barnsley, Penistone and the Pennine foothills.",
    localContext:
      "Riders heading out toward Penistone, Langsett and Holme Moss rely on dependable hydraulic braking and winter-ready bearings.",
    popularCorridors: ["Penistone & Silkstone", "Dodworth & Cawthorne", "Wombwell & Hoyland", "Barnsley Central"],
    workshopNotes:
      "Morning and afternoon appointment windows available across S70–S75 with full mobile workshop tooling.",
    published: true,
  },
  {
    slug: "chesterfield",
    name: "Chesterfield",
    region: "East Midlands",
    postcodePrefixes: ["S40", "S41", "S42", "S43", "S44", "S45"],
    zone: "zone-a",
    travelFeePence: 0,
    minimumBookingPence: 3900,
    leadTimeDescription: "Core Zone A — No call-out fee. Typical dispatch within 2–4 working days.",
    summary:
      "Direct South-to-Peak coverage across Chesterfield, Brampton, Dronfield and Bolsover.",
    localContext:
      "A gateway for Peak District road and gravel riding, where high-gradient climbs and gritstone descents test gearing and disc brakes.",
    popularCorridors: ["Brampton & Walton", "Dronfield & Unstone", "Hasland & Wingerworth", "Staveley & Bolsover"],
    workshopNotes:
      "Frequently paired with Sheffield South routes for rapid response across S40–S45.",
    published: true,
  },
  {
    slug: "worksop",
    name: "Worksop",
    region: "East Midlands",
    postcodePrefixes: ["S80", "S81"],
    zone: "zone-b",
    travelFeePence: 1000,
    minimumBookingPence: 6900,
    leadTimeDescription: "Regional Zone B — £10 travel contribution (waived on bookings over £150 or multi-bike visits).",
    summary:
      "Mobile servicing and trail bike care for Worksop, Clumber Park and North Nottinghamshire.",
    localContext:
      "Supporting Sherwood and Clumber Park gravel, MTB and family riders with convenient driveway servicing.",
    popularCorridors: ["Worksop Central", "Manton & Gateford", "Shireoaks", "Blyth & Carlton-in-Lindrick"],
    workshopNotes:
      "Ideal for multi-bike family tune-ups and gravel/MTB tubeless or suspension preparation.",
    published: true,
  },
  {
    slug: "nottingham",
    name: "Nottingham",
    region: "East Midlands",
    postcodePrefixes: ["NG1", "NG2", "NG3", "NG4", "NG5", "NG6", "NG7", "NG8", "NG9", "NG10", "NG11", "NG12", "NG13", "NG14", "NG15", "NG16"],
    zone: "zone-c",
    travelFeePence: 1500,
    minimumBookingPence: 7900,
    leadTimeDescription: "Extended East Midlands Zone C — £15 travel fee; minimum booking £79 (Essential Service or equivalent).",
    summary:
      "Dedicated East Midlands route days for Nottingham city, West Bridgford, Beeston and Rushcliffe.",
    localContext:
      "Serving Nottingham's thriving commuter network, Trent Valley road clubs, and corporate workplaces.",
    popularCorridors: ["West Bridgford & Ruddington", "Beeston & Wollaton", "Mapperley & Arnold", "Nottingham Science Park"],
    workshopNotes:
      "Operated on scheduled East Midlands route days and commercial workplace visits. Multi-bike or fleet days qualify for reduced travel fees.",
    published: true,
  },
  {
    slug: "derby",
    name: "Derby",
    region: "East Midlands",
    postcodePrefixes: ["DE1", "DE3", "DE21", "DE22", "DE23", "DE24", "DE56", "DE65", "DE72", "DE73"],
    zone: "zone-c",
    travelFeePence: 1500,
    minimumBookingPence: 7900,
    leadTimeDescription: "Extended East Midlands Zone C — £15 travel fee; minimum booking £79 (Essential Service or equivalent).",
    summary:
      "Scheduled mobile workshop servicing across Derby, Duffield, Allestree and Littleover.",
    localContext:
      "Supporting Derby's engineering employers, velodrome/road riders and Peak fringe cyclists with doorstep precision care.",
    popularCorridors: ["Allestree & Duffield", "Littleover & Mickleover", "Pride Park & City", "Chellaston"],
    workshopNotes:
      "Scheduled alongside our East Midlands corridor. Workplace service days for Derby employers available by enquiry.",
    published: true,
  },
];

export function getAreaBySlug(slug: string): ServiceArea | undefined {
  return SERVICE_AREAS.find((a) => a.slug === slug && a.published);
}

export function getPublishedAreas(): ServiceArea[] {
  return SERVICE_AREAS.filter((a) => a.published);
}
