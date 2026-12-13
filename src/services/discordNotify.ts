import { auth } from '../firebase';
import { Order } from '../types';

export interface DiscordStatusResult {
  configured: boolean;
  reachable: boolean;
}

export interface DiscordNotifyResult {
  ok: boolean;
  skipped?: boolean;
  endpointMissing?: boolean;
  error?: string;
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isJsonResponse(res: Response): boolean {
  const ct = res.headers.get('content-type') || '';
  return ct.toLowerCase().includes('application/json');
}

export async function checkDiscordStatus(): Promise<DiscordStatusResult> {
  try {
    const res = await fetch('/api/discord/status', {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok || !isJsonResponse(res)) {
      return { configured: false, reachable: false };
    }
    const data = (await res.json()) as { configured?: boolean };
    return { configured: Boolean(data.configured), reachable: true };
  } catch {
    return { configured: false, reachable: false };
  }
}

export async function notifyDiscordOrder(orderOrId: Order | string): Promise<DiscordNotifyResult> {
  const retryDelays = [0, 450, 1100];
  const orderId = typeof orderOrId === 'string' ? orderOrId : orderOrId.orderId;
  const orderSummary = typeof orderOrId === 'object' ? orderOrId : undefined;

  for (let attempt = 0; attempt < retryDelays.length; attempt++) {
    if (retryDelays[attempt] > 0) {
      await sleep(retryDelays[attempt]);
    }

    try {
      const res = await fetch('/api/discord/notify-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ orderId, orderSummary }),
      });

      if (!isJsonResponse(res)) {
        return {
          ok: false,
          endpointMissing: true,
          error: 'Notification API route is unavailable on this host.',
        };
      }

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        skipped?: boolean;
        reason?: string;
        error?: string;
      };

      if (res.ok && data.ok) {
        return { ok: true };
      }

      if (data.skipped) {
        return {
          ok: false,
          skipped: true,
          error: data.reason || 'DISCORD_WEBHOOK_URL is not configured on this host.',
        };
      }

      const shouldRetry = res.status === 404 || res.status >= 500;
      if (!shouldRetry || attempt === retryDelays.length - 1) {
        return {
          ok: false,
          error: data.error || `Discord alert failed (HTTP ${res.status}).`,
        };
      }
    } catch {
      if (attempt === retryDelays.length - 1) {
        return {
          ok: false,
          error: 'Network error while reaching notification endpoint.',
        };
      }
    }
  }

  return { ok: false, error: 'Failed to deliver order alert to Discord.' };
}

export async function resendDiscordOrderAlert(orderId: string): Promise<DiscordNotifyResult> {
  try {
    const user = auth.currentUser;
    if (!user) {
      return { ok: false, error: 'Sign in with your verified Google owner account first.' };
    }
    const idToken = await user.getIdToken();
    const res = await fetch('/api/discord/notify-order', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ orderId, force: true }),
    });

    if (!isJsonResponse(res)) {
      return {
        ok: false,
        endpointMissing: true,
        error: 'Notification API route is unavailable on this host. Redeploy functions.',
      };
    }

    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      skipped?: boolean;
      reason?: string;
      error?: string;
    };

    if (data.skipped) {
      return {
        ok: false,
        skipped: true,
        error: data.reason || 'DISCORD_WEBHOOK_URL is not configured on server.',
      };
    }

    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Could not deliver order alert to Discord.' };
    }

    return { ok: true };
  } catch {
    return { ok: false, error: 'Network error while reaching notification endpoint.' };
  }
}

export async function sendDiscordTestAlert(): Promise<{ ok: boolean; error?: string }> {
  try {
    const user = auth.currentUser;
    if (!user) {
      return { ok: false, error: 'Sign in with your verified Google owner account first.' };
    }
    const idToken = await user.getIdToken();
    const res = await fetch('/api/discord/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
    });

    if (!isJsonResponse(res)) {
      return {
        ok: false,
        error: 'Discord endpoint unreachable on this host. Ensure functions are deployed.',
      };
    }

    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Could not send test alert to Discord.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Network error while reaching notification endpoint.' };
  }
}

export async function notifyOrderStatusUpdate(
  orderId: string,
  status: string
): Promise<DiscordNotifyResult> {
  const retryDelays = [0, 500];

  for (let attempt = 0; attempt < retryDelays.length; attempt++) {
    if (retryDelays[attempt] > 0) {
      await sleep(retryDelays[attempt]);
    }

    try {
      const res = await fetch('/api/discord/status-update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ orderId, status }),
      });

      if (!isJsonResponse(res)) {
        return {
          ok: false,
          endpointMissing: true,
          error: 'Status update API route is unavailable on this host.',
        };
      }

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        skipped?: boolean;
        reason?: string;
        error?: string;
      };

      if (res.ok && data.ok) {
        return { ok: true };
      }

      if (data.skipped) {
        return {
          ok: false,
          skipped: true,
          error: data.reason || 'DISCORD_WEBHOOK_URL is not configured on this host.',
        };
      }

      const shouldRetry = res.status === 404 || res.status >= 500;
      if (!shouldRetry || attempt === retryDelays.length - 1) {
        return {
          ok: false,
          error: data.error || `Status update alert failed (HTTP ${res.status}).`,
        };
      }
    } catch {
      if (attempt === retryDelays.length - 1) {
        return {
          ok: false,
          error: 'Network error while reaching status notification endpoint.',
        };
      }
    }
  }

  return { ok: false, error: 'Failed to deliver status update alert to Discord.' };
}

