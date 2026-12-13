import React, { useState, useEffect } from 'react';
import { X, Mail, Send, CheckCircle, AlertCircle, Eye, EyeOff } from 'lucide-react';
import {
  EmailDraft,
  renderDraftHtmlForPreview,
  sendEmailViaGmail,
} from '../services/gmailNotify';
import { GoogleSignInButton } from './GoogleSignInButton';
import { playTactileClick, playAddedToCartTone } from '../utils/audio';

interface GmailConfirmModalProps {
  draft: EmailDraft | null;
  senderEmail: string | null;
  hasGmailToken: boolean;
  isSigningIn: boolean;
  onGoogleSignIn: () => Promise<boolean> | void;
  onClose: () => void;
  onSentSuccess?: (draft: EmailDraft) => void;
}

export const GmailConfirmModal: React.FC<GmailConfirmModalProps> = ({
  draft,
  senderEmail,
  hasGmailToken,
  isSigningIn,
  onGoogleSignIn,
  onClose,
  onSentSuccess,
}) => {
  const [showPreview, setShowPreview] = useState(true);
  const [previewHtml, setPreviewHtml] = useState<string>('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sentSuccess, setSentSuccess] = useState(false);

  useEffect(() => {
    setErrorMsg(null);
    setSentSuccess(false);
    setSending(false);
    if (!draft) {
      setPreviewHtml('');
      return;
    }
    let active = true;
    renderDraftHtmlForPreview(draft).then((hydrated) => {
      if (active) setPreviewHtml(hydrated);
    });
    return () => {
      active = false;
    };
  }, [draft]);

  if (!draft) return null;

  const actionTitle =
    draft.kind === 'invoice'
      ? `Send Invoice for ${draft.orderId} via Gmail?`
      : `Send "${draft.targetStatus}" Status Email for ${draft.orderId}?`;

  const handleConfirmSend = async () => {
    if (sending || !hasGmailToken) return;
    playTactileClick();
    setSending(true);
    setErrorMsg(null);

    const res = await sendEmailViaGmail(draft);
    setSending(false);

    if (res.ok) {
      playAddedToCartTone();
      setSentSuccess(true);
      onSentSuccess?.(draft);
      setTimeout(() => {
        onClose();
      }, 900);
    } else {
      setErrorMsg(res.error || 'Could not send email via Gmail.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-md overflow-hidden touch-none overscroll-none"
      onClick={() => {
        if (!sending) onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl glossy-obsidian-panel rounded-2xl text-[#f2f2f2] max-h-[92dvh] flex flex-col overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gmail-confirm-title"
      >
        {/* Header */}
        <div className="relative z-10 flex items-center justify-between px-5 sm:px-6 py-4 border-b border-white/12 shrink-0 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-300 shrink-0">
              <Mail className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3
                id="gmail-confirm-title"
                className="font-display text-base sm:text-lg font-semibold text-white truncate"
              >
                {actionTitle}
              </h3>
              <p className="text-[11px] font-mono text-[#8da397] truncate">
                Confirm recipient and designed email before sending
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (sending) return;
              playTactileClick();
              onClose();
            }}
            className="btn-frosted rounded-xl !p-2 text-[#9bb0a5] hover:text-white cursor-pointer shrink-0"
            aria-label="Cancel Gmail send"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="relative z-10 p-5 sm:p-6 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y space-y-4">
          {/* Recipient & Subject Metadata */}
          <div className="p-4 rounded-xl glossy-obsidian-well space-y-2 text-xs font-mono">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[#8da397]">FROM GMAIL:</span>
              <span className="text-white font-semibold">
                {senderEmail && hasGmailToken
                  ? senderEmail
                  : 'Connect your Google / Gmail account below'}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[#8da397]">TO CLIENT:</span>
              <span className="text-emerald-300 font-bold break-all">{draft.to}</span>
            </div>
            <div className="flex flex-wrap items-start justify-between gap-2 pt-1.5 border-t border-white/10">
              <span className="text-[#8da397] shrink-0">SUBJECT:</span>
              <span className="text-white text-right break-words">{draft.subject}</span>
            </div>
          </div>

          {/* Toggle Preview Bar */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#9bb0a5]">
              Designed Kalma {draft.kind === 'invoice' ? 'Invoice' : 'Status Update'} Preview
            </span>
            <button
              type="button"
              onClick={() => {
                playTactileClick();
                setShowPreview((v) => !v);
              }}
              className="btn-frosted rounded-lg px-2.5 py-1 text-[11px] font-mono text-[#c5d4cc] cursor-pointer"
            >
              {showPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showPreview ? 'Hide Design' : 'Show Design'}</span>
            </button>
          </div>

          {showPreview && (
            <div className="rounded-xl border border-white/15 overflow-hidden bg-[#ECEAE4]">
              <iframe
                title={`Email Preview for ${draft.orderId}`}
                sandbox=""
                srcDoc={previewHtml || draft.html}
                className="w-full h-[360px] sm:h-[400px] border-0 bg-[#ECEAE4]"
              />
            </div>
          )}

          {!hasGmailToken && (
            <div className="p-4 rounded-xl bg-amber-950/35 border border-amber-400/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-mono font-bold text-amber-200 uppercase">
                  Gmail Connection Required
                </div>
                <p className="text-xs text-[#d6cec0] leading-relaxed">
                  Sign in with the Gmail account you want to send client invoices and status emails from.
                </p>
              </div>
              <GoogleSignInButton
                onClick={onGoogleSignIn}
                disabled={isSigningIn}
                label={isSigningIn ? 'Connecting...' : 'Sign in with Google'}
              />
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-950/45 border border-red-400/40 text-xs text-red-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-300" />
              <span>{errorMsg}</span>
            </div>
          )}

          {sentSuccess && (
            <div className="p-3 rounded-xl bg-emerald-950/45 border border-emerald-400/40 text-xs text-emerald-200 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 shrink-0 text-emerald-300" />
              <span>Email delivered to {draft.to} via Gmail.</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="relative z-10 px-5 sm:px-6 py-4 border-t border-white/12 bg-black/75 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (sending) return;
              playTactileClick();
              onClose();
            }}
            disabled={sending}
            className="btn-frosted rounded-xl px-4 py-2.5 text-xs font-mono uppercase tracking-wider cursor-pointer disabled:opacity-45"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleConfirmSend}
            disabled={sending || !hasGmailToken || sentSuccess}
            className="btn-frosted-light rounded-xl px-5 py-2.5 text-xs font-mono uppercase tracking-wider font-bold cursor-pointer disabled:opacity-45 flex items-center gap-2"
          >
            <Send className="w-3.5 h-3.5 text-black" />
            <span>
              {sentSuccess
                ? 'Sent!'
                : sending
                ? 'Sending via Gmail...'
                : 'Confirm & Send Gmail'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
