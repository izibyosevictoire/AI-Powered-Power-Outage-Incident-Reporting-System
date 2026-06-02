import { useMemo, useRef, useState } from "react";
import { LocationPinPicker } from "../map/LocationPinPicker";
import { createIncidentApi } from "../../lib/incidentApi";
import { useAuth } from "../../hooks/useAuth";
import { districtMapCenter, formatCoordinates, isWithinRwanda } from "../../lib/rwandaMap";
import { countWords, MAX_INCIDENT_DESCRIPTION_WORDS, trimToWordLimit } from "../../lib/incidentFormLimits";
import { buildRwandaLocationLabel, getCells, getDistricts, getProvinces, getSectors, getVillages } from "../../lib/rwandaLocation";

const MAX_ATTACHMENTS = 5;
const MAX_FILE_SIZE_MB = 10;
const INCIDENT_TYPE_OTHER = "Other";
const MAX_CUSTOM_TYPE_LENGTH = 80;

const PREDEFINED_INCIDENT_TYPES = [
  "Power Outage",
  "Voltage Fluctuation",
  "Line Fault",
  "Transformer Issue",
] as const;

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export type ReportIncidentSuccess = {
  id: string;
  referenceNumber: string;
  latitude?: number | null;
  longitude?: number | null;
};

type ReportIncidentFormProps = {
  onSuccess: (result: ReportIncidentSuccess) => void;
  onCancel?: () => void;
};

type LocationMode = "address" | "pin";

