'use client';

import {
  Dispatch,
  FormEvent,
  MutableRefObject,
  SetStateAction,
  useEffect,
  useRef,
  useState,
} from "react";

type Sender = "user" | "agent";

type Message = {
  id: string;
  sender: Sender;
  text: string;
  timestamp: number;
  status?: "sending" | "sent" | "delivered" | "read";
};

type AgentReply = {
  text: string;
  followUps: string[];
};

type Intent =
  | "greeting"
  | "gratitude"
  | "status"
  | "delivery"
  | "refund"
  | "handoff"
  | "complaint"
  | "payment"
  | "general";

const DEFAULT_FOLLOW_UPS = [
  "Need anything else?",
  "Escalate to a human agent",
  "Share order tracking details",
];

const initialMessages: Message[] = [
  {
    id: "intro-1",
    sender: "agent",
    text: "Hey there! I'm your WhatsApp service assistant. Let me know what you need and I'll handle it right away.",
    timestamp: Date.now() - 1000 * 60 * 5,
  },
  {
    id: "intro-2",
    sender: "agent",
    text: "You can ask me about orders, deliveries, returns, or anything else about your account.",
    timestamp: Date.now() - 1000 * 60 * 4,
  },
];

const quickActions = [
  "Track my latest order",
  "Update delivery instructions",
  "Report a payment issue",
  "Request a return label",
];

const makeId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

export default function Home() {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [followUps, setFollowUps] = useState<string[]>(() =>
    createSmartReplies(
      initialMessages.slice(-1)[0]?.text ?? "",
      DEFAULT_FOLLOW_UPS,
    ),
  );
  const listRef = useRef<HTMLDivElement>(null);
  const timeouts = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    return () => {
      timeouts.current.forEach(clearTimeout);
      timeouts.current = [];
    };
  }, []);

  useEffect(() => {
    if (!listRef.current) return;
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, typing]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    const userMessage: Message = {
      id: makeId(),
      sender: "user",
      text: trimmed,
      timestamp: Date.now(),
      status: "sending",
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");

    queueStatusUpdate(userMessage.id, "sent", 180, setMessages, timeouts);
    queueStatusUpdate(userMessage.id, "delivered", 520, setMessages, timeouts);
    queueStatusUpdate(userMessage.id, "read", 980, setMessages, timeouts);

    setTyping(true);

    const replyTimeout = setTimeout(() => {
      const reply = buildAgentReply(trimmed, [...messages, userMessage]);
      const agentMessage: Message = {
        id: makeId(),
        sender: "agent",
        text: reply.text,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, agentMessage]);
      setFollowUps(reply.followUps);
      setTyping(false);
    }, 1200 + Math.random() * 800);
    timeouts.current.push(replyTimeout);
  };

  const handleSuggestion = (suggestion: string) => {
    setInput(suggestion);
  };

  return (
    <div className="flex min-h-screen justify-center bg-[#0b141a] bg-[radial-gradient(circle_at_top,#1f404d_0%,#0b141a_45%,#051016_100%)] px-4 py-8 text-slate-100">
      <div className="flex w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/10 shadow-2xl shadow-black/40">
        <header className="flex items-center gap-4 bg-[#202c33] px-6 py-5">
          <div className="relative h-12 w-12 shrink-0 rounded-full bg-gradient-to-br from-emerald-400 to-sky-500">
            <div className="absolute inset-0 flex items-center justify-center text-lg font-semibold text-black">
              WA
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-semibold text-white">
              WhatsApp Agent
            </span>
            <span className="text-sm text-emerald-300">
              Online • responding instantly
            </span>
          </div>
          <div className="ml-auto flex items-center gap-2 text-sm text-slate-300">
            <span className="rounded-full bg-emerald-500/10 px-3 py-1 font-medium text-emerald-200">
              Automated
            </span>
            <span className="hidden sm:inline">24/7 coverage</span>
          </div>
        </header>

        <main className="flex flex-1 flex-col bg-[radial-gradient(circle_at_top_left,#1d2a30_0%,#0c171d_40%,#071016_85%)]">
          <div
            ref={listRef}
            className="flex-1 space-y-5 overflow-y-auto px-4 py-6 sm:px-12 sm:py-10"
          >
            {messages.map((message) => (
              <ChatBubble key={message.id} message={message} />
            ))}
            {typing && <TypingBubble />}
          </div>
          <div className="border-t border-white/5 bg-[#202c33]/95 px-4 py-4 sm:px-8">
            <div className="mb-3 flex flex-wrap gap-2">
              {followUps.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => handleSuggestion(suggestion)}
                  className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-100 transition hover:border-emerald-400/60 hover:bg-emerald-500/20"
                >
                  {suggestion}
                </button>
              ))}
            </div>
            <form
              onSubmit={handleSubmit}
              className="flex items-end gap-3 rounded-2xl bg-[#2a3942] p-3 shadow-inner shadow-black/40 sm:gap-4 sm:p-4"
            >
              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Type a message..."
                rows={1}
                className="max-h-28 flex-1 resize-none rounded-xl bg-transparent text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-0 sm:text-base"
              />
              <div className="flex flex-wrap gap-2">
                {quickActions.map((action) => (
                  <button
                    key={action}
                    type="button"
                    onClick={() => setInput(action)}
                    className="hidden rounded-full border border-white/10 px-3 py-1 text-xs text-slate-200 transition hover:border-emerald-500/40 hover:text-emerald-200 sm:inline"
                  >
                    {action}
                  </button>
                ))}
                <button
                  type="submit"
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500 text-slate-950 transition hover:bg-emerald-400"
                  aria-label="Send message"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="h-5 w-5"
                  >
                    <path d="M2.004 11.674a1 1 0 0 0 .574.913l17 8a1 1 0 0 0 1.388-1.17l-2.2-8.133 2.2-8.133a1 1 0 0 0-1.388-1.17l-17 8a1 1 0 0 0-.574.913Zm3.383-.097 12.16-5.72-1.575 5.826a1 1 0 0 0 0 .634l1.575 5.826-12.16-5.72Z" />
                  </svg>
                </button>
              </div>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}

