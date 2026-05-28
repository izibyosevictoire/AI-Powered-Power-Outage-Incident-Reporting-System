import { useMemo, useRef, useState } from "react";
import { createIncidentApi } from "../../lib/incidentApi";
import { useAuth } from "../../hooks/useAuth";
import { buildRwandaLocationLabel, getCells, getDistricts, getProvinces, getSectors, getVillages } from "../../lib/rwandaLocation";

const MAX_ATTACHMENTS = 5;
const MAX_FILE_SIZE_MB = 10;

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

type ReportIncidentFormProps = {
  onSuccess: (referenceId: string) => void;
  onCancel?: () => void;
};

export function ReportIncidentForm({ onSuccess, onCancel }: ReportIncidentFormProps) {
  const { user } = useAuth();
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
  const [reportAnonymous, setReportAnonymous] = useState(false);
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

  const fieldClass = "h-9 w-full rounded-lg border border-gray-300 px-3 text-[13px] text-gray-700";

  return (
    <form
      className="space-y-4"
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
            reporterName: reportAnonymous ? "Anonymous" : contactName || user?.name || "Anonymous",
            reporterEmail: user?.email || `${contactPhone || "anonymous"}@local.invalid`,
            attachments,
          });
          onSuccess(response.id);
        } catch (error) {
          setSubmitError(error instanceof Error ? error.message : "Unable to submit incident.");
        } finally {
          setIsSubmitting(false);
        }
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-[12px] font-medium text-gray-700">Incident type *</label>
          <select value={incidentType} onChange={(event) => setIncidentType(event.target.value)} className={fieldClass} required>
            <option value="">Select type</option>
            <option>Power Outage</option>
            <option>Voltage Fluctuation</option>
            <option>Line Fault</option>
            <option>Transformer Issue</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[12px] font-medium text-gray-700">Province *</label>
          <select
            value={province}
            onChange={(event) => {
              setProvince(event.target.value);
              setDistrict("");
              setSector("");
              setCell("");
              setVillage("");
            }}
            className={fieldClass}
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
        <select
          value={district}
          onChange={(event) => {
            setDistrict(event.target.value);
            setSector("");
            setCell("");
            setVillage("");
          }}
          className={fieldClass}
          required
        >
          <option value="">Select district</option>
          {districtOptions.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      ) : null}

      {district ? (
        <select
          value={sector}
          onChange={(event) => {
            setSector(event.target.value);
            setCell("");
            setVillage("");
          }}
          className={fieldClass}
          required
        >
          <option value="">Select sector</option>
          {sectorOptions.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      ) : null}

      {sector ? (
        <select
          value={cell}
          onChange={(event) => {
            setCell(event.target.value);
            setVillage("");
          }}
          className={fieldClass}
          required
        >
          <option value="">Select cell</option>
          {cellOptions.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      ) : null}

      {cell ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <select value={village} onChange={(event) => setVillage(event.target.value)} className={fieldClass} required>
            <option value="">Select village</option>
            {villageOptions.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <input
            value={streetAddress}
            onChange={(event) => setStreetAddress(event.target.value)}
            className={fieldClass}
            placeholder="Street / landmark (optional)"
          />
        </div>
      ) : null}

      <div>
        <label className="mb-1 block text-[12px] font-medium text-gray-700">Description *</label>
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          className="min-h-24 w-full rounded-lg border border-gray-300 px-3 py-2 text-[13px] text-gray-700"
          placeholder="Describe the issue"
          required
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <input value={incidentDate} onChange={(event) => setIncidentDate(event.target.value)} type="date" className={fieldClass} required />
        <input value={incidentTime} onChange={(event) => setIncidentTime(event.target.value)} type="time" className={fieldClass} required />
        <input
          value={contactName}
          onChange={(event) => setContactName(event.target.value)}
          className={fieldClass}
          placeholder={reportAnonymous ? "Hidden when anonymous" : "Contact name *"}
          disabled={reportAnonymous}
          required={!reportAnonymous}
        />
        <input
          value={contactPhone}
          onChange={(event) => setContactPhone(event.target.value)}
          className={fieldClass}
          placeholder={reportAnonymous ? "Hidden when anonymous" : "Contact phone *"}
          disabled={reportAnonymous}
          required={!reportAnonymous}
        />
      </div>

      <label className="flex cursor-pointer items-start gap-2 text-[12px] leading-snug text-gray-600">
        <input
          type="checkbox"
          checked={reportAnonymous}
          onChange={(event) => setReportAnonymous(event.target.checked)}
          className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded"
        />
        <span>Report anonymously (contact details hidden from field teams).</span>
      </label>

      {submitError ? <p className="text-[12px] font-medium text-red-600">{submitError}</p> : null}

      <div
        className="space-y-2 rounded-lg border-2 border-dashed border-gray-300 p-4 text-center"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          handleFilesChange(event.dataTransfer.files);
        }}
      >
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
        <p className="text-[12px] text-gray-600">Photo or video evidence (optional)</p>
        <button
          type="button"
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-[12px] font-medium text-gray-700 hover:bg-gray-50"
          onClick={() => fileInputRef.current?.click()}
        >
          Select files
        </button>
        {uploadError ? <p className="text-[11px] font-medium text-red-600">{uploadError}</p> : null}
      </div>

      {attachments.length > 0 ? (
        <div className="space-y-1 rounded-lg border border-gray-200 p-2">
          {attachments.map((file) => (
            <div key={`${file.name}-${file.size}`} className="flex items-center justify-between gap-2 text-[12px]">
              <p className="truncate text-gray-700">
                {file.name} <span className="text-gray-500">({formatFileSize(file.size)})</span>
              </p>
              <button type="button" className="text-[11px] font-medium text-red-600" onClick={() => removeAttachment(file.name)}>
                Remove
              </button>
            </div>
          ))}
        </div>
      ) : null}

      <div className="flex flex-wrap justify-end gap-2 pt-1">
        {onCancel ? (
          <button type="button" onClick={onCancel} className="rounded-lg border border-gray-300 px-4 py-2 text-[13px] font-semibold text-gray-700 hover:bg-gray-50">
            Cancel
          </button>
        ) : null}
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-[#005BAA] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#003F7D] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting ? "Submitting..." : "Submit report"}
        </button>
      </div>
    </form>
  );
}
