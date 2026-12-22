import crypto from "crypto";
import { AiAssistantType, AiDiagnosticResult } from "@/types/domain";
import { AuthorisedAiContext } from "@/lib/ai/context-retriever";

export interface ProviderPromptInput {
  assistantType: AiAssistantType;
  prompt: string;
  context: AuthorisedAiContext;
  riderWeightKg?: number;
  terrain?: string;
  ridingStyle?: string;
  photoNames?: string[];
}

export interface AiProvider {
  name: string;
  generate(input: ProviderPromptInput): Promise<AiDiagnosticResult>;
}

export class DeterministicGroundedProvider implements AiProvider {
  name = "deterministic_grounded";

  async generate(input: ProviderPromptInput): Promise<AiDiagnosticResult> {
    const text = input.prompt.toLowerCase();
    const bike = input.context.passport;
    const profile = input.context.cyclingProfile;

    const confirmedFacts: string[] = [];
    const customerSuppliedContext: string[] = [];

    if (bike) {
      confirmedFacts.push(
        `Registered Bike (${bike.passportId}): ${bike.year} ${bike.make} ${bike.model} (${bike.bicycleType}, ${bike.frameSize})`,
      );
      confirmedFacts.push(`Drivetrain: ${bike.drivetrainSpec}`);
      confirmedFacts.push(`Brakes: ${bike.brakeSpec}`);
      if (bike.suspensionSpec) confirmedFacts.push(`Suspension: ${bike.suspensionSpec}`);
      if (bike.isEbike && bike.motorSpec) {
        confirmedFacts.push(`E-Bike System: ${bike.motorSpec} (${bike.batterySpec ?? "Battery spec unrecorded"})`);
      }
      if (bike.componentInventory.length > 0) {
        confirmedFacts.push(
          `Catalogued Components (${bike.componentInventory.length}): ${bike.componentInventory
            .slice(0, 4)
            .map((c) => `${c.category}: ${c.name} [${c.wearStatus}]`)
            .join("; ")}`,
        );
      }
      if (bike.records.length > 0) {
        const latest = bike.records[0];
        confirmedFacts.push(
          `Last Verified Service: ${latest.serviceName} on ${latest.date} by ${latest.technicianName}`,
        );
      } else {
        confirmedFacts.push("No prior Avorria workshop service record on file yet.");
      }
    } else {
      confirmedFacts.push("General cycling session — no specific Bike Passport selected.");
    }

    if (profile) {
      customerSuppliedContext.push(
        `Cycling Profile: ${profile.primaryDiscipline ?? "Not specified"} · Terrain: ${profile.typicalTerrain ?? "Not specified"} · Weight: ${profile.riderWeightKg ? `${profile.riderWeightKg} kg` : "Not supplied"}`,
      );
    }
    if (input.riderWeightKg) {
      customerSuppliedContext.push(`Session Rider Weight: ${input.riderWeightKg} kg`);
    }
    if (input.terrain) {
      customerSuppliedContext.push(`Session Terrain: ${input.terrain}`);
    }

    // Rule-based safety-critical trigger (only triggered by defensible mechanical rules)
    const hasSafetyRisk =
      /\b(crack|cracked|snap|snapped|brake fail|no brake|losing pressure|hydraulic leak|swollen battery|carbon damage|stem slip)\b/.test(
        text,
      );

    if (input.assistantType === "suspension-advisor") {
      const weight = input.riderWeightKg ?? profile?.riderWeightKg;
      const terrain = input.terrain ?? profile?.typicalTerrain ?? "mixed trail";
      const style = input.ridingStyle ?? profile?.preferredRidingStyle ?? "all-mountain";

      if (!weight) {
        return {
          id: `ai-${crypto.randomBytes(4).toString("hex")}`,
          assistantType: input.assistantType,
          passportId: bike?.passportId,
          mode: "deterministic_grounded",
          summary:
            "Missing rider weight: please provide your rider weight in kg (with riding kit) so we can give an estimated sag range. Manufacturer pressure charts are never invented.",
          confirmedFactsFromRecord: confirmedFacts,
          customerSuppliedContext,
          aiEstimatesAndCauses: ["Rider weight required to estimate baseline sag targets."],
          possibleCauses: ["Rider weight not supplied"],
          recommendedNextSteps: [
            "Enter rider weight in kg and terrain/style, or book an Avorria Suspension Setup (£49)",
          ],
          recommendedServiceSlug: "suspension",
          escalateToTechnician: true,
          confidence: "estimate_only",
          createdAt: new Date().toISOString(),
        };
      }

      const forkSagPct = style === "enduro" || style === "aggressive" ? "20–25%" : "18–20%";
      const shockSagPct = style === "enduro" || style === "aggressive" ? "28–30%" : "25–28%";

      return {
        id: `ai-${crypto.randomBytes(4).toString("hex")}`,
        assistantType: input.assistantType,
        passportId: bike?.passportId,
        mode: "deterministic_grounded",
        summary: `Estimated baseline suspension guidance for ${weight} kg on ${terrain} (${style}). Always verify exact max PSI limits on the fork/shock manufacturer chart.`,
        confirmedFactsFromRecord: confirmedFacts,
        customerSuppliedContext,
        aiEstimatesAndCauses: [
          `Estimated target sag: ${forkSagPct} fork / ${shockSagPct} rear shock (general estimate, not manufacturer-specific PSI).`,
        ],
        possibleCauses: [
          "Air pressure drift or temperature-related spring rate change",
          "Rebound damping too fast or too slow for current terrain",
        ],
        recommendedNextSteps: [
          `Measure static sag in full kit (${forkSagPct} F / ${shockSagPct} R)`,
          "Book an Avorria Suspension Setup (£49) or Lower-Leg Service (£89) to record verified settings to your Passport",
        ],
        recommendedServiceSlug: "suspension",
        safetyWarning:
          "Guidance only — do not exceed manufacturer maximum air pressure stamped on the fork or shock.",
        escalateToTechnician: true,
        confidence: "estimate_only",
        createdAt: new Date().toISOString(),
      };
    }

    if (input.assistantType === "bike-builder") {
      return {
        id: `ai-${crypto.randomBytes(4).toString("hex")}`,
        assistantType: input.assistantType,
        passportId: bike?.passportId,
        mode: "deterministic_grounded",
        summary:
          "Upgrade & compatibility assessment based on your Bike Passport. Because frame bottom-bracket standards, freehub spline types and internal routing tolerances are not all verified here, compatibility must be confirmed prior to purchase.",
        confirmedFactsFromRecord: confirmedFacts,
        customerSuppliedContext,
        aiEstimatesAndCauses: [
          "Potential drivetrain/wheelset upgrade trade-offs depend on verified hub and BB standards.",
        ],
        possibleCauses: [
          "Freehub body mismatch (HG / MicroSpline / XDR) or chainline offset",
          "Internal cockpit hydraulic hose routing constraints",
        ],
        compatibilityNote: "Compatibility unverified — technician confirmation required",
        recommendedNextSteps: [
          "Share the exact part numbers you are considering",
          "Request an Avorria Custom Build (£249) or workshop compatibility check before ordering",
        ],
        recommendedServiceSlug: "custom-builds",
        escalateToTechnician: true,
        confidence: "medium",
        createdAt: new Date().toISOString(),
      };
    }

    if (input.assistantType === "service-advisor" || input.assistantType === "maintenance-assistant") {
      const nextDue = bike
        ? `Next recommended service date on Passport: ${bike.nextRecommendedServiceDate} (Status: ${bike.maintenanceStatus}).`
        : "No Bike Passport selected — select a registered bike to inspect its exact intervals.";
      return {
        id: `ai-${crypto.randomBytes(4).toString("hex")}`,
        assistantType: input.assistantType,
        passportId: bike?.passportId,
        mode: "deterministic_grounded",
        summary: `${nextDue} Note: AI maintenance guidance does not replace a physical mechanical inspection.`,
        confirmedFactsFromRecord: confirmedFacts,
        customerSuppliedContext,
        aiEstimatesAndCauses: bike?.recommendedActions ?? [
          "Routine chain wear check (0.5% / 0.75% tolerance) and brake pad thickness check",
        ],
        possibleCauses: bike?.recommendedActions ?? [
          "Time-based or mileage-based wear progression",
        ],
        recommendedNextSteps: [
          ...(bike?.recommendedActions ?? ["Book an Essential Service (£79) or Complete Service (£129)"]),
          "Confirm any parts replacement with your Avorria technician prior to fitting",
        ],
        recommendedServiceSlug:
          bike?.bicycleType === "mountain"
            ? "suspension"
            : bike?.bicycleType === "e-bike"
              ? "e-bike"
              : "complete-service",
        escalateToTechnician: false,
        confidence: bike ? "high" : "estimate_only",
        createdAt: new Date().toISOString(),
      };
    }

    if (input.assistantType === "service-reporting") {
      return {
        id: `ai-${crypto.randomBytes(4).toString("hex")}`,
        assistantType: input.assistantType,
        passportId: bike?.passportId,
        mode: "deterministic_grounded",
        summary: `Structured Workshop Draft: ${input.prompt.trim()}`,
        confirmedFactsFromRecord: confirmedFacts,
        customerSuppliedContext,
        aiEstimatesAndCauses: [],
        possibleCauses: [],
        recommendedNextSteps: [
          "Technician review & customer sign-off required before writing to permanent Passport",
        ],
        escalateToTechnician: false,
        confidence: "medium",
        createdAt: new Date().toISOString(),
      };
    }

    // Default: bike-doctor / workshop-assistant
    const possibleCauses: string[] = [];
    let recommendedServiceSlug = "essential-service";

    if (/brake|squeal|rub|spongy|lever|bleed/.test(text)) {
      possibleCauses.push("Possible air ingress in hydraulic line or worn/contaminated disc pads");
      possibleCauses.push("Possible calliper misalignment or disc rotor runout");
      recommendedServiceSlug = "brake-bleeding";
    }
    if (/gear|shift|click|chain|skip|derailleur|index/.test(text)) {
      possibleCauses.push("Possible bent derailleur hanger or cable/B-tension drift");
      possibleCauses.push("Possible chain elongation (>0.5%)");
      recommendedServiceSlug = "drivetrain";
    }
    if (/creak|bottom bracket|headset|bearing|play|wobble/.test(text)) {
      possibleCauses.push("Possible dry or contaminated bottom bracket / headset bearings");
      recommendedServiceSlug = "complete-service";
    }
    if (possibleCauses.length === 0) {
      possibleCauses.push("General mechanical tolerance or wear-item inspection required on stand");
    }

    return {
      id: `ai-${crypto.randomBytes(4).toString("hex")}`,
      assistantType: input.assistantType,
      passportId: bike?.passportId,
      mode: "deterministic_grounded",
      summary:
        "Preliminary AI guidance based on your message" +
        (bike ? ` and verified Passport ${bike.passportId}` : "") +
        ". This is guidance only, not a verified mechanical inspection.",
      confirmedFactsFromRecord: confirmedFacts,
      customerSuppliedContext,
      aiEstimatesAndCauses: possibleCauses,
      possibleCauses,
      recommendedNextSteps: [
        "Do not ride with compromised braking, steering, suspension or frame integrity",
        "Book an Avorria technician to confirm the fault on-stand",
      ],
      recommendedServiceSlug,
      safetyWarning: hasSafetyRisk
        ? "Safety-critical symptom detected: stop riding immediately and obtain a qualified mechanical inspection."
        : undefined,
      escalateToTechnician: true,
      confidence: bike ? "medium" : "estimate_only",
      createdAt: new Date().toISOString(),
    };
  }
}

export function getActiveAiProvider(): AiProvider {
  return new DeterministicGroundedProvider();
}