function ChatBubble({ message }: { message: Message }) {
  const isUser = message.sender === "user";
  const formattedTime = formatTime(message.timestamp);

  return (
    <div className={`flex w-full ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`relative max-w-[82%] rounded-3xl px-5 py-3 text-sm leading-6 shadow-lg shadow-black/30 sm:max-w-[70%] sm:text-base ${
          isUser
            ? "rounded-br-sm bg-emerald-500 text-slate-950"
            : "rounded-bl-sm bg-white/90 text-slate-900 backdrop-blur"
        }`}
      >
        <p className="whitespace-pre-line">{message.text}</p>
        <span
          className={`mt-2 flex items-center gap-1 text-[11px] uppercase tracking-wide ${
            isUser ? "text-slate-900/80" : "text-slate-500"
          }`}
        >
          {formattedTime}
          {isUser && message.status && (
            <StatusTicks status={message.status} />
          )}
        </span>
      </div>
    </div>
  );
}

function StatusTicks({ status }: { status: Message["status"] }) {
  const states: Record<NonNullable<Message["status"]>, string> = {
    sending: "opacity-50",
    sent: "opacity-70",
    delivered: "text-sky-400",
    read: "text-emerald-50",
  };
  const key: NonNullable<Message["status"]> = status ?? "read";

  return (
    <span className={`flex items-center gap-1 ${states[key]}`}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="currentColor"
        className="h-3.5 w-3.5"
      >
        <path d="M18.36 5.64a1 1 0 0 1 0 1.41l-8.49 8.5a1 1 0 0 1-1.41 0l-3.54-3.54a1 1 0 1 1 1.41-1.41L9 13.09l7.79-7.79a1 1 0 0 1 1.41 0Z" />
      </svg>
      {status === "read" && (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="currentColor"
          className="h-3.5 w-3.5"
        >
          <path d="M21.36 5.64a1 1 0 0 1 0 1.41l-8.86 8.86a1 1 0 0 1-1.41 0L8 13.82l1.41-1.41 2.31 2.3L19.95 5.64a1 1 0 0 1 1.41 0Z" />
        </svg>
      )}
    </span>
  );
}

function TypingBubble() {
  return (
    <div className="flex w-full justify-start">
      <div className="flex items-center gap-3 rounded-3xl rounded-bl-sm bg-white/70 px-4 py-2 text-slate-700 shadow-lg shadow-black/30 backdrop-blur">
        <span className="text-xs uppercase tracking-[0.2em] text-slate-500">
          typing
        </span>
        <div className="flex gap-1.5">
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              className="h-2.5 w-2.5 rounded-full bg-emerald-500/80"
              style={{
                animation: "typingDot 1.2s infinite",
                animationDelay: `${dot * 0.15}s`,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function queueStatusUpdate(
  id: string,
  status: NonNullable<Message["status"]>,
  delay: number,
  setMessages: Dispatch<SetStateAction<Message[]>>,
  timeouts: MutableRefObject<ReturnType<typeof setTimeout>[]>,
) {
  const timeout = setTimeout(() => {
    setMessages((prev) =>
      prev.map((msg) => (msg.id === id ? { ...msg, status } : msg)),
    );
  }, delay);
  timeouts.current.push(timeout);
}

function formatTime(timestamp: number) {
  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
  }).format(timestamp);
}

function buildAgentReply(text: string, history: Message[]): AgentReply {
  const lower = text.toLowerCase();
  const latestUserIntent = extractIntent(lower);

  if (latestUserIntent === "greeting") {
    return {
      text: "Hi! 👋 I'm monitoring your account right now. What can I take off your plate?",
      followUps: ["Track a package", "Update my contact info", "Talk to a human agent"],
    };
  }

  if (latestUserIntent === "gratitude") {
    return {
      text: "Happy to help! If there's anything else you need, just tell me and I'll take care of it.",
      followUps: ["Share store hours", "Ask about returns", "Start another request"],
    };
  }

  if (latestUserIntent === "status") {
    const status = deriveLatestOrderStatus(history);
    return {
      text: `I've just checked your orders. ${status}. Want me to send this as a confirmation to your email as well?`,
      followUps: ["Email me the confirmation", "Notify my courier", "Anything else in progress?"],
    };
  }

  if (latestUserIntent === "delivery") {
    return {
      text: "Your delivery is scheduled for today between 4–6 PM. I can reschedule, leave it with a neighbor, or arrange a pickup point—just tell me what works best.",
      followUps: ["Reschedule delivery", "Leave with neighbor", "Pick up at parcel locker"],
    };
  }

  if (latestUserIntent === "refund") {
    return {
      text: "I've logged your refund request. The finance team will process it within 3 business days and you'll receive updates here and by email.",
      followUps: ["Upload proof of return", "Check refund policy", "Talk to billing specialist"],
    };
  }

  if (latestUserIntent === "handoff") {
    return {
      text: "Absolutely. I've flagged this chat for a human specialist and they'll join within the next few minutes. Meanwhile, let me know if I should summarize our conversation for them.",
      followUps: ["Send summary to human agent", "Share conversation transcript", "Cancel escalation"],
    };
  }

  if (latestUserIntent === "complaint") {
    return {
      text: "I'm really sorry you've had a rough experience. I can secure a priority resolution and follow-up compensation if you'd like. Let me know what outcome you're looking for.",
      followUps: ["Request compensation", "Open priority ticket", "Share more details"],
    };
  }

  if (latestUserIntent === "payment") {
    return {
      text: "I noticed a recent payment discrepancy on your account. Want me to reconcile it, resend the invoice, or connect you with billing?",
      followUps: ["Resend invoice", "Explain payment discrepancy", "Connect with billing"],
    };
  }

  const summary = summarizeLatestNeed(history);

  return {
    text: summary
      ? `I've captured everything: ${summary} Let me take the next steps and keep you posted here.`
      : "Got it. I'm on it and will keep this thread updated so you don't miss anything important.",
    followUps: DEFAULT_FOLLOW_UPS,
  };
}

