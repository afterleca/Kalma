import { auth } from '../firebase';

export async function checkDiscordStatus(): Promise<{ configured: boolean }> {
  try {
    const res = await fetch('/api/discord/status', { method: 'GET' });
    if (!res.ok) return { configured: false };
    const data = (await res.json()) as { configured?: boolean };
    return { configured: Boolean(data.configured) };
  } catch {
    return { configured: false };
  }
}

export async function notifyDiscordOrder(orderId: string): Promise<void> {
  try {
    await fetch('/api/discord/notify-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId }),
    });
  } catch {
    // Non-blocking: order confirmation succeeds even if Discord delivery fails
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
        Authorization: `Bearer ${idToken}`,
      },
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Could not send test alert to Discord.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Network error while reaching notification endpoint.' };
  }
}
