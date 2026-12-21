"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Check, Copy, Eye, EyeOff, FolderOpen, KeyRound, Plus, RefreshCw, RotateCw, Unplug } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { SettingsSection, BUTTON_SOLID, BUTTON_OUTLINE, BUTTON_DANGER, INPUT } from "@/app/components/dashboard/settings/settings-ui";
import { apiGet, apiPost } from "@/app/lib/api/client";
import { apiMessage } from "@/app/lib/api/core";

type Grant = {
  _id: string;
  label: string;
  scopes: string[];
  createdAt: string;
  until: string;
  budget: number;
  keyHint?: string;
  keyVersion?: number;
  lastUsedAt?: string;
  projects?: string[];
  futureFrom?: string | null;
};
type Setup = { endpoint: string; grants: Grant[] };
type Panel = { kind: "create" } | { kind: "rotate" | "revoke" | "projects"; grant: Grant } | { kind: "secret"; value: string };
type Shared = {
  projects: { _id: string; title: string }[];
  grants: { _id: string; projects: string[]; futureFrom?: string | null; history: boolean; createProjects: boolean }[];
};
const scopeLabels: Record<string, string> = { read: "Read", save: "Save changes", spend: "Paid tools", apply: "Prepare applications" };
const date = (value: string) => new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
const keyPath = "/api/agent/api-keys";

function CopyButton({ value, label }: { value: string; label: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  useEffect(() => {
    if (status === "idle") return;
    const timeout = setTimeout(() => setStatus("idle"), 3000);
    return () => clearTimeout(timeout);
  }, [status]);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        className={BUTTON_OUTLINE}
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setStatus("copied");
          } catch {
            setStatus("failed");
          }
        }}
        aria-live="polite"
      >
        {status === "copied" ? (
          <>
            <Check size={14} /> Copied
          </>
        ) : (
          <>
            <Copy size={14} /> {label}
          </>
        )}
      </button>
      {status === "failed" && (
        <span className="text-xs text-red-700" role="alert">
          Select the text and copy it manually.
        </span>
      )}
    </div>
  );
}

function Secret({ value, close }: { value: string; close: () => void }) {
  const [visible, setVisible] = useState(false);
  return (
    <>
      <DialogHeader>
        <DialogTitle>Save your API key</DialogTitle>
        <DialogDescription>
          Copy it now and store it in a password manager. Once you close this window, you’ll need to rotate the key to get a new one.
        </DialogDescription>
      </DialogHeader>
      <div data-private="" data-hj-suppress="" data-clarity-mask="true" className="flex min-w-0 items-center gap-2">
        <input
          aria-label="API key"
          autoComplete="off"
          spellCheck={false}
          className={INPUT + " min-w-0 font-mono"}
          type={visible ? "text" : "password"}
          value={value}
          readOnly
          onFocus={(event) => event.currentTarget.select()}
        />
        <button
          type="button"
          className={BUTTON_OUTLINE}
          aria-label={visible ? "Hide key" : "Show key"}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      <p className="text-xs text-black/60">
        Use the key in your client’s secure credentials field. Keep it out of chat messages and shared files.
      </p>
      <div className="flex flex-wrap justify-between gap-3">
        <CopyButton value={value} label="Copy key" />
        <button type="button" onClick={close} className={BUTTON_SOLID}>
          Done
        </button>
      </div>
    </>
  );
}