function extractIntent(text: string): Intent {
  if (/\b(hi|hello|hey|good (morning|evening|afternoon))\b/.test(text)) {
    return "greeting";
  }
  if (/\b(thank|thanks|appreciate)\b/.test(text)) {
    return "gratitude";
  }
  if (/\b(track|status|update|where is|where's|eta|progress)\b/.test(text)) {
    return "status";
  }
  if (/\b(delivery|deliver|courier|arrival|drop off|drop-off)\b/.test(text)) {
    return "delivery";
  }
  if (/\b(refund|return|exchange|money back)\b/.test(text)) {
    return "refund";
  }
  if (/\b(human|agent|someone|representative)\b/.test(text)) {
    return "handoff";
  }
  if (/\b(complain|terrible|awful|frustrat|angry|disappoint)\b/.test(text)) {
    return "complaint";
  }
  if (/\b(payment|charge|invoice|billing|paid)\b/.test(text)) {
    return "payment";
  }
  return "general";
}

function deriveLatestOrderStatus(history: Message[]) {
  const userNotes = history
    .filter((message) => message.sender === "user")
    .slice(-3)
    .map((item) => item.text.toLowerCase());

  if (userNotes.some((note) => note.includes("delivered"))) {
    return "Your last package shows as delivered successfully an hour ago";
  }

  if (userNotes.some((note) => note.includes("stuck") || note.includes("customs"))) {
    return "There's a customs hold on one shipment, but it's now cleared and moving to the final mile partner";
  }

  return "The latest order is in transit and already passed the regional hub earlier today";
}

function summarizeLatestNeed(history: Message[]) {
  const userMessages = history.filter((message) => message.sender === "user");
  if (userMessages.length === 0) return "";
  const last = userMessages.slice(-2).map((msg) => msg.text);
  return last
    .map((text) => text.replace(/\s+/g, " ").trim())
    .join(" • ");
}

function createSmartReplies(agentMessage: string, fallback: string[]) {
  const lower = agentMessage.toLowerCase();

  if (lower.includes("reschedule")) {
    return ["Pick a new time", "Leave at reception", "Cancel delivery"];
  }
  if (lower.includes("confirmation")) {
    return ["Yes, email me", "Send SMS instead", "No confirmation needed"];
  }
  if (lower.includes("refund")) {
    return ["Share tracking proof", "Check refund balance", "Talk to billing"];
  }
  if (lower.includes("summary")) {
    return ["Send quick summary", "Add more context", "Hold off for now"];
  }

  return fallback;
}
