import { useState } from "react";
import { Link } from "react-router";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../app/components/ui/dialog";
import { MapPinLink } from "../map/MapPinLink";
import { ReportIncidentForm, type ReportIncidentSuccess } from "./ReportIncidentForm";

type ReportIncidentDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmitted?: () => void;
};

export function ReportIncidentDialog({ open, onOpenChange, onSubmitted }: ReportIncidentDialogProps) {
  const [submitted, setSubmitted] = useState<ReportIncidentSuccess | null>(null);

  const handleOpenChange = (next: boolean) => {
    if (!next) setSubmitted(null);
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        {submitted ? (
          <div className="py-2 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-2xl text-[#005BAA]">✓</div>
            <DialogHeader className="mt-4 items-center text-center">
              <DialogTitle className="text-[#003F7D]">Incident reported</DialogTitle>
              <DialogDescription>Your report has been recorded. Reference: {submitted.referenceNumber}</DialogDescription>
            </DialogHeader>
            {submitted.latitude != null && submitted.longitude != null ? (
              <div className="mt-3 flex justify-center">
                <MapPinLink
                  incidentId={submitted.referenceNumber}
                  latitude={submitted.latitude}
                  longitude={submitted.longitude}
                  className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#005BAA] hover:text-[#003F7D] hover:underline"
                />
              </div>
            ) : null}
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Link
                to={`/incidents/${submitted.referenceNumber}`}
                onClick={() => handleOpenChange(false)}
                className="rounded-lg bg-[#005BAA] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#003F7D]"
              >
                Track incident
              </Link>
              <button
                type="button"
                onClick={() => handleOpenChange(false)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-[13px] font-semibold text-gray-700 hover:bg-gray-50"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="text-[#003F7D]">Report incident</DialogTitle>
              <DialogDescription>Submit an outage or electrical issue in your area.</DialogDescription>
            </DialogHeader>
            <ReportIncidentForm
              onSuccess={(result) => {
                setSubmitted(result);
                onSubmitted?.();
              }}
              onCancel={() => handleOpenChange(false)}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