export function ReportIncidentForm({ onSuccess, onCancel }: ReportIncidentFormProps) {
  const { user } = useAuth();
  const [attachments, setAttachments] = useState<File[]>([]);
  const [uploadError, setUploadError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [incidentType, setIncidentType] = useState("");
  const [customIncidentType, setCustomIncidentType] = useState("");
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
  const [locationMode, setLocationMode] = useState<LocationMode>("address");
  const [pinPosition, setPinPosition] = useState<[number, number] | null>(null);
  const [pinAddressLabel, setPinAddressLabel] = useState("");
  const [pinError, setPinError] = useState("");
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
  const isOtherType = incidentType === INCIDENT_TYPE_OTHER;
  const resolvedIncidentType = isOtherType ? customIncidentType.trim() : incidentType.trim();
  const descriptionWordCount = countWords(description);

  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        setSubmitError("");

        if (!incidentType) {
          setSubmitError("Please select an incident type.");
          return;
        }
        if (isOtherType && !resolvedIncidentType) {
          setSubmitError("Please enter the name of the incident type.");
          return;
        }
        if (!description.trim()) {
          setSubmitError("Please enter a description.");
          return;
        }
        if (descriptionWordCount > MAX_INCIDENT_DESCRIPTION_WORDS) {
          setSubmitError(`Description must be at most ${MAX_INCIDENT_DESCRIPTION_WORDS} words.`);
          return;
        }
        if (attachments.length === 0) {
          setSubmitError("At least one photo or video attachment is required.");
          return;
        }

        let locationLabel = "";
        let districtLabel = district;
        let latitude: number | undefined;
        let longitude: number | undefined;

        if (locationMode === "pin") {
          if (!pinPosition) {
            setSubmitError("Please share your location on the map (use GPS or tap to place a pin).");
            return;
          }
          if (!isWithinRwanda(pinPosition[0], pinPosition[1])) {
            setSubmitError("The pin must be inside Rwanda.");
            return;
          }
          latitude = pinPosition[0];
          longitude = pinPosition[1];
          locationLabel = pinAddressLabel.trim() || `GPS pin · ${formatCoordinates(latitude, longitude)}`;
          districtLabel = district.trim() || "GPS pin";
        } else {
          if (!province || !district || !sector || !cell || !village) {
            setSubmitError("Please complete the Rwanda address fields or switch to pin location.");
            return;
          }
          locationLabel = buildRwandaLocationLabel({
            streetAddress,
            province,
            district,
            sector,
            cell,
            village,
          });
          const center = districtMapCenter(district);
          if (center) {
            latitude = center[0];
            longitude = center[1];
          }
        }

        setIsSubmitting(true);
        const timestamp = incidentDate && incidentTime ? `${incidentDate}T${incidentTime}:00` : new Date().toISOString();
        try {
          const response = await createIncidentApi({
            incidentType: resolvedIncidentType,
            location: locationLabel,
            district: districtLabel,
            description,
            occurredAt: new Date(timestamp).toISOString(),
            affectedCustomers: 1,
            reporterName: reportAnonymous ? "Anonymous" : contactName || user?.name || "Anonymous",
            reporterEmail: user?.email || `${contactPhone || "anonymous"}@local.invalid`,
            latitude,
            longitude,
            attachments,
          });
          onSuccess({
            id: response.id,
            referenceNumber: response.referenceNumber,
            latitude: response.latitude,
            longitude: response.longitude,
          });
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
          <select
            value={incidentType}
            onChange={(event) => {
              const next = event.target.value;
              setIncidentType(next);
              if (next !== INCIDENT_TYPE_OTHER) setCustomIncidentType("");
            }}
            className={fieldClass}
            required
          >
            <option value="">Select type</option>
            {PREDEFINED_INCIDENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
            <option value={INCIDENT_TYPE_OTHER}>{INCIDENT_TYPE_OTHER}</option>
          </select>
        </div>
      </div>

      {isOtherType ? (
        <div>
          <label htmlFor="custom-incident-type" className="mb-1 block text-[12px] font-medium text-gray-700">
            Describe incident type *
          </label>
          <input
            id="custom-incident-type"
            value={customIncidentType}
            onChange={(event) => setCustomIncidentType(event.target.value)}
            className={fieldClass}
            placeholder="e.g. Streetlight failure, meter fault"
            maxLength={MAX_CUSTOM_TYPE_LENGTH}
            required
          />
          <p className="mt-1 text-[11px] text-gray-500">Enter a short name for the issue you are reporting, then continue below.</p>
        </div>
      ) : null}

      <div>
        <label className="mb-1.5 block text-[12px] font-medium text-gray-700">How do you want to set the location? *</label>
        <div className="grid grid-cols-2 gap-2 rounded-lg bg-gray-100 p-1">
          <button
            type="button"
            onClick={() => {
              setLocationMode("address");
              setPinError("");
            }}
            className={`rounded-md px-2 py-2 text-[11px] font-semibold sm:text-[12px] ${
              locationMode === "address" ? "bg-white text-[#005BAA] shadow-sm" : "text-gray-600"
            }`}
          >
            Address form
          </button>
          <button
            type="button"
            onClick={() => {
              setLocationMode("pin");
              setSubmitError("");
            }}
            className={`rounded-md px-2 py-2 text-[11px] font-semibold sm:text-[12px] ${
              locationMode === "pin" ? "bg-white text-[#005BAA] shadow-sm" : "text-gray-600"
            }`}
          >
            Share pin / GPS
          </button>
        </div>
      </div>

      {locationMode === "pin" ? (
        <LocationPinPicker
          position={pinPosition}
          addressLabel={pinAddressLabel}
          onPositionChange={(position, label) => {
            setPinPosition(position);
            setPinAddressLabel(label);
            setPinError("");
          }}
          onError={(message) => setPinError(message)}
        />
      ) : null}
      {pinError ? <p className="text-[12px] font-medium text-red-600">{pinError}</p> : null}

      {locationMode === "address" ? (
        <>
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
        </>
      ) : null}

      <div>
        <label className="mb-1 block text-[12px] font-medium text-gray-700">Description *</label>
        <textarea
          value={description}
          onChange={(event) => setDescription(trimToWordLimit(event.target.value, MAX_INCIDENT_DESCRIPTION_WORDS))}
          className="min-h-24 w-full rounded-lg border border-gray-300 px-3 py-2 text-[13px] text-gray-700"
          placeholder="Describe the issue"
          required
        />
        <p
          className={`mt-1 text-[11px] ${
            descriptionWordCount >= MAX_INCIDENT_DESCRIPTION_WORDS ? "font-medium text-amber-700" : "text-gray-500"
          }`}
        >
          {descriptionWordCount} / {MAX_INCIDENT_DESCRIPTION_WORDS} words
        </p>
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
        <p className="text-[12px] font-medium text-gray-700">Photo or video evidence *</p>
        <p className="text-[11px] text-gray-500">At least one image or video is required (max {MAX_ATTACHMENTS} files).</p>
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
