"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import LoginForm from "./LoginForm";
import SignupForm from "./SignupForm";
import { promptOpened, type SigninPrompt } from "@/app/lib/tracking/journey";

type AuthView = "login" | "signup";

interface AuthModalContextType {
  /** `via`: which sign-in prompt opened it, for the admin's prompt conversion (tracking/journey.ts). */
  openAuthModal: (view?: AuthView, destination?: string, via?: SigninPrompt) => void;
  closeAuthModal: () => void;
}

const AuthModalContext = createContext<AuthModalContextType | undefined>(undefined);

export const AuthModalProvider = ({ children }: { children: ReactNode }) => {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<AuthView>("login");
  // OAuth redirects the whole page, so send the user back to where they opened the popup.
  const pathname = usePathname();
  const router = useRouter();
  const [destination, setDestination] = useState<string | null>(null);

  const openAuthModal = useCallback((nextView: AuthView = "login", nextDestination?: string, via?: SigninPrompt) => {
    promptOpened(via);
    setDestination(nextDestination?.startsWith("/") && !nextDestination.startsWith("//") ? nextDestination : null);
    setView(nextView);
    setOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => setOpen(false), []);
  const onSuccess = () => { closeAuthModal(); if (destination) router.push(destination); };

  const value = useMemo(() => ({ openAuthModal, closeAuthModal }), [openAuthModal, closeAuthModal]);

  return (
    <AuthModalContext.Provider value={value}>
      <Dialog onOpenChange={setOpen} open={open}>
        {/* Never taller than the window (owner, 2026-11-25): the box stops 12px short of the top and
            bottom and the form scrolls inside it, so the close button stays put and nothing hides
            below the fold. The forms tighten their spacing on short windows so most fit whole. */}
        <DialogContent
          aria-describedby={undefined}
          className="flex max-h-[calc(100dvh-1.5rem)] w-[92vw] max-w-lg flex-col gap-0 overflow-hidden rounded-lg border-2 border-black bg-white p-0 shadow-none drop-shadow-primary2">
          <DialogTitle className="sr-only">{view === "login" ? "Log in to continue" : "Create an account"}</DialogTitle>
          <div className="min-h-0 overflow-y-auto overscroll-contain [scrollbar-width:thin]">
            {view === "login" && open ? (
              <LoginForm
                idPrefix="dialog-login"
                oauthCallbackUrl={destination ?? pathname}
                onSuccess={onSuccess}
                onSwitchToSignup={() => setView("signup")}
              />
            ) : null}

            {view === "signup" && open ? (
              <SignupForm
                embedded
                idPrefix="dialog-signup"
                oauthCallbackUrl={destination ?? pathname}
                onSuccess={onSuccess}
                onSwitchToLogin={() => setView("login")}
              />
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
      {children}
    </AuthModalContext.Provider>
  );
};

export const useAuthModal = (): AuthModalContextType => {
  const context = useContext(AuthModalContext);
  if (!context) {
    throw new Error("useAuthModal must be used within an AuthModalProvider");
  }
  return context;
};
