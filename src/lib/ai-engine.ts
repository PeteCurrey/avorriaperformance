import { AiAssistantType, AiDiagnosticResult, DigitalBikePassport } from "@/types/domain";
import { DeterministicGroundedProvider } from "@/lib/ai/provider";

export interface AiRequestInput {
  assistantType: AiAssistantType;
  prompt: string;
  passport?: DigitalBikePassport | null;
  riderWeightKg?: number;
  terrain?: string;
  ridingStyle?: string;
  photoNames?: string[];
}

/**
 * Synchronous helper preserved for internal workshop/unit usage.
 * Production API calls go through `orchestrateAiRequest` in `src/lib/ai/orchestrator.ts`.
 */
export function runAiIntelligence(input: AiRequestInput): AiDiagnosticResult {
  const provider = new DeterministicGroundedProvider();
  // DeterministicGroundedProvider.generate is synchronous internally wrapped in Promise
  let out!: AiDiagnosticResult;
  void provider
    .generate({
      assistantType: input.assistantType,
      prompt: input.prompt,
      riderWeightKg: input.riderWeightKg,
      terrain: input.terrain,
      ridingStyle: input.ridingStyle,
      photoNames: input.photoNames,
      context: {
        passport: input.passport ?? null,
        cyclingProfile: null,
        membershipTier: "avorria-free",
        remainingPlanVisits: 0,
        recentBookings: [],
      },
    })
    .then((r) => {
      out = r;
    });
  return out;
}
