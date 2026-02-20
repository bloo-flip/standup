export interface WebhookResult {
  success: boolean;
  url: string;
  status?: number;
  error?: string;
}

export async function webhookHook(url: string, payload: string): Promise<WebhookResult> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: payload }),
    });

    if (!response.ok) {
      return {
        success: false,
        url,
        status: response.status,
        error: `HTTP ${response.status}: ${response.statusText}`,
      };
    }

    return { success: true, url, status: response.status };
  } catch (err: any) {
    return {
      success: false,
      url,
      error: err?.message || 'Unknown error',
    };
  }
}

export function dryRunWebhook(url: string, payload: string): string {
  const preview = payload.length > 200 ? payload.slice(0, 200) + '...' : payload;
  return `[dry-run] Would POST to: ${url}\n[dry-run] Payload (${payload.length} chars):\n${preview}`;
}
