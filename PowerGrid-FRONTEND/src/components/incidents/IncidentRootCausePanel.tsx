import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { getRcaApi, type RcaDetailPayload } from "../../lib/operationsApi";

type IncidentRootCausePanelProps = {
  incidentId: string;
};

export function IncidentRootCausePanel({ incidentId }: IncidentRootCausePanelProps) {
  const [detail, setDetail] = useState<RcaDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        setError("");
        const payload = await getRcaApi(incidentId);
        if (!mounted) return;
        setDetail(payload.detail?.incidentId === incidentId ? payload.detail : payload.detail);
      } catch (loadError) {
        if (mounted) {
          setError(loadError instanceof Error ? loadError.message : "Unable to load root cause analysis.");
          setDetail(null);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [incidentId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-8 text-sm text-gray-500">
        <Loader2 className="h-4 w-4 animate-spin text-[#005BAA]" />
        Loading root cause analysis…
      </div>
    );
  }

  if (error) {
    return <p className="text-sm font-medium text-red-600">{error}</p>;
  }

  if (!detail) {
    return (
      <p className="rounded-lg border border-dashed border-blue-200 bg-blue-50/40 px-4 py-6 text-sm text-gray-600">
        Root cause analysis is not available for this incident yet.
      </p>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="md:col-span-2">
        <label className="mb-2 block text-sm font-medium text-gray-700">Root cause category</label>
        <p className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900">{detail.category}</p>
      </div>
      <div className="md:col-span-2">
        <label className="mb-2 block text-sm font-medium text-gray-700">Investigation summary</label>
        <p className="min-h-20 whitespace-pre-wrap rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-800">
          {detail.investigationSummary}
        </p>
      </div>
      <div className="md:col-span-2">
        <label className="mb-2 block text-sm font-medium text-gray-700">Contributing factors</label>
        <p className="min-h-16 whitespace-pre-wrap rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-800">
          {detail.contributingFactors}
        </p>
      </div>
      <div>
        <label className="mb-2 block text-sm font-medium text-gray-700">Corrective action</label>
        <p className="min-h-20 whitespace-pre-wrap rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-800">
          {detail.correctiveAction}
        </p>
      </div>
      <div>
        <label className="mb-2 block text-sm font-medium text-gray-700">Preventive recommendation</label>
        <p className="min-h-20 whitespace-pre-wrap rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-800">
          {detail.preventiveRecommendation}
        </p>
      </div>
    </div>
  );
}
