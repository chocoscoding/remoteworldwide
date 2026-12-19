"use client";
import { signalPlanLimit } from "@/app/lib/api/core";
import { useState, useEffect, useRef } from "react";
import { getIngestedResume, prepareResumeForDoc } from "@/app/lib/ats/api";
import { getResumeDocument, saveResumeDocument, createResumeDocument } from "@/app/lib/resume/api";

export async function api<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch("/api/agent/" + path, {
    cache: "no-store",
    ...(body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
  });
  const value = await res.json().catch(() => null);
  if (res.status===402 || (res.status===403 && value?.data?.code==="plan_required")) {
    signalPlanLimit({kind:res.status===402?"credits":"plan",message:value.message,requiredPlan:value.data?.requiredPlan ?? null});
  }
  if (!res.ok) throw Error(value?.message || "Unable to load your account. Please refresh.");
  return value.data;
}
export type Schema = {
  type: string;
  enum?: string[];
  properties?: Record<string, Schema>;
  items?: Schema;
  required?: string[];
  const?: unknown;
};
export type Tool = { locked?: boolean; requiredPlan?: string; name: string; description: string; schema: Schema; card: boolean; price: number };
export type Values = Record<string, unknown>;
export const label = (s: string) => s.replace(/([a-z])([A-Z])/g, "$1 $2").replaceAll("_", " ");
export function ToolForm({ tool, run }: { tool: Tool; run: (args: Values) => void }) {
  const [error, setError] = useState("");
  if(tool.locked) return <div className="space-y-3">
    <h2>{label(tool.name)}</h2>
    <p>{tool.description}</p>
    <a className="inline-block rounded-xl bg-[#222325] px-4 py-3 font-semibold text-white" href="/dashboard/settings/billing">
      Upgrade to {label(tool.requiredPlan || "pro")}
    </a>
  </div>;
  const fields = Object.entries(tool.schema.properties || {}).filter(
    ([key]) => !["projectId", "requestId", "maxCredits"].includes(key),
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        try {
          const args: Values = {};
          for (const [k, s] of fields) {
            const raw = String(data.get(k) || "").trim();
            if (s.type === "boolean" || s.const === true) {
              args[k] = !!raw;
              continue;
            }
            if (s.type === "array") {
              args[k] =
                s.items?.type === "object"
                  ? JSON.parse(raw || "[]")
                  : raw
                      .split(",")
                      .map((t) => t.trim())
                      .filter(Boolean);
              continue;
            }
            if (s.type === "string") args[k] = raw;
            else if (raw) args[k] = Number(raw);
            if (!raw && !tool.schema.required?.includes(k)) delete args[k];
          }
          run(args);
        } catch {
          setError("Use a valid list of objects for the structured fields.");
        }
      }}
    >
      <h2>{label(tool.name)}</h2>
      <p>{tool.description}</p>
      {fields.map(([k, s]) => (
        <label key={k}>
          {label(k)}
          {tool.schema.required?.includes(k) ? " *" : ""}
          {s.enum ? (
            <select name={k}>
              {s.enum.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          ) : s.type === "boolean" || s.const === true ? (
            <input type="checkbox" name={k} required={s.const === true} />
          ) : s.items?.type === "object" ? (
            <textarea
              name={k}
              placeholder={JSON.stringify([Object.fromEntries(Object.keys(s.items.properties || {}).map((x) => [x, ""]))])}
            />
          ) : (
            <textarea
              rows={["letter", "jdText", "summary"].includes(k) ? 5 : 1}
              name={k}
              placeholder={s.type === "array" ? "Separate with commas" : k === "country" ? "Two-letter country code" : ""}
            />
          )}
        </label>
      ))}
      <p role="alert">{error}</p>
      <button className="solid">Continue {tool.price ? "· up to " + tool.price + " credits" : ""}</button>
    </form>
  );
}
export function Widget({ name, data }: { name: string; data: Values }) {
  const [html, setHtml] = useState(""),
    [height, resize] = useState(240),
    [failed, fail] = useState(false);
  const ref = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    let live = true;
    function receive(e: MessageEvent) {
      const w = ref.current?.contentWindow;
      if (!w || e.source !== w || e.data?.jsonrpc !== "2.0") return;
      const { method, params, id } = e.data;
      const reply = (x: Values) => w.postMessage({ jsonrpc: "2.0", ...x }, "*");
      if (method === "ui/initialize")
        reply({ id, result: { protocolVersion: "2026-01-26", hostCapabilities: { openLinks: {} }, hostContext: {} } });
      if (method === "ui/notifications/initialized")
        reply({ method: "ui/notifications/tool-result", params: { structuredContent: data } });
      if (method === "ui/notifications/size-changed") resize(Math.min(1000, Math.max(140, Number(params.height) || 240)) + 4);
      if (method === "ui/open-link") {
        try {
          const u = new URL(params.url);
          if (u.protocol === "https:" || u.origin === location.origin) window.open(u.href, "_blank", "noopener,noreferrer");
        } catch {}
        reply({ id, result: {} });
      }
    }
    window.addEventListener("message", receive);
    void api<string>("view/" + name)
      .then((s) => {
        if (live) setHtml(s);
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
      window.removeEventListener("message", receive);
    };
  }, [name, data]);
  return failed ? (
    <pre>{JSON.stringify(data, null, 2)}</pre>
  ) : html ? (
    <iframe title={label(name)} ref={ref} sandbox="allow-scripts" srcDoc={html} style={{ width: "100%", height, border: 0 }} />
  ) : (
    <p>Loading view…</p>
  );
}
export function CVEditor({ id, share }: { id: string; share?: (id: string) => void }) {
  const [doc, setDoc] = useState<Awaited<ReturnType<typeof getResumeDocument>>>(),
    [status, setStatus] = useState("");
  useEffect(() => {
    let live = true;
    getResumeDocument(id)
      .then((d) => {
        if (live) setDoc(d);
      })
      .catch(() => setStatus("CV unavailable"));
    return () => {
      live = false;
    };
  }, [id]);
  if (!doc) return <p>{status || "Opening CV…"}</p>;
  const save = async (copy: boolean) => {
    try {
      if (copy) {
        const next = await createResumeDocument({ label: doc.label + " · copy", content: doc.content });
        share?.(next.id);
        setStatus("Independent copy saved.");
      } else {
        const result = await saveResumeDocument(id, {
          expectedUpdatedAt: new Date(doc.updatedAt).toISOString(),
          content: doc.content,
        });
        setDoc({ ...doc, updatedAt: result.updatedAt });
        setStatus("CV saved.");
      }
    } catch {
      setStatus("Could not save. Check for a newer version before retrying.");
    }
  };
  return (
    <div>
      <h2>{doc.label}</h2>
      <label>
        Professional summary
        <textarea
          rows={7}
          value={doc.content.summary}
          onChange={(e) => setDoc({ ...doc, content: { ...doc.content, summary: e.target.value } })}
        />
      </label>
      <button onClick={() => void save(false)}>Save linked CV</button>
      {share && <button onClick={() => void save(true)}>Save independent copy to project</button>}
      <p>{status}</p>
      <a href={"/dashboard/resume?doc=" + id} target="_blank" rel="noreferrer">
        Open full editor ↗
      </a>
    </div>
  );
}