// Which Agent projects one key or app can see. Lives here, with the key, so access is managed in one place.
function ProjectAccess({ grant, close, saved }: { grant: Grant; close: () => void; saved: () => void }) {
  const [shared, setShared] = useState<Shared>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    apiGet<Shared>("/api/agent/workspace", controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setShared(data);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(apiMessage(e));
      });
    return () => controller.abort();
  }, []);
  const current = shared?.grants.find((g) => g._id === grant._id);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await apiPost("/api/agent/configure", {
        kind: "access",
        grant: grant._id,
        settings: { ids: form.getAll("project"), future: form.has("future"), history: form.has("history"), create: form.has("create") },
      });
      saved();
      close();
    } catch (e) {
      setError(apiMessage(e));
      setBusy(false);
    }
  }
  return (
    <>
      <DialogHeader>
        <DialogTitle className="break-words pr-6">Projects for {grant.label}</DialogTitle>
        <DialogDescription>Choose which Agent projects it can see.</DialogDescription>
      </DialogHeader>
      {!shared ? (
        !error && (
          <p role="status" className="text-sm text-black/60">
            Loading projects…
          </p>
        )
      ) : (
        <form onSubmit={save} className="space-y-4 text-sm [&_input]:accent-[#222325]">
          <fieldset className="space-y-2 rounded-xl border border-black/10 p-4">
            <legend className="px-1 text-xs font-bold">Projects</legend>
            {!shared.projects.length && <p className="text-black/60">No projects yet.</p>}
            {shared.projects.map((p) => (
              <label key={p._id} className="flex items-center gap-2">
                <input type="checkbox" name="project" value={p._id} defaultChecked={current?.projects.includes(p._id)} />
                <span className="min-w-0 break-words">{p.title}</span>
              </label>
            ))}
            {shared.projects.length > 1 && (
              <button
                type="button"
                className="text-xs font-bold underline underline-offset-4"
                onClick={(e) =>
                  e.currentTarget.form?.querySelectorAll<HTMLInputElement>('input[name="project"]').forEach((i) => {
                    i.checked = true;
                  })
                }
              >
                Select all
              </button>
            )}
          </fieldset>
          <div className="space-y-2">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="future" defaultChecked={!!current?.futureFrom} /> Include future projects
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="create" defaultChecked={current?.createProjects} /> Allow creating projects
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="history" defaultChecked={current?.history} /> Allow complete project conversations
            </label>
          </div>
          <DialogFooter>
            <button disabled={busy} className={BUTTON_OUTLINE} type="button" onClick={close}>
              Cancel
            </button>
            <button type="submit" className={BUTTON_SOLID} disabled={busy}>
              {busy ? "Saving…" : "Save access"}
            </button>
          </DialogFooter>
        </form>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </>
  );
}

function KeyForm({ submit, busy, close }: { submit: (data: object) => void; busy: boolean; close: () => void }) {
  const [save, setSave] = useState(false);
  const [spend, setSpend] = useState(false);
  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    submit({
      label: String(form.get("label")).trim(),
      days: Number(form.get("days")),
      budget: Number(form.get("budget")),
      scopes: ["read", ...form.getAll("permission")],
    });
  }
  return (
    <>
      <DialogHeader>
        <DialogTitle>Create API key</DialogTitle>
        <DialogDescription>Give each integration its own key and only the permissions it needs.</DialogDescription>
      </DialogHeader>
      <form onSubmit={create} className="space-y-4 text-sm">
        <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
          <label className="font-medium">
            Key name
            <input
              name="label"
              placeholder="My job search script"
              pattern={".*\\S.*"}
              maxLength={60}
              required
              className={INPUT + " mt-1"}
              autoComplete="off"
            />
          </label>
          <label className="font-medium">
            Expires in
            <select name="days" defaultValue="30" className={INPUT + " mt-1"}>
              {[7, 30, 90, 365].map((days) => (
                <option value={days} key={days}>
                  {days} days
                </option>
              ))}
            </select>
          </label>
        </div>
        <fieldset className="space-y-3 rounded-xl border border-black/10 p-4 [&_input]:accent-[#222325]">
          <legend className="px-1 text-xs font-bold">Permissions</legend>
          <label className="flex items-start gap-2">
            <input className="mt-1" type="checkbox" checked disabled />
            <span>
              Read account data{" "}
              <small className="block text-black/60">
                Includes your profile, CVs, contacts and tracker. Choose its Agent projects here once it’s created.
              </small>
            </span>
          </label>
          <label className="flex items-start gap-2">
            <input
              className="mt-1"
              type="checkbox"
              name="permission"
              value="save"
              checked={save}
              onChange={(e) => setSave(e.target.checked)}
            />
            <span>
              Save changes <small className="block text-black/60">Save jobs, update your tracker and edit shared projects.</small>
            </span>
          </label>
          <label className="flex items-start gap-2">
            <input className="mt-1" type="checkbox" name="permission" value="apply" key={String(save)} disabled={!save} />
            <span>
              Prepare applications{" "}
              <small className="block text-black/60">Requires Save changes. You still approve submissions in your dashboard.</small>
            </span>
          </label>
          <label className="flex items-start gap-2">
            <input
              className="mt-1"
              type="checkbox"
              name="permission"
              value="spend"
              checked={spend}
              onChange={(e) => setSpend(e.target.checked)}
            />
            <span>
              Use paid tools{" "}
              <small className="block text-black/60">Spend credits on research. Tools that save results also need Save changes.</small>
            </span>
          </label>
          {spend && (
            <label className="block text-xs">
              Total credit limit for this key (1–1,000)
              <input className={INPUT + " mt-1"} type="number" name="budget" required min={1} max={1000} step={1} />
            </label>
          )}
        </fieldset>
        <DialogFooter>
          <button disabled={busy} className={BUTTON_OUTLINE} type="button" onClick={close}>
            Cancel
          </button>
          <button type="submit" className={BUTTON_SOLID} disabled={busy}>
            {busy ? "Creating…" : "Create key"}
          </button>
        </DialogFooter>
      </form>
    </>
  );
}

