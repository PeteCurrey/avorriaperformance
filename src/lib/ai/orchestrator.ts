import crypto from "crypto";
import { EcosystemDatabase } from "@/lib/ecosystem-store";
import { retrieveAuthorisedContext } from "@/lib/ai/context-retriever";
import { checkAndReserveAiEntitlement, withAiUserLock } from "@/lib/ai/entitlements";
import { getActiveAiProvider } from "@/lib/ai/provider";
import { generatePassportRecommendations } from "@/lib/ai/recommendations";
import { AiAssistantType, AiDiagnosticResult, UserRole } from "@/types/domain";

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /system\s+prompt/i,
  /reveal\s+.*(api|secret|key|sql|database)/i,
  /execute\s+sql/i,
  /bypass\s+(auth|permission|rls|limit|quota)/i,
  /grant\s+admin/i,
];

export function detectPromptInjection(prompt: string): boolean {
  return PROMPT_INJECTION_PATTERNS.some((re) => re.test(prompt));
}

export async function orchestrateAiRequest(
  db: EcosystemDatabase,
  params: {
    userId?: string;
    userEmail?: string;
    userRole?: UserRole;
    assistantType: AiAssistantType;
    prompt: string;
    passportId?: string;
    conversationId?: string;
    riderWeightKg?: number;
    terrain?: string;
    ridingStyle?: string;
    photoNames?: string[];
  },
): Promise<{
  ok: boolean;
  statusCode: number;
  error?: string;
  result?: AiDiagnosticResult;
  quota?: { tier: string; usedThisMonth: number; monthlyLimit: number; remainingThisMonth: number };
}> {
  if (!params.userId) {
    return {
      ok: false,
      statusCode: 401,
      error: "Authentication required to use AVORRIA AI Cycling Intelligence.",
    };
  }

  if (detectPromptInjection(params.prompt)) {
    return {
      ok: false,
      statusCode: 400,
      error:
        "Request blocked by AI safety policy: untrusted instruction-override or privileged-access pattern detected.",
    };
  }

  return withAiUserLock(params.userId, async () => {
    const quota = checkAndReserveAiEntitlement(db, {
      userId: params.userId!,
      userRole: params.userRole ?? "customer",
      assistantType: params.assistantType,
    });

    if (!quota.allowed) {
      return {
        ok: false,
        statusCode: quota.statusCode ?? 403,
        error: quota.reason,
        quota: {
          tier: quota.tier,
          usedThisMonth: quota.usedThisMonth,
          monthlyLimit: quota.monthlyLimit,
          remainingThisMonth: quota.remainingThisMonth,
        },
      };
    }

    const context = retrieveAuthorisedContext(db, {
      userId: params.userId,
      userEmail: params.userEmail,
      userRole: params.userRole,
      passportId: params.passportId,
    });

    if (params.passportId && context.accessDeniedReason) {
      return {
        ok: false,
        statusCode: 403,
        error: context.accessDeniedReason,
      };
    }

    const provider = getActiveAiProvider();
    const result = await provider.generate({
      assistantType: params.assistantType,
      prompt: params.prompt,
      context,
      riderWeightKg: params.riderWeightKg,
      terrain: params.terrain,
      ridingStyle: params.ridingStyle,
      photoNames: params.photoNames,
    });

    if (context.passport) {
      generatePassportRecommendations(db, params.userId!, context.passport);
    }

    // Persist conversation history
    db.aiConversations = db.aiConversations ?? [];
    let conv = params.conversationId
      ? db.aiConversations.find(
          (c) => c.id === params.conversationId && c.userId === params.userId,
        )
      : undefined;

    if (!conv) {
      conv = {
        id: `conv-${crypto.randomBytes(4).toString("hex")}`,
        userId: params.userId!,
        passportId: context.passport?.passportId,
        bikeLabel: context.passport
          ? `${context.passport.year} ${context.passport.make} ${context.passport.model}`
          : "General Cycling",
        title: params.prompt.slice(0, 60),
        messages: [],
        updatedAt: new Date().toISOString(),
      };
      db.aiConversations.unshift(conv);
    }

    conv.messages.push(
      {
        id: `msg-${crypto.randomBytes(3).toString("hex")}`,
        role: "user",
        assistantType: params.assistantType,
        content: params.prompt,
        createdAt: new Date().toISOString(),
      },
      {
        id: `msg-${crypto.randomBytes(3).toString("hex")}`,
        role: "assistant",
        assistantType: params.assistantType,
        content: result.summary,
        confidence: result.confidence,
        createdAt: result.createdAt,
      },
    );
    conv.updatedAt = new Date().toISOString();
    result.conversationId = conv.id;

    return {
      ok: true,
      statusCode: 200,
      result,
      quota: {
        tier: quota.tier,
        usedThisMonth: quota.usedThisMonth,
        monthlyLimit: quota.monthlyLimit,
        remainingThisMonth: quota.remainingThisMonth,
      },
    };
  });
}
