import { useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";
import { createIncidentApi } from "../lib/incidentApi";
import { useAuth } from "../hooks/useAuth";
import { buildRwandaLocationLabel, getCells, getDistricts, getProvinces, getSectors, getVillages } from "../lib/rwandaLocation";

const MAX_ATTACHMENTS = 5;
const MAX_FILE_SIZE_MB = 10;

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ReportIncidentPage() {
  const { user } = useAuth();
  const [submittedId, setSubmittedId] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const [uploadError, setUploadError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [incidentType, setIncidentType] = useState("");
  const [province, setProvince] = useState("");
  const [district, setDistrict] = useState("");
  const [sector, setSector] = useState("");
  const [cell, setCell] = useState("");
  const [village, setVillage] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [description, setDescription] = useState("");
  const [incidentDate, setIncidentDate] = useState("");
  const [incidentTime, setIncidentTime] = useState("");
  const [contactName, setContactName] = useState(user?.name ?? "");
  const [contactPhone, setContactPhone] = useState(user?.phone ?? "");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const provinceOptions = useMemo(() => getProvinces(), []);
  const districtOptions = useMemo(() => getDistricts(province), [province]);
  const sectorOptions = useMemo(() => getSectors(province, district), [province, district]);
  const cellOptions = useMemo(() => getCells(province, district, sector), [province, district, sector]);
  const villageOptions = useMemo(() => getVillages(province, district, sector, cell), [province, district, sector, cell]);

  const handleFilesChange = (files: FileList | null) => {
    if (!files) return;
    setUploadError("");
    const selected = Array.from(files);
    const tooLarge = selected.find((file) => file.size > MAX_FILE_SIZE_MB * 1024 * 1024);
    if (tooLarge) {
      setUploadError(`"${tooLarge.name}" exceeds ${MAX_FILE_SIZE_MB}MB.`);
      return;
    }

    const combined = [...attachments, ...selected].slice(0, MAX_ATTACHMENTS);
    if (attachments.length + selected.length > MAX_ATTACHMENTS) {
      setUploadError(`Maximum ${MAX_ATTACHMENTS} files allowed.`);
    }
    setAttachments(combined);
  };

  const removeAttachment = (targetName: string) => {
    setAttachments((current) => current.filter((file) => file.name !== targetName));
  };

  if (submittedId) {
    return (
      <div className="mx-auto max-w-2xl">
        <SurfaceCard>
          <div className="text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-blue-100 text-3xl text-blue-600">
              ✓
            </div>
            <h1 className="mt-6 text-2xl font-bold text-gray-900">Incident Reported Successfully</h1>
            <p className="mt-2 text-sm text-gray-600">Your incident has been recorded and the response team has been notified.</p>
            <div className="mt-6 rounded-lg bg-gray-50 p-4">
              <p className="text-xs text-gray-500">Reference Number</p>
              <p className="text-2xl font-bold text-gray-900">{submittedId}</p>
            </div>
            <div className="mt-6 flex justify-center gap-3">
              <Link to={`/incidents/${submittedId}`} className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">Track Incident</Link>
              <Link to="/dashboard" className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700">Dashboard</Link>
            </div>
          </div>
        </SurfaceCard>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="Report New Incident" subtitle="Submit outage and electrical issue reports." />
      <SurfaceCard>
        <form
          className="space-y-6"
          onSubmit={async (event) => {
            event.preventDefault();
            setSubmitError("");
            setIsSubmitting(true);
            const timestamp = incidentDate && incidentTime ? `${incidentDate}T${incidentTime}:00` : new Date().toISOString();
            try {
              const response = await createIncidentApi({
                incidentType,
                location: buildRwandaLocationLabel({
                  streetAddress,
                  province,
                  district,
                  sector,
                  cell,
                  village,
                }),
                district,
                description,
                occurredAt: new Date(timestamp).toISOString(),
                affectedCustomers: 1,
                reporterName: contactName || user?.name || "Anonymous",
                reporterEmail: user?.email || `${contactPhone || "anonymous"}@local.invalid`,
                attachments,
              });
              setSubmittedId(response.id);
            } catch (error) {
              setSubmitError(error instanceof Error ? error.message : "Unable to submit incident.");
            } finally {
              setIsSubmitting(false);
            }
          }}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Incident Type *</label>
              <select value={incidentType} onChange={(event) => setIncidentType(event.target.value)} className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm text-gray-700" required>
                <option value="">Select incident type</option>
                <option>Power Outage</option>
                <option>Voltage Fluctuation</option>
                <option>Line Fault</option>
                <option>Transformer Issue</option>
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Province *</label>
              <select
                value={province}
                onChange={(event) => {
                  setProvince(event.target.value);
                  setDistrict("");
                  setSector("");
                  setCell("");
                  setVillage("");
                }}
                className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm text-gray-700"
                required
              >
                <option value="">Select province</option>
                {provinceOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {province ? (
            <div className="grid gap-4 md:grid-cols-1">
              <select
                value={district}
                onChange={(event) => {
                  setDistrict(event.target.value);
                  setSector("");
                  setCell("");
                  setVillage("");
                }}
                className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700"
                required
              >
                <option value="">Select district</option>
                {districtOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {district ? (
            <div className="grid gap-4 md:grid-cols-1">
              <select
                value={sector}
                onChange={(event) => {
                  setSector(event.target.value);
                  setCell("");
                  setVillage("");
                }}
                className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700"
                required
              >
                <option value="">Select sector</option>
                {sectorOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {sector ? (
            <div className="grid gap-4 md:grid-cols-1">
              <select
                value={cell}
                onChange={(event) => {
                  setCell(event.target.value);
                  setVillage("");
                }}
                className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700"
                required
              >
                <option value="">Select cell</option>
                {cellOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {cell ? (
            <div className="grid gap-4 md:grid-cols-2">
              <select
                value={village}
                onChange={(event) => setVillage(event.target.value)}
                className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700"
                required
              >
                <option value="">Select village</option>
                {villageOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <input value={streetAddress} onChange={(event) => setStreetAddress(event.target.value)} className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700" placeholder="Street / nearest landmark (optional)" />
            </div>
          ) : null}

          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="min-h-32 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700"
            placeholder="Describe the issue in detail *"
            required
          />

          <div className="grid gap-4 md:grid-cols-2">
            <input value={incidentDate} onChange={(event) => setIncidentDate(event.target.value)} type="date" className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700" required />
            <input value={incidentTime} onChange={(event) => setIncidentTime(event.target.value)} type="time" className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700" required />
            <input value={contactName} onChange={(event) => setContactName(event.target.value)} className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700" placeholder="Contact name *" required />
            <input value={contactPhone} onChange={(event) => setContactPhone(event.target.value)} className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700" placeholder="Contact phone *" required />
          </div>

          {submitError ? <p className="text-sm font-medium text-red-600">{submitError}</p> : null}

          <div className="space-y-3 rounded-lg border-2 border-dashed border-gray-300 p-6 text-center">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              multiple
              className="hidden"
              onChange={(event) => {
                handleFilesChange(event.target.files);
                event.currentTarget.value = "";
              }}
            />
            <p className="text-sm text-gray-600">Upload photo or video evidence (optional)</p>
            <p className="text-xs text-gray-500">
              JPG, PNG, MP4, MOV up to {MAX_FILE_SIZE_MB}MB each (max {MAX_ATTACHMENTS} files)
            </p>
            <button
              type="button"
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              onClick={() => fileInputRef.current?.click()}
            >
              Select Files
            </button>
            {uploadError ? <p className="text-xs font-medium text-red-600">{uploadError}</p> : null}
          </div>

          {attachments.length > 0 ? (
            <div className="space-y-2 rounded-lg border border-gray-200 p-3">
              <p className="text-sm font-medium text-gray-800">Selected attachments</p>
              {attachments.map((file) => (
                <div key={`${file.name}-${file.size}`} className="flex items-center justify-between gap-2 text-sm">
                  <p className="truncate text-gray-700">
                    {file.name} <span className="text-xs text-gray-500">({formatFileSize(file.size)})</span>
                  </p>
                  <button
                    type="button"
                    className="text-xs font-medium text-red-600 hover:underline"
                    onClick={() => removeAttachment(file.name)}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          ) : null}

          <div
            className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs text-gray-600"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              handleFilesChange(event.dataTransfer.files);
            }}
          >
            Tip: You can also drag and drop files in this box.
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-600">
            <input type="checkbox" />
            Report anonymously (contact details hidden from field teams).
          </label>

          <div className="flex flex-wrap gap-3">
            <button disabled={isSubmitting} className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-70">
              {isSubmitting ? "Submitting..." : "Submit Incident Report"}
            </button>
            <Link to="/dashboard" className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700">
              Cancel
            </Link>
          </div>
        </form>
      </SurfaceCard>
    </div>
  );
}