export default function ApiKeys() {
  const [setup, setSetup] = useState<Setup>();
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState("");
  const [panel, setPanel] = useState<Panel | null>(null);
  const [pending, setPending] = useState(false);
  const [actionError, setActionError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const clear = () => setPanel(null);
    window.addEventListener("pagehide", clear);
    apiGet<Setup>("/api/agent/connections", controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setSetup(data);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(apiMessage(e));
      });
    return () => {
      controller.abort();
      window.removeEventListener("pagehide", clear);
    };
  }, [refresh]);
  function reload() {
    setSetup(undefined);
    setError("");
    setRefresh((i) => i + 1);
  }
  function close() {
    if (!pending) {
      setActionError("");
      setPanel(null);
    }
  }
  async function update(body?: object) {
    if (!panel || pending || panel.kind === "secret") return;
    setPending(true);
    setActionError("");
    try {
      if (panel.kind === "revoke") {
        await apiPost("/api/agent/revoke", { id: panel.grant._id });
        setPanel(null);
      } else {
        const { key } =
          panel.kind === "rotate"
            ? await apiPost<{ key: string }>(keyPath + "/rotate", { id: panel.grant._id, version: panel.grant.keyVersion })
            : await apiPost<{ key: string }>(keyPath, body);
        setPanel({ kind: "secret", value: key });
      }
      reload();
    } catch (e) {
      setActionError(apiMessage(e));
    } finally {
      setPending(false);
    }
  }
  function entries(keys: boolean) {
    const rows = setup?.grants.filter((g) => Boolean(g.keyHint) === keys) ?? [];
    if (!rows.length)
      return (
        <div className="flex items-center gap-3 py-2 text-sm text-black/60">
          {keys ? <KeyRound size={18} /> : <Unplug size={18} />}
          {keys ? "No active API keys." : "No apps connected with OAuth."}
        </div>
      );
    return (
      <ul className="divide-y divide-black/10">
        {rows.map((g) => (
          <li key={g._id} className="space-y-2.5 py-4 first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="break-words text-sm font-bold">{g.label}</h3>
                {g.keyHint && <code className="text-xs text-black/60">{g.keyHint}</code>}
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={BUTTON_OUTLINE} onClick={() => setPanel({ kind: "projects", grant: g })}>
                  <FolderOpen size={13} /> Projects
                </button>
                {keys && (
                  <button type="button" className={BUTTON_OUTLINE} onClick={() => setPanel({ kind: "rotate", grant: g })}>
                    <RotateCw size={13} /> Rotate
                  </button>
                )}
                <button type="button" className={BUTTON_DANGER} onClick={() => setPanel({ kind: "revoke", grant: g })}>
                  Revoke
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {g.scopes.map((s) => (
                <span key={s} className="rounded-md bg-black/5 px-2 py-1 text-xs">
                  {scopeLabels[s] ?? s}
                </span>
              ))}
              {g.scopes.includes("spend") && (
                <span className="rounded-md bg-[#f1f6be] px-2 py-1 text-xs">{g.budget} credits left</span>
              )}
              {(!!g.projects?.length || g.futureFrom) && (
                <span className="rounded-md bg-black/5 px-2 py-1 text-xs">
                  {g.projects?.length
                    ? g.projects.length + (g.projects.length === 1 ? " project" : " projects") + (g.futureFrom ? " + new ones" : "")
                    : "New projects"}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-black/60">
              <span>Created {date(g.createdAt)}</span>
              <span>Expires {date(g.until)}</span>
              <span>Last used {g.lastUsedAt ? new Date(g.lastUsedAt).toLocaleString() : keys ? "— never" : "— no record"}</span>
            </div>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div className="min-w-0 space-y-5 text-[#222325]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold">API keys &amp; connected apps</h1>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Refresh connections"
            className={BUTTON_OUTLINE}
            disabled={!setup && !error}
            onClick={reload}
          >
            <RefreshCw size={14} />
          </button>
          <button type="button" className={BUTTON_SOLID} disabled={!setup} onClick={() => setPanel({ kind: "create" })}>
            <Plus size={15} /> Create API key
          </button>
        </div>
      </div>
      {error ? (
        <div role="alert" className="space-y-3 text-sm">
          <p>{error}</p>
          <button type="button" className={BUTTON_OUTLINE} onClick={reload}>
            Try again
          </button>
        </div>
      ) : !setup ? (
        <p role="status" className="text-sm text-black/60">
          Loading connections…
        </p>
      ) : (
        <>
          <SettingsSection
            title="Personal API keys"
            description="Give a script or assistant access to RemoteWorldwide through MCP. Each key starts with read access."
          >
            {entries(true)}
          </SettingsSection>
          <SettingsSection
            title="Connect a client"
            description="Use this server URL in an MCP client that supports bearer authentication."
          >
            <div className="flex flex-wrap items-center gap-2">
              <code className="min-w-0 flex-1 basis-48 break-all rounded-lg bg-black/5 px-3 py-2 text-xs">{setup.endpoint}</code>
              <CopyButton value={setup.endpoint} label="Copy URL" />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-black/65">
              For a custom HTTP header, replace the placeholder with your key.
            </p>
            <code className="mt-1 block break-all text-xs">Authorization: Bearer &lt;YOUR_API_KEY&gt;</code>
          </SettingsSection>
          <SettingsSection title="Connected apps" description="These assistants use OAuth to sign in to your account.">
            {entries(false)}
            <Link href="/dashboard/mcp" className="mt-4 inline-block text-xs font-bold underline underline-offset-4">
              Open MCP setup
            </Link>
          </SettingsSection>
        </>
      )}
      <Dialog
        open={!!panel}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      >
        {panel && (
          <DialogContent
            className="max-h-[90dvh] w-[calc(100%-2rem)] grid-cols-1 overflow-y-auto rounded-2xl bg-white text-[#222325]"
            onInteractOutside={(event) => {
              if (panel.kind === "secret") event.preventDefault();
            }}
          >
            {panel.kind === "secret" ? (
              <Secret value={panel.value} close={close} />
            ) : panel.kind === "projects" ? (
              <ProjectAccess grant={panel.grant} close={close} saved={reload} />
            ) : panel.kind === "create" ? (
              <KeyForm busy={pending} close={close} submit={update} />
            ) : (
              <>
                <DialogHeader>
                  <DialogTitle className="break-words pr-6">
                    {panel.kind === "rotate" ? "Rotate" : "Revoke"} {panel.grant.label}?
                  </DialogTitle>
                  <DialogDescription>
                    {panel.kind === "rotate"
                      ? "The old key will stop working immediately. Update your client with the new key. Permissions, remaining credits and the expiry date stay the same."
                      : "This immediately blocks new requests and pending submissions from this connection. You can’t undo this."}
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <button type="button" className={BUTTON_OUTLINE} disabled={pending} onClick={close}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    className={panel.kind === "rotate" ? BUTTON_SOLID : BUTTON_DANGER}
                    disabled={pending}
                    onClick={() => update()}
                  >
                    {pending ? "Working…" : panel.kind === "rotate" ? "Rotate key" : "Revoke access"}
                  </button>
                </DialogFooter>
              </>
            )}
            {actionError && (
              <p role="alert" className="text-sm text-red-700">
                {actionError}
              </p>
            )}
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