export function CvOptions({
  id,
  kind,
  title,
  projects,
  linked,
}: {
  id: string;
  kind: string;
  title: string;
  projects: { _id: string; title: string }[];
  linked: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const copy = async (target: string) => {
    setBusy(true);
    setMessage("");
    try {
      const source =
        kind === "Creator"
          ? await getResumeDocument(id)
          : await getIngestedResume(kind === "Upload" ? (await prepareResumeForDoc(id)).resumeId : id);
      if (!source.content) throw Error("This CV needs a readable text version before copying.");
      const created = await createResumeDocument({ label: (title + " · copy").slice(0, 80), content: source.content });
      await api("configure", { kind: "share", id: target, ref: "cv:" + created.id, remove: false });
      setMessage("Independent copy saved. Open My CVs in the project to see it.");
      linked();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Copy unavailable.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      {projects.length > 0 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void copy(String(new FormData(e.currentTarget).get("target")));
          }}
        >
          <label>
            Independent copy
            <select name="target">
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>
          <button disabled={busy}>{busy ? "Copying…" : "Copy content into a new CV"}</button>
        </form>
      )}
      {message && <p role="status">{message}</p>}
      {kind === "Creator" && (editing ? <CVEditor id={id} /> : <button onClick={() => setEditing(true)}>Edit linked CV</button>)}
    </>
  );
}
