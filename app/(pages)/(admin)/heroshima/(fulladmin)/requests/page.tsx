import Link from "next/link";
import { BackendError } from "@/app/lib/backend";
import { listServiceRequests, markServiceRequestDone } from "@/libs/sales-admin";
import { SERVICE_REQUEST_LABELS, type AdminServiceRequestList } from "@/app/lib/sales/types";
import { ago } from "@/app/lib/tracking/types";

// The request queue: Ultra members' human CV reviews ("Theo will email you within 48 hours") and
// claims on the Pro interview guarantee (honoured with "Grant plan" on the person's page, a month
// at a time). Server-rendered through session-forwarding server actions (libs/sales-admin.ts), like
// the coverage queue; the (fulladmin) layout hides it from anyone who isn't an ADMIN, and the
// backend refuses them regardless.
export const dynamic = "force-dynamic";
export const metadata = { title: "Requests", robots: { index: false, follow: false } };

const FILTERS = [
  { key: "open", label: "Open" },
  { key: "done", label: "Done" },
  { key: "all", label: "All" },
] as const;
type Filter = (typeof FILTERS)[number]["key"];

const Page = async ({ searchParams }: { searchParams: Promise<{ status?: string }> }) => {
  const params = await searchParams;
  const filter: Filter = params.status === "done" || params.status === "all" ? params.status : "open";

  let list: AdminServiceRequestList;
  try {
    list = await listServiceRequests(filter);
  } catch (error) {
    if (!(error instanceof BackendError)) throw error;
    return (
      <div className="w-full p-4">
        <div role="alert" className="rounded-md border border-[#f3c4b8] bg-[#fdeae6] p-4 text-sm text-[#b23c26]">
          The requests couldn&apos;t be loaded: {error.message || `the backend answered ${error.status}.`}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen p-4">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Requests</h1>
        <p className="text-sm text-gray-500">
          CV reviews from Ultra members, answered by email within 48 hours, and Pro interview guarantee claims, honoured with &ldquo;Grant plan&rdquo; on the person&apos;s page.
          {list.openCount > 0 ? ` ${list.openCount} open.` : ""}
        </p>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={`/heroshima/requests?status=${f.key}`}
            className={`rounded-md border px-3 py-1.5 text-xs font-bold transition-colors ${f.key === filter ? "border-black bg-black text-[#e1f073]" : "border-gray-300 bg-white text-gray-700 hover:border-black"}`}>
            {f.label}
          </Link>
        ))}
      </div>

      {list.items.length === 0 ? (
        <div className="rounded-md border border-dashed border-gray-300 p-10 text-center text-gray-500">{filter === "open" ? "Nothing waiting." : "Nothing here yet."}</div>
      ) : (
        <div className="overflow-x-auto rounded-md border border-gray-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="p-3">Person</th>
                <th className="p-3">Kind</th>
                <th className="p-3">Note</th>
                <th className="p-3">Age</th>
                <th className="p-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {list.items.map((r) => (
                <tr key={r.id} className={`border-t align-top ${r.status === "open" ? "" : "bg-gray-50/60 text-gray-500"}`}>
                  <td className="p-3 text-xs">
                    {r.user ? (
                      <Link href={`/heroshima/users/${r.user.id}`} className="hover:underline">
                        <span className="block font-semibold text-gray-900">{r.user.name ?? r.user.email ?? r.user.id}</span>
                        {r.user.name && r.user.email && <span className="block text-gray-500">{r.user.email}</span>}
                      </Link>
                    ) : (
                      <span className="text-gray-400">Deleted account</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap p-3 text-xs">
                    <span className={`rounded-full px-2 py-0.5 font-bold ${r.kind === "guarantee" ? "bg-[#222325] text-[#e1f073]" : "bg-[#e1f073] text-[#222325]"}`}>
                      {SERVICE_REQUEST_LABELS[r.kind] ?? r.kind}
                    </span>
                    {r.resumeId && <span className="mt-1 block text-[11px] text-gray-500">resume {r.resumeId}</span>}
                  </td>
                  <td className="max-w-[420px] whitespace-pre-line break-words p-3 text-xs text-gray-700">{r.note || <span className="text-gray-400">-</span>}</td>
                  <td className="whitespace-nowrap p-3 text-xs text-gray-600" title={r.createdAt}>
                    {ago(r.createdAt)}
                    {r.doneAt && <span className="block text-gray-400">done {ago(r.doneAt)}</span>}
                  </td>
                  <td className="whitespace-nowrap p-3 text-right">
                    {r.status === "open" ? (
                      <form action={markServiceRequestDone}>
                        <input type="hidden" name="id" value={r.id} />
                        <button type="submit" className="rounded-md border border-black bg-white px-3 py-1.5 text-xs font-bold text-black transition-colors hover:bg-black hover:text-[#e1f073]">
                          Mark done
                        </button>
                      </form>
                    ) : (
                      <span className="text-xs font-semibold text-gray-400">Done</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default Page;
