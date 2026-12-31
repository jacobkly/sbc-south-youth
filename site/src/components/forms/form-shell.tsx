"use client";

import {
  type FocusEvent,
  type FormEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import { Button } from "@/components/button";
import { OutLink } from "@/components/site/out-link";
import { failures } from "@/content/forms";
import { instagram } from "@/content/site";
import { ELAPSED_FIELD, TURNSTILE_FIELD } from "@/lib/forms/guard";
import { isDesktop } from "@/lib/media";
import { Honeypot } from "./fields";
import { Turnstile, type TurnstileHandle } from "./turnstile";

// "Sending" shows at least this long, so a fast send doesn't just flicker.
const MIN_PENDING_MS = 600;

const noSubscribe = () => () => {};

/** False in the server's HTML, true once the page's script is running. */
function useHydrated(): boolean {
  return useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Each field's problem, by field name. */
export type Problems = Partial<Record<string, string>>;

type Reply<Sent> =
  | Sent
  | { status: "invalid"; errors: Problems } | { status: "failed"; message: string };

type Props<Sent> = {
  /** Names the form for Turnstile. A form that needs no check leaves it out. */
  action?: string;
  submitLabel: string;
  /** A line by the button, like what the answers are for. */
  finePrint?: ReactNode;
  /** The same rules the server uses, so the page never accepts what it would refuse. */
  check: (data: FormData) => Problems;
  send: (data: FormData) => Promise<Reply<Sent>>;
  /** What replaces the form once it's sent. */
  done: (sent: Sent) => ReactNode;
  className?: string;
  /** Lines the button up with the fields. */
  footClassName?: string;
  children: (errors: Problems) => ReactNode;
};

/**
 * The shell the site's forms share. It checks the answers on the page
 * first and shows every problem at once. After a first try, a problem
 * clears as soon as it's fixed, but a new one only shows when the person
 * leaves the field or tries again. Then it sends, with Turnstile's token.
 */
export function FormShell<Sent extends { status: "sent" }>({
  action,
  submitLabel,
  finePrint,
  check,
  send,
  done,
  className = "",
  footClassName = "",
  children,
}: Props<Sent>) {
  const hydrated = useHydrated();
  const startedAt = useRef(0);
  const focusFirstProblem = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const turnstile = useRef<TurnstileHandle>(null);
  const [errors, setErrors] = useState<Problems>({});
  const [tried, setTried] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [sent, setSent] = useState<Sent | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  useEffect(() => {
    if (!focusFirstProblem.current) return;
    focusFirstProblem.current = false;
    const form = formRef.current;
    const field = form?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid]');
    if (!form || !field) return;
    field.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "instant" : "smooth" });
    // A PC goes straight into the field. A phone focuses the problem's message,
    // the first in the form, so the keyboard stays down until they tap the field.
    const target = isDesktop() ? field : form.querySelector<HTMLElement>("[data-field-error]");
    target?.focus({ preventScroll: true });
  }, [errors]);

  function showProblems(next: Problems) {
    focusFirstProblem.current = true;
    setErrors(next);
  }

  // While fixing: drop the problems that are gone, but don't add new ones mid-word.
  function handleChange(event: FormEvent<HTMLFormElement>) {
    if (!tried) return;
    const now = check(new FormData(event.currentTarget));
    setErrors((shown) => Object.fromEntries(Object.entries(shown).filter(([field]) => now[field])));
  }

  // Leaving a field: show the problem it has now, if any.
  function handleBlur(event: FocusEvent<HTMLFormElement>) {
    if (!tried || !(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)) return;
    const field = event.target.name;
    const problem = check(new FormData(event.currentTarget))[field];
    if (problem) setErrors((shown) => ({ ...shown, [field]: problem }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    setTried(true);
    setFailure(null);

    const problems = check(data);
    if (Object.keys(problems).length > 0) {
      showProblems(problems);
      return;
    }
    setErrors({});
    data.set(ELAPSED_FIELD, String(Date.now() - startedAt.current));

    startTransition(async () => {
      const minimum = new Promise((resolve) => window.setTimeout(resolve, MIN_PENDING_MS));
      try {
        const human = (await turnstile.current?.token()) ?? { status: "off" };
        if (human.status === "failed") {
          await minimum;
          // Starts the check over, so trying again gets a fresh one.
          turnstile.current?.reset();
          setFailure(failures.notLoaded);
          return;
        }
        if (human.status === "ready") data.set(TURNSTILE_FIELD, human.token);

        const [reply] = await Promise.all([send(data), minimum]);
        if (reply.status === "sent") {
          setSent(reply);
          return;
        }
        // The token is spent, or about to be, so the next try gets a new one.
        turnstile.current?.reset();
        if (reply.status === "invalid") showProblems(reply.errors);
        else setFailure(reply.message);
      } catch {
        // Offline, or a new deploy retired this page's action.
        turnstile.current?.reset();
        setFailure(failures.offline);
      }
    });
  }

  if (sent) return done(sent);

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={handleSubmit}
      onChange={handleChange}
      onBlur={handleBlur}
      className={`relative w-full ${className}`}
    >
      <Honeypot />
      {children(errors)}

      <div className={`grid justify-items-start gap-4 ${footClassName}`}>
        {action && <Turnstile ref={turnstile} action={action} />}
        {failure && (
          <p role="alert" className="font-medium text-danger">
            {failure}
          </p>
        )}
        <Button type="submit" disabled={!hydrated} aria-disabled={pending || undefined} className="w-full sm:w-auto">
          {pending ? "Sending…" : submitLabel}
        </Button>
        {finePrint}
        <p aria-live="polite" className="sr-only">
          {pending ? "Sending" : ""}
        </p>
        <noscript>
          <p>
            This form needs JavaScript. You can{" "}
            <OutLink href={instagram} className="underline underline-offset-4">
              message us on Instagram
            </OutLink>{" "}
            instead.
          </p>
        </noscript>
      </div>
    </form>
  );
}

/** The heading over what replaces a sent form. It takes the focus, so a screen reader reads it out. */
export function DoneHeading({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    ref.current?.scrollIntoView({ block: "center", behavior: "instant" });
  }, []);
  return (
    <h2 ref={ref} tabIndex={-1} className="text-h2 outline-hidden">
      {children}
    </h2>
  );
}
